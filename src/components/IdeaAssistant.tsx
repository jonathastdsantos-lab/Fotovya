import React, { useState } from 'react';
import {
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Lightbulb,
  Loader2,
  RotateCcw,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { trackEvent } from '../utils/analytics';

export type IdeaSystemType = 'on_grid' | 'off_grid' | 'hibrido';

export interface EstimatedLoad {
  name: string;
  qty: number;
  watts: number;
  hoursPerDay: number;
  surgeFactor?: number;
  simultaneous?: boolean;
}

export interface IdeaSuggestion {
  recommendedSystem: IdeaSystemType;
  title: string;
  reasoning: string;
  detectedLoads: string[];
  estimatedMonthlyKwh?: number | null;
  estimatedLoads?: EstimatedLoad[];
  nextSteps: string[];
  originalNotes: string;
}

interface IdeaAssistantProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onStartWithSuggestion: (suggestion: IdeaSuggestion) => void;
}

const EXAMPLE_PROMPTS = [
  'Moro em sítio sem rede elétrica e quero ligar geladeira, luzes, TV e roteador.',
  'Minha conta de luz está muito alta (uns R$ 600) e quero zerar usando sistema on-grid.',
  'Quero começar aos poucos com bateria e energia solar porque a luz cai muito na minha rua.',
];

function analyzeClientIdea(rawText: string): IdeaSuggestion {
  const text = rawText.toLowerCase();

  const hasOutage =
    text.includes('cai') ||
    text.includes('falta') ||
    text.includes('apagão') ||
    text.includes('backup') ||
    text.includes('bateria') ||
    text.includes('bluetti') ||
    text.includes('estação');

  const isIsolated =
    text.includes('sítio') ||
    text.includes('sitio') ||
    text.includes('chácara') ||
    text.includes('chacara') ||
    text.includes('sem rede') ||
    text.includes('isolado') ||
    text.includes('off grid') ||
    text.includes('off-grid') ||
    text.includes('roça');

  const wantsGradual =
    text.includes('aos poucos') ||
    text.includes('gradual') ||
    text.includes('começar pequeno') ||
    text.includes('expandir');

  const wantsSaveBill =
    text.includes('conta') ||
    text.includes('economizar') ||
    text.includes('zerar') ||
    text.includes('on grid') ||
    text.includes('on-grid') ||
    text.includes('reduzir');

  const loadDictionary: Array<{ keys: string[]; label: string }> = [
    { keys: ['geladeira', 'freezer'], label: 'Geladeira / Freezer (alta partida)' },
    { keys: ['lâmpada', 'lampada', 'iluminação', 'luzes', 'ponto de luz'], label: 'Iluminação LED' },
    { keys: ['tv', 'televisão', 'televisao'], label: 'TV' },
    { keys: ['modem', 'roteador', 'internet', 'wi-fi', 'wifi'], label: 'Modem / Roteador' },
    { keys: ['portão', 'portao', 'motor'], label: 'Motor de Portão' },
    { keys: ['ar condicionado', 'ar-condicionado', 'split'], label: 'Ar-condicionado' },
    { keys: ['bomba', 'poço', 'poco'], label: 'Bomba d’água' },
    { keys: ['pc', 'computador', 'notebook'], label: 'Computador / Home Office' },
  ];

  // Remove expressões como "conta de luz" para não detectar iluminação por engano
  const cleanedText = text.replace(/conta\s+de\s+luz/g, '');
  const detectedLoads = loadDictionary
    .filter((entry) => entry.keys.some((k) => cleanedText.includes(k)))
    .map((entry) => entry.label);

  let recommendedSystem: IdeaSystemType = 'on_grid';
  let title = 'Sistema On-Grid (Conectado à rede)';
  let reasoning =
    'Pelo seu relato, o foco principal é reduzir a conta de luz aproveitando a rede da concessionária como "bateria virtual".';
  let nextSteps = [
    'Informe sua média mensal de consumo em kWh (está na conta de luz).',
    'Confira o tipo de ligação (monofásico, bifásico ou trifásico) e a tensão.',
    'Dimensione os painéis e o inversor considerando o HSP do seu estado.',
  ];

  if (isIsolated && !wantsSaveBill) {
    recommendedSystem = 'off_grid';
    title = 'Sistema Off-Grid (Autônomo com baterias)';
    reasoning =
      'Como o local parece isolado ou sem rede elétrica confiável, um sistema off-grid com banco de baterias vai garantir energia independente.';
    nextSteps = [
      'Liste cada equipamento com potência (W) e horas de uso por dia.',
      'Defina quantos dias de autonomia sem sol você deseja.',
      'Atenção ao pico de partida de motores (como geladeira e bomba).',
    ];
  } else if (hasOutage || wantsGradual) {
    recommendedSystem = 'hibrido';
    title = 'Sistema Híbrido ou Off-Grid Modular';
    reasoning =
      'Você mencionou quedas de energia, uso de baterias ou intenção de começar aos poucos. Uma solução modular/híbrida permite proteger cargas essenciais primeiro e expandir depois.';
    nextSteps = [
      'Separe as cargas essenciais (ex.: luzes, modem, TV, geladeira) das não essenciais.',
      'Considere baterias de lítio (LiFePO4) ou estação de energia expansível para facilitar upgrades.',
      'Calcule a potência de pico para suportar partida de motores.',
    ];
  }

  return {
    recommendedSystem,
    title,
    reasoning,
    detectedLoads,
    nextSteps,
    originalNotes: rawText.trim(),
  };
}

