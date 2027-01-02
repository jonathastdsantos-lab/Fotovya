export type ExtendedEquipmentCategory =
  | 'painel'
  | 'inversor_on_grid'
  | 'inversor_off_grid'
  | 'inversor_hibrido'
  | 'microinversor'
  | 'bateria'
  | 'estacao_portatil'
  | 'controlador'
  | 'protecao'
  | 'cabo'
  | 'estrutura'
  | 'monitoramento'
  | 'distribuicao'
  | 'aterramento'
  | 'bombeamento'
  | 'mobilidade_ev'
  | 'gerador'
  | 'ferramenta_epi'
  | 'usina';

export interface MacroCategory {
  id: string;
  label: string;
  description: string;
  dbCategories: ExtendedEquipmentCategory[];
  examples: string[];
}

export const MACRO_CATEGORIES: MacroCategory[] = [
  {
    id: 'geracao',
    label: 'Geração fotovoltaica',
    description: 'Módulos, células e painéis portáteis',
    dbCategories: ['painel'],
    examples: ['Monocristalino TOPCon', 'Bifacial', 'Half-cell', 'Flexível', 'Portátil'],
  },
  {
    id: 'conversao',
    label: 'Conversão de energia',
    description: 'Inversores string, microinversores, híbridos e off-grid',
    dbCategories: ['inversor_on_grid', 'inversor_off_grid', 'inversor_hibrido', 'microinversor'],
    examples: ['On-Grid String', 'Microinversor', 'Off-Grid Senoidal', 'Híbrido'],
  },
  {
    id: 'armazenamento',
    label: 'Armazenamento & Estações',
    description: 'Baterias LiFePO4, estacionárias, BMS e estações portáteis',
    dbCategories: ['bateria', 'estacao_portatil'],
    examples: ['LiFePO4 48V', 'AGM/GEL', 'Bluetti', 'EcoFlow', 'Anker SOLIX'],
  },
  {
    id: 'controladores',
    label: 'Controladores',
    description: 'MPPT, PWM e controladores de carga/bomba',
    dbCategories: ['controlador'],
    examples: ['MPPT 40–100A', 'MPPT Bluetooth', 'PWM'],
  },
  {
    id: 'protecao',
    label: 'Proteção elétrica',
    description: 'String box, disjuntores CC/CA, DPS, fusíveis e seccionadoras',
    dbCategories: ['protecao'],
    examples: ['String Box CC', 'DPS Tipo 1/2', 'Disjuntor CC', 'Fusível gPV', 'IDR/DR'],
  },
  {
    id: 'cabos',
    label: 'Cabos e conexões',
    description: 'Cabos solares, baterias, comunicação e conectores MC4',
    dbCategories: ['cabo'],
    examples: ['Cabo solar 6mm²', 'MC4', 'MC4 Y', 'Eletroduto', 'Terminal olhal'],
  },
  {
    id: 'estruturas',
    label: 'Estruturas',
    description: 'Suportes para telhado, laje, solo, carport e fixadores',
    dbCategories: ['estrutura'],
    examples: ['Cerâmico', 'Metálico', 'Fibrocimento', 'Laje', 'Solo', 'Carport'],
  },
  {
    id: 'monitoramento',
    label: 'Monitoramento e automação',
    description: 'Dataloggers, smart meters, sensores, EMS e SCADA',
    dbCategories: ['monitoramento'],
    examples: ['Datalogger Wi-Fi', 'Smart Meter', 'TC', 'Piranômetro', 'EMS'],
  },
  {
    id: 'distribuicao',
    label: 'Distribuição elétrica',
    description: 'Transformadores, quadros QGBT, barramentos e cubículos',
    dbCategories: ['distribuicao'],
    examples: ['Transformador', 'QGBT', 'Quadro de distribuição', 'Barramento'],
  },
  {
    id: 'aterramento',
    label: 'Aterramento e SPDA',
    description: 'Hastes, cobre nu, conectores e proteção atmosférica',
    dbCategories: ['aterramento'],
    examples: ['Haste terra', 'Cabo cobre nu', 'Captor SPDA', 'BEP'],
  },
  {
    id: 'bombeamento',
    label: 'Bombeamento solar',
    description: 'Bombas submersíveis, superfície, inversores e sensores',
    dbCategories: ['bombeamento'],
    examples: ['Submersível', 'Centrífuga', 'Inversor bomba', 'Boia elétrica'],
  },
  {
    id: 'mobilidade',
    label: 'Mobilidade elétrica (EV)',
    description: 'Wallbox, carregadores inteligentes e conectores Tipo 2/CCS',
    dbCategories: ['mobilidade_ev'],
    examples: ['Wallbox 7,4 kW', 'Wallbox 22 kW', 'Carregador V2H'],
  },
  {
    id: 'geradores',
    label: 'Fontes complementares',
    description: 'Geradores, ATS, aerogeradores e fontes auxiliares',
    dbCategories: ['gerador'],
    examples: ['Gerador Inverter', 'ATS', 'Aerogerador', 'Carregador DC-DC'],
  },
  {
    id: 'ferramentas',
    label: 'Ferramentas e EPIs',
    description: 'Instrumentos de medição, crimpagem MC4 e segurança',
    dbCategories: ['ferramenta_epi'],
    examples: ['Alicate MC4', 'Alicate amperímetro CC', 'Cinturão NR-35'],
  },
  {
    id: 'usinas',
    label: 'Usinas e industrial',
    description: 'Trackers, subestações, BESS contêiner e média tensão',
    dbCategories: ['usina'],
    examples: ['Inversor central', 'Tracker solar', 'BESS', 'Religador'],
  },
];

