import {
  ArrowRight,
  BatteryCharging,
  Briefcase,
  Calculator,
  CheckCircle2,
  PackageCheck,
  PiggyBank,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';

interface LandingSectionsProps {
  onStartWizard: () => void;
  onGoToIdea: () => void;
  onRegisterInstaller: () => void;
}

const BENEFITS = [
  {
    icon: PiggyBank,
    title: 'Economia real na conta de luz',
    description:
      'Sistemas on-grid bem dimensionados costumam reduzir drasticamente a fatura mensal — geralmente cobrindo quase todo o consumo acima da taxa mínima da concessionária.',
    highlight: 'Calcule o retorno real para o seu caso',
  },
  {
    icon: ShieldAlert,
    title: 'Proteção contra quedas e oscilações',
    description:
      'Com sistemas híbridos, off-grid e proteções corretas (DPS e inversor adequado), você reduz muito o risco de queimar geladeira, TVs, roteador e portão elétrico quando a luz cai.',
    highlight: 'Mais segurança para seus aparelhos',
  },
  {
    icon: BatteryCharging,
    title: 'Energia mesmo no apagão',
    description:
      'Usando banco de baterias ou estações expansíveis, suas cargas essenciais continuam ligadas durante falhas da rede — sem depender de gerador barulhento.',
    highlight: 'Comece aos poucos e expanda',
  },
  {
    icon: TrendingUp,
    title: 'Valorização e previsibilidade',
    description:
      'Fique menos exposto a reajustes tarifários e bandeiras vermelhas. Imóveis com energia solar também tendem a ter maior procura e valorização na revenda.',
    highlight: 'Painéis com vida útil ~25 anos',
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Sparkles,
    title: 'Consultoria Inteligente com IA',
    description:
      'Descreva com suas palavras o que você quer ligar e a Fotovya identifica as cargas, indica o tipo de sistema e prepara o caminho.',
  },
  {
    icon: Calculator,
    title: 'Cálculo Técnico Preciso',
    description:
      'Dimensionamento real para On-Grid e Off-Grid usando irradiação solar do seu estado, potência de pico de motores e dias de autonomia.',
  },
  {
    icon: PackageCheck,
    title: 'Sugestão de Equipamentos e Preços',
    description:
      'Lista de materiais (BOM) compatível com o projeto — painéis, inversores, baterias, controladores MPPT e string box — com preços médios.',
  },
  {
    icon: Scale,
    title: 'Legislação e Normas Técnicas',
    description:
      'Orientações claras sobre homologação na concessionária (Lei 14.300 para On-Grid) e boas práticas de segurança (NBR 16690).',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Conte sua necessidade',
    description:
      'Use a Consultoria Inteligente ou preencha o questionário rápido com seu consumo, cidade e o que você deseja proteger.',
  },
  {
    number: '02',
    title: 'Receba seu projeto e comparativo',
    description:
      'Veja a potência ideal, lista de equipamentos compatíveis, estimativa de economia, payback e normas aplicáveis.',
  },
  {
    number: '03',
    title: 'Escolha como realizar',
    description:
      'Baixe o relatório PDF para montar por conta própria ou compare e chame no WhatsApp um instalador ou empresa verificada na sua região.',
  },
];

export function LandingSections({
  onStartWizard,
  onGoToIdea,
  onRegisterInstaller,
}: LandingSectionsProps) {
  return (
    <div className="bg-slate-50">
      {/* 1. Benefícios da Energia Solar */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
            Por que mudar para o solar?
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
            Mais do que economia: proteção e liberdade energética
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Seja para baixar a conta no fim do mês ou parar de sofrer com quedas de energia queimando seus equipamentos, a Fotovya ajuda você a escolher a solução certa antes de gastar um real.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#0B4DA2]/40 hover:shadow-md"
              >
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#062044] text-[#FFA000]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#062044]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B4DA2]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#FFA000]" />
                  {item.highlight}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 2. Funcionalidades da Plataforma */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B4DA2]">
                Tudo em um só lugar
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
                Pesquise, dimensione e compare antes de comprar
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Em vez de ficar perdido em orçamentos difíceis de entender, a Fotovya entrega uma base técnica clara para você tomar decisões com segurança — seja para instalar sozinho ou contratar uma empresa.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onStartWizard}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B4DA2] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#062044]"
                >
                  Fazer dimensionamento
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onGoToIdea}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-[#062044] transition hover:bg-slate-100"
                >
                  Contar minha ideia
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <Icon className="mb-3 h-6 w-6 text-[#FFA000]" />
                    <h3 className="text-sm font-bold text-[#062044]">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Como funciona */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
            Simples do início ao fim
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
            Do seu relato até a instalação em 3 passos
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFA000]/15 text-sm font-extrabold text-[#062044]">
                {step.number}
              </span>
              <h3 className="mt-4 text-lg font-bold text-[#062044]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* DIY vs Contratar Profissional */}
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#0B4DA2]">
              <Wrench className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-[#062044]">
              Para quem quer montar por conta própria (DIY)
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Receba a lista exata de equipamentos, especificações técnicas, diagrama básico, normas NBR e relatório em PDF para planejar sua compra com segurança.
            </p>
            <button
              type="button"
              onClick={onStartWizard}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0B4DA2] hover:text-[#062044]"
            >
              Montar meu projeto agora
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#062044] to-[#0B4DA2] p-6 text-white shadow-md">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFA000]/20 text-[#FFA000]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold">
              Para instaladores e empresas solares
            </h3>
            <p className="mt-2 text-sm text-slate-200">
              Cadastre sua empresa ou perfil autônomo gratuitamente e seja indicado para clientes que já dimensionaram o projeto na sua região.
            </p>
            <button
              type="button"
              onClick={onRegisterInstaller}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-4 py-2 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703]"
            >
              <Briefcase className="h-4 w-4" />
              Cadastrar como parceiro
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
