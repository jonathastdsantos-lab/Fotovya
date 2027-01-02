import type { SystemType } from '../utils/solarCalculator';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideTable {
  headers: string[];
  rows: string[][];
}

export interface SeoGuide {
  slug: string;
  tag: 'On-Grid' | 'Off-Grid' | 'Legislação';
  title: string;
  metaTitle: string;
  metaDescription: string;
  readTime: string;
  updatedAt: string;
  summary: string;
  ctaLabel: string;
  suggestedSystem: SystemType;
  table?: GuideTable;
  sections: GuideSection[];
}

export const SEO_GUIDES: SeoGuide[] = [
  {
    slug: 'quantas-placas-solares-conta-300-500-800',
    tag: 'On-Grid',
    title: 'Quantas placas solares preciso para conta de R$ 300, R$ 500 ou R$ 800?',
    metaTitle:
      'Quantas placas solares para conta de R$ 300, R$ 500 ou R$ 800? | Fotovya',
    metaDescription:
      'Tabela prática e atualizada de quantos painéis solares de 550W são necessários para reduzir contas de luz de R$ 300, R$ 500 ou R$ 800 no Brasil.',
    readTime: '4 min de leitura',
    updatedAt: '02/01/2027',
    summary:
      'Como regra prática no Brasil (módulos de 550W, tarifa média ~R$ 0,95/kWh e HSP ~4,5–5,2 h/dia), o número de placas varia conforme seu consumo em kWh, sua cidade e o tipo de ligação na concessionária.',
    ctaLabel: 'Calcular meu número exato grátis',
    suggestedSystem: 'on_grid',
    table: {
      headers: ['Conta mensal (aprox.)', 'Consumo médio', 'Potência estimada', 'Placas de 550W'],
      rows: [
        ['R$ 300 / mês', '~315 kWh', '2,2 a 3,3 kWp', '4 a 6 placas'],
        ['R$ 500 / mês', '~525 kWh', '3,8 a 5,0 kWp', '7 a 9 placas'],
        ['R$ 800 / mês', '~840 kWh', '6,0 a 8,2 kWp', '11 a 15 placas'],
      ],
    },
    sections: [
      {
        heading: 'O que influencia a quantidade exata de painéis?',
        paragraphs: [
          'O valor em reais na conta de luz é apenas um ponto de partida. Para um dimensionamento confiável, você precisa considerar o consumo em kWh, a irradiação solar da sua região (HSP) e as perdas reais do sistema (cerca de 20% por temperatura, cabos, inversor e sujeira).',
        ],
        bullets: [
          'Tipo de ligação e custo de disponibilidade: monofásico (30 kWh), bifásico (50 kWh) ou trifásico (100 kWh).',
          'Orientação e inclinação do telhado (no Brasil, idealmente voltado para o norte).',
          'Sombreamento parcial de árvores, chaminés ou prédios vizinhos.',
          'Potência do painel escolhido (módulos de 550W, 580W ou 600W reduzem a quantidade total).',
        ],
      },
      {
        heading: 'E se a energia da minha rua cai com frequência?',
        paragraphs: [
          'Sistemas On-Grid desligam automaticamente quando falta luz na rede (proteção anti-ilhamento exigida por norma). Se você sofre com apagões e quer manter geladeira, internet e luzes funcionando, avalie um sistema Off-Grid ou Híbrido com baterias.',
        ],
      },
    ],
  },
  {
    slug: 'bateria-geladeira-sitio-off-grid',
    tag: 'Off-Grid',
    title: 'Qual bateria preciso para ligar geladeira no sítio?',
    metaTitle: 'Qual bateria solar para ligar geladeira no sítio? | Fotovya',
    metaDescription:
      'Entenda o consumo real da geladeira, o pico de partida do compressor e como escolher entre baterias LiFePO4 e estacionárias chumbo-ácido para Off-Grid.',
    readTime: '5 min de leitura',
    updatedAt: '02/01/2027',
    summary:
      'Uma geladeira comum consome cerca de 1.000 a 1.500 Wh/dia, mas exige atenção especial ao pico de partida do compressor (3x a 5x a potência nominal) e à profundidade de descarga (DoD) da bateria.',
    ctaLabel: 'Dimensionar banco de baterias grátis',
    suggestedSystem: 'off_grid',
    table: {
      headers: ['Tipo de bateria', 'Profundidade de descarga (DoD)', 'Vida útil típica', 'Melhor uso'],
      rows: [
        ['LiFePO4 (Lítio)', '~85% utilizável', '3.000 a 6.000 ciclos', 'Uso diário, sítios e backup confiável'],
        ['Estacionária (Chumbo-Ácido)', '~50% utilizável', '500 a 1.200 ciclos', 'Orçamento inicial menor ou uso eventual'],
      ],
    },
    sections: [
      {
        heading: 'Por que a tensão do banco (12V, 24V ou 48V) importa?',
        paragraphs: [
          'Quanto maior a tensão do banco de baterias, menor é a corrente (Ampères) nos cabos para entregar a mesma potência. Para geladeira + luzes + TV + roteador, bancos de 24V ou 48V costumam ser mais seguros, eficientes e fáceis de expandir.',
        ],
        bullets: [
          '12V: recomendado apenas para sistemas muito pequenos (até ~1.000W).',
          '24V: ótimo equilíbrio para casas pequenas, sítios e chácaras.',
          '48V: ideal para sistemas maiores, maior eficiência e expansões futuras.',
        ],
      },
      {
        heading: 'Autonomia para dias nublados',
        paragraphs: [
          'Se o sítio não tem rede elétrica, considere pelo menos 1 a 2 dias de autonomia no banco de baterias. Em dias de chuva ou pouco sol, é essa reserva que evita desligar a geladeira e perder alimentos.',
        ],
      },
    ],
  },
  {
    slug: 'inversor-off-grid-como-escolher',
    tag: 'Off-Grid',
    title: 'Como escolher o inversor Off-Grid certo (sem queimar equipamentos)',
    metaTitle: 'Como escolher inversor solar Off-Grid certo | Fotovya',
    metaDescription:
      'Checklist técnico para acertar na escolha do inversor Off-Grid: tensão do banco, potência contínua, pico de partida de motores e onda senoidal pura.',
    readTime: '4 min de leitura',
    updatedAt: '02/01/2027',
    summary:
      'Escolher o inversor Off-Grid errado é a causa número 1 de desarmes e danos em sistemas isolados. Sempre confira tensão do banco, potência contínua, potência de pico e tipo de onda.',
    ctaLabel: 'Descobrir meu inversor ideal',
    suggestedSystem: 'off_grid',
    sections: [
      {
        heading: 'Os 4 critérios obrigatórios antes de comprar',
        paragraphs: [
          'Um inversor Off-Grid transforma a corrente contínua (CC) das baterias em corrente alternada (CA 127V ou 220V) para os seus aparelhos. Confira estes quatro pontos:',
        ],
        bullets: [
          'Onda senoidal pura: obrigatória para geladeira, bomba d’água, portão elétrico, micro-ondas e eletrônicos sensíveis.',
          'Tensão compatível com o banco: um inversor 48V não funciona em baterias 12V ou 24V.',
          'Potência contínua com folga: some todos os aparelhos ligados ao mesmo tempo e adicione pelo menos 25% de margem.',
          'Potência de pico (surto): precisa suportar a partida de motores (geladeira, bomba, ar-condicionado).',
        ],
      },
      {
        heading: 'E o controlador de carga MPPT?',
        paragraphs: [
          'Em sistemas com inversor Off-Grid separado, o controlador MPPT carrega as baterias com segurança e aproveita muito melhor a energia dos painéis do que um controlador PWM simples.',
        ],
      },
    ],
  },
  {
    slug: 'lei-14300-energia-solar-guia',
    tag: 'Legislação',
    title: 'O que muda com a Lei 14.300 (Marco Legal da Geração Distribuída)',
    metaTitle: 'Lei 14.300 energia solar: o que muda na prática | Fotovya',
    metaDescription:
      'Resumo direto da Lei 14.300 para sistemas On-Grid e Off-Grid: créditos de energia, Fio B, ART/TRT, homologação na concessionária e NBR 16690.',
    readTime: '5 min de leitura',
    updatedAt: '02/01/2027',
    summary:
      'A Lei 14.300 trouxe segurança jurídica para quem gera a própria energia no Brasil. Entenda de forma simples o que vale para sistemas On-Grid (conectados à rede) e Off-Grid (isolados).',
    ctaLabel: 'Ver normas no meu projeto grátis',
    suggestedSystem: 'on_grid',
    sections: [
      {
        heading: 'Principais regras para sistemas On-Grid',
        paragraphs: [
          'Os créditos de energia injetados na rede continuam válidos por até 60 meses e podem abater o consumo do próprio imóvel ou de outras unidades consumidoras na mesma área de concessão.',
        ],
        bullets: [
          'Escalonamento gradual do Fio B sobre a energia compensada (já considerado de forma simplificada nas estimativas da Fotovya).',
          'Continua obrigatório o custo de disponibilidade (taxa mínima) da concessionária.',
          'Projeto, ART/TRT e homologação prévia na concessionária são obrigatórios por lei.',
        ],
      },
      {
        heading: 'Sistemas Off-Grid precisam de homologação?',
        paragraphs: [
          'Não. Sistemas 100% isolados da rede da concessionária não injetam energia e, por isso, não exigem homologação. Ainda assim, siga rigorosamente as normas de segurança elétrica (como NBR 16690 e NBR 5410), com DPS, disjuntores/fusíveis CC e aterramento adequado.',
        ],
      },
    ],
  },
];

export function findGuideBySlug(slug: string): SeoGuide | undefined {
  return SEO_GUIDES.find((g) => g.slug === slug);
}
