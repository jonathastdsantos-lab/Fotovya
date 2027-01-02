import { useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  BookOpen,
  ChevronDown,
  Cpu,
  HelpCircle,
  Scale,
  Sun,
} from 'lucide-react';

interface FaqAndGuidesProps {
  onStartWizard: () => void;
}

const GUIDES = [
  {
    icon: Sun,
    tag: 'On-Grid',
    title: 'Quantas placas solares preciso para conta de R$ 300, R$ 500 ou R$ 800?',
    answer:
      'Como regra prática no Brasil (módulos de 550W, tarifa média ~R$ 0,95/kWh e HSP ~4,5–5,2 h/dia), uma conta de R$ 300 costuma exigir cerca de 4 a 6 placas (~2,2–3,3 kWp); R$ 500, de 7 a 9 placas (~3,8–5,0 kWp); e R$ 800, de 11 a 15 placas (~6,0–8,2 kWp). O número exato depende da sua cidade, tipo de ligação (taxa mínima de 30/50/100 kWh) e sombreamento.',
    cta: 'Calcular meu número exato grátis',
  },
  {
    icon: BatteryCharging,
    tag: 'Off-Grid',
    title: 'Qual bateria preciso para ligar geladeira no sítio?',
    answer:
      'Uma geladeira comum consome cerca de 1.000 a 1.500 Wh/dia, mas tem pico de partida de 3x a 5x a potência nominal. Para 1 dia de autonomia sem sol em banco 24V ou 48V, baterias LiFePO4 permitem usar ~85% da capacidade (DoD), enquanto estacionárias chumbo-ácido devem ficar em até ~50%. Use a calculadora Off-Grid para somar luzes, TV e roteador.',
    cta: 'Dimensionar banco de baterias',
  },
  {
    icon: Cpu,
    tag: 'Off-Grid',
    title: 'Como escolher o inversor Off-Grid certo?',
    answer:
      'Sempre confira três itens: (1) tensão do banco de baterias (12V, 24V ou 48V), (2) potência contínua acima da soma dos aparelhos ligados ao mesmo tempo (com margem de 25%) e (3) potência de pico para aguentar partida de motores como geladeira, bomba d’água ou portão elétrico. Prefira onda senoidal pura.',
    cta: 'Descobrir meu inversor ideal',
  },
  {
    icon: Scale,
    tag: 'Legislação',
    title: 'O que muda com a Lei 14.300 (Marco Legal da GD)?',
    answer:
      'Para sistemas On-Grid conectados à rede, a Lei 14.300 mantém o sistema de créditos de energia (válidos por 60 meses) e define o escalonamento gradual do Fio B sobre a energia compensada. Além disso, é obrigatório projeto com responsável técnico (ART/TRT) e homologação na concessionária. Já sistemas 100% Off-Grid não precisam de homologação.',
    cta: 'Ver normas no meu projeto',
  },
];

const FAQ_ITEMS = [
  {
    question: 'A calculadora e a análise inicial da Fotovya são gratuitas?',
    answer:
      'Sim. Você pode dimensionar sistemas On-Grid e Off-Grid, ver a lista de materiais e normas gratuitamente. No plano gratuito você conta com até 3 análises na Consultoria IA e pode salvar até 2 projetos na sua conta.',
  },
  {
    question: 'Posso montar o sistema solar sozinho (DIY)?',
    answer:
      'Para sistemas Off-Grid pequenos, é possível estudar o projeto com nosso checklist e normas NBR 16690, sempre priorizando segurança elétrica (DPS, disjuntores/fusíveis CC e aterramento). Para sistemas On-Grid conectados à rede, a lei exige projeto e homologação por profissional habilitado (ART/TRT).',
  },
  {
    question: 'Os preços e a economia exibidos são garantidos?',
    answer:
      'Não. Os valores de equipamentos, geração e payback são estimativas técnicas de referência baseadas em médias regionais de irradiação (HSP), tarifa média e preços cadastrados. Sempre confirme cotação atualizada com fornecedores e instaladores antes da compra.',
  },
  {
    question: 'Como funciona a indicação de instaladores e os 60 dias grátis?',
    answer:
      'Instaladores autônomos e empresas podem se cadastrar gratuitamente em "Sou Instalador". Após validação da Fotovya, o perfil aprovado aparece para clientes do mesmo estado/especialidade, que podem chamar direto no WhatsApp. No lançamento, parceiros têm 60 dias grátis no plano Instalador Pro.',
  },
  {
    question: 'Como funcionam os pagamentos dos planos pagos?',
    answer:
      'Os planos Solar Pro (R$ 14,90/mês), Passe Único Projeto (R$ 24,90 por 60 dias sem renovação automática), Instalador Pro (R$ 49,90/mês) e Empresa Integradora (R$ 129,00/mês) são processados com segurança pelo Mercado Pago (Pix, Cartão ou Saldo).',
  },
];

export function FaqAndGuides({ onStartWizard }: FaqAndGuidesProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="border-t border-slate-200 bg-white">
      {/* Guias rápidos (SEO / Dúvidas mais buscadas) */}
      <section id="guias" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0B4DA2]">
            <BookOpen className="h-4 w-4 text-[#FFA000]" />
            Guias Práticos
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
            Respostas diretas para as principais dúvidas solares
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <article
                key={guide.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:border-[#0B4DA2]/40"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#062044] text-[#FFA000]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0B4DA2] ring-1 ring-slate-200">
                      {guide.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#062044]">
                    {guide.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {guide.answer}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onStartWizard}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4DA2] transition hover:text-[#062044]"
                >
                  {guide.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="border-t border-slate-200 bg-slate-50 py-16"
      >
        <div className="mx-auto max-w-3xl px-4">
          <div className="mb-8 text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFA000]">
              <HelpCircle className="h-4 w-4" />
              Perguntas Frequentes
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
              Dúvidas comuns sobre a Fotovya
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.question}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#062044] transition hover:bg-slate-50"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#0B4DA2] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
