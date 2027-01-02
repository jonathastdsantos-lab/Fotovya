import { useState } from 'react';
import { Layers } from 'lucide-react';
import type { SystemType } from '../utils/solarCalculator';

interface ExpansionSimulatorProps {
  systemType: SystemType;
  panelCount: number;
  panelPowerWatts: number;
  totalEstimatedCost: number;
  batteryAh?: number;
  batteryVoltage?: number;
}

const STAGES = [
  { key: 1, label: 'Etapa 1 — Começar pequeno', pct: 0.4, note: 'Cargas essenciais / menor desembolso inicial' },
  { key: 2, label: 'Etapa 2 — Expansão média', pct: 0.7, note: 'Ampliação de painéis e autonomia' },
  { key: 3, label: 'Etapa 3 — Projeto completo', pct: 1.0, note: '100% da capacidade dimensionada' },
];

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function ExpansionSimulator({
  systemType,
  panelCount,
  panelPowerWatts,
  totalEstimatedCost,
  batteryAh,
  batteryVoltage,
}: ExpansionSimulatorProps) {
  const [selectedStage, setSelectedStage] = useState(1);

  if (panelCount <= 0 || totalEstimatedCost <= 0) return null;

  const active = STAGES.find((s) => s.key === selectedStage) ?? STAGES[0];
  const stagePanels = Math.max(1, Math.ceil(panelCount * active.pct));
  const stageKwp = ((stagePanels * panelPowerWatts) / 1000).toFixed(2);
  const stageCost = Math.round(totalEstimatedCost * active.pct);
  const stageAh = batteryAh ? Math.ceil(batteryAh * active.pct) : null;

  return (
    <section className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Layers className="h-5 w-5 text-[#0B4DA2]" />
        <h3 className="text-lg font-bold text-[#062044]">
          Simulador de Expansão em Etapas
        </h3>
      </div>
      <p className="mb-4 text-xs text-slate-500">
        Quer começar aos poucos e expandir depois? Veja como dividir seu investimento mantendo inversor/estrutura preparados para crescer.
      </p>

      <div className="mb-5 grid gap-2 sm:grid-cols-3">
        {STAGES.map((stage) => {
          const isCurrent = stage.key === selectedStage;
          return (
            <button
              key={stage.key}
              type="button"
              onClick={() => setSelectedStage(stage.key)}
              className={`rounded-xl border-2 p-3 text-left transition ${
                isCurrent
                  ? 'border-[#FFA000] bg-amber-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <p className="text-xs font-bold text-[#062044]">{stage.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{stage.note}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
        <div>
          <span className="text-[11px] font-medium text-slate-500">
            Painéis nesta etapa
          </span>
          <p className="mt-0.5 text-lg font-extrabold text-[#062044]">
            {stagePanels} un.
          </p>
        </div>
        <div>
          <span className="text-[11px] font-medium text-slate-500">
            Potência instalada
          </span>
          <p className="mt-0.5 text-lg font-extrabold text-[#0B4DA2]">
            {stageKwp} kWp
          </p>
        </div>
        {systemType === 'off_grid' && stageAh != null ? (
          <div>
            <span className="text-[11px] font-medium text-slate-500">
              Banco estimado ({batteryVoltage}V)
            </span>
            <p className="mt-0.5 text-lg font-extrabold text-emerald-700">
              ~{stageAh} Ah
            </p>
          </div>
        ) : (
          <div>
            <span className="text-[11px] font-medium text-slate-500">
              Percentual do projeto
            </span>
            <p className="mt-0.5 text-lg font-extrabold text-emerald-700">
              {Math.round(active.pct * 100)}%
            </p>
          </div>
        )}
        <div>
          <span className="text-[11px] font-medium text-slate-500">
            Investimento aprox.
          </span>
          <p className="mt-0.5 text-lg font-extrabold text-[#062044]">
            {BRL.format(stageCost)}
          </p>
        </div>
      </div>
    </section>
  );
}
