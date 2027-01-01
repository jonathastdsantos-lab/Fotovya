import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export type PlanKey =
  | 'gratuito'
  | 'pro'
  | 'passe_projeto'
  | 'instalador_pro'
  | 'empresa';

interface PricingSectionProps {
  currentPlan?: string;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}

interface PlanCard {
  key: PlanKey;
  title: string;
  price: string;
  period: string;
  subtitle: string;
  badge?: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
  amountCents: number;
}

const CLIENT_PLANS: PlanCard[] = [
  {
    key: 'gratuito',
    title: 'Gratuito',
    price: 'R$ 0',
    period: '/mês',
    subtitle: 'Ideal para começar e fazer sua primeira simulação.',
    amountCents: 0,
    features: [
      'Até 3 análises na Consultoria Inteligente (IA)',
      'Dimensionamento On-Grid e Off-Grid',
      'Lista básica de equipamentos compatíveis',
      'Salvar até 2 projetos na conta',
      'Contato com instaladores parceiros da região',
    ],
    cta: 'Plano atual / Começar grátis',
  },
  {
    key: 'pro',
    title: 'Solar Pro',
    price: 'R$ 29,90',
    period: '/mês',
    badge: 'Mais escolhido',
    subtitle: 'Para quem quer comparar cenários e acompanhar expansões.',
    highlighted: true,
    amountCents: 2990,
    features: [
      'Análises ilimitadas na Consultoria IA',
      'Projetos salvos ilimitados',
      'Relatório técnico completo em PDF',
      'Lista de materiais detalhada e checklist DIY',
      'Simulador de expansão por etapas',
    ],
    cta: 'Assinar Solar Pro',
  },
  {
    key: 'passe_projeto',
    title: 'Passe Único Projeto',
    price: 'R$ 49,90',
    period: ' pagamento único (60 dias)',
    subtitle: 'Sem mensalidade recorrente. Libere tudo para fechar seu projeto.',
    amountCents: 4990,
    features: [
      'Tudo do plano Solar Pro por 60 dias',
      'Sem renovação automática',
      'Ideal para quem vai instalar uma única vez',
      'Pagamento rápido via Pix ou Cartão',
    ],
    cta: 'Comprar Passe Único',
  },
];

const INSTALLER_PLANS: PlanCard[] = [
  {
    key: 'instalador_pro',
    title: 'Instalador Pro',
    price: 'R$ 99,00',
    period: '/mês',
    badge: '60 dias grátis no lançamento',
    subtitle: 'Para técnicos autônomos e pequenas equipes.',
    highlighted: true,
    amountCents: 9900,
    features: [
      'Contatos ilimitados na sua cidade e região',
      'Selo "Verificado Fotovya" no topo das buscas',
      'Consultoria IA e PDF técnico para seus clientes',
      'Link direto para WhatsApp e redes sociais',
    ],
    cta: 'Ativar Instalador Pro',
  },
  {
    key: 'empresa',
    title: 'Empresa Integradora',
    price: 'R$ 249,00',
    period: '/mês',
    subtitle: 'Para empresas de engenharia com atuação regional.',
    amountCents: 24900,
    features: [
      'Tudo do Instalador Pro',
      'Cobertura em múltiplas cidades ou estado inteiro',
      'Destaque máximo nas recomendações',
      'Portfólio e acesso para equipe comercial',
    ],
    cta: 'Ativar Plano Empresa',
  },
];

