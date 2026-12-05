import { History, Trash2 } from 'lucide-react';

const BADGE_MAP = {
  excellent: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  good: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  below_average: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  poor: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function HistoryPanel({ items, stats, apiMode, onDelete, onReloadMoto }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 shadow-xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Histórico de Medições</h2>
            <p className="text-xs text-slate-400">
              {apiMode === 'server' ? 'Persistido no banco SQLite do backend' : 'Salvo localmente neste aparelho'}
            </p>
          </div>
        </div>
      </div>

      {stats && stats.totalChecks > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center rounded-xl bg-slate-950/80 border border-slate-800 p-3">
          <div>
            <span className="text-[11px] text-slate-400 block">Medições</span>
            <span className="text-sm font-bold text-white">{stats.totalChecks}</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">Média geral</span>
            <span className="text-sm font-bold text-amber-400">{stats.avgKmL} km/L</span>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 block">KM totais</span>
            <span className="text-sm font-bold text-white">{stats.totalDistanceKm} km</span>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          Nenhuma medição salva ainda. Calcule a média de uma moto para começar!
        </p>
      ) : (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 flex items-start justify-between gap-3 hover:border-slate-700 transition"
            >
              <button
                type="button"
                onClick={() =>
                  onReloadMoto({
                    brandId: '',
                    modelId: '',
                    yearId: '',
                    brandName: item.brandName,
                    modelName: item.modelName,
                    yearLabel: item.yearLabel,
                  })
                }
                className="text-left flex-1 cursor-pointer"
                title="Clique para carregar esta moto novamente"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    {item.brandName} {item.modelName}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border ${
                      BADGE_MAP[item.rating] || BADGE_MAP.good
                    }`}
                  >
                    {item.statusLabel}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  <span>
                    <strong className="text-amber-300">{item.actualKmL} km/L</strong> (esp. {item.expectedAvg})
                  </span>
                  <span>
                    {item.distanceKm} km / {item.liters} L
                  </span>
                  {item.costPerKm !== null && <span>R$ {item.costPerKm.toFixed(2)}/km</span>}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                title="Remover registro"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
