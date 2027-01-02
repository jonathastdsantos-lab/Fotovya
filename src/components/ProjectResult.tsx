import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  BookOpen,
  Cable,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  Gauge,
  LayoutGrid,
  Loader2,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingCart,
  Sun,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  buildOffGridBom,
  buildOnGridBom,
  MOCK_EQUIPMENT_CATALOG,
  ROOF_TYPE_LABELS,
  type CatalogEquipment,
  type EquipmentCategory,
  type RecommendedBomItem,
} from '../data/mockCatalog';
import {
  getChecklistTitle,
  MOCK_REGULATIONS,
  OFF_GRID_STEPS,
  ON_GRID_STEPS,
  type RegulationItem,
} from '../data/regulations';
import {
  isSupabaseConfigured,
  supabase,
} from '../lib/supabaseClient';
import {
  getEquipmentCatalog,
  getRegulationsBySystem,
  saveSolarProject,
  type SaveProjectPayload,
} from '../services/solarService';
import {
  calculateOffGrid,
  calculateOnGrid,
  calculateOnGridFinancials,
  getAvailabilityCostKwh,
} from '../utils/solarCalculator';
import { trackEvent } from '../utils/analytics';
import { ExpansionSimulator } from './ExpansionSimulator';
import { InstallerMatcher } from './InstallerMatcher';
import { QuoteRequestModal } from './QuoteRequestModal';
import { ShareWhatsAppButton } from './ShareWhatsAppButton';
import { SystemComparator } from './SystemComparator';
import type { WizardFormData } from './SolarWizard';

