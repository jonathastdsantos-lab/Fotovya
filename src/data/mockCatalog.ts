import type { ApplianceLoad, BatteryType, GridPhase, RoofType } from '../utils/solarCalculator';

export type EquipmentCategory =
  | 'painel'
  | 'inversor_on_grid'
  | 'inversor_off_grid'
  | 'bateria'
  | 'controlador'
  | 'protecao'
  | 'cabo'
  | 'estrutura';

export interface StateIrradiation {
  state: string;
  name: string;
  hsp: number;
  region: string;
}

export interface CatalogEquipment {
  id: string;
  category: EquipmentCategory;
  brand: string;
  model: string;
  specs: Record<string, string | number | boolean>;
  priceAvg: number;
  imageUrl?: string | null;
  buyUrl?: string | null;
  summary: string;
}

export const BRAZIL_STATES_HSP: StateIrradiation[] = [
  { state: 'CE', name: 'Ceará', hsp: 5.75, region: 'Nordeste' },
  { state: 'RN', name: 'Rio Grande do Norte', hsp: 5.7, region: 'Nordeste' },
  { state: 'BA', name: 'Bahia', hsp: 5.65, region: 'Nordeste' },
  { state: 'PI', name: 'Piauí', hsp: 5.65, region: 'Nordeste' },
  { state: 'PB', name: 'Paraíba', hsp: 5.6, region: 'Nordeste' },
  { state: 'PE', name: 'Pernambuco', hsp: 5.55, region: 'Nordeste' },
  { state: 'SE', name: 'Sergipe', hsp: 5.4, region: 'Nordeste' },
  { state: 'AL', name: 'Alagoas', hsp: 5.35, region: 'Nordeste' },
  { state: 'DF', name: 'Distrito Federal', hsp: 5.3, region: 'Centro-Oeste' },
  { state: 'GO', name: 'Goiás', hsp: 5.25, region: 'Centro-Oeste' },
  { state: 'TO', name: 'Tocantins', hsp: 5.25, region: 'Norte' },
  { state: 'MT', name: 'Mato Grosso', hsp: 5.2, region: 'Centro-Oeste' },
  { state: 'MG', name: 'Minas Gerais', hsp: 5.15, region: 'Sudeste' },
  { state: 'MS', name: 'Mato Grosso do Sul', hsp: 5.1, region: 'Centro-Oeste' },
  { state: 'MA', name: 'Maranhão', hsp: 5.05, region: 'Nordeste' },
  { state: 'ES', name: 'Espírito Santo', hsp: 4.85, region: 'Sudeste' },
  { state: 'PA', name: 'Pará', hsp: 4.8, region: 'Norte' },
  { state: 'RR', name: 'Roraima', hsp: 5.1, region: 'Norte' },
  { state: 'AP', name: 'Amapá', hsp: 4.95, region: 'Norte' },
  { state: 'RO', name: 'Rondônia', hsp: 4.8, region: 'Norte' },
  { state: 'AC', name: 'Acre', hsp: 4.7, region: 'Norte' },
  { state: 'AM', name: 'Amazonas', hsp: 4.6, region: 'Norte' },
  { state: 'RJ', name: 'Rio de Janeiro', hsp: 4.7, region: 'Sudeste' },
  { state: 'SP', name: 'São Paulo', hsp: 4.55, region: 'Sudeste' },
  { state: 'PR', name: 'Paraná', hsp: 4.35, region: 'Sul' },
  { state: 'SC', name: 'Santa Catarina', hsp: 4.25, region: 'Sul' },
  { state: 'RS', name: 'Rio Grande do Sul', hsp: 4.2, region: 'Sul' },
];

