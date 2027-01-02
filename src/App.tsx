import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  BookOpen,
  Calculator,
  FolderOpen,
  HardHat,
  Instagram,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { FaqAndGuides } from './components/FaqAndGuides';
import { FotovyaLogo } from './components/FotovyaLogo';
import { IdeaAssistant, type IdeaSuggestion } from './components/IdeaAssistant';
import { LandingSections } from './components/LandingSections';
import { LegalModal, type LegalDocType } from './components/LegalModal';
import { PricingSection } from './components/PricingSection';
import type { SavedProject } from './components/MyProjects';
import type { WizardFormData } from './components/SolarWizard';
import { findGuideBySlug } from './data/seoGuides';
import { isSupabaseConfigured, supabase } from './lib/supabaseClient';
import { captureAttribution, getSavedAttribution } from './utils/attribution';
import { trackEvent } from './utils/analytics';
import type { BatteryType, GridPhase, RoofType } from './utils/solarCalculator';

const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  }))
);
const EquipmentLibrary = lazy(() =>
  import('./components/EquipmentLibrary').then((m) => ({
    default: m.EquipmentLibrary,
  }))
);
const GuideArticle = lazy(() =>
  import('./components/GuideArticle').then((m) => ({
    default: m.GuideArticle,
  }))
);
const InstallerCrm = lazy(() =>
  import('./components/InstallerCrm').then((m) => ({
    default: m.InstallerCrm,
  }))
);
const InstallerRegister = lazy(() =>
  import('./components/InstallerRegister').then((m) => ({
    default: m.InstallerRegister,
  }))
);
const MyProjects = lazy(() =>
  import('./components/MyProjects').then((m) => ({ default: m.MyProjects }))
);
const ProjectResult = lazy(() =>
  import('./components/ProjectResult').then((m) => ({ default: m.ProjectResult }))
);
const SolarWizard = lazy(() =>
  import('./components/SolarWizard').then((m) => ({ default: m.SolarWizard }))
);

function ViewFallback() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-slate-500">
      <Loader2 className="mb-3 h-7 w-7 animate-spin text-[#0B4DA2]" />
      <p className="text-sm font-medium">Carregando...</p>
    </div>
  );
}

type View =
  | 'home'
  | 'wizard'
  | 'result'
  | 'projects'
  | 'installers'
  | 'admin'
  | 'guide'
  | 'library';

const DEFAULT_META_TITLE =
  'Fotovya — Dimensione seu projeto solar on-grid e off-grid grátis';
const DEFAULT_META_DESC =
  'Descubra quantas placas solares, inversores e baterias você precisa. Consultoria IA, cálculo técnico On-Grid e Off-Grid, normas e instaladores verificados no Brasil.';

const DEFAULT_FORM_DATA: WizardFormData = {
  projectTitle: 'Meu Projeto Solar',
  systemType: 'on_grid',
  state: 'SP',
  city: '',
  hsp: 4.55,
  monthlyKwh: 450,
  phase: 'bifasico',
  voltage: 220,
  panelPowerWatts: 550,
  loads: [
    {
      id: 'preset-geladeira',
      name: 'Geladeira Duplex',
      qty: 1,
      watts: 150,
      hoursPerDay: 8,
      surgeFactor: 4,
      simultaneous: true,
    },
    {
      id: 'preset-luz',
      name: 'Lâmpada LED 9W',
      qty: 12,
      watts: 9,
      hoursPerDay: 5,
      surgeFactor: 1,
      simultaneous: true,
    },
    {
      id: 'preset-tv',
      name: 'TV Smart 43"',
      qty: 1,
      watts: 100,
      hoursPerDay: 5,
      surgeFactor: 1,
      simultaneous: true,
    },
    {
      id: 'preset-roteador',
      name: 'Modem / Roteador',
      qty: 1,
      watts: 15,
      hoursPerDay: 24,
      surgeFactor: 1,
      simultaneous: true,
    },
  ],
  autonomyDays: 1,
  batteryVoltage: 48,
  batteryType: 'litio_lifepo4',
  roofType: 'ceramico',
  hasShading: false,
  detailLevel: 'cliente',
};

