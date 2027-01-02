export type SystemType = 'on_grid' | 'off_grid' | 'hibrido';
export type GridPhase = 'monofasico' | 'bifasico' | 'trifasico';
export type BatteryType = 'chumbo_estacionaria' | 'litio_lifepo4';
export type RoofType = 'ceramico' | 'fibrocimento' | 'metalico' | 'laje' | 'solo';
export type DetailLevel = 'cliente' | 'tecnico';

export interface OnGridInput {
  monthlyKwh: number;
  phase: GridPhase;
  hsp: number;
  panelPowerWatts: number;
  performanceRatio?: number;
  inverterOverload?: number;
}

export interface OnGridResult {
  netMonthlyKwh: number;
  dailyKwh: number;
  requiredKwp: number;
  panelCount: number;
  actualKwp: number;
  minInverterKw: number;
  estimatedMonthlyGenerationKwh: number;
  estimatedAreaM2: number;
}

export interface ApplianceLoad {
  id: string;
  name: string;
  qty: number;
  watts: number;
  hoursPerDay: number;
  surgeFactor?: number;
  simultaneous?: boolean;
}

export interface OffGridInput {
  loads: ApplianceLoad[];
  hsp: number;
  panelPowerWatts: number;
  autonomyDays: number;
  batteryVoltage: 12 | 24 | 48;
  batteryType: BatteryType;
  inverterEfficiency?: number;
  systemEfficiency?: number;
}

export interface OffGridResult {
  dailyWh: number;
  correctedDailyWh: number;
  batteryBankWh: number;
  batteryBankAh: number;
  requiredPanelsWp: number;
  panelCount: number;
  actualPanelsWp: number;
  minControllerAmps: number;
  minInverterContinuousWatts: number;
  minInverterPeakWatts: number;
  estimatedAreaM2: number;
  dodUsed: number;
}

const AVAILABILITY_COST_KWH: Record<GridPhase, number> = {
  monofasico: 30,
  bifasico: 50,
  trifasico: 100,
};

// Área aproximada média por módulo fotovoltaico de ~550W–580W (em m²)
const AVG_PANEL_AREA_M2 = 2.6;

export function getAvailabilityCostKwh(phase: GridPhase): number {
  return AVAILABILITY_COST_KWH[phase];
}

export function calculateOnGrid(input: OnGridInput): OnGridResult {
  const {
    monthlyKwh,
    phase,
    hsp,
    panelPowerWatts,
    performanceRatio = 0.8,
    inverterOverload = 1.2,
  } = input;

  const safeHsp = Math.max(hsp, 0.5);
  const safePanelWatts = Math.max(panelPowerWatts, 100);
  const minCost = AVAILABILITY_COST_KWH[phase];

  const netMonthlyKwh = Math.max(monthlyKwh - minCost, 0);
  const dailyKwh = netMonthlyKwh / 30;

  const requiredKwp = dailyKwh / (safeHsp * performanceRatio);
  const panelCount = netMonthlyKwh > 0 ? Math.ceil((requiredKwp * 1000) / safePanelWatts) : 0;
  const actualKwp = (panelCount * safePanelWatts) / 1000;
  const minInverterKw = actualKwp / inverterOverload;
  const estimatedMonthlyGenerationKwh = actualKwp * safeHsp * performanceRatio * 30;
  const estimatedAreaM2 = panelCount * AVG_PANEL_AREA_M2;

  return {
    netMonthlyKwh: Number(netMonthlyKwh.toFixed(1)),
    dailyKwh: Number(dailyKwh.toFixed(2)),
    requiredKwp: Number(requiredKwp.toFixed(2)),
    panelCount,
    actualKwp: Number(actualKwp.toFixed(2)),
    minInverterKw: Number(minInverterKw.toFixed(2)),
    estimatedMonthlyGenerationKwh: Math.round(estimatedMonthlyGenerationKwh),
    estimatedAreaM2: Number(estimatedAreaM2.toFixed(1)),
  };
}