export const ROOF_TYPE_LABELS: Record<RoofType, { label: string; note: string }> = {
  ceramico: {
    label: 'Telhado Cerâmico',
    note: 'Usa ganchos ajustáveis e trilhos de alumínio sob as telhas.',
  },
  fibrocimento: {
    label: 'Fibrocimento',
    note: 'Usa parafusos prisioneiros com borracha de vedação EPDM.',
  },
  metalico: {
    label: 'Telhado Metálico',
    note: 'Fixação leve com mini-trilhos e vedação contra infiltração.',
  },
  laje: {
    label: 'Laje',
    note: 'Requer triângulos de inclinação para melhor aproveitamento solar.',
  },
  solo: {
    label: 'Solo',
    note: 'Estrutura robusta com estacas/fundações em concreto.',
  },
};

export const PHASE_LABELS: Record<GridPhase, string> = {
  monofasico: 'Monofásico (taxa mín. 30 kWh)',
  bifasico: 'Bifásico (taxa mín. 50 kWh)',
  trifasico: 'Trifásico (taxa mín. 100 kWh)',
};

export const APPLIANCE_PRESETS: Array<Omit<ApplianceLoad, 'id'>> = [
  { name: 'Geladeira Duplex', qty: 1, watts: 150, hoursPerDay: 8, surgeFactor: 4, simultaneous: true },
  { name: 'Lâmpada LED 9W', qty: 10, watts: 9, hoursPerDay: 5, surgeFactor: 1, simultaneous: true },
  { name: 'TV Smart 43"', qty: 1, watts: 100, hoursPerDay: 5, surgeFactor: 1, simultaneous: true },
  { name: 'Modem / Roteador', qty: 1, watts: 15, hoursPerDay: 24, surgeFactor: 1, simultaneous: true },
  { name: 'Ventilador de Mesa', qty: 2, watts: 65, hoursPerDay: 6, surgeFactor: 1.5, simultaneous: true },
  { name: 'Motor de Portão', qty: 1, watts: 350, hoursPerDay: 0.2, surgeFactor: 4, simultaneous: false },
  { name: 'Bomba d’água 1/2 CV', qty: 1, watts: 370, hoursPerDay: 1, surgeFactor: 4, simultaneous: false },
  { name: 'Notebook / PC', qty: 1, watts: 65, hoursPerDay: 6, surgeFactor: 1, simultaneous: true },
];

