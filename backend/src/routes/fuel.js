import { Router } from 'express';
import { z } from 'zod';
import { evaluateMotorcycleFuel } from '../services/consumptionService.js';

const evaluateSchema = z.object({
  brandName: z.string().trim().min(1, 'Informe a marca da moto.'),
  modelName: z.string().trim().min(1, 'Informe o modelo da moto.'),
  yearLabel: z.string().trim().optional().default(''),
  fipeFuel: z.string().trim().optional().default(''),
  fuelType: z.enum(['gasoline', 'ethanol']).default('gasoline'),
  roadType: z.enum(['city', 'highway', 'mixed']).default('mixed'),
  distanceKm: z.coerce
    .number({ invalid_type_error: 'Informe uma quilometragem válida.' })
    .positive('A distância em km deve ser maior que zero.')
    .max(50000, 'Distância muito alta para um único ciclo de abastecimento.'),
  liters: z.coerce
    .number({ invalid_type_error: 'Informe a quantidade de litros válida.' })
    .positive('A quantidade de litros deve ser maior que zero.')
    .max(100, 'Quantidade de litros incompatível com tanque de motocicleta.'),
  fuelPrice: z
    .union([z.coerce.number().nonnegative().max(100), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v === '' || v === undefined || v === null || v === 0 ? null : Number(v))),
  saveToHistory: z.boolean().optional().default(true),
});

export function createFuelRouter(historyService) {
  const router = Router();

  router.post('/evaluate', (req, res) => {
    const parsed = evaluateSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Dados inválidos para cálculo.';
      return res.status(400).json({
        error: firstError,
        issues: parsed.error.issues,
      });
    }

    const evaluation = evaluateMotorcycleFuel(parsed.data);
    let savedRecord = null;

    if (parsed.data.saveToHistory) {
      savedRecord = historyService.saveEvaluation(evaluation);
    }

    return res.status(201).json({
      ...evaluation,
      savedRecord,
    });
  });

  return router;
}