export function IdeaAssistant({
  isAuthenticated,
  onRequireAuth,
  onStartWithSuggestion,
}: IdeaAssistantProps) {
  const [ideaText, setIdeaText] = useState('');
  const [suggestion, setSuggestion] = useState<IdeaSuggestion | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [usedAi, setUsedAi] = useState(false);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ideaText.trim();
    if (!trimmed) return;

    setAnalyzing(true);
    setUsedAi(false);

    // Visitante deslogado recebe prévia local instantânea (sem gastar cota do Gemini)
    if (!isAuthenticated) {
      setSuggestion(analyzeClientIdea(trimmed));
      trackEvent('idea_analyzed', { mode: 'preview_deslogado' });
      setAnalyzing(false);
      return;
    }

    trackEvent('idea_analyzed', { mode: 'gemini_logado' });

    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.functions.invoke<IdeaSuggestion>(
          'analyze-solar-idea',
          { body: { ideaText: trimmed } }
        );
        if (!error && data && data.recommendedSystem && data.title) {
          setSuggestion({
            recommendedSystem: data.recommendedSystem,
            title: data.title,
            reasoning: data.reasoning ?? '',
            detectedLoads: Array.isArray(data.detectedLoads) ? data.detectedLoads : [],
            estimatedMonthlyKwh:
              typeof data.estimatedMonthlyKwh === 'number'
                ? data.estimatedMonthlyKwh
                : null,
            estimatedLoads: Array.isArray(data.estimatedLoads)
              ? data.estimatedLoads
              : [],
            nextSteps: Array.isArray(data.nextSteps) ? data.nextSteps : [],
            originalNotes: data.originalNotes || trimmed,
          });
          setUsedAi(true);
          return;
        }
      }
      // Fallback local caso a Edge Function ainda não esteja publicada
      setSuggestion(analyzeClientIdea(trimmed));
    } catch {
      setSuggestion(analyzeClientIdea(trimmed));
    } finally {
      setAnalyzing(false);
    }
  };

  const getBadgeStyle = (type: IdeaSystemType) => {
    if (type === 'off_grid') {
      return {
        label: 'Recomendação: Off-Grid',
        classes: 'bg-amber-100 text-amber-800',
        icon: <BatteryCharging className="h-4 w-4" />,
      };
    }
    if (type === 'hibrido') {
      return {
        label: 'Recomendação: Híbrido / Modular',
        classes: 'bg-emerald-100 text-emerald-800',
        icon: <Zap className="h-4 w-4" />,
      };
    }
    return {
      label: 'Recomendação: On-Grid',
      classes: 'bg-blue-100 text-[#0B4DA2]',
      icon: <Sun className="h-4 w-4" />,
    };
  };

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {/* Cabeçalho */}
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#062044] text-[#FFA000]">
            <Lightbulb className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
              Consultoria Inteligente • Fotovya
            </span>
            <h2 className="text-2xl font-bold text-[#062044]">
              Conte suas necessidades e ideias
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Não sabe por onde começar? Descreva com suas palavras o que você quer ligar, como é o local e qual é o seu objetivo. A Fotovya sugere o melhor caminho.
            </p>
          </div>
        </div>

        {/* Formulário */}
        <form onSubmit={handleAnalyze} className="space-y-4">
          <textarea
            id="idea-text"
            name="ideaText"
            rows={4}
            value={ideaText}
            onChange={(e) => setIdeaText(e.target.value)}
            placeholder="Ex.: Quero colocar energia solar em casa aos poucos, começando por 20 luzes, geladeira, portão elétrico, 2 TVs e roteador. Minha rua cai muito a luz..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-900 outline-none transition focus:border-[#0B4DA2] focus:bg-white focus:ring-2 focus:ring-blue-100"
          />

          {/* Exemplos clicáveis */}
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setIdeaText(sample)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-left text-xs text-slate-600 transition hover:border-[#FFA000] hover:bg-amber-50 hover:text-[#062044]"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={!ideaText.trim() || analyzing}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B4DA2] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#062044] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#FFA000]" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#FFA000]" />
              )}
              {analyzing ? 'Analisando...' : 'Analisar minha ideia'}
            </button>

            {suggestion && (
              <button
                type="button"
                onClick={() => {
                  setIdeaText('');
                  setSuggestion(null);
                  setUsedAi(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Limpar
              </button>
            )}
          </div>
        </form>

        {/* Card de Sugestão Gerada */}
        {suggestion &&
          (() => {
            const badge = getBadgeStyle(suggestion.recommendedSystem);
            return (
              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badge.classes}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
                    {usedAi ? 'Analisado por IA (Gemini)' : 'Análise rápida local'}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#062044]">
                  {suggestion.title}
                </h3>

                {/* Detalhes completos (com blur + overlay quando não autenticado) */}
                <div className="relative mt-3">
                  <div
                    className={
                      !isAuthenticated
                        ? 'pointer-events-none select-none blur-[6px]'
                        : ''
                    }
                  >
                    <p className="text-sm text-slate-700">
                      {suggestion.reasoning}
                    </p>

                    {suggestion.detectedLoads.length > 0 && (
                      <div className="mt-4">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Equipamentos identificados no seu relato:
                        </span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {suggestion.detectedLoads.map((load) => (
                            <span
                              key={load}
                              className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-[#062044] shadow-sm ring-1 ring-slate-200"
                            >
                              {load}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {suggestion.estimatedMonthlyKwh != null &&
                      suggestion.estimatedMonthlyKwh > 0 && (
                        <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#0B4DA2] ring-1 ring-blue-200">
                          <Sun className="h-4 w-4 text-[#FFA000]" />
                          Consumo estimado detectado:{' '}
                          {Math.round(suggestion.estimatedMonthlyKwh)} kWh/mês
                        </div>
                      )}

                    {suggestion.estimatedLoads &&
                      suggestion.estimatedLoads.length > 0 && (
                        <div className="mt-4">
                          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Cargas estimadas para pré-preencher a calculadora:
                          </span>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {suggestion.estimatedLoads.map((load, idx) => (
                              <span
                                key={`${load.name}-${idx}`}
                                className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#062044] ring-1 ring-amber-200"
                              >
                                {load.qty}× {load.name} ({load.watts}W •{' '}
                                {load.hoursPerDay}h/dia)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    <div className="mt-5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Próximos passos sugeridos:
                      </span>
                      <ul className="mt-2 space-y-2">
                        {suggestion.nextSteps.map((step) => (
                          <li
                            key={step}
                            className="flex items-start gap-2 text-sm text-slate-700"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FFA000]" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartWithSuggestion(suggestion)}
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-5 py-2.5 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703]"
                    >
                      Levar para a Calculadora Solar
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Overlay de Login quando não autenticado */}
                  {!isAuthenticated && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-white/70 p-6 text-center backdrop-blur-[2px]">
                      <h4 className="text-lg font-bold text-[#062044]">
                        Sua análise está pronta!
                      </h4>
                      <p className="mt-1 max-w-md text-xs text-slate-600">
                        Crie sua conta gratuita ou faça login para desbloquear a consultoria completa, lista de equipamentos e levar os dados direto para a calculadora.
                      </p>
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#062044] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0B4DA2]"
                      >
                        Entrar ou Criar Conta Grátis
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </div>
    </section>
  );
}
