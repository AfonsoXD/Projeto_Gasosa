import { useState } from 'react';
import { Calculator, Loader2, Route } from 'lucide-react';

export function FuelCalculatorForm({
  selectedMoto,
  motoSpecInfo,
  fuelType,
  roadType,
  onFuelTypeChange,
  onRoadTypeChange,
  onSubmit,
  submitting,
}) {
  const [distanceMode, setDistanceMode] = useState('direct'); // 'direct' | 'odometer'
  const [distanceKm, setDistanceKm] = useState('');
  const [odoStart, setOdoStart] = useState('');
  const [odoEnd, setOdoEnd] = useState('');
  const [liters, setLiters] = useState('');
  const [fuelPrice, setFuelPrice] = useState('');
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [formError, setFormError] = useState('');

  const isFlex = motoSpecInfo?.spec?.isFlex ?? true;

  const computedDistance =
    distanceMode === 'direct'
      ? Number(distanceKm)
      : Number(odoEnd) - Number(odoStart);

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (!selectedMoto?.modelName) {
      setFormError('Selecione ou informe o modelo da moto primeiro.');
      return;
    }

    if (!Number.isFinite(computedDistance) || computedDistance <= 0) {
      setFormError(
        distanceMode === 'direct'
          ? 'Informe uma distância em KM maior que zero.'
          : 'O odômetro final deve ser maior que o odômetro inicial.'
      );
      return;
    }

    const parsedLiters = Number(liters);
    if (!Number.isFinite(parsedLiters) || parsedLiters <= 0) {
      setFormError('Informe a quantidade de litros abastecidos.');
      return;
    }

    onSubmit({
      distanceKm: Number(computedDistance.toFixed(2)),
      liters: parsedLiters,
      fuelPrice: fuelPrice ? Number(fuelPrice) : null,
      fuelType: !isFlex && fuelType === 'ethanol' ? 'gasoline' : fuelType,
      roadType,
      saveToHistory,
    });
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">2. Dados do Abastecimento</h2>
            <p className="text-xs text-slate-400">
              Informe quanto rodou e quantos litros abasteceu para calcular o km/L
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setDistanceMode('direct')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              distanceMode === 'direct' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            KM Rodados
          </button>
          <button
            type="button"
            onClick={() => setDistanceMode('odometer')}
            className={`px-3 py-1.5 rounded-md font-medium transition ${
              distanceMode === 'odometer' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Odômetro
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {distanceMode === 'direct' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Total rodado (km) *</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                placeholder="Ex: 310"
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Litros abastecidos *</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.1"
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                placeholder="Ex: 8.5"
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Preço/L (R$ opcional)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(e.target.value)}
                placeholder="Ex: 6.19"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Odômetro inicial *</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={odoStart}
                onChange={(e) => setOdoStart(e.target.value)}
                placeholder="Ex: 14200"
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Odômetro final *</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={odoEnd}
                onChange={(e) => setOdoEnd(e.target.value)}
                placeholder="Ex: 14510"
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Litros abastecidos *</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.1"
                value={liters}
                onChange={(e) => setLiters(e.target.value)}
                placeholder="Ex: 8.5"
                required
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Preço/L (R$)</label>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(e.target.value)}
                placeholder="Ex: 6.19"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-base sm:text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        )}

        {distanceMode === 'odometer' && odoStart && odoEnd && (
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Route className="w-3.5 h-3.5 text-amber-400" />
            Distância calculada:{' '}
            <strong className="text-white">
              {computedDistance > 0 ? `${computedDistance.toFixed(1)} km` : 'inválida'}
            </strong>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Combustível utilizado</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onFuelTypeChange('gasoline')}
                className={`py-2 px-3 rounded-xl text-xs font-medium border transition cursor-pointer ${
                  fuelType === 'gasoline'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Gasolina
              </button>
              <button
                type="button"
                disabled={!isFlex}
                onClick={() => onFuelTypeChange('ethanol')}
                className={`py-2 px-3 rounded-xl text-xs font-medium border transition ${
                  !isFlex
                    ? 'bg-slate-950/40 border-slate-800/60 text-slate-600 cursor-not-allowed'
                    : fuelType === 'ethanol'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 cursor-pointer'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white cursor-pointer'
                }`}
              >
                Etanol {!isFlex ? '(Só Gasolina)' : ''}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Tipo de trajeto</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'mixed', label: 'Misto' },
                { id: 'city', label: 'Cidade' },
                { id: 'highway', label: 'Estrada' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onRoadTypeChange(opt.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
                    roadType === opt.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {formError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {formError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={saveToHistory}
              onChange={(e) => setSaveToHistory(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
            />
            Salvar medição no histórico
          </label>

          <button
            type="submit"
            disabled={submitting || !selectedMoto?.modelName}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-semibold text-sm px-5 py-2.5 shadow-lg shadow-amber-500/20 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Calculando...
              </>
            ) : (
              'Calcular Média da Moto'
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