export function PricingSection({
  currentPlan = 'gratuito',
  isAuthenticated,
  onRequireAuth,
}: PricingSectionProps) {
  const [audience, setAudience] = useState<'clientes' | 'instaladores'>('clientes');
  const [loadingPlan, setLoadingPlan] = useState<PlanKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plans = audience === 'clientes' ? CLIENT_PLANS : INSTALLER_PLANS;

  const handleSelectPlan = async (plan: PlanCard) => {
    setError(null);

    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }

    if (plan.key === 'gratuito' || plan.amountCents === 0) {
      return;
    }

    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }

    setLoadingPlan(plan.key);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<{
        paymentUrl?: string;
        error?: string;
      }>('create-pagbank-checkout', {
        body: {
          planKey: plan.key,
          planTitle: plan.title,
          amountCents: plan.amountCents,
        },
      });

      if (fnError || !data?.paymentUrl) {
        throw new Error(
          fnError?.message ||
            data?.error ||
            'Checkout do PagBank ainda não publicado.'
        );
      }

      window.open(data.paymentUrl, '_blank', 'noopener,noreferrer');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao conectar com o PagBank.'
      );
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <section
      id="planos"
      className="mx-auto w-full max-w-6xl px-4 py-14"
    >
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
          Planos e Preços • Fotovya
        </span>
        <h2 className="mt-2 text-2xl font-extrabold text-[#062044] sm:text-3xl">
          Escolha o plano ideal para o seu momento
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Comece grátis ou libere recursos avançados com pagamento seguro via{' '}
          <strong>Pix ou Cartão (PagBank)</strong>.
        </p>

        {/* Seletor Clientes vs Instaladores */}
        <div className="mt-6 inline-flex rounded-xl bg-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => setAudience('clientes')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              audience === 'clientes'
                ? 'bg-white text-[#062044] shadow-sm'
                : 'text-slate-600 hover:text-[#062044]'
            }`}
          >
            <User className="h-4 w-4" />
            Para Clientes / DIY
          </button>
          <button
            type="button"
            onClick={() => setAudience('instaladores')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              audience === 'instaladores'
                ? 'bg-white text-[#062044] shadow-sm'
                : 'text-slate-600 hover:text-[#062044]'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Para Instaladores e Empresas
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-auto mt-6 max-w-xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Cards de Planos */}
      <div
        className={`mt-10 grid grid-cols-1 gap-6 ${
          audience === 'clientes'
            ? 'md:grid-cols-3'
            : 'mx-auto max-w-4xl md:grid-cols-2'
        }`}
      >
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.key;
          const isLoading = loadingPlan === plan.key;

          return (
            <article
              key={plan.key}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 shadow-sm transition ${
                plan.highlighted
                  ? 'border-[#FFA000] bg-[#062044] text-white shadow-xl'
                  : 'border-slate-200 bg-white text-[#062044]'
              }`}
            >
              {plan.badge && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-[#FFA000] px-3 py-0.5 text-[11px] font-bold text-[#062044]">
                  <Sparkles className="h-3 w-3" />
                  {plan.badge}
                </span>
              )}

              <div>
                <h3
                  className={`text-lg font-bold ${
                    plan.highlighted ? 'text-white' : 'text-[#062044]'
                  }`}
                >
                  {plan.title}
                </h3>
                <p
                  className={`mt-1 text-xs ${
                    plan.highlighted ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {plan.subtitle}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">{plan.price}</span>
                  <span
                    className={`text-xs ${
                      plan.highlighted ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {plan.period}
                  </span>
                </div>

                <ul className="mt-6 space-y-2.5 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          plan.highlighted ? 'text-[#FFA000]' : 'text-[#0B4DA2]'
                        }`}
                      />
                      <span
                        className={
                          plan.highlighted ? 'text-slate-200' : 'text-slate-600'
                        }
                      >
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || isLoading}
                onClick={() => handleSelectPlan(plan)}
                className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  plan.highlighted
                    ? 'bg-[#FFA000] text-[#062044] hover:bg-[#FFB703]'
                    : 'bg-[#0B4DA2] text-white hover:bg-[#062044]'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Gerando checkout...
                  </>
                ) : isCurrent ? (
                  'Plano Atual'
                ) : (
                  <>
                    {plan.amountCents > 0 && <Zap className="h-4 w-4" />}
                    {plan.cta}
                  </>
                )}
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>Pagamento processado com segurança via PagBank (Pix e Cartão).</span>
      </div>
    </section>
  );
}