export const MOCK_EQUIPMENT_CATALOG: CatalogEquipment[] = [
  // Painéis
  {
    id: 'panel-550',
    category: 'painel',
    brand: 'Canadian Solar',
    model: 'HiKu6 550W Mono PERC',
    specs: { power_w: 550, voc: 49.8, isc: 14.0, efficiency: '21.3%' },
    priceAvg: 680,
    summary: '550W • Mono PERC • Garantia 25 anos linear',
  },
  {
    id: 'panel-580',
    category: 'painel',
    brand: 'Jinko Solar',
    model: 'Tiger Neo 580W N-Type',
    specs: { power_w: 580, voc: 51.2, isc: 14.4, efficiency: '22.4%' },
    priceAvg: 760,
    summary: '580W • N-Type Bifacial • Alta eficiência',
  },

  // Inversores On-Grid
  {
    id: 'inv-on-3k',
    category: 'inversor_on_grid',
    brand: 'Deye',
    model: 'SUN-3K-G04 (3 kW)',
    specs: { power_kw: 3.0, phase: 'monofasico', voltage: 220, mppt: 1 },
    priceAvg: 2450,
    summary: '3 kW • 1 MPPT • Wi-Fi integrado • IP65',
  },
  {
    id: 'inv-on-5k',
    category: 'inversor_on_grid',
    brand: 'Growatt',
    model: 'MIN 5000TL-X (5 kW)',
    specs: { power_kw: 5.0, phase: 'monofasico', voltage: 220, mppt: 2 },
    priceAvg: 3900,
    summary: '5 kW • 2 MPPTs • Monitoramento via app',
  },
  {
    id: 'inv-on-8k',
    category: 'inversor_on_grid',
    brand: 'Sungrow',
    model: 'SG8.0RS (8 kW)',
    specs: { power_kw: 8.0, phase: 'monofasico', voltage: 220, mppt: 3 },
    priceAvg: 6400,
    summary: '8 kW • 3 MPPTs • Proteção AFCI integrada',
  },
  {
    id: 'inv-on-15k',
    category: 'inversor_on_grid',
    brand: 'Deye',
    model: 'SUN-15K-G05 (15 kW Trifásico)',
    specs: { power_kw: 15.0, phase: 'trifasico', voltage: 380, mppt: 2 },
    priceAvg: 10800,
    summary: '15 kW • Trifásico • 2 MPPTs de alta corrente',
  },

  // Inversores Off-Grid (Onda Senoidal Pura)
  {
    id: 'inv-off-1500-12',
    category: 'inversor_off_grid',
    brand: 'Epever',
    model: 'IPower Plus 1500W 12V/220V',
    specs: { continuous_w: 1500, peak_w: 3000, battery_v: 12, output_v: 220 },
    priceAvg: 1490,
    summary: '1500W contínuos • 3000W pico • Onda senoidal pura',
  },
  {
    id: 'inv-off-2000-24',
    category: 'inversor_off_grid',
    brand: 'Epever',
    model: 'IPower Plus 2000W 24V/220V',
    specs: { continuous_w: 2000, peak_w: 4000, battery_v: 24, output_v: 220 },
    priceAvg: 1850,
    summary: '2000W contínuos • 4000W pico • Onda senoidal pura',
  },
  {
    id: 'inv-off-3000-48',
    category: 'inversor_off_grid',
    brand: 'Epever',
    model: 'IPower Plus 3000W 48V/220V',
    specs: { continuous_w: 3000, peak_w: 6000, battery_v: 48, output_v: 220 },
    priceAvg: 2600,
    summary: '3000W contínuos • 6000W pico • Onda senoidal pura',
  },
  {
    id: 'inv-off-5000-48',
    category: 'inversor_off_grid',
    brand: 'Growatt',
    model: 'SPF 5000 ES (5000W 48V)',
    specs: { continuous_w: 5000, peak_w: 10000, battery_v: 48, output_v: 220 },
    priceAvg: 4800,
    summary: '5000W contínuos • 10000W pico • MPPT integrado',
  },

  // Controladores MPPT
  {
    id: 'ctrl-40a',
    category: 'controlador',
    brand: 'Epever',
    model: 'Tracer 4215BN MPPT 40A',
    specs: { max_amps: 40, max_pv_v: 150, battery_v: '12/24' },
    priceAvg: 890,
    summary: '40A MPPT • Até 150V Voc • 12/24V auto',
  },
  {
    id: 'ctrl-60a',
    category: 'controlador',
    brand: 'Epever',
    model: 'Tracer 6415AN MPPT 60A',
    specs: { max_amps: 60, max_pv_v: 150, battery_v: '12/24/36/48' },
    priceAvg: 1350,
    summary: '60A MPPT • Até 150V Voc • 12/24/36/48V auto',
  },
  {
    id: 'ctrl-100a',
    category: 'controlador',
    brand: 'Epever',
    model: 'Tracer 10415AN MPPT 100A',
    specs: { max_amps: 100, max_pv_v: 150, battery_v: '12/24/36/48' },
    priceAvg: 2490,
    summary: '100A MPPT • Alta capacidade • Display LCD',
  },

  // Baterias
  {
    id: 'bat-lfp-48',
    category: 'bateria',
    brand: 'Deye',
    model: 'SE-G5.1 Pro LiFePO4 48V 100Ah',
    specs: { voltage: 48, ah: 100, kwh: 5.12, type: 'litio_lifepo4' },
    priceAvg: 8900,
    summary: '5,12 kWh • LiFePO4 • 6000+ ciclos • BMS integrado',
  },
  {
    id: 'bat-lfp-24',
    category: 'bateria',
    brand: 'Unipower',
    model: 'UPLFP24-100 LiFePO4 24V 100Ah',
    specs: { voltage: 24, ah: 100, kwh: 2.56, type: 'litio_lifepo4' },
    priceAvg: 4800,
    summary: '2,56 kWh • LiFePO4 • Compacta para bancos 24V',
  },
  {
    id: 'bat-lfp-12',
    category: 'bateria',
    brand: 'Unipower',
    model: 'UPLFP12-100 LiFePO4 12V 100Ah',
    specs: { voltage: 12, ah: 100, kwh: 1.28, type: 'litio_lifepo4' },
    priceAvg: 2550,
    summary: '1,28 kWh • LiFePO4 • Leve e longa vida útil',
  },
  {
    id: 'bat-pb-220',
    category: 'bateria',
    brand: 'Moura Solar',
    model: '12MS234 Estacionária 12V 220Ah',
    specs: { voltage: 12, ah: 220, kwh: 2.64, type: 'chumbo_estacionaria' },
    priceAvg: 1650,
    summary: '12V 220Ah • Chumbo-ácido estacionária • DoD 50%',
  },

  // Proteção, Cabos e Estrutura
  {
    id: 'prot-sb-2e',
    category: 'protecao',
    brand: 'Clamper',
    model: 'String Box Solar 2 Entradas 1000V',
    specs: { dps: true, breaker: true, max_v: 1000 },
    priceAvg: 590,
    summary: 'DPS Classe II + Disjuntor/Seccionadora CC',
  },
  {
    id: 'cable-solar-6mm',
    category: 'cabo',
    brand: 'Conduspar',
    model: 'Cabo Solar 6mm² (Rolo 50m Vermelho/Preto)',
    specs: { gauge_mm2: 6, voltage_v: 1800, uv_resistant: true },
    priceAvg: 480,
    summary: 'Dupla isolação • Proteção UV • NBR 16612',
  },
  {
    id: 'struct-kit-4',
    category: 'estrutura',
    brand: 'Romagnole',
    model: 'Kit Estrutura Alumínio (p/ 4 placas)',
    specs: { panels_per_kit: 4, material: 'Alumínio anodizado' },
    priceAvg: 720,
    summary: 'Trilhos, grampos intermediários/finais e fixadores',
  },
];

