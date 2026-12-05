import { useEffect, useMemo, useState } from 'react';
import { Bike, Database, Gauge, Loader2, Search, Sparkles } from 'lucide-react';
import { apiClient } from '../api/client';

export function MotoSelector({ selectedMoto, motoSpecInfo, loadingSpec, onSelectMoto }) {
  const [mode, setMode] = useState('fipe'); // 'fipe' | 'manual'
  const [featured, setFeatured] = useState([]);
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [years, setYears] = useState([]);

  const [brandId, setBrandId] = useState('');
  const [modelId, setModelId] = useState('');
  const [yearId, setYearId] = useState('');
  const [modelFilter, setModelFilter] = useState('');

  const [manualBrand, setManualBrand] = useState('HONDA');
  const [manualModel, setManualModel] = useState('');
  const [manualYear, setManualYear] = useState('2025');

  const [loadingBrands, setLoadingBrands] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [loadingYears, setLoadingYears] = useState(false);
  const [fipeSource, setFipeSource] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .getFeaturedMotorcycles()
      .then((res) => setFeatured(res.items || []))
      .catch(() => {});

    setLoadingBrands(true);
    apiClient
      .getBrands()
      .then((res) => {
        setBrands(res.brands || []);
        setFipeSource(res.source);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingBrands(false));
  }, []);

  const filteredModels = useMemo(() => {
    const q = modelFilter.trim().toLowerCase();
    if (!q) return models;
    return models.filter((m) => m.name.toLowerCase().includes(q));
  }, [models, modelFilter]);

  async function handleBrandChange(nextBrandId) {
    setBrandId(nextBrandId);
    setModelId('');
    setYearId('');
    setModels([]);
    setYears([]);
    setModelFilter('');
    setError('');

    if (!nextBrandId) return;
    setLoadingModels(true);
    try {
      const res = await apiClient.getModels(nextBrandId);
      setModels(res.models || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingModels(false);
    }
  }

  async function handleModelChange(nextModelId) {
    setModelId(nextModelId);
    setYearId('');
    setYears([]);
    setError('');

    const brandObj = brands.find((b) => String(b.code) === String(brandId));
    const modelObj = models.find((m) => String(m.code) === String(nextModelId));

    if (!nextModelId || !brandObj || !modelObj) return;

    // Atualiza seleção imediatamente mesmo antes de escolher o ano
    onSelectMoto({
      brandId,
      modelId: nextModelId,
      yearId: '',
      brandName: brandObj.name,
      modelName: modelObj.name,
      yearLabel: '',
    });

    setLoadingYears(true);
    try {
      const res = await apiClient.getYears(brandId, nextModelId);
      setYears(res.years || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingYears(false);
    }
  }

  function handleYearChange(nextYearId) {
    setYearId(nextYearId);
    const brandObj = brands.find((b) => String(b.code) === String(brandId));
    const modelObj = models.find((m) => String(m.code) === String(modelId));
    const yearObj = years.find((y) => String(y.code) === String(nextYearId));

    if (!brandObj || !modelObj || !yearObj) return;

    onSelectMoto({
      brandId,
      modelId,
      yearId: nextYearId,
      brandName: brandObj.name,
      modelName: modelObj.name,
      yearLabel: yearObj.displayName || yearObj.name,
    });
  }

  function handleFeaturedPick(item) {
    setMode('manual');
    setManualBrand(item.brandName);
    setManualModel(item.modelName);
    setManualYear(item.yearLabel || '2025');
    onSelectMoto({
      brandId: '',
      modelId: '',
      yearId: '',
      brandName: item.brandName,
      modelName: item.modelName,
      yearLabel: item.yearLabel || '2025',
    });
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    if (!manualModel.trim()) return;
    onSelectMoto({
      brandId: '',
      modelId: '',
      yearId: '',
      brandName: manualBrand.trim() || 'MOTO',
      modelName: manualModel.trim(),
      yearLabel: manualYear.trim() || '2025',
    });
  }

  const spec = motoSpecInfo?.spec;
  const fipeMoto = motoSpecInfo?.motorcycle;
  const expectedRange = motoSpecInfo?.expectedRange;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">1. Selecione sua Moto</h2>
            <p className="text-xs text-slate-400">
              Catálogo oficial de motos via Tabela FIPE ou digitação rápida
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setMode('fipe')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              mode === 'fipe' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Catálogo FIPE
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              mode === 'manual' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Busca / Manual
          </button>
        </div>
      </div>

      {/* Atalhos de motos populares */}
      {featured.length > 0 && (
        <div className="mb-5">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Motos populares (1 clique)
          </p>
          <div className="flex flex-wrap gap-2">
            {featured.map((item) => {
              const isSelected =
                selectedMoto?.modelName === item.modelName && selectedMoto?.brandName === item.brandName;
              return (
                <button
                  key={`${item.brandName}-${item.modelName}`}
                  type="button"
                  onClick={() => handleFeaturedPick(item)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-medium'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {item.brandName} {item.modelName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'fipe' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Marca (Motos)</label>
              <select
                value={brandId}
                onChange={(e) => handleBrandChange(e.target.value)}
                disabled={loadingBrands}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 disabled:opacity-60"
              >
                <option value="">{loadingBrands ? 'Carregando marcas...' : 'Escolha a marca'}</option>
                {brands.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Modelo</label>
              <select
                value={modelId}
                onChange={(e) => handleModelChange(e.target.value)}
                disabled={!brandId || loadingModels}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 disabled:opacity-50"
              >
                <option value="">
                  {loadingModels
                    ? 'Carregando modelos...'
                    : !brandId
                      ? 'Selecione a marca'
                      : `Escolha (${filteredModels.length} modelos)`}
                </option>
                {filteredModels.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Ano (Opcional)</label>
              <select
                value={yearId}
                onChange={(e) => handleYearChange(e.target.value)}
                disabled={!modelId || loadingYears}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 disabled:opacity-50"
              >
                <option value="">
                  {loadingYears ? 'Carregando anos...' : !modelId ? 'Selecione o modelo' : 'Escolha o ano'}
                </option>
                {years.map((y) => (
                  <option key={y.code} value={y.code}>
                    {y.displayName || y.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {models.length > 10 && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
                placeholder="Filtrar modelos da marca (ex: Titan, Fazer, MT-03, Bros)..."
                className="w-full rounded-xl bg-slate-950/70 border border-slate-800 pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {fipeSource && (
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              Fonte FIPE:{' '}
              {fipeSource === 'fipe_live'
                ? 'Tempo real (FIPE API v2)'
                : fipeSource === 'fipe_cache'
                  ? 'Cache SQLite (FIPE API v2)'
                  : 'Catálogo offline local'}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-300 mb-1">Marca</label>
            <input
              type="text"
              value={manualBrand}
              onChange={(e) => setManualBrand(e.target.value)}
              placeholder="Ex: Honda, Yamaha"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-300 mb-1">Modelo da Moto</label>
            <input
              type="text"
              value={manualModel}
              onChange={(e) => setManualModel(e.target.value)}
              placeholder="Ex: CG 160 Titan, MT-07, Dominar 400"
              required
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-300 mb-1">Ano</label>
            <input
              type="text"
              value={manualYear}
              onChange={(e) => setManualYear(e.target.value)}
              placeholder="2025"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-medium py-2.5 px-3 transition cursor-pointer"
            >
              Buscar
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="mt-3 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Ficha técnica e referência de consumo da moto selecionada */}
      {(loadingSpec || spec) && (
        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          {loadingSpec ? (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              Buscando média de referência para esta moto...
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {fipeMoto?.brandName} {fipeMoto?.modelName}
                    </span>
                    {fipeMoto?.yearLabel && (
                      <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                        {fipeMoto.yearLabel}
                      </span>
                    )}
                    <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      {spec.cc}cc • {spec.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{spec.referenceLabel}</p>
                </div>

                {fipeMoto?.fipePrice && (
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">Tabela FIPE</span>
                    <span className="text-sm font-semibold text-emerald-400">{fipeMoto.fipePrice}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80 text-xs">
                <div className="rounded-lg bg-slate-900/90 p-2.5">
                  <span className="text-slate-400 block">Média esperada</span>
                  <span className="text-sm font-bold text-amber-400 flex items-center gap-1 mt-0.5">
                    <Gauge className="w-4 h-4" />
                    {expectedRange?.avg} km/L
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2.5">
                  <span className="text-slate-400 block">Faixa normal</span>
                  <span className="text-sm font-semibold text-slate-200 mt-0.5 block">
                    {expectedRange?.min} – {expectedRange?.max} km/L
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2.5">
                  <span className="text-slate-400 block">Tanque estimado</span>
                  <span className="text-sm font-semibold text-slate-200 mt-0.5 block">{spec.tankLiters} L</span>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2.5">
                  <span className="text-slate-400 block">Combustível</span>
                  <span className="text-sm font-semibold text-slate-200 mt-0.5 block">
                    {spec.isFlex ? 'Flex (Gasolina/Etanol)' : 'Gasolina'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