const PILLARS = [
  { icon: Calculator, label: 'Calculadora Inteligente' },
  { icon: Sparkles, label: 'Projetos Personalizados' },
  { icon: ShieldCheck, label: 'Informações Confiáveis' },
  { icon: Package, label: 'Sugestão de Equipamentos' },
  { icon: BookOpen, label: 'Legislação e Normas' },
];

function savedProjectToFormData(project: SavedProject): WizardFormData {
  const validSystemType =
    project.system_type === 'off_grid'
      ? 'off_grid'
      : project.system_type === 'hibrido'
        ? 'hibrido'
        : 'on_grid';
  const validPhase: GridPhase =
    project.phase === 'monofasico' ||
    project.phase === 'bifasico' ||
    project.phase === 'trifasico'
      ? project.phase
      : 'bifasico';
  const validRoof: RoofType =
    project.roof_type === 'ceramico' ||
    project.roof_type === 'fibrocimento' ||
    project.roof_type === 'metalico' ||
    project.roof_type === 'laje' ||
    project.roof_type === 'solo'
      ? project.roof_type
      : 'ceramico';
  const validBatteryType: BatteryType =
    project.battery_type === 'chumbo_estacionaria'
      ? 'chumbo_estacionaria'
      : 'litio_lifepo4';
  const validBatteryVoltage =
    project.battery_voltage === 12 ||
    project.battery_voltage === 24 ||
    project.battery_voltage === 48
      ? project.battery_voltage
      : 48;
  const validAutonomy =
    project.autonomy_days === 1 ||
    project.autonomy_days === 2 ||
    project.autonomy_days === 3
      ? project.autonomy_days
      : 1;

  return {
    projectTitle: project.title,
    systemType: validSystemType,
    state: project.state,
    city: project.city ?? '',
    hsp: Number(project.hsp_used) || 4.7,
    monthlyKwh: Number(project.monthly_kwh) || 450,
    phase: validPhase,
    voltage: project.voltage === 127 ? 127 : 220,
    panelPowerWatts: 550,
    loads:
      project.project_loads && project.project_loads.length > 0
        ? project.project_loads.map((load, idx) => ({
            id: load.id ?? `loaded-${idx}`,
            name: load.appliance_name,
            qty: Number(load.qty) || 1,
            watts: Number(load.watts) || 0,
            hoursPerDay: Number(load.hours_per_day) || 0,
            surgeFactor: Number(load.surge_factor) || 1,
            simultaneous: load.simultaneous ?? true,
          }))
        : DEFAULT_FORM_DATA.loads,
    autonomyDays: validAutonomy,
    batteryVoltage: validBatteryVoltage,
    batteryType: validBatteryType,
    roofType: validRoof,
    hasShading: false,
    detailLevel: 'cliente',
  };
}

