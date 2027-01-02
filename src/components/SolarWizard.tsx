import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  CheckCircle2,
  Home,
  Layers,
  MapPin,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  APPLIANCE_PRESETS,
  BRAZIL_STATES_HSP,
  PHASE_LABELS,
  ROOF_TYPE_LABELS,
  type StateIrradiation,
} from '../data/mockCatalog';
import { getIrradiationData } from '../services/solarService';
import { trackEvent } from '../utils/analytics';
import type {
  ApplianceLoad,
  BatteryType,
  DetailLevel,
  GridPhase,
  RoofType,
  SystemType,
} from '../utils/solarCalculator';

export interface WizardFormData {
  projectTitle: string;
  systemType: SystemType;
  state: string;
  city: string;
  hsp: number;
  // On-Grid
  monthlyKwh: number;
  phase: GridPhase;
  voltage: 127 | 220;
  panelPowerWatts: number;
  // Off-Grid
  loads: ApplianceLoad[];
  autonomyDays: 1 | 2 | 3;
  batteryVoltage: 12 | 24 | 48;
  batteryType: BatteryType;
  // Estrutura e Perfil
  roofType: RoofType;
  hasShading: boolean;
  detailLevel: DetailLevel;
  clientNotes?: string;
}

interface SolarWizardProps {
  initialData: WizardFormData;
  onComplete: (data: WizardFormData) => void;
}

const STEPS = [
  { id: 1, label: 'Tipo e Localização' },
  { id: 2, label: 'Perfil de Consumo' },
  { id: 3, label: 'Estrutura e Objetivo' },
];

