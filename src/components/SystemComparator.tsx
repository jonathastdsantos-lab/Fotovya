import { BatteryCharging, CheckCircle2, Scale, XCircle, Zap } from 'lucide-react';
import type { SystemType } from '../utils/solarCalculator';

interface SystemComparatorProps {
  currentType: SystemType;
  hsp: number;
  state: string;
}

const ROWS = [
  {
    criterion: 'Funciona quando a luz cai?',
    onGrid: { ok: false, text: 'Não (desliga por segurança anti-ilhamento)' },
    offGrid: { ok: true, text: 'Sim (baterias mantêm cargas ligadas)' },
  },
  {
    criterion: 'Redução na conta de luz',
    onGrid: { ok: true, text: 'Máxima (gera créditos pela Lei 14.300)' },
    offGrid: { ok: true, text: 'Independência para as cargas escolhidas' },
  },
  {
    criterion: 'Precisa de homologação?',
    onGrid: { ok: false, text: 'Sim (ART/TRT + concessionária)' },
    offGrid: { ok: true, text: 'Não (sistema 100% isolado da rede)' },
  },
  {
    criterion: 'Investimento inicial',
    onGrid: { ok: true, text: 'Menor (sem banco de baterias)' },
    offGrid: { ok: false, text: 'Maior (inclui baterias e controlador)' },
  },
  {
    criterion: 'Melhor para',
    onGrid: { ok: true, text: 'Casas/empresas com rede estável e conta alta' },
    offGrid: { ok: true, text: 'Sítios, áreas remotas ou backup essencial' },
  },
];

export function SystemComparator({
  currentType,
  hsp,
  state,
}: SystemComparatorProps) {
  return (
    <section className="print-break-inside-avoid rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-[#FFA000]" />
          <h3 className="text-lg font-bold text-[#062044]">
            Comparador: On-Grid vs Off-Grid
          </h3>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {state} • HSP {hsp.toFixed(2)} h/dia
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Critério</th>
              <th
                className={`px-4 py-3 font-bold ${
                  currentType === 'on_grid'
                    ? 'bg-blue-50 text-[#0B4DA2]'
                    : 'text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" />
                  On-Grid
                  {currentType === 'on_grid' && (
                    <span className="rounded bg-[#0B4DA2] px-1.5 py-0.5 text-[9px] text-white">
                      Seu projeto
                    </span>
                  )}
                </span>
              </th>
              <th
                className={`px-4 py-3 font-bold ${
                  currentType === 'off_grid'
                    ? 'bg-amber-50 text-amber-800'
                    : 'text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <BatteryCharging className="h-3.5 w-3.5" />
                  Off-Grid
                  {currentType === 'off_grid' && (
                    <span className="rounded bg-[#FFA000] px-1.5 py-0.5 text-[9px] text-[#062044]">
                      Seu projeto
                    </span>
                  )}
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ROWS.map((row) => (
              <tr key={row.criterion}>
                <td className="px-4 py-3 font-semibold text-[#062044]">
                  {row.criterion}
                </td>
                <td
                  className={`px-4 py-3 ${
                    currentType === 'on_grid' ? 'bg-blue-50/40' : ''
                  }`}
                >
                  <span className="inline-flex items-start gap-1.5 text-slate-700">
                    {row.onGrid.ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    )}
                    {row.onGrid.text}
                  </span>
                </td>
                <td
                  className={`px-4 py-3 ${
                    currentType === 'off_grid' ? 'bg-amber-50/40' : ''
                  }`}
                >
                  <span className="inline-flex items-start gap-1.5 text-slate-700">
                    {row.offGrid.ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    )}
                    {row.offGrid.text}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
