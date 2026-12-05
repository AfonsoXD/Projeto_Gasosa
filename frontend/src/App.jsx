import { useCallback, useEffect, useRef, useState } from 'react';
import { Calculator, History } from 'lucide-react';
import { apiClient } from './api/client';
import { FuelCalculatorForm } from './components/FuelCalculatorForm';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { MotoSelector } from './components/MotoSelector';
import { ResultGaugeCard } from './components/ResultGaugeCard';

export function App() {
  const [apiMode, setApiMode] = useState(null);
  const [mobileTab, setMobileTab] = useState('calc'); // 'calc' | 'history'
  const [selectedMoto, setSelectedMoto] = useState(null);
  const [motoSpecInfo, setMotoSpecInfo] = useState(null);
  const [loadingSpec, setLoadingSpec] = useState(false);

  const [fuelType, setFuelType] = useState('gasoline');
  const [roadType, setRoadType] = useState('mixed');

  const [evaluation, setEvaluation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [historyItems, setHistoryItems] = useState([]);
  const [historyStats, setHistoryStats] = useState(null);

  const resultRef = useRef(null);

  const loadHistory = useCallback(() => {
    apiClient
      .getHistory(25)
      .then((res) => {
        setHistoryItems(res.items || []);
        setHistoryStats(res.stats || null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    apiClient
      .getHealth()
      .then((res) => setApiMode(res.mode || 'web_standalone'))
      .catch(() => setApiMode('web_standalone'));

    loadHistory();
  }, [loadHistory]);

  const fetchMotoSpec = useCallback(async (moto, nextFuel, nextRoad) => {
    if (!moto?.modelName) return;
    setLoadingSpec(true);
    try {
      const data = await apiClient.getMotoSpecs({
        brandId: moto.brandId,
        modelId: moto.modelId,
        yearId: moto.yearId,
        brandName: moto.brandName,
        modelName: moto.modelName,
        fuelType: nextFuel,
        roadType: nextRoad,
      });
      setMotoSpecInfo(data);
      if (!data.spec?.isFlex && nextFuel === 'ethanol') {
        setFuelType('gasoline');
      }
    } catch {
      setMotoSpecInfo(null);
    } finally {
      setLoadingSpec(false);
    }
  }, []);

  function handleSelectMoto(moto) {
    setSelectedMoto(moto);
    setEvaluation(null);
    setSubmitError('');
    setMobileTab('calc');
    fetchMotoSpec(moto, fuelType, roadType);
  }

  function handleFuelTypeChange(nextFuel) {
    setFuelType(nextFuel);
    if (selectedMoto) {
      fetchMotoSpec(selectedMoto, nextFuel, roadType);
    }
  }

  function handleRoadTypeChange(nextRoad) {
    setRoadType(nextRoad);
    if (selectedMoto) {
      fetchMotoSpec(selectedMoto, fuelType, nextRoad);
    }
  }

  async function handleCalculate(formValues) {
    if (!selectedMoto) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const result = await apiClient.evaluateFuel({
        brandName: motoSpecInfo?.motorcycle?.brandName || selectedMoto.brandName,
        modelName: motoSpecInfo?.motorcycle?.modelName || selectedMoto.modelName,
        yearLabel: motoSpecInfo?.motorcycle?.yearLabel || selectedMoto.yearLabel,
        fipeFuel: motoSpecInfo?.motorcycle?.fipeFuel || '',
        ...formValues,
      });
      setEvaluation(result);
      if (formValues.saveToHistory) {
        loadHistory();
      }
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteHistory(id) {
    try {
      await apiClient.deleteHistoryItem(id);
      loadHistory();
    } catch {
      // ignora erro transitório
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Header apiMode={apiMode} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna principal (seleção + calculadora) */}
          <div className={`lg:col-span-7 space-y-6 ${mobileTab === 'history' ? 'hidden lg:block' : 'block'}`}>
            <MotoSelector
              selectedMoto={selectedMoto}
              motoSpecInfo={motoSpecInfo}
              loadingSpec={loadingSpec}
              onSelectMoto={handleSelectMoto}
            />

            <FuelCalculatorForm
              selectedMoto={selectedMoto}
              motoSpecInfo={motoSpecInfo}
              fuelType={fuelType}
              roadType={roadType}
              onFuelTypeChange={handleFuelTypeChange}
              onRoadTypeChange={handleRoadTypeChange}
              onSubmit={handleCalculate}
              submitting={submitting}
            />

            {submitError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300">
                {submitError}
              </div>
            )}
          </div>

          {/* Coluna lateral (resultado + histórico) */}
          <div className="lg:col-span-5 space-y-6">
            <div ref={resultRef} className={mobileTab === 'history' ? 'hidden lg:block' : 'block'}>
              <ResultGaugeCard evaluation={evaluation} />
            </div>

            <div className={mobileTab === 'calc' ? 'hidden lg:block' : 'block'}>
              <HistoryPanel
                items={historyItems}
                stats={historyStats}
                apiMode={apiMode}
                onDelete={handleDeleteHistory}
                onReloadMoto={handleSelectMoto}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Navegação inferior estilo app nativo no celular */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md">
        <div className="grid grid-cols-2 max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setMobileTab('calc')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
              mobileTab === 'calc' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <Calculator className="w-5 h-5" />
            <span>Calcular</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('history')}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition relative ${
              mobileTab === 'history' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <div className="relative">
              <History className="w-5 h-5" />
              {historyItems.length > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {historyItems.length}
                </span>
              )}
            </div>
            <span>Histórico</span>
          </button>
        </div>
      </nav>

      <footer className="hidden lg:block border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        Gasosa • Projeto Full-Stack para portfólio (React + Vite + Capacitor Android + Node.js + SQLite + FIPE API v2)
      </footer>
    </div>
  );
}

export default App;
