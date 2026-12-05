import { DISPLACEMENT_TIERS, MOTORCYCLE_SPECS } from '../data/motorcycleSpecs.js';

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tenta extrair a cilindrada aproximada (em cc) do nome do modelo da moto.
 */
export function extractDisplacementCc(modelName) {
  const normalized = normalizeText(modelName);
  const matches = normalized.match(/\b(\d{2,4})\b/g);
  if (!matches) return null;

  for (const raw of matches) {
    const num = Number(raw);
    // Ignora anos (1980..2035) que possam aparecer no texto
    if (num >= 49 && num <= 2300 && !(num >= 1980 && num <= 2035)) {
      return num;
    }
  }
  return null;
}

/**
 * Localiza a especificação de consumo de referência para uma moto.
 * Primeiro busca correspondência exata/por palavras-chave na base curada;
 * se não encontrar, estima com base na cilindrada extraída do nome do modelo.
 */
export function resolveMotorcycleSpec({ brandName, modelName, fipeFuel }) {
  const normBrand = normalizeText(brandName);
  const normModel = normalizeText(modelName);
  const fullText = `${normBrand} ${normModel}`.trim();

  // 1. Busca na base curada (prioriza match de marca + maior keyword específica)
  let bestMatch = null;
  let bestScore = 0;

  for (const spec of MOTORCYCLE_SPECS) {
    const specBrand = normalizeText(spec.brand);
    const brandMatches = !normBrand || specBrand === normBrand || normBrand.includes(specBrand) || specBrand.includes(normBrand);

    for (const kw of spec.keywords) {
      const normKw = normalizeText(kw);
      if (normModel.includes(normKw) || fullText.includes(normKw)) {
        const score = normKw.length + (brandMatches ? 20 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = spec;
        }
      }
    }
  }

  const detectedFlexByFipe = normalizeText(fipeFuel).includes('flex') || normModel.includes('flex');

  if (bestMatch) {
    const isFlex = bestMatch.isFlex || detectedFlexByFipe;
    const ethanol =
      bestMatch.ethanol ||
      (isFlex
        ? {
            min: Number((bestMatch.gasoline.min * 0.7).toFixed(1)),
            avg: Number((bestMatch.gasoline.avg * 0.7).toFixed(1)),
            max: Number((bestMatch.gasoline.max * 0.7).toFixed(1)),
            cityAvg: Number((bestMatch.gasoline.cityAvg * 0.7).toFixed(1)),
            highwayAvg: Number((bestMatch.gasoline.highwayAvg * 0.7).toFixed(1)),
          }
        : null);

    return {
      specId: bestMatch.id,
      displayModel: bestMatch.displayModel,
      category: bestMatch.category,
      cc: bestMatch.cc,
      tankLiters: bestMatch.tankLiters,
      isFlex,
      gasoline: bestMatch.gasoline,
      ethanol,
      referenceSource: 'model_database',
      referenceLabel: 'Base técnica do modelo (WMTC / média real Brasil)',
    };
  }

  // 2. Fallback inteligente por cilindrada
  const cc = extractDisplacementCc(modelName) || 160;
  const tier = DISPLACEMENT_TIERS.find((t) => cc <= t.maxCc) || DISPLACEMENT_TIERS[DISPLACEMENT_TIERS.length - 1];
  const isFlex = detectedFlexByFipe;

  const ethanol = isFlex
    ? {
        min: Number((tier.gasoline.min * 0.7).toFixed(1)),
        avg: Number((tier.gasoline.avg * 0.7).toFixed(1)),
        max: Number((tier.gasoline.max * 0.7).toFixed(1)),
        cityAvg: Number((tier.gasoline.cityAvg * 0.7).toFixed(1)),
        highwayAvg: Number((tier.gasoline.highwayAvg * 0.7).toFixed(1)),
      }
    : null;

  return {
    specId: null,
    displayModel: modelName,
    category: tier.category,
    cc,
    tankLiters: tier.tankLiters,
    isFlex,
    gasoline: tier.gasoline,
    ethanol,
    referenceSource: 'displacement_estimate',
    referenceLabel: `Estimativa por cilindrada (${cc}cc — ${tier.category})`,
  };
}

/**
 * Seleciona os valores de referência (min, avg, max) ajustados para combustível e tipo de trajeto.
 */
export function getExpectedRangeForConditions(spec, fuelType = 'gasoline', roadType = 'mixed') {
  const useEthanol = fuelType === 'ethanol' && spec.ethanol;
  const base = useEthanol ? spec.ethanol : spec.gasoline;

  let expectedAvg = base.avg;
  if (roadType === 'city' && base.cityAvg) {
    expectedAvg = base.cityAvg;
  } else if (roadType === 'highway' && base.highwayAvg) {
    expectedAvg = base.highwayAvg;
  }

  // Ajusta levemente a faixa min/max ao redor do esperado no trajeto
  const spreadLow = Math.max(2, base.avg - base.min);
  const spreadHigh = Math.max(2, base.max - base.avg);

  return {
    min: Number((expectedAvg - spreadLow).toFixed(1)),
    avg: Number(expectedAvg.toFixed(1)),
    max: Number((expectedAvg + spreadHigh).toFixed(1)),
  };
}