export function SolarWizard({ initialData, onComplete }: SolarWizardProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<WizardFormData>(initialData);
  const [billReais, setBillReais] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [statesList, setStatesList] = useState<StateIrradiation[]>(BRAZIL_STATES_HSP);

  useEffect(() => {
    trackEvent('wizard_started', { system_type: initialData.systemType });
  }, []);

  useEffect(() => {
    let active = true;
    getIrradiationData()
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        const dbByState = new Map<string, number>();
        for (const row of rows) {
          const uf = String(row.state ?? '').trim().toUpperCase();
          const hspVal =
            'hsp_avg' in row ? Number(row.hsp_avg) : Number(row.hsp);
          if (uf && Number.isFinite(hspVal) && hspVal > 0) {
            dbByState.set(uf, hspVal);
          }
        }
        if (dbByState.size === 0) return;
        setStatesList((prev) =>
          prev.map((item) => {
            const dbHsp = dbByState.get(item.state);
            return dbHsp ? { ...item, hsp: dbHsp } : item;
          })
        );
        const currentDbHsp = dbByState.get(form.state);
        if (currentDbHsp) {
          setForm((prev) => ({ ...prev, hsp: currentDbHsp }));
        }
      })
      .catch(() => {
        // Fallback silencioso para a tabela local de HSP
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedStateInfo = useMemo(
    () => statesList.find((s) => s.state === form.state),
    [form.state, statesList]
  );

  const totalDailyWhPreview = useMemo(
    () =>
      form.loads.reduce(
        (acc, item) => acc + Math.max(item.qty, 0) * Math.max(item.watts, 0) * Math.max(item.hoursPerDay, 0),
        0
      ),
    [form.loads]
  );

  const handleStateChange = (newState: string) => {
    const info = statesList.find((s) => s.state === newState);
    setForm((prev) => ({
      ...prev,
      state: newState,
      hsp: info ? info.hsp : prev.hsp,
    }));
  };

  const handleBillEstimate = (value: string) => {
    setBillReais(value);
    const num = Number(value.replace(',', '.'));
    if (!Number.isNaN(num) && num > 0) {
      // Tarifa média estimada no Brasil: R$ 0,92/kWh
      const estimatedKwh = Math.round(num / 0.92);
      setForm((prev) => ({ ...prev, monthlyKwh: estimatedKwh }));
    }
  };

  const addPresetLoad = (preset: Omit<ApplianceLoad, 'id'>) => {
    const newItem: ApplianceLoad = {
      ...preset,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };
    setForm((prev) => ({ ...prev, loads: [...prev.loads, newItem] }));
    setError('');
  };

  const addEmptyLoad = () => {
    addPresetLoad({
      name: 'Novo Aparelho',
      qty: 1,
      watts: 100,
      hoursPerDay: 4,
      surgeFactor: 1,
      simultaneous: true,
    });
  };

  const updateLoad = (id: string, patch: Partial<ApplianceLoad>) => {
    setForm((prev) => ({
      ...prev,
      loads: prev.loads.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeLoad = (id: string) => {
    setForm((prev) => ({
      ...prev,
      loads: prev.loads.filter((item) => item.id !== id),
    }));
  };

  const validateCurrentStep = (): boolean => {
    setError('');
    if (step === 1) {
      if (!form.state) {
        setError('Selecione um estado (UF) para estimar a irradiação solar.');
        return false;
      }
      if (form.hsp < 2 || form.hsp > 8) {
        setError('O valor de HSP (Horas de Sol Pleno) deve estar entre 2.0 e 8.0.');
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (form.systemType === 'on_grid' || form.systemType === 'hibrido') {
        if (!form.monthlyKwh || form.monthlyKwh < 30) {
          setError('Informe um consumo médio mensal válido (mínimo 30 kWh).');
          return false;
        }
        if (form.panelPowerWatts < 200 || form.panelPowerWatts > 800) {
          setError('A potência do painel deve estar entre 200W e 800W.');
          return false;
        }
      }
      if (form.systemType === 'off_grid' || form.systemType === 'hibrido') {
        if (form.loads.length === 0) {
          setError(
            form.systemType === 'hibrido'
              ? 'Adicione pelo menos um equipamento essencial para o backup da bateria.'
              : 'Adicione pelo menos um equipamento à lista de cargas Off-Grid.'
          );
          return false;
        }
        const invalid = form.loads.some(
          (l) => l.qty <= 0 || l.watts <= 0 || l.hoursPerDay < 0 || !l.name.trim()
        );
        if (invalid) {
          setError('Verifique se todas as cargas têm nome, quantidade > 0 e potência > 0.');
          return false;
        }
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step < 3) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onComplete(form);
    }
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(1, s - 1));
  };

  return (
    <div className="mx-auto max-w-4xl">
      {/* Barra de Progresso */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          {STEPS.map((item, index) => {
            const isActive = step === item.id;
            const isDone = step > item.id;
            return (
              <div key={item.id} className="flex flex-1 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                        ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-5 w-5" /> : item.id}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Etapa {item.id}
                  </p>
                  <p
                    className={`truncate text-sm font-semibold ${
                      isActive ? 'text-slate-900' : 'text-slate-500'
                    }`}
                  >
                    {item.label}
                  </p>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`mx-2 hidden h-1 flex-1 rounded-full sm:block ${
                      isDone ? 'bg-emerald-500' : 'bg-slate-100'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 sm:hidden">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${(step / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Card Principal */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* ETAPA 1 */}
        {step === 1 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Qual tipo de projeto solar você quer montar?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Escolha entre reduzir sua conta de luz conectado à rede ou ter autonomia total com baterias.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, systemType: 'on_grid' }))}
                  className={`group rounded-2xl border-2 p-5 text-left transition-all ${
                    form.systemType === 'on_grid'
                      ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`rounded-xl p-2.5 ${
                        form.systemType === 'on_grid'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Zap className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      Economia na conta
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">On-Grid (Conectado à rede)</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Ideal para casas e empresas com rede da concessionária. Injeta excedentes e gera créditos de energia (Lei 14.300).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, systemType: 'off_grid' }))}
                  className={`group rounded-2xl border-2 p-5 text-left transition-all ${
                    form.systemType === 'off_grid'
                      ? 'border-amber-500 bg-amber-50/60 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`rounded-xl p-2.5 ${
                        form.systemType === 'off_grid'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <BatteryCharging className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      Autônomo
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">Off-Grid (Com baterias)</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Para sítios, áreas remotas ou backup independente. Não precisa de homologação na concessionária.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, systemType: 'hibrido' }))}
                  className={`group rounded-2xl border-2 p-5 text-left transition-all ${
                    form.systemType === 'hibrido'
                      ? 'border-emerald-600 bg-emerald-50/60 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`rounded-xl p-2.5 ${
                        form.systemType === 'hibrido'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Layers className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Rede + Baterias
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">Híbrido (Backup)</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    Reduz a conta conectado à rede e mantém cargas essenciais ligadas com baterias quando a luz cai.
                  </p>
                </button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-slate-900">Localização e Irradiação Solar</h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="wizard-state"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Estado (UF)
                  </label>
                  <select
                    id="wizard-state"
                    name="wizard-state"
                    value={form.state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  >
                    {statesList.map((item) => (
                      <option key={item.state} value={item.state}>
                        {item.state} — {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Cidade (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="Ex: Belo Horizonte"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    HSP médio (h/dia)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="2"
                    max="8"
                    value={form.hsp}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, hsp: Number(e.target.value) || 0 }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                  {selectedStateInfo && (
                    <p className="mt-1 text-xs text-slate-500">
                      Média {selectedStateInfo.region}: {selectedStateInfo.hsp.toFixed(2)} h/dia (editável)
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Nome do projeto (opcional)
                </label>
                <input
                  type="text"
                  value={form.projectTitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, projectTitle: e.target.value }))
                  }
                  placeholder="Ex: Residência Família Silva"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* ETAPA 2 - ON-GRID */}
        {step === 2 && (form.systemType === 'on_grid' || form.systemType === 'hibrido') && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Consumo de Energia (On-Grid)
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Informe a média mensal em kWh da sua conta de luz ou use o estimador em reais.
              </p>
            </div>

            <div className="grid gap-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Consumo médio mensal (kWh)
                </label>
                <input
                  type="number"
                  min="30"
                  value={form.monthlyKwh}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, monthlyKwh: Number(e.target.value) || 0 }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-lg font-bold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Ou estime pelo valor da conta (R$/mês)
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Ex: 450"
                  value={billReais}
                  onChange={(e) => handleBillEstimate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Estimativa rápida usando tarifa média de R$ 0,92/kWh.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tipo de ligação
                </label>
                <select
                  value={form.phase}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, phase: e.target.value as GridPhase }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {(Object.keys(PHASE_LABELS) as GridPhase[]).map((phaseKey) => (
                    <option key={phaseKey} value={phaseKey}>
                      {PHASE_LABELS[phaseKey]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tensão da rede
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[127, 220].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, voltage: v as 127 | 220 }))
                      }
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                        form.voltage === v
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {v}V
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Potência do painel (W)
                </label>
                <select
                  value={form.panelPowerWatts}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      panelPowerWatts: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value={550}>550W (Padrão de mercado)</option>
                  <option value={580}>580W (N-Type alta eficiência)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ETAPA 2 - OFF-GRID */}
        {step === 2 && (form.systemType === 'off_grid' || form.systemType === 'hibrido') && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Cargas e Banco de Baterias (Off-Grid)
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Adicione os aparelhos que o sistema vai alimentar para calcular autonomia e pico de partida.
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 px-4 py-2 text-right ring-1 ring-amber-200">
                <p className="text-xs font-medium text-amber-800">Consumo estimado</p>
                <p className="text-lg font-bold text-amber-900">
                  {Math.round(totalDailyWhPreview).toLocaleString('pt-BR')} Wh/dia
                </p>
              </div>
            </div>

            {/* Presets rápidos */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Adicionar rapidamente:
              </p>
              <div className="flex flex-wrap gap-2">
                {APPLIANCE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => addPresetLoad(preset)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {preset.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={addEmptyLoad}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Personalizado
                </button>
              </div>
            </div>

            {/* Tabela de cargas */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Aparelho</th>
                    <th className="px-2 py-2.5 text-center">Qtd</th>
                    <th className="px-2 py-2.5 text-center">Watts</th>
                    <th className="px-2 py-2.5 text-center">h/dia</th>
                    <th className="px-2 py-2.5 text-center" title="Fator de pico de partida (motores: 3x a 5x)">
                      Pico (×)
                    </th>
                    <th className="px-2 py-2.5 text-right">Wh/dia</th>
                    <th className="px-2 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {form.loads.map((load) => (
                    <tr key={load.id}>
                      <td className="min-w-[160px] px-3 py-2">
                        <input
                          type="text"
                          value={load.name}
                          onChange={(e) => updateLoad(load.id, { name: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm focus:border-amber-500 focus:outline-none"
                        />
                      </td>
                      <td className="w-20 px-2 py-2">
                        <input
                          type="number"
                          min="1"
                          value={load.qty}
                          onChange={(e) =>
                            updateLoad(load.id, { qty: Math.max(1, Number(e.target.value) || 0) })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm focus:border-amber-500 focus:outline-none"
                        />
                      </td>
                      <td className="w-24 px-2 py-2">
                        <input
                          type="number"
                          min="1"
                          value={load.watts}
                          onChange={(e) =>
                            updateLoad(load.id, { watts: Math.max(0, Number(e.target.value) || 0) })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm focus:border-amber-500 focus:outline-none"
                        />
                      </td>
                      <td className="w-24 px-2 py-2">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="24"
                          value={load.hoursPerDay}
                          onChange={(e) =>
                            updateLoad(load.id, {
                              hoursPerDay: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm focus:border-amber-500 focus:outline-none"
                        />
                      </td>
                      <td className="w-20 px-2 py-2">
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max="6"
                          value={load.surgeFactor ?? 1}
                          onChange={(e) =>
                            updateLoad(load.id, {
                              surgeFactor: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-center text-sm focus:border-amber-500 focus:outline-none"
                        />
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-right font-semibold text-slate-700">
                        {Math.round(load.qty * load.watts * load.hoursPerDay).toLocaleString('pt-BR')}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => removeLoad(load.id)}
                          aria-label="Remover carga"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {form.loads.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                        Nenhuma carga adicionada. Use os botões rápidos acima para começar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Configuração do Banco de Baterias */}
            <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Autonomia sem sol
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as const).map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, autonomyDays: day }))}
                      className={`rounded-lg border py-2 text-xs font-semibold ${
                        form.autonomyDays === day
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {day} {day === 1 ? 'dia' : 'dias'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tensão do banco
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([12, 24, 48] as const).map((volt) => (
                    <button
                      key={volt}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, batteryVoltage: volt }))}
                      className={`rounded-lg border py-2 text-xs font-semibold ${
                        form.batteryVoltage === volt
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {volt}V
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tecnologia da bateria
                </label>
                <select
                  value={form.batteryType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      batteryType: e.target.value as BatteryType,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="litio_lifepo4">Lítio LiFePO4 (DoD 85%)</option>
                  <option value="chumbo_estacionaria">Estacionária Chumbo (DoD 50%)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Painel desejado
                </label>
                <select
                  value={form.panelPowerWatts}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      panelPowerWatts: Number(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value={550}>550W Mono PERC</option>
                  <option value={580}>580W N-Type</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ETAPA 3 */}
        {step === 3 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Estrutura Física e Nível de Detalhe
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Personalize a estrutura de fixação e como o relatório técnico será apresentado.
              </p>
            </div>

            <div>
              <label className="mb-3 block text-sm font-semibold text-slate-800">
                Tipo de telhado ou fixação
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(ROOF_TYPE_LABELS) as RoofType[]).map((roofKey) => {
                  const info = ROOF_TYPE_LABELS[roofKey];
                  const active = form.roofType === roofKey;
                  return (
                    <button
                      key={roofKey}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, roofType: roofKey }))}
                      className={`rounded-xl border-2 p-4 text-left transition-all ${
                        active
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {roofKey === 'solo' ? (
                          <Sun className={`h-4 w-4 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                        ) : roofKey === 'laje' ? (
                          <Building2 className={`h-4 w-4 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                        ) : (
                          <Home className={`h-4 w-4 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                        )}
                        <span className="text-sm font-bold text-slate-900">{info.label}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">{info.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <input
                type="checkbox"
                checked={form.hasShading}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, hasShading: e.target.checked }))
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Existe sombreamento parcial no local?
                </p>
                <p className="text-xs text-slate-500">
                  Árvores, caixas d’água ou prédios vizinhos podem exigir microinversores, otimizadores ou reposicionamento das placas.
                </p>
              </div>
            </label>

            <div>
              <label className="mb-3 block text-sm font-semibold text-slate-800">
                Nível de detalhe do relatório gerado
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, detailLevel: 'cliente' }))}
                  className={`rounded-xl border-2 p-4 text-left transition-all ${
                    form.detailLevel === 'cliente'
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-600" />
                    <span className="font-bold text-slate-900">Cliente Final (Didático)</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Linguagem simples, foco em economia, o que comprar e passo a passo resumido.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, detailLevel: 'tecnico' }))}
                  className={`rounded-xl border-2 p-4 text-left transition-all ${
                    form.detailLevel === 'tecnico'
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Wrench className="h-5 w-5 text-amber-600" />
                    <span className="font-bold text-slate-900">Técnico / Instalador</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Checklist detalhado de comissionamento, bitolas, DPS, Voc, ART/TRT e normas NBR.
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Erro de validação */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Navegação */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>

          <button
            type="button"
            onClick={handleNext}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all ${
              step === 3
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {step === 3 ? (
              <>
                <Sparkles className="h-4 w-4" />
                Gerar Projeto Completo
              </>
            ) : (
              <>
                Continuar
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