export function calculateOffGrid(input: OffGridInput): OffGridResult {
  const {
    loads,
    hsp,
    panelPowerWatts,
    autonomyDays,
    batteryVoltage,
    batteryType,
    inverterEfficiency = 0.9,
    systemEfficiency = 0.85,
  } = input;

  const safeHsp = Math.max(hsp, 0.5);
  const safePanelWatts = Math.max(panelPowerWatts, 100);
  const dod = batteryType === 'litio_lifepo4' ? 0.85 : 0.5;

  let dailyWh = 0;
  let totalSimultaneousWatts = 0;
  let maxExtraSurgeWatts = 0;

  for (const item of loads) {
    const qty = Math.max(item.qty, 0);
    const watts = Math.max(item.watts, 0);
    const hours = Math.max(item.hoursPerDay, 0);
    const itemWatts = qty * watts;

    dailyWh += itemWatts * hours;

    if (item.simultaneous !== false) {
      totalSimultaneousWatts += itemWatts;
    }

    const surge = item.surgeFactor ?? 1;
    if (surge > 1 && qty > 0) {
      // Considera o maior pico adicional isolado entre os aparelhos com motor
      const extraSurge = watts * (surge - 1);
      if (extraSurge > maxExtraSurgeWatts) {
        maxExtraSurgeWatts = extraSurge;
      }
    }
  }

  const correctedDailyWh = dailyWh / (inverterEfficiency * systemEfficiency);
  const batteryBankWh = (correctedDailyWh * Math.max(autonomyDays, 0.5)) / dod;
  const batteryBankAh = batteryBankWh / batteryVoltage;

  const requiredPanelsWp = correctedDailyWh / (safeHsp * 0.8);
  const panelCount = dailyWh > 0 ? Math.ceil(requiredPanelsWp / safePanelWatts) : 0;
  const actualPanelsWp = panelCount * safePanelWatts;

  // Margem de segurança de 25% no controlador de carga
  const minControllerAmps = Math.ceil((actualPanelsWp / batteryVoltage) * 1.25);

  // Margem de 25% para potência contínua do inversor
  const minInverterContinuousWatts = Math.ceil(totalSimultaneousWatts * 1.25);
  const minInverterPeakWatts = Math.ceil(totalSimultaneousWatts + maxExtraSurgeWatts);
  const estimatedAreaM2 = panelCount * AVG_PANEL_AREA_M2;

  return {
    dailyWh: Math.round(dailyWh),
    correctedDailyWh: Math.round(correctedDailyWh),
    batteryBankWh: Math.round(batteryBankWh),
    batteryBankAh: Math.ceil(batteryBankAh),
    requiredPanelsWp: Math.round(requiredPanelsWp),
    panelCount,
    actualPanelsWp,
    minControllerAmps,
    minInverterContinuousWatts,
    minInverterPeakWatts,
    estimatedAreaM2: Number(estimatedAreaM2.toFixed(1)),
    dodUsed: dod,
  };
}

export interface FinancialEstimateInput {
  estimatedMonthlyGenerationKwh: number;
  estimatedSystemCost: number;
  tariffPerKwh?: number;
  compensableRatio?: number;
}

export interface FinancialEstimateResult {
  monthlySavings: number;
  annualSavings: number;
  paybackYears: number;
  paybackMonths: number;
  twentyFiveYearSavings: number;
}

export function calculateOnGridFinancials(
  input: FinancialEstimateInput
): FinancialEstimateResult {
  const {
    estimatedMonthlyGenerationKwh,
    estimatedSystemCost,
    tariffPerKwh = 0.95,
    compensableRatio = 0.85,
  } = input;

  const monthlySavings =
    estimatedMonthlyGenerationKwh * tariffPerKwh * compensableRatio;
  const annualSavings = monthlySavings * 12;

  const paybackYears =
    annualSavings > 0 ? estimatedSystemCost / annualSavings : 0;
  const paybackMonths = Math.ceil(paybackYears * 12);

  // Projeção simples para 25 anos (vida útil típica dos painéis) descontando o investimento
  const twentyFiveYearSavings = annualSavings * 25 - estimatedSystemCost;

  return {
    monthlySavings: Number(monthlySavings.toFixed(2)),
    annualSavings: Number(annualSavings.toFixed(2)),
    paybackYears: Number(paybackYears.toFixed(1)),
    paybackMonths,
    twentyFiveYearSavings: Number(twentyFiveYearSavings.toFixed(2)),
  };
}