interface ProjectResultProps {
  data: WizardFormData;
  catalog?: CatalogEquipment[];
  regulations?: RegulationItem[];
  onReset: () => void;
  onRequireAuth?: (onAfterLogin: () => void) => void;
  onOpenRegisterInstaller?: () => void;
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const CATEGORY_LABEL: Record<EquipmentCategory, string> = {
  painel: 'Painéis Solares',
  inversor_on_grid: 'Inversor On-Grid',
  inversor_off_grid: 'Inversor Off-Grid',
  bateria: 'Banco de Baterias',
  controlador: 'Controlador MPPT',
  protecao: 'Proteção CC',
  cabo: 'Cabeamento Solar',
  estrutura: 'Estrutura de Fixação',
};

const SPEC_LABELS: Record<string, string> = {
  power_w: 'Potência nominal (W)',
  voc: 'Tensão em circuito aberto — Voc (V)',
  isc: 'Corrente de curto-circuito — Isc (A)',
  efficiency: 'Eficiência (%)',
  power_kw: 'Potência nominal (kW)',
  phase: 'Fase',
  voltage: 'Tensão (V)',
  mppt_count: 'Quantidade de MPPTs',
  mppt: 'Quantidade de MPPTs',
  continuous_w: 'Potência contínua (W)',
  peak_w: 'Potência de pico / surto (W)',
  battery_v: 'Tensão do banco de baterias (V)',
  output_v: 'Tensão de saída CA (V)',
  ah: 'Capacidade (Ah)',
  kwh: 'Energia armazenada (kWh)',
  type: 'Tecnologia',
  max_amps: 'Corrente máxima (A)',
  max_pv_v: 'Tensão máxima de entrada PV (V)',
  dps: 'Proteção contra surtos (DPS)',
  breaker: 'Disjuntor / Seccionadora',
  max_v: 'Tensão máxima (V)',
  gauge_mm2: 'Bitola do cabo (mm²)',
  section_mm2: 'Bitola do cabo (mm²)',
  voltage_v: 'Tensão nominal (V)',
  uv_resistant: 'Proteção UV',
  panels_per_kit: 'Painéis por kit',
  material: 'Material',
  roof_type: 'Tipo de telhado',
};

function formatSpecValue(key: string, val: string | number | boolean): string {
  if (typeof val === 'boolean') return val ? 'Sim' : 'Não';
  if (key === 'type') {
    return val === 'litio_lifepo4' ? 'Lítio LiFePO4' : 'Chumbo-ácido Estacionária';
  }
  if (key === 'phase') {
    const map: Record<string, string> = {
      monofasico: 'Monofásico',
      bifasico: 'Bifásico',
      trifasico: 'Trifásico',
    };
    return map[String(val)] ?? String(val);
  }
  return String(val);
}

function CategoryIcon({ category }: { category: EquipmentCategory }) {
  switch (category) {
    case 'painel':
      return <Sun className="h-5 w-5 text-amber-500" />;
    case 'bateria':
      return <BatteryCharging className="h-5 w-5 text-emerald-600" />;
    case 'controlador':
      return <Gauge className="h-5 w-5 text-blue-600" />;
    case 'protecao':
      return <ShieldCheck className="h-5 w-5 text-red-500" />;
    case 'cabo':
      return <Cable className="h-5 w-5 text-slate-600" />;
    case 'estrutura':
      return <LayoutGrid className="h-5 w-5 text-slate-600" />;
    default:
      return <Cpu className="h-5 w-5 text-blue-600" />;
  }
}

export function ProjectResult({
  data,
  catalog = MOCK_EQUIPMENT_CATALOG,
  regulations = MOCK_REGULATIONS,
  onReset,
  onRequireAuth,
  onOpenRegisterInstaller,
}: ProjectResultProps) {
  const isOnGrid = data.systemType === 'on_grid';
  const isHybrid = data.systemType === 'hibrido';
  const hasGrid = isOnGrid || isHybrid;
  const hasBattery = !isOnGrid;
  const [liveCatalog, setLiveCatalog] = useState<CatalogEquipment[]>(catalog);
  const [liveRegulations, setLiveRegulations] = useState<RegulationItem[]>(regulations);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [selectedSpecItem, setSelectedSpecItem] = useState<{
    bom: RecommendedBomItem;
    specs: Record<string, string | number | boolean>;
  } | null>(null);

  useEffect(() => {
    trackEvent('project_calculated', {
      system_type: data.systemType,
      state: data.state,
    });
  }, [data.systemType, data.state]);

  useEffect(() => {
    let active = true;
    getEquipmentCatalog()
      .then((rows) => {
        if (active && rows.length > 0) {
          setLiveCatalog(rows);
        }
      })
      .catch(() => {
        // Fallback silencioso para catálogo mock
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getRegulationsBySystem(data.systemType)
      .then((rows) => {
        if (active && rows.length > 0) {
          setLiveRegulations(rows);
        }
      })
      .catch(() => {
        // Fallback silencioso para normas mock
      });
    return () => {
      active = false;
    };
  }, [data.systemType]);

  const onGridResult = useMemo(() => {
    if (!hasGrid) return null;
    return calculateOnGrid({
      monthlyKwh: data.monthlyKwh,
      phase: data.phase,
      hsp: data.hsp,
      panelPowerWatts: data.panelPowerWatts,
    });
  }, [data, hasGrid]);

  const offGridResult = useMemo(() => {
    if (!hasBattery) return null;
    return calculateOffGrid({
      loads: data.loads,
      hsp: data.hsp,
      panelPowerWatts: data.panelPowerWatts,
      autonomyDays: data.autonomyDays,
      batteryVoltage: data.batteryVoltage,
      batteryType: data.batteryType,
    });
  }, [data, hasBattery]);

  const bomItems = useMemo(() => {
    if (isOnGrid && onGridResult) {
      return buildOnGridBom(liveCatalog, {
        panelPowerWatts: data.panelPowerWatts,
        panelCount: onGridResult.panelCount,
        minInverterKw: onGridResult.minInverterKw,
        roofType: data.roofType,
      });
    }
    if (isHybrid && onGridResult && offGridResult) {
      const hybridPanelCount = Math.max(
        onGridResult.panelCount,
        offGridResult.panelCount
      );
      const hybridInverterKw = Math.max(
        onGridResult.minInverterKw,
        Number((offGridResult.minInverterContinuousWatts / 1000).toFixed(2))
      );
      const gridItems = buildOnGridBom(liveCatalog, {
        panelPowerWatts: data.panelPowerWatts,
        panelCount: hybridPanelCount,
        minInverterKw: hybridInverterKw,
        roofType: data.roofType,
      });
      // Substitui o inversor on-grid por inversor híbrido do catálogo, se disponível
      const hybridInverters = liveCatalog
        .filter((e) => (e.category as string) === 'inversor_hibrido')
        .sort(
          (a, b) =>
            Number(a.specs?.power_kw ?? 0) - Number(b.specs?.power_kw ?? 0)
        );
      const matchedHybridInv =
        hybridInverters.find(
          (inv) => Number(inv.specs?.power_kw ?? 0) >= hybridInverterKw
        ) ?? hybridInverters[hybridInverters.length - 1];

      const upgradedGridItems = matchedHybridInv
        ? gridItems.map((item) =>
            item.category === 'inversor_on_grid'
              ? {
                  ...item,
                  equipmentId: matchedHybridInv.id,
                  brand: matchedHybridInv.brand,
                  name: `${matchedHybridInv.model} (Inversor Híbrido)`,
                  unitPrice: matchedHybridInv.priceAvg,
                  totalPrice: matchedHybridInv.priceAvg * item.qty,
                  imageUrl: matchedHybridInv.imageUrl,
                  buyUrl: matchedHybridInv.buyUrl,
                  notes: `Inversor híbrido compatível com rede + baterias (mín. ${hybridInverterKw.toFixed(2)} kW).`,
                }
              : item
          )
        : gridItems;

      const batteryOnly = buildOffGridBom(liveCatalog, {
        panelPowerWatts: data.panelPowerWatts,
        panelCount: hybridPanelCount,
        batteryType: data.batteryType,
        batteryVoltage: data.batteryVoltage,
        batteryBankWh: offGridResult.batteryBankWh,
        minControllerAmps: offGridResult.minControllerAmps,
        minInverterContinuousWatts: offGridResult.minInverterContinuousWatts,
        minInverterPeakWatts: offGridResult.minInverterPeakWatts,
        roofType: data.roofType,
      }).filter((item) => item.category === 'bateria');

      return [...upgradedGridItems, ...batteryOnly];
    }
    if (!isOnGrid && offGridResult) {
      return buildOffGridBom(liveCatalog, {
        panelPowerWatts: data.panelPowerWatts,
        panelCount: offGridResult.panelCount,
        batteryType: data.batteryType,
        batteryVoltage: data.batteryVoltage,
        batteryBankWh: offGridResult.batteryBankWh,
        minControllerAmps: offGridResult.minControllerAmps,
        minInverterContinuousWatts: offGridResult.minInverterContinuousWatts,
        minInverterPeakWatts: offGridResult.minInverterPeakWatts,
        roofType: data.roofType,
      });
    }
    return [];
  }, [liveCatalog, data, isOnGrid, isHybrid, offGridResult, onGridResult]);

  const totalEstimatedCost = useMemo(
    () => bomItems.reduce((acc, item) => acc + item.totalPrice, 0),
    [bomItems]
  );

  const financials = useMemo(() => {
    if (!hasGrid || !onGridResult) return null;
    return calculateOnGridFinancials({
      estimatedMonthlyGenerationKwh: onGridResult.estimatedMonthlyGenerationKwh,
      estimatedSystemCost: totalEstimatedCost,
    });
  }, [hasGrid, onGridResult, totalEstimatedCost]);

  const filteredRegulations = useMemo(
    () =>
      isHybrid
        ? liveRegulations
        : liveRegulations.filter((r) => r.systemType === data.systemType),
    [liveRegulations, data.systemType, isHybrid]
  );

  const steps = hasGrid ? ON_GRID_STEPS : OFF_GRID_STEPS;

  const isUuid = (val: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

  const performSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const payload: SaveProjectPayload = {
        title:
          data.projectTitle ||
          `Projeto ${isHybrid ? 'Híbrido' : isOnGrid ? 'On-Grid' : 'Off-Grid'} ${data.state}`,
        system_type: data.systemType,
        state: data.state,
        city: data.city || undefined,
        hsp_used: data.hsp,
        phase: hasGrid ? data.phase : undefined,
        voltage: hasGrid ? data.voltage : undefined,
        roof_type: data.roofType,
        monthly_kwh: hasGrid ? data.monthlyKwh : undefined,
        daily_wh: hasBattery ? offGridResult?.dailyWh : undefined,
        autonomy_days: hasBattery ? data.autonomyDays : undefined,
        battery_voltage: hasBattery ? data.batteryVoltage : undefined,
        battery_type: hasBattery ? data.batteryType : undefined,
        recommended_kwp: hasGrid
          ? onGridResult?.actualKwp
          : offGridResult
            ? Number((offGridResult.actualPanelsWp / 1000).toFixed(2))
            : undefined,
        estimated_cost: totalEstimatedCost,
        client_notes: data.clientNotes?.trim() || undefined,
        loads: hasBattery
          ? data.loads.map((l) => ({
              appliance_name: l.name,
              qty: l.qty,
              watts: l.watts,
              hours_per_day: l.hoursPerDay,
              surge_factor: l.surgeFactor ?? 1,
              simultaneous: l.simultaneous ?? true,
            }))
          : undefined,
        items: bomItems.map((item) => ({
          equipment_id: isUuid(item.equipmentId) ? item.equipmentId : null,
          item_label: `${item.brand} ${item.name}`,
          qty: item.qty,
          unit_price: item.unitPrice,
          notes: item.notes,
        })),
      };

      await saveSolarProject(payload);
      setSavedSuccess(true);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : 'Erro ao salvar o projeto.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = async () => {
    setSaveError(null);
    if (!isSupabaseConfigured || !supabase) {
      setSaveError('Configure o Supabase no arquivo .env para salvar projetos.');
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      if (onRequireAuth) {
        onRequireAuth(() => {
          void performSave();
        });
      } else {
        setSaveError('Faça login para salvar este projeto na sua conta.');
      }
      return;
    }

    await performSave();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Visível apenas na impressão / PDF */}
      <div className="mb-6 hidden items-center justify-between border-b-2 border-[#FFA000] pb-3 print:flex">
        <div>
          <h1 className="text-2xl font-extrabold italic text-[#062044]">
            Foto<span className="text-[#FFA000]">vya</span>
          </h1>
          <p className="text-xs text-slate-500">Seu projeto solar começa aqui.</p>
        </div>
        <div className="text-right text-xs text-slate-500">
          <p>Relatório Técnico de Dimensionamento</p>
          <p>Gerado em: {new Date().toLocaleDateString('pt-BR')}</p>
        </div>
      </div>

      {/* Cabeçalho do Relatório */}
      <div className="print-shadow-none flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                isHybrid
                  ? 'bg-emerald-100 text-emerald-800'
                  : isOnGrid
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isOnGrid ? <Zap className="h-3.5 w-3.5" /> : <BatteryCharging className="h-3.5 w-3.5" />}
              {isHybrid
                ? 'Sistema Híbrido (Rede + Baterias)'
                : isOnGrid
                  ? 'Sistema On-Grid'
                  : 'Sistema Off-Grid'}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {data.city ? `${data.city} / ${data.state}` : data.state} • HSP {data.hsp.toFixed(2)} h/dia
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {ROOF_TYPE_LABELS[data.roofType].label}
            </span>
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {data.projectTitle || 'Projeto Solar Dimensionado'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Visualização:{' '}
            <strong className="text-slate-700">
              {data.detailLevel === 'tecnico' ? 'Técnico / Instalador' : 'Cliente Final (Didático)'}
            </strong>
          </p>
        </div>

        <div className="no-print flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Refazer
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={saving || savedSuccess}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              savedSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 text-fotovya-navy hover:bg-amber-400'
            } disabled:opacity-80`}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : savedSuccess ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savedSuccess ? 'Salvo!' : saving ? 'Salvando...' : 'Salvar Projeto'}
          </button>
          <ShareWhatsAppButton
            title={data.projectTitle || 'Projeto Solar Fotovya'}
            systemType={data.systemType}
            location={`${data.city ? `${data.city} - ` : ''}${data.state}`}
            estimatedCost={totalEstimatedCost}
            summaryLines={
              isHybrid && onGridResult && offGridResult
                ? [
                    `Potência FV: ${onGridResult.actualKwp.toFixed(2)} kWp`,
                    `Painéis: ${Math.max(onGridResult.panelCount, offGridResult.panelCount)} un.`,
                    `Banco de baterias: ${offGridResult.batteryBankAh} Ah (${data.batteryVoltage}V)`,
                    `Backup essencial: ${offGridResult.dailyWh} Wh/dia`,
                    ...(financials
                      ? [`Payback estimado: ~${financials.paybackYears} anos`]
                      : []),
                  ]
                : isOnGrid && onGridResult
                  ? [
                      `Potência: ${onGridResult.actualKwp.toFixed(2)} kWp`,
                      `Painéis: ${onGridResult.panelCount} un.`,
                      `Geração estimada: ${onGridResult.estimatedMonthlyGenerationKwh} kWh/mês`,
                      ...(financials
                        ? [`Payback estimado: ~${financials.paybackYears} anos`]
                        : []),
                    ]
                  : offGridResult
                    ? [
                        `Consumo diário: ${offGridResult.dailyWh} Wh/dia`,
                        `Banco de baterias: ${offGridResult.batteryBankAh} Ah (${data.batteryVoltage}V)`,
                        `Painéis: ${offGridResult.panelCount} un.`,
                        `Controlador MPPT mín.: ${offGridResult.minControllerAmps} A`,
                      ]
                    : []
            }
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-fotovya-navy px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-fotovya-blue"
          >
            <Printer className="h-4 w-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {saveError && (
        <div className="no-print rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {saveError}
        </div>
      )}

      {/* Aviso de Sombreamento */}
      {data.clientNotes && (
        <div className="print-break-inside-avoid rounded-2xl border border-blue-200 bg-blue-50/50 p-4 text-sm text-[#062044]">
          <p className="font-bold">Necessidades e Observações do Cliente</p>
          <p className="mt-1 text-slate-700">{data.clientNotes}</p>
        </div>
      )}

      {data.hasShading && (
        <div className="print-break-inside-avoid flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Atenção ao sombreamento parcial informado</p>
            <p className="mt-0.5 text-amber-800">
              Sombras sobre apenas uma placa reduzem a geração de toda a string. Considere usar{' '}
              <strong>microinversores</strong>, <strong>otimizadores de potência</strong> ou reposicionar os módulos fora da zona de sombra.
            </p>
          </div>
        </div>
      )}

      {/* Cards KPI */}
      {hasGrid && onGridResult && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Potência do Sistema"
            value={`${onGridResult.actualKwp.toFixed(2)} kWp`}
            sub={`Mínimo calculado: ${onGridResult.requiredKwp.toFixed(2)} kWp`}
            accent="blue"
          />
          <KpiCard
            label="Quantidade de Placas"
            value={`${onGridResult.panelCount} un.`}
            sub={`Módulos ${data.panelPowerWatts}W • ~${onGridResult.estimatedAreaM2} m²`}
            accent="amber"
          />
          <KpiCard
            label="Geração Estimada"
            value={`${onGridResult.estimatedMonthlyGenerationKwh} kWh/mês`}
            sub={`Líquido alvo: ${onGridResult.netMonthlyKwh} kWh (taxa mín. ${getAvailabilityCostKwh(data.phase)} kWh)`}
            accent="emerald"
          />
          <KpiCard
            label={isHybrid ? 'Inversor Híbrido Mín.' : 'Inversor Mínimo'}
            value={`${onGridResult.minInverterKw.toFixed(2)} kW`}
            sub="Considerando overload de 20% (1.20)"
            accent="slate"
          />
        </div>
      )}

      {isHybrid && offGridResult && (
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Backup Diário (Essenciais)"
            value={`${offGridResult.dailyWh} Wh/dia`}
            sub={`${data.loads.length} carga(s) selecionada(s) para apagão`}
            accent="emerald"
          />
          <KpiCard
            label="Banco de Baterias"
            value={`${offGridResult.batteryBankAh} Ah`}
            sub={`${data.batteryVoltage}V • ${(offGridResult.batteryBankWh / 1000).toFixed(2)} kWh`}
            accent="amber"
          />
          <KpiCard
            label="Pico de Partida (Backup)"
            value={`${offGridResult.minInverterPeakWatts} W`}
            sub={`Contínuo mín.: ${offGridResult.minInverterContinuousWatts} W`}
            accent="blue"
          />
        </div>
      )}

      {hasGrid && financials && (
        <div className="print-break-inside-avoid grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">
              Economia mensal estimada
            </span>
            <p className="mt-1 text-2xl font-bold text-[#062044]">
              {financials.monthlySavings.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-xs font-medium text-slate-500">
              Economia anual estimada
            </span>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {financials.annualSavings.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </p>
          </div>

          <div className="rounded-2xl border border-[#FFA000]/40 bg-amber-50 p-4 shadow-sm">
            <span className="text-xs font-medium text-amber-800">
              Retorno (Payback) estimado
            </span>
            <p className="mt-1 text-2xl font-bold text-[#062044]">
              ~{financials.paybackYears} anos
            </p>
            <span className="text-[11px] text-amber-700">
              Aproximadamente {financials.paybackMonths} meses
            </span>
          </div>
        </div>
      )}

      {!isOnGrid && offGridResult && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Consumo Diário"
            value={`${offGridResult.dailyWh.toLocaleString('pt-BR')} Wh`}
            sub={`Corrigido (perdas): ${offGridResult.correctedDailyWh.toLocaleString('pt-BR')} Wh`}
            accent="slate"
          />
          <KpiCard
            label="Banco de Baterias"
            value={`${offGridResult.batteryBankAh} Ah`}
            sub={`${(offGridResult.batteryBankWh / 1000).toFixed(2)} kWh • ${data.batteryVoltage}V (DoD ${Math.round(offGridResult.dodUsed * 100)}%)`}
            accent="emerald"
          />
          <KpiCard
            label="Placas e Controlador"
            value={`${offGridResult.panelCount} un.`}
            sub={`${offGridResult.actualPanelsWp} Wp • MPPT mín. ${offGridResult.minControllerAmps}A`}
            accent="amber"
          />
          <KpiCard
            label="Inversor Off-Grid"
            value={`${offGridResult.minInverterContinuousWatts} W`}
            sub={`Pico mínimo: ${offGridResult.minInverterPeakWatts.toLocaleString('pt-BR')} W`}
            accent="blue"
          />
        </div>
      )}

      {/* Diagrama Esquemático Simplificado */}
      <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-900">
          Arquitetura Básica do Sistema ({isOnGrid ? 'On-Grid' : 'Off-Grid'})
        </h3>
        <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <DiagramNode
            title="Painéis Solares"
            detail={`${isOnGrid ? onGridResult?.panelCount : offGridResult?.panelCount}× ${data.panelPowerWatts}W`}
            color="amber"
          />
          <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-400 sm:rotate-0" />
          <DiagramNode title="String Box CC" detail="DPS + Disjuntor" color="red" />
          <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-400 sm:rotate-0" />
          {isOnGrid ? (
            <>
              <DiagramNode
                title="Inversor On-Grid"
                detail={`≥ ${onGridResult?.minInverterKw.toFixed(1)} kW`}
                color="blue"
              />
              <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-400 sm:rotate-0" />
              <DiagramNode title="Quadro / Rede" detail="Medidor Bidirecional" color="emerald" />
            </>
          ) : (
            <>
              <DiagramNode
                title="MPPT + Baterias"
                detail={`${offGridResult?.minControllerAmps}A • ${data.batteryVoltage}V`}
                color="emerald"
              />
              <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-slate-400 sm:rotate-0" />
              <DiagramNode
                title="Inversor Off-Grid"
                detail={`${offGridResult?.minInverterContinuousWatts}W contínuo`}
                color="blue"
              />
            </>
          )}
        </div>
      </div>

      {/* Lista de Materiais (BOM) */}
      <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Lista de Materiais Sugerida (BOM)</h3>
            <p className="text-xs text-slate-500">
              Estimativa baseada em equipamentos de referência. Preços médios sujeitos a variação regional e frete.
            </p>
            <a
              href="/biblioteca"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0B4DA2] hover:underline print:hidden"
            >
              Comparar alternativas e fichas técnicas na Biblioteca
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right ring-1 ring-emerald-200">
            <p className="text-xs font-medium text-emerald-700">Estimativa de equipamentos</p>
            <p className="text-xl font-bold text-emerald-900">{BRL.format(totalEstimatedCost)}</p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {bomItems.length === 0 ? (
            <div className="col-span-full rounded-xl border border-blue-200 bg-blue-50/60 p-5 text-sm text-[#062044]">
              <p className="font-bold">
                Sistema On-Grid não necessário para este consumo
              </p>
              <p className="mt-1 text-xs text-slate-600">
                O consumo médio informado ({data.monthlyKwh} kWh/mês) é igual ou inferior ao custo de disponibilidade mínimo da concessionária ({getAvailabilityCostKwh(data.phase)} kWh/mês). Por isso nenhum equipamento foi recomendado.
              </p>
            </div>
          ) : (
            bomItems.map((item) => (
            <div
              key={item.id}
              className="flex gap-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-12 w-12 shrink-0 rounded-xl bg-white object-cover shadow-sm ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
                  <CategoryIcon category={item.category} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {CATEGORY_LABEL[item.category]} • {item.brand}
                    </p>
                    <h4 className="font-bold text-slate-900">{item.name}</h4>
                  </div>
                  <span className="shrink-0 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                    {item.qty}×
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.summary}</p>
                {item.notes && (
                  <p className="mt-1.5 text-xs font-medium text-blue-700">{item.notes}</p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-xs">
                  <span className="text-slate-500">
                    {item.unitPrice > 0
                      ? `Unit.: ${BRL.format(item.unitPrice)}`
                      : 'Preço sob consulta'}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900">
                      {item.totalPrice > 0
                        ? `Total: ${BRL.format(item.totalPrice)}`
                        : 'Cotar item'}
                    </span>
                    {(() => {
                      const catalogMatch = liveCatalog.find(
                        (eq) => eq.id === item.equipmentId
                      );
                      const hasSpecs =
                        catalogMatch &&
                        catalogMatch.specs &&
                        Object.keys(catalogMatch.specs).length > 0;
                      if (!hasSpecs) return null;
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedSpecItem({
                              bom: item,
                              specs: catalogMatch.specs,
                            })
                          }
                          className="no-print inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#062044] transition hover:border-[#0B4DA2] hover:bg-blue-50 hover:text-[#0B4DA2]"
                        >
                          <FileText className="h-3 w-3" />
                          Ficha técnica
                        </button>
                      );
                    })()}
                    {item.buyUrl && (
                      <a
                        href={item.buyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="no-print inline-flex items-center gap-1 rounded-lg bg-[#0B4DA2] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#062044]"
                      >
                        <ShoppingCart className="h-3 w-3" />
                        Ver oferta
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
            ))
          )}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          * Não inclui mão de obra de instalação, projeto/ART/TRT (no On-Grid) nem itens menores de infraestrutura (eletrodutos, conectores extras, hastes de aterramento).
        </p>
      </div>

      {/* Guia Técnico / Passo a Passo */}
      <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-bold text-slate-900">
            {getChecklistTitle(data.detailLevel)}
          </h3>
        </div>
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-xl border border-slate-200 bg-slate-50/40 p-4"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                  {index + 1}
                </span>
                <div>
                  <h4 className="font-bold text-slate-900">{step.title}</h4>
                  <p className="mt-1 text-sm text-slate-600">
                    {data.detailLevel === 'tecnico' ? step.technicalText : step.clientText}
                  </p>
                  {step.safetyNote && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {step.safetyNote}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legislação e Normas */}
      <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-amber-600" />
          <h3 className="text-lg font-bold text-slate-900">
            Legislação e Normas Aplicáveis ({isOnGrid ? 'On-Grid' : 'Off-Grid'})
          </h3>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {filteredRegulations.map((reg) => (
            <div key={reg.id} className="flex flex-col justify-between rounded-xl border border-slate-200 p-4">
              <div>
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                  {reg.tag}
                </span>
                <h4 className="mt-2 font-bold text-slate-900">{reg.title}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{reg.summary}</p>
              </div>
              {reg.sourceUrl && (
                <a
                  href={reg.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="no-print mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Consultar fonte oficial
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Comparador On-Grid vs Off-Grid */}
      <SystemComparator
        currentType={data.systemType}
        hsp={data.hsp}
        state={data.state}
      />

      {/* Simulador de Expansão em Etapas */}
      <ExpansionSimulator
        systemType={data.systemType}
        panelCount={
          isHybrid && onGridResult && offGridResult
            ? Math.max(onGridResult.panelCount, offGridResult.panelCount)
            : isOnGrid
              ? (onGridResult?.panelCount ?? 0)
              : (offGridResult?.panelCount ?? 0)
        }
        panelPowerWatts={data.panelPowerWatts}
        totalEstimatedCost={totalEstimatedCost}
        batteryAh={hasBattery ? offGridResult?.batteryBankAh : undefined}
        batteryVoltage={hasBattery ? data.batteryVoltage : undefined}
      />

      {/* Escolha DIY vs Instaladores/Empresas da Região */}
      <InstallerMatcher
        defaultState={data.state}
        defaultCity={data.city}
        systemType={data.systemType}
        projectTitle={data.projectTitle || 'Projeto Solar Fotovya'}
        onOpenQuoteModal={() => setIsQuoteOpen(true)}
        onOpenRegisterInstaller={onOpenRegisterInstaller}
      />

      <div className="no-print flex items-center justify-center gap-2 pb-4 text-xs text-slate-500">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Projeto calculado com fórmulas de referência. Sempre valide com um engenheiro ou técnico habilitado antes da compra.
      </div>

      <QuoteRequestModal
        isOpen={isQuoteOpen}
        onClose={() => setIsQuoteOpen(false)}
        systemType={data.systemType}
        state={data.state}
        city={data.city}
        recommendedKwp={
          isOnGrid
            ? onGridResult?.actualKwp
            : offGridResult
              ? Number((offGridResult.actualPanelsWp / 1000).toFixed(2))
              : undefined
        }
        dailyWh={!isOnGrid ? offGridResult?.dailyWh : undefined}
        estimatedCost={totalEstimatedCost}
        initialNotes={data.clientNotes}
      />

      {/* Modal de Ficha Técnica */}
      {selectedSpecItem && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedSpecItem(null)}
              aria-label="Fechar ficha técnica"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFA000]">
              {CATEGORY_LABEL[selectedSpecItem.bom.category]} • {selectedSpecItem.bom.brand}
            </span>
            <h3 className="mt-1 text-lg font-bold text-[#062044]">
              {selectedSpecItem.bom.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {selectedSpecItem.bom.summary}
            </p>

            <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50">
              {Object.entries(selectedSpecItem.specs).map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                >
                  <span className="text-slate-500">
                    {SPEC_LABELS[key] ?? key}
                  </span>
                  <strong className="text-right font-semibold text-[#062044]">
                    {formatSpecValue(key, val)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                Preço médio unitário:{' '}
                <strong className="text-sm text-[#062044]">
                  {BRL.format(selectedSpecItem.bom.unitPrice)}
                </strong>
              </div>
              {selectedSpecItem.bom.buyUrl ? (
                <a
                  href={selectedSpecItem.bom.buyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4DA2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#062044]"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Ver oferta
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedSpecItem(null)}
                  className="rounded-xl bg-[#062044] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B4DA2]"
                >
                  Fechar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: 'blue' | 'amber' | 'emerald' | 'slate';
}) {
  const styles = {
    blue: 'border-blue-200 bg-blue-50/50 text-blue-900',
    amber: 'border-amber-200 bg-amber-50/50 text-amber-900',
    emerald: 'border-emerald-200 bg-emerald-50/50 text-emerald-900',
    slate: 'border-slate-200 bg-white text-slate-900',
  };

  return (
    <div className={`print-shadow-none rounded-2xl border p-5 shadow-sm ${styles[accent]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-slate-600">{sub}</p>
    </div>
  );
}

function DiagramNode({
  title,
  detail,
  color,
}: {
  title: string;
  detail: string;
  color: 'amber' | 'red' | 'blue' | 'emerald';
}) {
  const colors = {
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    red: 'border-red-200 bg-red-50 text-red-900',
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  };
  return (
    <div className={`flex-1 rounded-xl border p-3 text-center ${colors[color]}`}>
      <p className="text-sm font-bold">{title}</p>
      <p className="mt-0.5 text-xs opacity-80">{detail}</p>
    </div>
  );
}
