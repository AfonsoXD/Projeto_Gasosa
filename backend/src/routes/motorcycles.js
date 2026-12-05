import { Router } from 'express';
import { FEATURED_MOTORCYCLES, MOTORCYCLE_SPECS } from '../data/motorcycleSpecs.js';
import { getExpectedRangeForConditions, resolveMotorcycleSpec } from '../services/consumptionService.js';

export function createMotorcyclesRouter(fipeService) {
  const router = Router();

  // Lista motos populares em destaque para seleção com 1 clique
  router.get('/featured', (_req, res) => {
    const items = FEATURED_MOTORCYCLES.map((item) => {
      const spec = MOTORCYCLE_SPECS.find((s) => s.id === item.specId);
      return {
        ...item,
        cc: spec?.cc || null,
        category: spec?.category || 'Street',
        isFlex: spec?.isFlex || false,
        tankLiters: spec?.tankLiters || null,
        gasolineAvg: spec?.gasoline?.avg || null,
      };
    });
    res.json({ items });
  });

  // Lista marcas de motos na FIPE (exclusivamente /motorcycles)
  router.get('/brands', async (_req, res, next) => {
    try {
      const result = await fipeService.getBrands();
      res.json({
        source: result.source,
        brands: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // Lista modelos de motos de uma marca na FIPE
  router.get('/brands/:brandId/models', async (req, res, next) => {
    try {
      const result = await fipeService.getModels(req.params.brandId);
      res.json({
        source: result.source,
        models: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // Lista anos de um modelo específico na FIPE
  router.get('/brands/:brandId/models/:modelId/years', async (req, res, next) => {
    try {
      const result = await fipeService.getYears(req.params.brandId, req.params.modelId);
      res.json({
        source: result.source,
        years: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // Detalhes FIPE + ficha de consumo esperada da moto selecionada
  router.get('/specs', async (req, res, next) => {
    try {
      const { brandId, modelId, yearId, brandName = '', modelName = '', fuelType = 'gasoline', roadType = 'mixed' } =
        req.query;

      let resolvedBrand = String(brandName || '');
      let resolvedModel = String(modelName || '');
      let fipeDetail = null;
      let fipeSource = null;

      if (brandId && modelId && yearId && !String(brandId).startsWith('local-')) {
        try {
          const detailResult = await fipeService.getYearDetail(brandId, modelId, yearId);
          if (detailResult?.data) {
            fipeDetail = detailResult.data;
            fipeSource = detailResult.source;
            resolvedBrand = fipeDetail.brand || resolvedBrand;
            resolvedModel = fipeDetail.model || resolvedModel;
          }
        } catch {
          // Segue com brandName/modelName se o detalhe FIPE falhar
        }
      }

      if (!resolvedModel) {
        return res.status(400).json({ error: 'Informe modelName ou os identificadores FIPE da moto.' });
      }

      const spec = resolveMotorcycleSpec({
        brandName: resolvedBrand,
        modelName: resolvedModel,
        fipeFuel: fipeDetail?.fuel || '',
      });

      const expectedRange = getExpectedRangeForConditions(spec, String(fuelType), String(roadType));

      res.json({
        motorcycle: {
          brandName: resolvedBrand.toUpperCase(),
          modelName: resolvedModel,
          yearLabel: fipeDetail?.modelYear ? String(fipeDetail.modelYear) : '',
          fipePrice: fipeDetail?.price || null,
          fipeCode: fipeDetail?.codeFipe || null,
          fipeFuel: fipeDetail?.fuel || (spec.isFlex ? 'Flex' : 'Gasolina'),
          fipeReferenceMonth: fipeDetail?.referenceMonth || null,
          fipeSource,
        },
        spec,
        expectedRange,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
