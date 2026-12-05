import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  evaluateMotorcycleFuel,
  formatFipeYearLabel,
  getExpectedRangeForConditions,
  resolveMotorcycleSpec,
} from '../engine/consumptionEngine';
import { localHistoryStore } from '../engine/localStorageHistory';
import { FEATURED_MOTORCYCLES, MOTORCYCLE_SPECS } from '../engine/motorcycleSpecs';

const FIPE_BASE_URL = 'https://fipe.parallelum.com.br/api/v2';
const FIPE_CACHE_PREFIX = 'gasosa_fipe_cache_v1:';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const API_BASE = import.meta.env.VITE_API_URL || '/api';

let cachedServerOnline = null;

async function isServerAvailable() {
  if (Capacitor.isNativePlatform() && !import.meta.env.VITE_API_URL) {
    return false;
  }
  if (cachedServerOnline !== null) return cachedServerOnline;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timer);
    cachedServerOnline = res.ok;
  } catch {
    cachedServerOnline = false;
  }
  return cachedServerOnline;
}

async function requestBackend(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Erro HTTP ${response.status}`);
  }
  return data;
}

async function fipeGetWithCache(cacheKey, url, fallbackFn) {
  const fullKey = `${FIPE_CACHE_PREFIX}${cacheKey}`;
  const now = Date.now();

  try {
    const raw = localStorage.getItem(fullKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt > now && parsed.data) {
        return { data: parsed.data, source: 'fipe_cache' };
      }
    }
  } catch {
    // ignora cache corrompido
  }

  try {
    let data;
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({
        url,
        headers: { Accept: 'application/json' },
        connectTimeout: 7000,
        readTimeout: 7000,
      });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(`FIPE HTTP ${res.status}`);
      }
      data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    } else {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`FIPE HTTP ${res.status}`);
      data = await res.json();
    }

    try {
      localStorage.setItem(fullKey, JSON.stringify({ data, expiresAt: now + CACHE_TTL_MS }));
    } catch {
      // ignora quota de storage
    }

    return { data, source: 'fipe_live' };
  } catch {
    if (fallbackFn) {
      return { data: fallbackFn(), source: 'local_fallback' };
    }
    return { data: null, source: 'local_fallback' };
  }
}

export const apiClient = {
  async getHealth() {
    const serverUp = await isServerAvailable();
    if (serverUp) {
      const res = await requestBackend('/health');
      return { ...res, mode: 'server' };
    }
    return {
      status: 'ok',
      mode: Capacitor.isNativePlatform() ? 'android_standalone' : 'web_standalone',
    };
  },

  async getFeaturedMotorcycles() {
    if (await isServerAvailable()) {
      return requestBackend('/motorcycles/featured');
    }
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
    return { items };
  },

  async getBrands() {
    if (await isServerAvailable()) {
      return requestBackend('/motorcycles/brands');
    }
    const result = await fipeGetWithCache(
      'motorcycles:brands',
      `${FIPE_BASE_URL}/motorcycles/brands`,
      () => {
        const uniqueBrands = [...new Set(MOTORCYCLE_SPECS.map((m) => m.brand))];
        return uniqueBrands.map((name, idx) => ({ code: `local-${idx + 1}`, name }));
      }
    );
    return { source: result.source, brands: result.data || [] };
  },

  async getModels(brandId) {
    if (await isServerAvailable()) {
      return requestBackend(`/motorcycles/brands/${encodeURIComponent(brandId)}/models`);
    }
    const result = await fipeGetWithCache(
      `motorcycles:brands:${brandId}:models`,
      `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models`,
      () => {
        const uniqueBrands = [...new Set(MOTORCYCLE_SPECS.map((m) => m.brand))];
        const idx = String(brandId).startsWith('local-') ? Number(String(brandId).replace('local-', '')) - 1 : -1;
        const brandName = uniqueBrands[idx];
        const filtered = brandName ? MOTORCYCLE_SPECS.filter((m) => m.brand === brandName) : MOTORCYCLE_SPECS;
        return filtered.map((m) => ({ code: m.id, name: m.displayModel }));
      }
    );
    return { source: result.source, models: result.data || [] };
  },

  async getYears(brandId, modelId) {
    if (await isServerAvailable()) {
      return requestBackend(
        `/motorcycles/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years`
      );
    }
    const result = await fipeGetWithCache(
      `motorcycles:brands:${brandId}:models:${modelId}:years`,
      `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years`,
      () => [
        { code: '2026-5', name: '2026' },
        { code: '2025-5', name: '2025' },
        { code: '2024-5', name: '2024' },
      ]
    );
    return {
      source: result.source,
      years: (result.data || []).map((y) => ({
        ...y,
        displayName: formatFipeYearLabel(y.name),
      })),
    };
  },

  async getMotoSpecs(params) {
    if (await isServerAvailable()) {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          query.set(key, String(value));
        }
      });
      return requestBackend(`/motorcycles/specs?${query.toString()}`);
    }

    const { brandId, modelId, yearId, brandName = '', modelName = '', fuelType = 'gasoline', roadType = 'mixed' } =
      params;

    let resolvedBrand = String(brandName || '');
    let resolvedModel = String(modelName || '');
    let fipeDetail = null;
    let fipeSource = null;

    if (brandId && modelId && yearId && !String(brandId).startsWith('local-')) {
      const detail = await fipeGetWithCache(
        `motorcycles:brands:${brandId}:models:${modelId}:years:${yearId}`,
        `${FIPE_BASE_URL}/motorcycles/brands/${encodeURIComponent(brandId)}/models/${encodeURIComponent(modelId)}/years/${encodeURIComponent(yearId)}`,
        () => null
      );
      if (detail?.data) {
        fipeDetail = detail.data;
        fipeSource = detail.source;
        resolvedBrand = fipeDetail.brand || resolvedBrand;
        resolvedModel = fipeDetail.model || resolvedModel;
      }
    }

    const spec = resolveMotorcycleSpec({
      brandName: resolvedBrand,
      modelName: resolvedModel,
      fipeFuel: fipeDetail?.fuel || '',
    });

    const expectedRange = getExpectedRangeForConditions(spec, String(fuelType), String(roadType));

    return {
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
    };
  },

  async evaluateFuel(payload) {
    if (await isServerAvailable()) {
      return requestBackend('/fuel/evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    const evaluation = evaluateMotorcycleFuel(payload);
    let savedRecord = null;
    if (payload.saveToHistory !== false) {
      savedRecord = localHistoryStore.saveEvaluation(evaluation);
    }
    return { ...evaluation, savedRecord };
  },

  async getHistory(limit = 25) {
    if (await isServerAvailable()) {
      return requestBackend(`/history?limit=${limit}`);
    }
    return localHistoryStore.list(limit);
  },

  async deleteHistoryItem(id) {
    if (await isServerAvailable()) {
      return requestBackend(`/history/${id}`, { method: 'DELETE' });
    }
    return { ok: localHistoryStore.remove(id) };
  },
};
