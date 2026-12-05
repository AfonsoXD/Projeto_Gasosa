import { AlertTriangle, CheckCircle2, Coins, Compass, Gauge, TrendingDown, TrendingUp } from 'lucide-react';

const RATING_STYLES = {
  excellent: {
    badge: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
    ring: 'border-emerald-500/40',
    bar: 'bg-emerald-400',
    icon: TrendingUp,
  },
  good: {
    badge: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
    ring: 'border-sky-500/40',
    bar: 'bg-sky-400',
    icon: CheckCircle2,
  },
  below_average: {
    badge: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
    ring: 'border-amber-500/40',
    bar: 'bg-amber-400',
    icon: AlertTriangle,
  },
  poor: {
    badge: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
    ring: 'border-rose-500/40',
    bar: 'bg-rose-400',
    icon: TrendingDown,
  },
};

export function ResultGaugeCard({ evaluation }) {
  if (!evaluation) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/35 p-6 flex flex-col items-center justify-center text-center min-h-[280px]">
        <div className="h-12 w-12 rounded-2xl bg-slate-800/80 flex items-center justify-center text-slate-400 mb-3">
          <Gauge className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200">Diagnóstico do Consumo</h3>
        <p className="text-xs text-slate-400 max-w-xs mt-1.5 leading-relaxed">
          Escolha sua moto, informe a quilometragem e os litros abastecidos para descobrir se a média está boa ou ruim para o modelo.
        </p>
      </section>
    );
  }

  const { motorcycle, input, result } = evaluation;
  const style = RATING_STYLES[result.rating] || RATING_STYLES.good;
  const StatusIcon = style.icon;

  // Posição relativa na régua (0% a 100%) considerando de 60% do min até 120% do max
  const scaleMin = Math.max(1, result.expectedRange.min * 0.6);
  const scaleMax = result.expectedRange.max * 1.2;
  const clamp = (val) => Math.max(0, Math.min(100, ((val - scaleMin) / (scaleMax - scaleMin)) * 100));

  const actualPos = clamp(result.actualKmL);
  const minZonePos = clamp(result.expectedRange.min);
  const maxZonePos = clamp(result.expectedRange.max);
  const avgPos = clamp(result.expectedRange.avg);

  const diffSign = result.diffPercent > 0 ? '+' : '';

  return (
    <section className={`rounded-2xl border ${style.ring} bg-slate-900/85 p-5 sm:p-6 shadow-2xl space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Resultado para {motorcycle.brandName} {motorcycle.modelName}
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-4xl font-extrabold tracking-tight text-white">
              {result.actualKmL.toFixed(2)}
            </span>
            <span className="text-lg font-semibold text-slate-400">km/L</span>
            <span
              className={`ml-1 text-xs font-semibold ${
                result.diffPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              ({diffSign}
              {result.diffPercent}% vs média)
            </span>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${style.badge}`}
        >
          <StatusIcon className="w-4 h-4" />
          {result.statusLabel}
        </span>
      </div>

      <p className="text-sm text-slate-300">{result.summary}</p>

      {input.fuelAdjustedWarning && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200">
          {input.fuelAdjustedWarning}
        </div>
      )}

      {/* Régua visual comparativa */}
      <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-2.5">
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>Abaixo do ideal</span>
          <span>
            Faixa esperada do modelo ({result.expectedRange.min} – {result.expectedRange.max} km/L)
          </span>
          <span>Acima</span>
        </div>

        <div className="relative h-3 rounded-full bg-slate-800 overflow-visible">
          {/* Zona ideal destacada */}
          <div
            className="absolute top-0 bottom-0 rounded-full bg-emerald-500/25 border border-emerald-500/40"
            style={{
              left: `${minZonePos}%`,
              width: `${Math.max(4, maxZonePos - minZonePos)}%`,
            }}
          />

          {/* Linha média esperada */}
          <div
            className="absolute -top-1 -bottom-1 w-0.5 bg-slate-300/70"
            style={{ left: `${avgPos}%` }}
            title={`Média esperada: ${result.expectedRange.avg} km/L`}
          />

          {/* Marcador do resultado do usuário */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-5 w-5 rounded-full ${style.bar} ring-4 ring-slate-950 shadow-lg`}
            style={{ left: `${actualPos}%` }}
            title={`Seu consumo: ${result.actualKmL} km/L`}
          />
        </div>

        <div className="flex justify-between text-[11px] text-slate-400 pt-1">
          <span>Média da moto: <strong className="text-slate-200">{result.expectedRange.avg} km/L</strong></span>
          <span>Total analisado: <strong className="text-slate-200">{input.distanceKm} km</strong></span>
        </div>
      </div>

      {/* Métricas secundárias */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            Autonomia do tanque
          </span>
          <span className="text-base font-bold text-white mt-1 block">
            ~{result.estimatedRangeKm} km
          </span>
          <span className="text-[11px] text-slate-500">Tanque de {motorcycle.tankLiters} L</span>
        </div>

        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-emerald-400" />
            Custo por km
          </span>
          <span className="text-base font-bold text-white mt-1 block">
            {result.costPerKm !== null ? `R$ ${result.costPerKm.toFixed(2)}/km` : '—'}
          </span>
          <span className="text-[11px] text-slate-500">
            {result.totalCost !== null ? `Total: R$ ${result.totalCost.toFixed(2)}` : 'Informe o preço/L'}
          </span>
        </div>

        <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 col-span-2 sm:col-span-1">
          <span className="text-[11px] text-slate-400 block">Referência usada</span>
          <span className="text-xs font-semibold text-slate-200 mt-1 block leading-snug">
            {motorcycle.referenceSource === 'model_database'
              ? 'Ficha técnica do modelo'
              : `Estimativa ${motorcycle.cc}cc`}
          </span>
          <span className="text-[11px] text-slate-500">
            {input.fuelType === 'ethanol' ? 'Etanol' : 'Gasolina'} •{' '}
            {input.roadType === 'city' ? 'Cidade' : input.roadType === 'highway' ? 'Estrada' : 'Misto'}
          </span>
        </div>
      </div>

      {/* Dicas práticas para motociclistas */}
      {result.tips?.length > 0 && (
        <div className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
            Dicas para sua moto
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {result.tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-400 mt-0.5">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
