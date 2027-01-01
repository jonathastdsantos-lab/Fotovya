import type { DetailLevel, SystemType } from '../utils/solarCalculator';

export interface RegulationItem {
  id: number;
  systemType: SystemType;
  title: string;
  summary: string;
  sourceUrl?: string | null;
  tag: string;
}

export interface InstallationStep {
  title: string;
  clientText: string;
  technicalText: string;
  safetyNote?: string;
}

export const MOCK_REGULATIONS: RegulationItem[] = [
  {
    id: 1,
    systemType: 'on_grid',
    tag: 'Legislação Federal',
    title: 'Lei 14.300 (Marco Legal da GD)',
    summary:
      'Estabelece as regras de compensação de energia (créditos solares válidos por 60 meses) e o escalonamento da cobrança do Fio B para sistemas conectados à rede da concessionária.',
    sourceUrl: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm',
  },
  {
    id: 2,
    systemType: 'on_grid',
    tag: 'Concessionária',
    title: 'Parecer de Acesso e Homologação',
    summary:
      'Todo sistema on-grid exige projeto elétrico assinado por responsável técnico (ART/TRT), envio de solicitação de acesso à distribuidora e substituição pelo medidor bidirecional.',
    sourceUrl: null,
  },
  {
    id: 3,
    systemType: 'on_grid',
    tag: 'Norma Técnica',
    title: 'NBR 16690 & NBR 16274',
    summary:
      'Define requisitos de instalação elétrica, aterramento, seccionamento CC, proteção contra surtos (DPS) e ensaios de comissionamento em sistemas fotovoltaicos.',
    sourceUrl: null,
  },
  {
    id: 4,
    systemType: 'off_grid',
    tag: 'Homologação',
    title: 'Dispensa de Parecer de Acesso',
    summary:
      'Sistemas 100% isolados da rede da concessionária não exigem homologação, troca de medidor nem pagamento de taxa de disponibilidade referente à geração.',
    sourceUrl: null,
  },
  {
    id: 5,
    systemType: 'off_grid',
    tag: 'Norma Técnica',
    title: 'NBR 16690 (Segurança de Arranjos CC)',
    summary:
      'Recomenda aterramento adequado, fusíveis ou disjuntores CC corretos, DPS e identificação clara de circuitos em corrente contínua para evitar arcos elétricos.',
    sourceUrl: null,
  },
  {
    id: 6,
    systemType: 'off_grid',
    tag: 'Armazenamento',
    title: 'Segurança e Ventilação de Baterias',
    summary:
      'Baterias estacionárias chumbo-ácido exigem ambiente ventilado e proteção contra curto-circuito. Baterias LiFePO4 requerem BMS ativo e torque correto nos barramentos.',
    sourceUrl: null,
  },
];

export const ON_GRID_STEPS: InstallationStep[] = [
  {
    title: 'Vistoria Estrutural e Projeto Elétrico',
    clientText:
      'Um técnico avalia o telhado, sombreamento e o quadro elétrico para elaborar o projeto e solicitar aprovação da concessionária.',
    technicalText:
      'Validar carga estrutural, azimute/inclinação, diagrama unifilar, queda de tensão (< 2% CC / < 3% CA) e emissão de ART/TRT.',
  },
  {
    title: 'Fixação das Estruturas e Módulos',
    clientText:
      'Os trilhos de alumínio são fixados com vedação contra chuva e os painéis são presos com grampos próprios.',
    technicalText:
      'Aplicar torque especificado nos grampos, garantir vedação EPDM, equipotencializar molduras ao condutor de aterramento (6–16mm²).',
  },
  {
    title: 'Cabeamento CC, String Box e Inversor',
    clientText:
      'Os painéis são conectados ao inversor passando por uma caixa de proteção (String Box) que evita danos por raios ou curto.',
    technicalText:
      'Confirmar Voc máx. corrigida pela menor temperatura local, crimpagem MC4 padronizada, DPS Classe II CC/CA e disjuntor CA dedicado.',
    safetyNote: 'Nunca desconectar cabos CC sob carga para evitar arco elétrico.',
  },
  {
    title: 'Testes, Vistoria e Medidor Bidirecional',
    clientText:
      'Após a instalação, a concessionária vistoria o sistema, instala o medidor novo e libera a operação oficial.',
    technicalText:
      'Executar ensaios da NBR 16274 (continuidade de PE, Voc, Isc, polaridade, resistência de isolamento) e configurar anti-ilhamento.',
  },
];

export const OFF_GRID_STEPS: InstallationStep[] = [
  {
    title: 'Definição do Local Técnico (Abrigo)',
    clientText:
      'Escolha um espaço seco, fresco e ventilado para instalar o inversor, o controlador de carga e o banco de baterias.',
    technicalText:
      'Prever proteção IP compatível, afastamento térmico do inversor e distância curta entre baterias e inversor para reduzir perdas ôhmicas.',
  },
  {
    title: 'Montagem dos Painéis e String Box CC',
    clientText:
      'Instale os painéis virados preferencialmente para o Norte e leve os cabos até a caixa de proteção solar.',
    technicalText:
      'Dimensionar série/paralelo respeitando Vmp/Voc máxima do controlador MPPT (com margem de temperatura de ~15–20%).',
  },
  {
    title: 'Banco de Baterias e Controlador MPPT',
    clientText:
      'Conecte primeiro as baterias no controlador de carga para que ele reconheça a tensão do banco (12V, 24V ou 48V), depois os painéis.',
    technicalText:
      'Configurar curva de carga (absorção, flutuação e equalização ou parâmetros BMS LiFePO4). Instalar fusível NH/disjuntor CC na saída positiva.',
    safetyNote: 'Sequência obrigatória: Baterias → Controlador → Painéis. Para desligar, faça o inverso.',
  },
  {
    title: 'Inversor Off-Grid e Circuito de Cargas',
    clientText:
      'Ligue o inversor nas baterias com cabos grossos e conecte apenas as tomadas/circuitos planejados no projeto.',
    technicalText:
      'Usar cabos de cobre flexíveis (25–50mm² conforme corrente), aterrar carcaça do inversor, instalar DPS e DR/disjuntor termomagnético na saída CA.',
  },
];

export function getChecklistTitle(level: DetailLevel): string {
  return level === 'tecnico'
    ? 'Checklist Técnico de Execução e Comissionamento'
    : 'Passo a Passo Simplificado de Montagem';
}
