import { MOTORCYCLE_SPECS } from '../data/motorcycleSpecs.js';

const FIPE_BASE_URL = 'https://fipe.parallelum.com.br/api/v2';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

/**
 * Normaliza o rótulo de ano da FIPE (ex.: "32000" -> "Zero KM").
 */
export function formatFipeYearLabel(yearName) {
  if (!yearName) return '';
  const trimmed = String(yearName).trim();
  if (trimmed === '32000' || trimmed.startsWith('32000')) {
    return 'Zero KM';
  }
  return trimmed;
}

/**
 * Serviço para consulta à Tabela FIPE v2 exclusivamente para motocicletas,
 * com cache persistente em SQLite e fallback offline.
 */
export function createFipeService(db, fetchImpl = fetch) {
  const getCached = db.prepare('SELECT payload, expires_at FROM fipe_cache WHERE cache_key = ?');
  const setCached = db.prepare(`
    INSERT INTO fipe_cache (cache_key, payload, expires_at)
    VALUES (?, ?, ?)
    ON CONFLICT(cache_key) DO UPDATE SET
      payload = excluded.payload,
      expires_at = excluded.expires_at
  `);

  async function fetchWithCache(cacheKey, url, fallbackFn) {
    const now = Date.now();
    const cached = getCached.get(cacheKey);
    if (cached && cached.expires_at > now) {
      return { data: JSON.parse(cached.payload), source: 'fipe_cache' };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`FIPE HTTP ${response.status}`);
      }

      const data = await response.json();
      setCached.run(cacheKey, JSON.stringify(data), now + CACHE_TTL_MS);
      return { data, source: 'fipe_live' };
    } catch (error) {
      if (cached) {
        return { data: JSON.parse(cached.payload), source: 'fipe_stale_cache' };
      }
      if (fallbackFn) {
        return { data: fallbackFn(), source: 'local_fallback', warning: error.message };
      }
      throw error;
    }
  }

  return {
    async getBrands() {
      const result = await fetchWithCache(
        'motorcycles:brands',
        `${FIPE_BASE_URL}/motorcycles/brands`,
        () => {
          const uniqueBrands = [...new Set(MOTORCYCLE_SPECS.map((m) => m.brand))];
          return uniqueBrands.map((name, idx) => ({ code: `local-${idx + 1}`, name }));
        }
      );
      return result;
    },

    async getModels(brandId) {
      const result = await fetchWithCache(
        `motorcycles:brands:${brandId}:models`,
        `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models`,
        () => {
          const uniqueBrands = [...new Set(MOTORCYCLE_SPECS.map((m) => m.brand))];
          const idx = brandId.startsWith('local-') ? Number(brandId.replace('local-', '')) - 1 : -1;
          const brandName = uniqueBrands[idx];
          const filtered = brandName
            ? MOTORCYCLE_SPECS.filter((m) => m.brand === brandName)
            : MOTORCYCLE_SPECS;
          return filtered.map((m) => ({ code: m.id, name: m.displayModel }));
        }
      );
      return result;
    },

    async getYears(brandId, modelId) {
      const result = await fetchWithCache(
        `motorcycles:brands:${brandId}:models:${modelId}:years`,
        `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years`,
        () => [
          { code: '2026-5', name: '2026' },
          { code: '2025-5', name: '2025' },
          { code: '2024-5', name: '2024' },
        ]
      );
      return {
        ...result,
        data: result.data.map((y) => ({
          ...y,
          displayName: formatFipeYearLabel(y.name),
        })),
      };
    },

    async getYearDetail(brandId, modelId, yearId) {
      const result = await fetchWithCache(
        `motorcycles:brands:${brandId}:models:${modelId}:years:${yearId}`,
        `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years/${encodeURIComponent(yearId)}`,
        () => null
      );
      return result;
    },
  };
}