export interface RecommendedBomItem {
  id: string;
  equipmentId: string;
  category: EquipmentCategory;
  name: string;
  brand: string;
  summary: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  imageUrl?: string | null;
  buyUrl?: string | null;
  notes?: string;
}

export function selectPanelByPower(catalog: CatalogEquipment[], targetWatts: number): CatalogEquipment {
  const panels = catalog.filter((item) => item.category === 'painel');
  const exact = panels.find((p) => Number(p.specs.power_w) === targetWatts);
  if (exact) return exact;
  return panels.sort(
    (a, b) =>
      Math.abs(Number(a.specs.power_w) - targetWatts) -
      Math.abs(Number(b.specs.power_w) - targetWatts)
  )[0] ?? MOCK_EQUIPMENT_CATALOG[0];
}

export function buildOnGridBom(
  catalog: CatalogEquipment[],
  params: {
    panelPowerWatts: number;
    panelCount: number;
    minInverterKw: number;
    roofType: RoofType;
  }
): RecommendedBomItem[] {
  // Não recomenda inversor, string box ou cabos se o consumo <= taxa mínima
  if (params.panelCount <= 0) {
    return [];
  }

  const items: RecommendedBomItem[] = [];
  const panel = selectPanelByPower(catalog, params.panelPowerWatts);

  if (params.panelCount > 0) {
    items.push({
      id: `bom-${panel.id}`,
      equipmentId: panel.id,
      category: 'painel',
      name: panel.model,
      brand: panel.brand,
      summary: panel.summary,
      qty: params.panelCount,
      unitPrice: panel.priceAvg,
      totalPrice: panel.priceAvg * params.panelCount,
      imageUrl: panel.imageUrl,
      buyUrl: panel.buyUrl,
      notes: `${((params.panelCount * Number(panel.specs.power_w || params.panelPowerWatts)) / 1000).toFixed(2)} kWp instalados`,
    });
  }

  const inverters = catalog
    .filter((i) => i.category === 'inversor_on_grid')
    .sort((a, b) => Number(a.specs.power_kw) - Number(b.specs.power_kw));

  const chosenInverter =
    inverters.find((inv) => Number(inv.specs.power_kw) >= params.minInverterKw) ??
    inverters[inverters.length - 1];

  if (chosenInverter) {
    const qty = Math.max(
      1,
      Math.ceil(params.minInverterKw / Math.max(Number(chosenInverter.specs.power_kw), 1))
    );
    items.push({
      id: `bom-${chosenInverter.id}`,
      equipmentId: chosenInverter.id,
      category: 'inversor_on_grid',
      name: chosenInverter.model,
      brand: chosenInverter.brand,
      summary: chosenInverter.summary,
      qty,
      unitPrice: chosenInverter.priceAvg,
      totalPrice: chosenInverter.priceAvg * qty,
      imageUrl: chosenInverter.imageUrl,
      buyUrl: chosenInverter.buyUrl,
      notes: qty > 1 ? 'Combinação em paralelo para atender a potência.' : 'Compatível com overloading calculado.',
    });
  }

  const stringBox = catalog.find((i) => i.category === 'protecao');
  if (stringBox) {
    const qty = Math.max(1, Math.ceil(params.panelCount / 14));
    items.push({
      id: `bom-${stringBox.id}`,
      equipmentId: stringBox.id,
      category: 'protecao',
      name: stringBox.model,
      brand: stringBox.brand,
      summary: stringBox.summary,
      qty,
      unitPrice: stringBox.priceAvg,
      totalPrice: stringBox.priceAvg * qty,
      imageUrl: stringBox.imageUrl,
      buyUrl: stringBox.buyUrl,
      notes: 'Proteção obrigatória contra surtos CC e seccionamento.',
    });
  }

  const cable = catalog.find((i) => i.category === 'cabo');
  if (cable) {
    const qty = Math.max(1, Math.ceil(params.panelCount / 10));
    items.push({
      id: `bom-${cable.id}`,
      equipmentId: cable.id,
      category: 'cabo',
      name: cable.model,
      brand: cable.brand,
      summary: cable.summary,
      qty,
      unitPrice: cable.priceAvg,
      totalPrice: cable.priceAvg * qty,
      imageUrl: cable.imageUrl,
      buyUrl: cable.buyUrl,
      notes: 'Considerar conectores MC4 originais nas emendas.',
    });
  }

  const structure = catalog.find((i) => i.category === 'estrutura');
  if (structure && params.panelCount > 0) {
    const qty = Math.ceil(params.panelCount / Number(structure.specs.panels_per_kit || 4));
    items.push({
      id: `bom-${structure.id}`,
      equipmentId: structure.id,
      category: 'estrutura',
      name: structure.model,
      brand: structure.brand,
      summary: structure.summary,
      qty,
      unitPrice: structure.priceAvg,
      totalPrice: structure.priceAvg * qty,
      imageUrl: structure.imageUrl,
      buyUrl: structure.buyUrl,
      notes: `Adaptado para fixação em ${ROOF_TYPE_LABELS[params.roofType].label.toLowerCase()}.`,
    });
  }

  return items;
}

