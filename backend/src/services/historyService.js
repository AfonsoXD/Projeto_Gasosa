/**
 * Serviço de persistência para histórico de medições de consumo de motos no SQLite.
 */
export function createHistoryService(db) {
  const insertStmt = db.prepare(`
    INSERT INTO fuel_checks (
      brand_name, model_name, year_label, cc, category,
      fuel_type, road_type, distance_km, liters, fuel_price,
      kml_actual, kml_expected_avg, kml_expected_min, kml_expected_max,
      rating, status_label, cost_per_km, total_cost, estimated_range_km,
      reference_source, created_at
    ) VALUES (
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?
    )
  `);

  const listStmt = db.prepare(`
    SELECT * FROM fuel_checks
    ORDER BY id DESC
    LIMIT ?
  `);

  const getByIdStmt = db.prepare('SELECT * FROM fuel_checks WHERE id = ?');
  const deleteStmt = db.prepare('DELETE FROM fuel_checks WHERE id = ?');
  const statsStmt = db.prepare(`
    SELECT
      COUNT(*) AS totalChecks,
      ROUND(AVG(kml_actual), 2) AS avgKmL,
      ROUND(SUM(distance_km), 1) AS totalDistanceKm,
      ROUND(SUM(liters), 2) AS totalLiters
    FROM fuel_checks
  `);

  function mapRow(row) {
    if (!row) return null;
    return {
      id: row.id,
      brandName: row.brand_name,
      modelName: row.model_name,
      yearLabel: row.year_label,
      cc: row.cc,
      category: row.category,
      fuelType: row.fuel_type,
      roadType: row.road_type,
      distanceKm: row.distance_km,
      liters: row.liters,
      fuelPrice: row.fuel_price,
      actualKmL: row.kml_actual,
      expectedAvg: row.kml_expected_avg,
      expectedMin: row.kml_expected_min,
      expectedMax: row.kml_expected_max,
      rating: row.rating,
      statusLabel: row.status_label,
      costPerKm: row.cost_per_km,
      totalCost: row.total_cost,
      estimatedRangeKm: row.estimated_range_km,
      referenceSource: row.reference_source,
      createdAt: row.created_at,
    };
  }

  return {
    saveEvaluation(evaluation) {
      const createdAt = new Date().toISOString();
      const { motorcycle, input, result } = evaluation;
      const info = insertStmt.run(
        motorcycle.brandName,
        motorcycle.modelName,
        motorcycle.yearLabel,
        motorcycle.cc,
        motorcycle.category,
        input.fuelType,
        input.roadType,
        input.distanceKm,
        input.liters,
        input.fuelPrice,
        result.actualKmL,
        result.expectedRange.avg,
        result.expectedRange.min,
        result.expectedRange.max,
        result.rating,
        result.statusLabel,
        result.costPerKm,
        result.totalCost,
        result.estimatedRangeKm,
        motorcycle.referenceSource,
        createdAt
      );
      return mapRow(getByIdStmt.get(Number(info.lastInsertRowid)));
    },

    list(limit = 30) {
      const safeLimit = Math.max(1, Math.min(100, Number(limit) || 30));
      return listStmt.all(safeLimit).map(mapRow);
    },

    remove(id) {
      const info = deleteStmt.run(Number(id));
      return info.changes > 0;
    },

    getStats() {
      const row = statsStmt.get();
      return {
        totalChecks: row?.totalChecks || 0,
        avgKmL: row?.avgKmL || 0,
        totalDistanceKm: row?.totalDistanceKm || 0,
        totalLiters: row?.totalLiters || 0,
      };
    },
  };
}
