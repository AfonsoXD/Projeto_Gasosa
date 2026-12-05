const HISTORY_STORAGE_KEY = 'gasosa_mobile_history_v1';

function readAll() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignora limite de armazenamento
  }
}

export const localHistoryStore = {
  saveEvaluation(evaluation) {
    const current = readAll();
    const { motorcycle, input, result } = evaluation;
    const record = {
      id: Date.now(),
      brandName: motorcycle.brandName,
      modelName: motorcycle.modelName,
      yearLabel: motorcycle.yearLabel,
      cc: motorcycle.cc,
      category: motorcycle.category,
      fuelType: input.fuelType,
      roadType: input.roadType,
      distanceKm: input.distanceKm,
      liters: input.liters,
      fuelPrice: input.fuelPrice,
      actualKmL: result.actualKmL,
      expectedAvg: result.expectedRange.avg,
      expectedMin: result.expectedRange.min,
      expectedMax: result.expectedRange.max,
      rating: result.rating,
      statusLabel: result.statusLabel,
      costPerKm: result.costPerKm,
      totalCost: result.totalCost,
      estimatedRangeKm: result.estimatedRangeKm,
      referenceSource: motorcycle.referenceSource,
      createdAt: new Date().toISOString(),
    };

    const next = [record, ...current];
    writeAll(next);
    return record;
  },

  list(limit = 25) {
    const all = readAll();
    const items = all.slice(0, limit);
    const totalChecks = all.length;
    const totalDistanceKm = Number(all.reduce((acc, item) => acc + (Number(item.distanceKm) || 0), 0).toFixed(1));
    const totalLiters = Number(all.reduce((acc, item) => acc + (Number(item.liters) || 0), 0).toFixed(2));
    const avgKmL =
      totalChecks > 0
        ? Number((all.reduce((acc, item) => acc + (Number(item.actualKmL) || 0), 0) / totalChecks).toFixed(2))
        : 0;

    return {
      items,
      stats: {
        totalChecks,
        avgKmL,
        totalDistanceKm,
        totalLiters,
      },
    };
  },

  remove(id) {
    const all = readAll();
    const next = all.filter((item) => Number(item.id) !== Number(id));
    writeAll(next);
    return next.length !== all.length;
  },
};