export function buildOffGridBom(
  catalog: CatalogEquipment[],
  params: {
    panelPowerWatts: number;
    panelCount: number;
    batteryType: BatteryType;
    batteryVoltage: 12 | 24 | 48;
    batteryBankWh: number;
    minControllerAmps: number;
    minInverterContinuousWatts: number;
    minInverterPeakWatts: number;
    roofType: RoofType;
  }
): RecommendedBomItem[] {
  const items: RecommendedBomItem[] = [];
  const panel = selectPanelByPower(catalog, params.panelPowerWatts);

  if (params.panelCount > 0) {
    items.push({
      id: `bom-${panel.id}`,
      equipmentId: panel.id,
      category: 'painel',
      name: panel.model,
      brand: panel.brand,
      summary: panel.summary,
      qty: params.panelCount,
      unitPrice: panel.priceAvg,
      totalPrice: panel.priceAvg * params.panelCount,
      imageUrl: panel.imageUrl,
      buyUrl: panel.buyUrl,
      notes: `${params.panelCount * Number(panel.specs.power_w || params.panelPowerWatts)} Wp de geração`,
    });
  }

  // Seleção de baterias
  const compatibleBatteries = catalog.filter(
    (item) => item.category === 'bateria' && item.specs.type === params.batteryType
  );

  let chosenBattery =
    compatibleBatteries.find((b) => Number(b.specs.voltage) === params.batteryVoltage) ??
    compatibleBatteries[0];

  if (chosenBattery) {
    const batVoltage = Number(chosenBattery.specs.voltage || 12);
    const batKwh = Number(chosenBattery.specs.kwh || 2.5);
    const seriesCount = Math.max(1, Math.round(params.batteryVoltage / batVoltage));
    const requiredTotalKwh = params.batteryBankWh / 1000;
    const minByEnergy = Math.max(1, Math.ceil(requiredTotalKwh / batKwh));
    const parallelStrings = Math.max(1, Math.ceil(minByEnergy / seriesCount));
    const totalBatteries = seriesCount * parallelStrings;

    items.push({
      id: `bom-${chosenBattery.id}`,
      equipmentId: chosenBattery.id,
      category: 'bateria',
      name: chosenBattery.model,
      brand: chosenBattery.brand,
      summary: chosenBattery.summary,
      qty: totalBatteries,
      unitPrice: chosenBattery.priceAvg,
      totalPrice: chosenBattery.priceAvg * totalBatteries,
      imageUrl: chosenBattery.imageUrl,
      buyUrl: chosenBattery.buyUrl,
      notes:
        seriesCount > 1
          ? `${seriesCount} em série × ${parallelStrings} em paralelo (${params.batteryVoltage}V).`
          : `${totalBatteries} módulo(s) em paralelo (${params.batteryVoltage}V).`,
    });
  }

  // Controlador MPPT compatível com tensão do banco e corrente mínima
  const controllers = catalog
    .filter((i) => {
      if (i.category !== 'controlador') return false;
      const supported = String(i.specs.battery_v ?? '').split('/').map((v) => v.trim());
      if (supported.length > 0 && supported[0] !== '') {
        return supported.includes(String(params.batteryVoltage));
      }
      return true;
    })
    .sort((a, b) => Number(a.specs.max_amps) - Number(b.specs.max_amps));

  const fallbackControllers =
    controllers.length > 0
      ? controllers
      : catalog
          .filter((i) => i.category === 'controlador')
          .sort((a, b) => Number(a.specs.max_amps) - Number(b.specs.max_amps));

  const chosenController =
    fallbackControllers.find((c) => Number(c.specs.max_amps) >= params.minControllerAmps) ??
    fallbackControllers[fallbackControllers.length - 1];

  if (chosenController) {
    const qty = Math.max(
      1,
      Math.ceil(params.minControllerAmps / Math.max(Number(chosenController.specs.max_amps), 1))
    );
    items.push({
      id: `bom-${chosenController.id}`,
      equipmentId: chosenController.id,
      category: 'controlador',
      name: chosenController.model,
      brand: chosenController.brand,
      summary: chosenController.summary,
      qty,
      unitPrice: chosenController.priceAvg,
      totalPrice: chosenController.priceAvg * qty,
      imageUrl: chosenController.imageUrl,
      buyUrl: chosenController.buyUrl,
      notes: `Corrente mínima calculada: ${params.minControllerAmps}A (com margem de 25%).`,
    });
  }

  // Inversor Off-Grid — deve respeitar rigorosamente a tensão do banco (battery_v)
  const offInvertersByVoltage = catalog
    .filter(
      (i) =>
        i.category === 'inversor_off_grid' &&
        Number(i.specs.battery_v) === params.batteryVoltage
    )
    .sort((a, b) => Number(a.specs.continuous_w) - Number(b.specs.continuous_w));

  const chosenInverter =
    offInvertersByVoltage.find(
      (inv) =>
        Number(inv.specs.continuous_w) >= params.minInverterContinuousWatts &&
        Number(inv.specs.peak_w) >= params.minInverterPeakWatts
    ) ??
    offInvertersByVoltage.find(
      (inv) => Number(inv.specs.continuous_w) >= params.minInverterContinuousWatts
    ) ??
    offInvertersByVoltage[offInvertersByVoltage.length - 1];

  if (chosenInverter) {
    items.push({
      id: `bom-${chosenInverter.id}`,
      equipmentId: chosenInverter.id,
      category: 'inversor_off_grid',
      name: chosenInverter.model,
      brand: chosenInverter.brand,
      summary: chosenInverter.summary,
      qty: 1,
      unitPrice: chosenInverter.priceAvg,
      totalPrice: chosenInverter.priceAvg,
      imageUrl: chosenInverter.imageUrl,
      buyUrl: chosenInverter.buyUrl,
      notes: `Compatível com banco ${params.batteryVoltage}V e pico de ${params.minInverterPeakWatts}W.`,
    });
  } else {
    items.push({
      id: `bom-inv-off-needed-${params.batteryVoltage}`,
      equipmentId: '',
      category: 'inversor_off_grid',
      name: `Inversor Onda Senoidal Pura ${params.batteryVoltage}V (mín. ${params.minInverterContinuousWatts}W)`,
      brand: 'Especificação recomendada',
      summary: `Mín. ${params.minInverterContinuousWatts}W contínuos • ${params.minInverterPeakWatts}W de pico • Entrada ${params.batteryVoltage}V`,
      qty: 1,
      unitPrice: 0,
      totalPrice: 0,
      notes: `Nenhum inversor ${params.batteryVoltage}V cadastrado no catálogo ainda. Considere usar banco 48V ou cotar este modelo ${params.batteryVoltage}V.`,
    });
  }

  const stringBox = catalog.find((i) => i.category === 'protecao');
  if (stringBox) {
    items.push({
      id: `bom-${stringBox.id}`,
      equipmentId: stringBox.id,
      category: 'protecao',
      name: stringBox.model,
      brand: stringBox.brand,
      summary: stringBox.summary,
      qty: 1,
      unitPrice: stringBox.priceAvg,
      totalPrice: stringBox.priceAvg,
      imageUrl: stringBox.imageUrl,
      buyUrl: stringBox.buyUrl,
      notes: 'Adicionar também disjuntor/fusível NH entre bateria e inversor.',
    });
  }

  const cable = catalog.find((i) => i.category === 'cabo');
  if (cable) {
    const qty = Math.max(1, Math.ceil(params.panelCount / 8));
    items.push({
      id: `bom-${cable.id}`,
      equipmentId: cable.id,
      category: 'cabo',
      name: cable.model,
      brand: cable.brand,
      summary: cable.summary,
      qty,
      unitPrice: cable.priceAvg,
      totalPrice: cable.priceAvg * qty,
      imageUrl: cable.imageUrl,
      buyUrl: cable.buyUrl,
      notes: 'Para baterias, usar cabos flexíveis de maior bitola (25–50mm²).',
    });
  }

  const structure = catalog.find((i) => i.category === 'estrutura');
  if (structure && params.panelCount > 0) {
    const qty = Math.ceil(params.panelCount / Number(structure.specs.panels_per_kit || 4));
    items.push({
      id: `bom-${structure.id}`,
      equipmentId: structure.id,
      category: 'estrutura',
      name: structure.model,
      brand: structure.brand,
      summary: structure.summary,
      qty,
      unitPrice: structure.priceAvg,
      totalPrice: structure.priceAvg * qty,
      imageUrl: structure.imageUrl,
      buyUrl: structure.buyUrl,
      notes: `Estrutura indicada para ${ROOF_TYPE_LABELS[params.roofType].label.toLowerCase()}.`,
    });
  }

  return items;
}