export function App() {
  const [view, setView] = useState<View>('home');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userPlan, setUserPlan] = useState<string>('gratuito');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [installerTab, setInstallerTab] = useState<'register' | 'crm'>('register');
  const [activeGuideSlug, setActiveGuideSlug] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);
  const [currentProjectData, setCurrentProjectData] =
    useState<WizardFormData>(DEFAULT_FORM_DATA);
  const pendingAuthAction = useRef<(() => void) | null>(null);

  useEffect(() => {
    captureAttribution();
    trackEvent('page_view', { path: window.location.pathname });

    const syncFromPath = () => {
      const path = window.location.pathname;
      if (path === '/biblioteca' || path === '/biblioteca/') {
        setActiveGuideSlug(null);
        setView('library');
        return;
      }
      const match = path.match(/^\/guias\/([^/]+)\/?$/);
      if (match && findGuideBySlug(match[1])) {
        setActiveGuideSlug(match[1]);
        setView('guide');
      } else if (match) {
        setActiveGuideSlug(null);
        setView('home');
      }
    };

    syncFromPath();
    window.addEventListener('popstate', syncFromPath);
    return () => window.removeEventListener('popstate', syncFromPath);
  }, []);

  useEffect(() => {
    const guide =
      view === 'guide' && activeGuideSlug
        ? findGuideBySlug(activeGuideSlug)
        : undefined;
    document.title = guide ? guide.metaTitle : DEFAULT_META_TITLE;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute(
        'content',
        guide ? guide.metaDescription : DEFAULT_META_DESC
      );
    }
  }, [view, activeGuideSlug]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const checkUserRole = async (currentUser: User | null) => {
      setUser(currentUser);
      if (!currentUser || !supabase) {
        setIsAdmin(false);
        setUserPlan('gratuito');
        return;
      }
      const { data } = await supabase
        .from('profiles')
        .select('role, plan, signup_source')
        .eq('id', currentUser.id)
        .maybeSingle();

      setIsAdmin(data?.role === 'admin');
      setUserPlan((data?.plan as string | undefined) ?? 'gratuito');

      // Persiste origem (UTM / parceiro) uma única vez no primeiro login
      const attr = getSavedAttribution();
      if (attr && !data?.signup_source) {
        void supabase
          .from('profiles')
          .update({
            signup_source: attr.source,
            signup_ref: attr.ref ?? null,
          })
          .eq('id', currentUser.id);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      void checkUserRole(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const current = session?.user ?? null;
      void checkUserRole(current);
      if (event === 'SIGNED_IN' && current) {
        trackEvent('login_success', {}, current.id);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = (afterLogin?: () => void) => {
    pendingAuthAction.current = afterLogin ?? null;
    setIsAuthOpen(true);
    setMobileMenuOpen(false);
  };

  const handleAuthSuccess = () => {
    const action = pendingAuthAction.current;
    pendingAuthAction.current = null;
    if (action) {
      action();
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setIsAdmin(false);
    setView('home');
    setMobileMenuOpen(false);
  };

  const openGuide = (slug: string) => {
    if (!findGuideBySlug(slug)) return;
    setActiveGuideSlug(slug);
    setView('guide');
    setMobileMenuOpen(false);
    window.history.pushState({}, '', `/guias/${slug}`);
    trackEvent('page_view', { path: `/guias/${slug}` });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigate = (target: View) => {
    if (target === 'projects' && !user) {
      openAuthModal(() => setView('projects'));
      return;
    }
    if (
      window.location.pathname.startsWith('/guias/') ||
      window.location.pathname.startsWith('/biblioteca')
    ) {
      window.history.pushState({}, '', target === 'library' ? '/biblioteca' : '/');
    } else if (target === 'library') {
      window.history.pushState({}, '', '/biblioteca');
    }
    if (target !== 'guide') {
      setActiveGuideSlug(null);
    }
    setView(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const displayName =
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Usuário';

  const handleStartWithSuggestion = (suggestion: IdeaSuggestion) => {
    setCurrentProjectData((prev) => ({
      ...prev,
      systemType:
        suggestion.recommendedSystem === 'on_grid'
          ? 'on_grid'
          : suggestion.recommendedSystem === 'hibrido'
            ? 'hibrido'
            : 'off_grid',
      monthlyKwh:
        typeof suggestion.estimatedMonthlyKwh === 'number' &&
        suggestion.estimatedMonthlyKwh >= 30
          ? Math.round(suggestion.estimatedMonthlyKwh)
          : prev.monthlyKwh,
      loads:
        suggestion.estimatedLoads && suggestion.estimatedLoads.length > 0
          ? suggestion.estimatedLoads.map((load, idx) => ({
              id: `ai-${Date.now()}-${idx}`,
              name: load.name,
              qty: Math.max(1, Number(load.qty) || 1),
              watts: Math.max(1, Number(load.watts) || 100),
              hoursPerDay: Math.max(0, Math.min(24, Number(load.hoursPerDay) || 1)),
              surgeFactor: Math.max(1, Number(load.surgeFactor) || 1),
              simultaneous: load.simultaneous ?? true,
            }))
          : prev.loads,
      clientNotes: suggestion.originalNotes,
    }));
    navigate('wizard');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Navbar principal (oculta na impressão PDF) */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          {/* Logo Fotovya */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center text-left"
          >
            <FotovyaLogo className="h-9 w-9" />
          </button>

          {/* Menu Desktop */}
          <nav className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={() => navigate('wizard')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                view === 'wizard'
                  ? 'bg-blue-50 text-[#0B4DA2]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Calculator className="h-4 w-4" />
              Dimensionar
            </button>

            <button
              type="button"
              onClick={() => navigate('library')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                view === 'library'
                  ? 'bg-blue-50 text-[#0B4DA2]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Package className="h-4 w-4" />
              Biblioteca
            </button>

            <button
              type="button"
              onClick={() => navigate('projects')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                view === 'projects'
                  ? 'bg-blue-50 text-[#0B4DA2]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FolderOpen className="h-4 w-4" />
              Meus Projetos
            </button>

            <button
              type="button"
              onClick={() => navigate('installers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                view === 'installers'
                  ? 'bg-amber-50 text-[#062044]'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <HardHat className="h-4 w-4 text-[#FFA000]" />
              Sou Instalador
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  view === 'admin'
                    ? 'bg-amber-50 text-[#062044]'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Settings className="h-4 w-4" />
                Admin
              </button>
            )}
          </nav>

          {/* Ações de Autenticação (Desktop) */}
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                  <UserIcon className="h-3.5 w-3.5 text-[#0B4DA2]" />
                  {displayName}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sair"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#062044] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0B4DA2]"
              >
                <LogIn className="h-4 w-4" />
                Entrar
              </button>
            )}
          </div>

          {/* Botão Menu Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Dropdown Mobile */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => navigate('wizard')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Calculator className="h-4 w-4" />
                Dimensionar Projeto
              </button>
              <button
                type="button"
                onClick={() => navigate('library')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Package className="h-4 w-4" />
                Biblioteca de Equipamentos
              </button>
              <button
                type="button"
                onClick={() => navigate('projects')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <FolderOpen className="h-4 w-4" />
                Meus Projetos
              </button>
              <button
                type="button"
                onClick={() => navigate('installers')}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <HardHat className="h-4 w-4 text-[#FFA000]" />
                Sou Instalador / Empresa
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Settings className="h-4 w-4" />
                  Painel Admin
                </button>
              )}
              <div className="my-1 border-t border-slate-100" />
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sair ({displayName})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#062044] px-3 py-2.5 text-sm font-semibold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  Entrar / Cadastrar
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1">
        {view === 'home' && (
          <>
            <section className="relative overflow-hidden bg-gradient-to-br from-[#062044] via-[#0B4DA2] to-[#062044] text-white">
              <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-14 lg:grid-cols-2 lg:py-20">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFA000]/20 px-3 py-1 text-xs font-semibold text-[#FFB703]">
                    <Sun className="h-3.5 w-3.5" />
                    On-Grid e Off-Grid
                  </span>
                  <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                    Planeje, dimensione e realize seu projeto de{' '}
                    <span className="text-[#FFA000]">energia solar</span> com facilidade e segurança.
                  </h1>
                  <p className="mt-4 max-w-xl text-base text-slate-200">
                    Calcule a potência ideal, veja recomendações de equipamentos, normas técnicas e salve seu projeto completo em poucos passos.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('wizard')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-6 py-3 text-sm font-bold text-[#062044] shadow-lg transition hover:bg-[#FFB703]"
                    >
                      <Calculator className="h-4 w-4" />
                      Começar Dimensionamento
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('projects')}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                      <FolderOpen className="h-4 w-4" />
                      Ver Meus Projetos
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-2xl">
                  {!heroImageError ? (
                    <img
                      src="/images/fotovya-hero.jpg"
                      alt="Fotovya - Seu projeto solar começa aqui"
                      onError={() => setHeroImageError(true)}
                      className="h-full min-h-[260px] w-full object-cover"
                    />
                  ) : (
                    <div className="flex min-h-[280px] flex-col items-center justify-center p-8 text-center">
                      <FotovyaLogo className="h-16 w-16" showText={false} darkBackground />
                      <p className="mt-4 text-2xl font-extrabold italic">
                        Foto<span className="text-[#FFA000]">vya</span>
                      </p>
                      <p className="mt-1 text-sm text-slate-200">
                        Seu projeto solar começa aqui.
                      </p>
                      <p className="mt-4 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] text-slate-300">
                        Coloque sua arte em <code className="font-mono text-[#FFB703]">public/images/fotovya-hero.png</code>
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Barra dos 5 Pilares */}
              <div className="border-t border-white/10 bg-[#062044]/90">
                <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:grid-cols-3 lg:grid-cols-5">
                  {PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <div
                        key={pillar.label}
                        className="flex flex-col items-center gap-2 text-center"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFA000]/15 text-[#FFA000]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-xs font-semibold text-white">
                          {pillar.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <div id="idea-assistant">
              <IdeaAssistant
                isAuthenticated={Boolean(user)}
                onRequireAuth={() => openAuthModal()}
                onStartWithSuggestion={handleStartWithSuggestion}
              />
            </div>

            <LandingSections
              onStartWizard={() => navigate('wizard')}
              onGoToIdea={() => {
                const el = document.getElementById('idea-assistant');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              onRegisterInstaller={() => navigate('installers')}
            />

            <PricingSection
              currentPlan={userPlan}
              isAuthenticated={Boolean(user)}
              onRequireAuth={() => openAuthModal()}
            />

            <FaqAndGuides
              onStartWizard={() => navigate('wizard')}
              onOpenGuide={openGuide}
            />
          </>
        )}

        {view === 'library' && (
          <Suspense fallback={<ViewFallback />}>
            <EquipmentLibrary
              isAuthenticated={Boolean(user)}
              onRequireAuth={() => openAuthModal()}
              isAdmin={isAdmin}
              onOpenAdmin={() => navigate('admin')}
            />
          </Suspense>
        )}

        {view === 'guide' && activeGuideSlug && (() => {
          const guide = findGuideBySlug(activeGuideSlug);
          if (!guide) return null;
          return (
            <Suspense fallback={<ViewFallback />}>
              <GuideArticle
                guide={guide}
                onBackHome={() => navigate('home')}
                onOpenGuide={openGuide}
                onStartWizard={(systemType) => {
                  setCurrentProjectData((prev) => ({ ...prev, systemType }));
                  navigate('wizard');
                }}
              />
            </Suspense>
          );
        })()}

        {view === 'wizard' && (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Suspense fallback={<ViewFallback />}>
              <SolarWizard
                initialData={currentProjectData}
                onComplete={(resultData) => {
                  setCurrentProjectData(resultData);
                  setView('result');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </Suspense>
          </div>
        )}

        {view === 'result' && (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Suspense fallback={<ViewFallback />}>
              <ProjectResult
                data={currentProjectData}
                onReset={() => navigate('wizard')}
                onRequireAuth={(afterLogin) => openAuthModal(afterLogin)}
                onOpenRegisterInstaller={() => navigate('installers')}
              />
            </Suspense>
          </div>
        )}

        {view === 'projects' && (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Suspense fallback={<ViewFallback />}>
              <MyProjects
                onNewProject={() => {
                  setCurrentProjectData(DEFAULT_FORM_DATA);
                  navigate('wizard');
                }}
                onOpenProject={(project: SavedProject) => {
                  setCurrentProjectData(savedProjectToFormData(project));
                  setView('result');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </Suspense>
          </div>
        )}

        {view === 'installers' && (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setInstallerTab('register')}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  installerTab === 'register'
                    ? 'bg-[#062044] text-[#FFA000]'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                Cadastrar Perfil
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    openAuthModal(() => setInstallerTab('crm'));
                    return;
                  }
                  setInstallerTab('crm');
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  installerTab === 'crm'
                    ? 'bg-[#062044] text-[#FFA000]'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                Meus Orçamentos (CRM)
              </button>
            </div>

            <Suspense fallback={<ViewFallback />}>
              {installerTab === 'register' ? (
                <InstallerRegister
                  onRequireAuth={(afterLogin) => openAuthModal(afterLogin)}
                  onBackHome={() => navigate('home')}
                />
              ) : (
                <InstallerCrm />
              )}
            </Suspense>
          </div>
        )}

        {view === 'admin' && isAdmin && (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Suspense fallback={<ViewFallback />}>
              <AdminDashboard />
            </Suspense>
          </div>
        )}
      </main>

      {/* Rodapé oficial Fotovya (oculto na impressão PDF) */}
      <footer className="no-print border-t border-white/10 bg-[#062044] px-4 py-10 text-slate-300">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 text-sm sm:grid-cols-3">
          <div>
            <FotovyaLogo className="h-9 w-9" darkBackground />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-400">
              Dimensione seu projeto de energia solar On-Grid ou Off-Grid grátis com apoio de IA, lista de materiais e normas técnicas.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
              Navegação
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('wizard')}
                  className="hover:text-white"
                >
                  Calculadora Solar Grátis
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    navigate('home');
                    setTimeout(
                      () =>
                        document
                          .getElementById('guias')
                          ?.scrollIntoView({ behavior: 'smooth' }),
                      120
                    );
                  }}
                  className="hover:text-white"
                >
                  Guias Práticos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    navigate('home');
                    setTimeout(
                      () =>
                        document
                          .getElementById('faq')
                          ?.scrollIntoView({ behavior: 'smooth' }),
                      120
                    );
                  }}
                  className="hover:text-white"
                >
                  Perguntas Frequentes (FAQ)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('installers')}
                  className="hover:text-white"
                >
                  Sou Instalador / Empresa
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
              Atendimento e Redes
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <a
                  href="https://wa.me/5521990651614?text=Ol%C3%A1!%20Vim%20pela%20plataforma%20Fotovya%20e%20gostaria%20de%20tirar%20uma%20d%C3%BAvida."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-slate-200 hover:text-[#25D366]"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" />
                  WhatsApp: (21) 99065-1614
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/fotovya"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-slate-200 hover:text-[#FFA000]"
                >
                  <Instagram className="h-4 w-4 text-[#FFA000]" />
                  Instagram: @fotovya
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            © {new Date().getFullYear()}{' '}
            <span className="font-semibold italic text-white">
              Foto<span className="text-[#FFA000]">vya</span>
            </span>
            . Todos os direitos reservados.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalDoc('termos')}
              className="hover:text-white"
            >
              Termos de Uso
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('privacidade')}
              className="hover:text-white"
            >
              Política de Privacidade
            </button>
          </div>
        </div>
      </footer>

      {/* Botão flutuante de suporte WhatsApp */}
      <a
        href="https://wa.me/5521990651614?text=Ol%C3%A1!%20Preciso%20de%20ajuda%20na%20plataforma%20Fotovya."
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Suporte no WhatsApp"
        title="Falar no WhatsApp (21) 99065-1614"
        className="no-print fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5d]"
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      {/* Modal de Login / Cadastro */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          pendingAuthAction.current = null;
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* Modal de Termos / Privacidade */}
      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}

export default App;