/**
 * Classifica o consumo real da moto comparando com a faixa esperada do modelo.
 */
export function classifyConsumption(actualKmL, expectedRange) {
  const ratio = actualKmL / expectedRange.avg;
  const diffPercent = Number(((ratio - 1) * 100).toFixed(1));

  if (actualKmL >= expectedRange.max || ratio >= 1.1) {
    return {
      rating: 'excellent',
      statusLabel: 'Excelente (acima da média)',
      summary: 'Sua moto está rendendo muito bem, acima do esperado para este modelo.',
      diffPercent,
      tips: [
        'Mantenha a calibragem semanal dos pneus e lubrificação da corrente.',
        'Pilotagem suave e trocas de marcha no giro certo estão fazendo diferença.',
      ],
    };
  }

  if (actualKmL >= expectedRange.min && ratio >= 0.92) {
    return {
      rating: 'good',
      statusLabel: 'Boa (dentro da média)',
      summary: 'Consumo saudável e perfeitamente alinhado ao padrão desta moto.',
      diffPercent,
      tips: [
        'Continue acompanhando a cada abastecimento para notar qualquer queda brusca.',
        'Combustível de procedência confiável ajuda a preservar o consumo.',
      ],
    };
  }

  if (ratio >= 0.78) {
    return {
      rating: 'below_average',
      statusLabel: 'Abaixo do esperado',
      summary: 'A média ficou um pouco abaixo do padrão normal desta moto.',
      diffPercent,
      tips: [
        'Verifique a calibragem dos pneus — pneu murcho aumenta bastante o arrasto.',
        'Cheque o estado do filtro de ar, vela de ignição e folga/lubrificação da relação.',
        'Trânsito muito travado ou esticadas frequentes reduzem o km/L.',
      ],
    };
  }

  return {
    rating: 'poor',
    statusLabel: 'Ruim (consumo alto)',
    summary: 'Consumo bem abaixo do esperado para este modelo. Vale investigar!',
    diffPercent,
    tips: [
      'Faça revisão preventiva: filtro de ar entupido, vela gasta ou bico/carburador sujo.',
      'Verifique se há freio travando, corrente muito esticada ou pneu descalibrado.',
      'Teste outro posto de combustível para descartar gasolina/etanol adulterado.',
    ],
  };
}

/**
 * Executa o cálculo completo de consumo e avaliação para uma motocicleta.
 */
export function evaluateMotorcycleFuel(input) {
  const {
    brandName,
    modelName,
    yearLabel = '',
    fipeFuel = '',
    fuelType = 'gasoline',
    roadType = 'mixed',
    distanceKm,
    liters,
    fuelPrice = null,
  } = input;

  const spec = resolveMotorcycleSpec({ brandName, modelName, fipeFuel });

  // Se usuário pediu etanol mas a moto não é flex, faz fallback seguro para gasolina e sinaliza
  const effectiveFuelType = fuelType === 'ethanol' && !spec.isFlex ? 'gasoline' : fuelType;
  const expectedRange = getExpectedRangeForConditions(spec, effectiveFuelType, roadType);

  const actualKmL = Number((distanceKm / liters).toFixed(2));
  const classification = classifyConsumption(actualKmL, expectedRange);

  const hasPrice = typeof fuelPrice === 'number' && fuelPrice > 0;
  const totalCost = hasPrice ? Number((liters * fuelPrice).toFixed(2)) : null;
  const costPerKm = hasPrice ? Number((totalCost / distanceKm).toFixed(2)) : null;
  const estimatedRangeKm = Number((actualKmL * spec.tankLiters).toFixed(0));

  return {
    motorcycle: {
      brandName: brandName.toUpperCase(),
      modelName,
      yearLabel: yearLabel || 'Não informado',
      displaySpecModel: spec.displayModel,
      category: spec.category,
      cc: spec.cc,
      tankLiters: spec.tankLiters,
      isFlex: spec.isFlex,
      referenceSource: spec.referenceSource,
      referenceLabel: spec.referenceLabel,
    },
    input: {
      distanceKm: Number(distanceKm),
      liters: Number(liters),
      fuelPrice: hasPrice ? Number(fuelPrice) : null,
      fuelType: effectiveFuelType,
      roadType,
      fuelAdjustedWarning:
        fuelType === 'ethanol' && !spec.isFlex
          ? 'Este modelo consta como apenas Gasolina; a comparação foi feita com a média a gasolina.'
          : null,
    },
    result: {
      actualKmL,
      expectedRange,
      rating: classification.rating,
      statusLabel: classification.statusLabel,
      summary: classification.summary,
      diffPercent: classification.diffPercent,
      tips: classification.tips,
      totalCost,
      costPerKm,
      estimatedRangeKm,
    },
  };
}