export const DB_CATEGORY_LABELS: Record<string, string> = {
  painel: 'Painel Solar',
  inversor_on_grid: 'Inversor On-Grid',
  inversor_off_grid: 'Inversor Off-Grid',
  inversor_hibrido: 'Inversor Híbrido',
  microinversor: 'Microinversor',
  bateria: 'Bateria',
  estacao_portatil: 'Estação Portátil',
  controlador: 'Controlador MPPT/PWM',
  protecao: 'Proteção / String Box',
  cabo: 'Cabo / Conector',
  estrutura: 'Estrutura de Fixação',
  monitoramento: 'Monitoramento / Automação',
  distribuicao: 'Distribuição / Transformador',
  aterramento: 'Aterramento / SPDA',
  bombeamento: 'Bombeamento Solar',
  mobilidade_ev: 'Mobilidade Elétrica (EV)',
  gerador: 'Gerador / Fonte Auxiliar',
  ferramenta_epi: 'Ferramenta / EPI',
  usina: 'Usina / Industrial',
};

export const SPEC_FIELD_LABELS: Record<string, string> = {
  power_w: 'Potência (W)',
  power_kw: 'Potência (kW)',
  voc: 'Voc (V)',
  vmp: 'Vmp (V)',
  isc: 'Isc (A)',
  imp: 'Imp (A)',
  efficiency: 'Eficiência (%)',
  cell_type: 'Tipo de célula',
  dimensions: 'Dimensões',
  weight_kg: 'Peso (kg)',
  ip_rating: 'Grau IP',
  warranty_years: 'Garantia (anos)',
  phase: 'Fase',
  voltage: 'Tensão (V)',
  mppt_count: 'MPPTs',
  max_dc_v: 'Tensão máx. CC (V)',
  continuous_w: 'Potência contínua (W)',
  peak_w: 'Potência de pico (W)',
  battery_v: 'Tensão da bateria (V)',
  output_v: 'Tensão de saída (V)',
  ah: 'Capacidade (Ah)',
  wh: 'Energia (Wh)',
  kwh: 'Energia (kWh)',
  dod_pct: 'DoD (%)',
  cycles: 'Ciclos de vida',
  type: 'Tipo / Tecnologia',
  bms: 'BMS',
  input_solar_w: 'Entrada solar máx. (W)',
  ups_eps: 'Função UPS/EPS',
  transfer_ms: 'Tempo transf. (ms)',
  max_amps: 'Corrente máx. (A)',
  max_pv_v: 'Tensão máx. FV (V)',
  dps: 'DPS integrado',
  breaker: 'Disjuntor integrado',
  max_v: 'Tensão máx. (V)',
  section_mm2: 'Seção (mm²)',
  color: 'Cor',
  roof_type: 'Tipo de telhado',
  panels_per_kit: 'Painéis por kit',
  flow_m3h: 'Vazão (m³/h)',
  head_mca: 'Altura manométrica (mca)',
  material: 'Material',
};

const SPEC_VALUE_LABELS: Record<string, string> = {
  litio_lifepo4: 'Lítio LiFePO4',
  chumbo_estacionaria: 'Chumbo estacionária',
  monofasico: 'Monofásico',
  bifasico: 'Bifásico',
  trifasico: 'Trifásico',
  ceramico: 'Cerâmico',
  metalico: 'Metálico',
  fibrocimento: 'Fibrocimento',
};

export const COMPATIBILITY_RULES = [
  { pair: 'Placa solar ↔ Inversor', check: 'Voc, Vmp, Imp e faixa de tensão MPPT' },
  { pair: 'Placa solar ↔ Controlador MPPT', check: 'Tensão máxima FV e corrente de entrada' },
  { pair: 'Inversor ↔ Bateria', check: 'Tensão nominal, corrente, BMS e protocolo CAN/RS485' },
  { pair: 'Bateria ↔ Bateria', check: 'Compatibilidade de série/paralelo e mesma química' },
  { pair: 'Inversor ↔ Rede elétrica', check: 'Tensão, frequência e requisitos da concessionária' },
  { pair: 'Bateria ↔ Disjuntor', check: 'Tensão CC nominal e capacidade de interrupção' },
  { pair: 'Placa solar ↔ Estrutura', check: 'Dimensões, fixação e cargas de vento' },
  { pair: 'Inversor ↔ Smart Meter', check: 'Protocolo de comunicação (Modbus/RS485)' },
  { pair: 'Estação portátil ↔ Painel solar', check: 'Faixa de tensão, corrente e potência de entrada' },
  { pair: 'Bomba ↔ Inversor', check: 'Potência, corrente de partida e características do motor' },
];

export const TECHNICAL_STANDARDS = [
  { code: 'ABNT NBR 5410', subject: 'Instalações elétricas de baixa tensão' },
  { code: 'ABNT NBR 16690', subject: 'Instalações elétricas de arranjos fotovoltaicos' },
  { code: 'ABNT NBR 16274', subject: 'Documentação, ensaios e inspeção de sistemas FV' },
  { code: 'ABNT NBR 5419', subject: 'Proteção contra descargas atmosféricas (SPDA)' },
  { code: 'ABNT NBR 17193', subject: 'Segurança contra incêndio em instalações FV' },
  { code: 'ABNT NBR IEC 62109', subject: 'Segurança de conversores de potência' },
  { code: 'ABNT NBR IEC 62116', subject: 'Ensaio de anti-ilhamento' },
  { code: 'ABNT NBR 16149 / 16150', subject: 'Interface e ensaios de conexão à rede' },
  { code: 'NR-10', subject: 'Segurança em instalações e serviços em eletricidade' },
  { code: 'NR-35', subject: 'Trabalho em altura' },
];

export function formatSpecValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (value === null || value === undefined || value === '') return '—';
  const str = String(value);
  return SPEC_VALUE_LABELS[str] ?? str;
}
