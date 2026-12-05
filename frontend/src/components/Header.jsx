import { Bike, Fuel, Server, Smartphone } from 'lucide-react';

export function Header({ apiMode }) {
  const isServer = apiMode === 'server';
  const isAndroid = apiMode === 'android_standalone';

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950">
            <Fuel className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">Gasosa</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] sm:text-xs font-medium text-amber-300">
                <Bike className="w-3.5 h-3.5" />
                Exclusivo Motos
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Cálculo de km/L com referência por modelo (FIPE + Base Técnica)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border font-medium ${
              isServer
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : apiMode
                  ? 'bg-sky-500/10 border-sky-500/30 text-sky-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {isServer ? <Server className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
            {isServer
              ? 'API Node + SQLite online'
              : isAndroid
                ? 'App Android • Motor Local + FIPE'
                : apiMode
                  ? 'Motor Local + FIPE'
                  : 'Iniciando...'}
          </span>
        </div>
      </div>
    </header>
  );
}
