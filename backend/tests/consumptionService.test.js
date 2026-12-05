import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyConsumption,
  evaluateMotorcycleFuel,
  extractDisplacementCc,
  resolveMotorcycleSpec,
} from '../src/services/consumptionService.js';

test('extractDisplacementCc extrai cilindrada ignorando anos do modelo', () => {
  assert.equal(extractDisplacementCc('CG 160 TITAN Flex 2025'), 160);
  assert.equal(extractDisplacementCc('MT-03 ABS'), null);
  assert.equal(extractDisplacementCc('Dominar 400'), 400);
});

test('resolveMotorcycleSpec encontra moto popular na base técnica', () => {
  const spec = resolveMotorcycleSpec({
    brandName: 'HONDA',
    modelName: 'CG 160 TITAN Flex',
    fipeFuel: 'Flex',
  });

  assert.equal(spec.referenceSource, 'model_database');
  assert.equal(spec.cc, 162);
  assert.equal(spec.isFlex, true);
  assert.ok(spec.gasoline.avg >= 38 && spec.gasoline.avg <= 42);
  assert.ok(spec.ethanol);
});

test('resolveMotorcycleSpec usa fallback por cilindrada quando modelo não está na base', () => {
  const spec = resolveMotorcycleSpec({
    brandName: 'MARCA X',
    modelName: 'Custom Racer 500',
    fipeFuel: 'Gasolina',
  });

  assert.equal(spec.referenceSource, 'displacement_estimate');
  assert.equal(spec.cc, 500);
  assert.equal(spec.isFlex, false);
});

test('classifyConsumption distingue boa e ruim de acordo com a moto', () => {
  // CG 160 esperando média 40 km/L: fazer 39 km/L é bom; fazer 24 km/L é ruim
  const cgRange = { min: 34, avg: 40, max: 46 };
  assert.equal(classifyConsumption(39.5, cgRange).rating, 'good');
  assert.equal(classifyConsumption(47, cgRange).rating, 'excellent');
  assert.equal(classifyConsumption(24, cgRange).rating, 'poor');

  // MT-09 esperando média 17.5 km/L: fazer 18 km/L é bom para ela!
  const mt09Range = { min: 14, avg: 17.5, max: 21 };
  assert.equal(classifyConsumption(18, mt09Range).rating, 'good');
});

test('evaluateMotorcycleFuel calcula km/L, custo por km e autonomia corretamente', () => {
  const evaluation = evaluateMotorcycleFuel({
    brandName: 'HONDA',
    modelName: 'CG 160 TITAN Flex',
    yearLabel: '2025',
    fipeFuel: 'Flex',
    fuelType: 'gasoline',
    roadType: 'mixed',
    distanceKm: 400,
    liters: 10,
    fuelPrice: 6.0,
  });

  assert.equal(evaluation.result.actualKmL, 40);
  assert.equal(evaluation.result.rating, 'good');
  assert.equal(evaluation.result.totalCost, 60);
  assert.equal(evaluation.result.costPerKm, 0.15);
  assert.equal(evaluation.result.estimatedRangeKm, Math.round(40 * evaluation.motorcycle.tankLiters));
});
