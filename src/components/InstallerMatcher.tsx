import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  HardHat,
  Loader2,
  MapPin,
  MessageCircle,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  findRecommendedInstallers,
  type InstallerRow,
  type MarketplaceSystemType,
} from '../services/installerService';
import { trackEvent } from '../utils/analytics';

interface InstallerMatcherProps {
  state: string;
  systemType: MarketplaceSystemType;
  onOpenQuoteModal: () => void;
  onOpenRegisterInstaller?: () => void;
}

export function InstallerMatcher({
  state,
  systemType,
  onOpenQuoteModal,
  onOpenRegisterInstaller,
}: InstallerMatcherProps) {
  const [choice, setChoice] = useState<'diy' | 'pro'>('pro');
  const [installers, setInstallers] = useState<InstallerRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (choice !== 'pro') return;
    let active = true;
    setLoading(true);
    findRecommendedInstallers({ state, systemType })
      .then((rows) => {
        if (active) setInstallers(rows);
      })
      .catch(() => {
        if (active) setInstallers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [choice, state, systemType]);

  const formatWhatsappHref = (phone: string, installerName: string) => {
    const digits = phone.replace(/\D/g, '');
    const number = digits.startsWith('55') ? digits : `55${digits}`;
    const systemLabel =
      systemType === 'hibrido'
        ? 'Híbrido'
        : systemType === 'off_grid'
          ? 'Off-Grid'
          : 'On-Grid';
    const msg = `Olá, ${installerName}! Vi seu perfil na Fotovya e gostaria de conversar sobre meu projeto solar (${systemLabel}) em ${state}.`;
    return `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <section className="no-print rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FFA000]">
          Próximo passo
        </span>
        <h3 className="mt-1 text-xl font-bold text-[#062044]">
          Como você prefere executar seu projeto?
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Você pode montar por conta própria seguindo nosso guia técnico ou escolher um instalador/empresa na sua região.
        </p>
      </div>

      {/* Alternador DIY vs Contratar Profissional */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setChoice('diy')}
          className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
            choice === 'diy'
              ? 'border-[#0B4DA2] bg-blue-50/60'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B4DA2]/10 text-[#0B4DA2]">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <p className="font-bold text-[#062044]">Quero montar sozinho (DIY)</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Use a lista de materiais (BOM), o passo a passo e o PDF técnico acima.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setChoice('pro')}
          className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${
            choice === 'pro'
              ? 'border-[#FFA000] bg-amber-50/70'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFA000]/20 text-[#062044]">
            <HardHat className="h-5 w-5 text-[#FFA000]" />
          </div>
          <div>
            <p className="font-bold text-[#062044]">
              Indicar instaladores em {state}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Veja empresas e instaladores aprovados ou solicite orçamento.
            </p>
          </div>
        </button>
      </div>

      {/* Conteúdo conforme escolha */}
      {choice === 'diy' ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-sm text-[#062044]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0B4DA2]" />
            <div>
              <p className="font-bold">Tudo pronto para você executar com segurança!</p>
              <p className="mt-1 text-xs text-slate-600">
                Salve ou imprima o relatório em PDF acima, confira as ofertas na Lista de Materiais (BOM) e, em sistemas On-Grid, lembre-se de contratar um responsável técnico para emissão de ART/TRT e homologação na concessionária.
              </p>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#0B4DA2]" />
          Buscando instaladores aprovados em {state}...
        </div>
      ) : installers.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {installers.map((inst) => (
            <article
              key={inst.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {inst.kind === 'empresa' ? (
                      <Building2 className="h-4 w-4 text-[#0B4DA2]" />
                    ) : (
                      <HardHat className="h-4 w-4 text-[#FFA000]" />
                    )}
                    <h4 className="font-bold text-[#062044]">
                      {inst.business_name}
                    </h4>
                  </div>
                  {inst.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3 w-3" />
                      Verificado
                    </span>
                  )}
                </div>

                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {inst.city} - {inst.state}
                  {inst.registration_number && (
                    <span className="ml-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {inst.registration_number}
                    </span>
                  )}
                </p>

                {inst.bio && (
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                    {inst.bio}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={formatWhatsappHref(inst.whatsapp, inst.business_name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('installer_whatsapp_click', {
                      installer_id: inst.id,
                      state: inst.state,
                      system_type: systemType,
                    })
                  }
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chamar no WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-sm font-semibold text-[#062044]">
            Ainda não temos instaladores aprovados em {state} para{' '}
            {systemType === 'hibrido'
              ? 'Híbrido'
              : systemType === 'off_grid'
                ? 'Off-Grid'
                : 'On-Grid'}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Envie sua solicitação mesmo assim — nossa equipe vai indicar um parceiro próximo de você.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                trackEvent('quote_modal_open', { state, system_type: systemType });
                onOpenQuoteModal();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-4 py-2.5 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703]"
            >
              <Wrench className="h-4 w-4" />
              Solicitar orçamento
            </button>
            {onOpenRegisterInstaller && (
              <button
                type="button"
                onClick={onOpenRegisterInstaller}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#062044] hover:bg-slate-100"
              >
                <UserPlus className="h-4 w-4" />
                Sou instalador em {state}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
