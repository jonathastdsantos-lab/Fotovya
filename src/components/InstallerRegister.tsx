import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  HardHat,
  Loader2,
  MapPin,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { BRAZIL_STATES_HSP } from '../data/mockCatalog';
import { supabase } from '../lib/supabaseClient';
import {
  registerInstaller,
  type InstallerKind,
  type MarketplaceSystemType,
} from '../services/installerService';

interface InstallerRegisterProps {
  onRequireAuth?: (afterLogin: () => void) => void;
  onBackHome?: () => void;
}

const SPECIALTY_OPTIONS: Array<{ value: MarketplaceSystemType; label: string }> = [
  { value: 'on_grid', label: 'On-Grid (Conectado à rede)' },
  { value: 'off_grid', label: 'Off-Grid (Com baterias)' },
  { value: 'hibrido', label: 'Híbrido / Modular' },
];

export function InstallerRegister({
  onRequireAuth,
  onBackHome,
}: InstallerRegisterProps) {
  const [kind, setKind] = useState<InstallerKind>('empresa');
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [document, setDocument] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [state, setState] = useState('SP');
  const [city, setCity] = useState('');
  const [serviceAreasText, setServiceAreasText] = useState('');
  const [specialties, setSpecialties] = useState<MarketplaceSystemType[]>([
    'on_grid',
    'off_grid',
  ]);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const toggleSpecialty = (spec: MarketplaceSystemType) => {
    setSpecialties((prev) =>
      prev.includes(spec) ? prev.filter((item) => item !== spec) : [...prev, spec]
    );
  };

  const performSubmit = async () => {
    setError(null);
    if (specialties.length === 0) {
      setError('Selecione pelo menos uma especialidade.');
      return;
    }

    setLoading(true);
    try {
      const areas = serviceAreasText
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      await registerInstaller({
        kind,
        business_name: businessName.trim(),
        contact_name: contactName.trim(),
        document: document.trim() || undefined,
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        state,
        city: city.trim(),
        service_areas: areas.length > 0 ? areas : [city.trim()],
        specialties,
        registration_number: registrationNumber.trim() || undefined,
        website_url: websiteUrl.trim() || undefined,
        bio: bio.trim() || undefined,
      });

      setSubmitted(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao enviar seu cadastro.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }

    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      if (onRequireAuth) {
        onRequireAuth(() => {
          void performSubmit();
        });
      } else {
        setError('Faça login para cadastrar seu perfil de instalador ou empresa.');
      }
      return;
    }

    await performSubmit();
  };

  if (submitted) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold text-[#062044]">
          Cadastro enviado para análise!
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Recebemos o perfil de <strong>{businessName}</strong> ({state}). Assim que aprovado pela equipe da Fotovya, ele passará a ser indicado automaticamente para clientes da sua região.
        </p>
        {onBackHome && (
          <button
            type="button"
            onClick={onBackHome}
            className="mt-6 rounded-xl bg-[#062044] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B4DA2]"
          >
            Voltar ao início
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-6 rounded-2xl bg-[#062044] p-6 text-white sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFA000]/20 px-3 py-1 text-xs font-semibold text-[#FFB703]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Parceiros Fotovya
        </span>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
          Cadastre-se como Instalador ou Empresa Solar
        </h1>
        <p className="mt-2 text-sm text-slate-200">
          Receba solicitações de orçamento de clientes que já dimensionaram o projeto na plataforma e procuram um profissional de confiança na sua região.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {/* Tipo */}
        <div>
          <label className="mb-2 block text-sm font-semibold text-[#062044]">
            Tipo de cadastro
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setKind('autonomo')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
                kind === 'autonomo'
                  ? 'border-[#0B4DA2] bg-blue-50/60'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <HardHat
                className={`h-6 w-6 ${
                  kind === 'autonomo' ? 'text-[#0B4DA2]' : 'text-slate-400'
                }`}
              />
              <div>
                <p className="text-sm font-bold text-[#062044]">
                  Instalador Autônomo
                </p>
                <p className="text-xs text-slate-500">
                  Eletricista, técnico ou engenheiro
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKind('empresa')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
                kind === 'empresa'
                  ? 'border-[#0B4DA2] bg-blue-50/60'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Building2
                className={`h-6 w-6 ${
                  kind === 'empresa' ? 'text-[#0B4DA2]' : 'text-slate-400'
                }`}
              />
              <div>
                <p className="text-sm font-bold text-[#062044]">
                  Empresa / Integradora
                </p>
                <p className="text-xs text-slate-500">
                  Venda, projeto e instalação completa
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="inst-business"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {kind === 'empresa' ? 'Nome da empresa *' : 'Nome profissional *'}
            </label>
            <input
              id="inst-business"
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Ex: SolTech Energia Solar"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="inst-contact"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Responsável / Contato *
            </label>
            <input
              id="inst-contact"
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Seu nome completo"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="inst-email"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              E-mail comercial *
            </label>
            <input
              id="inst-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contato@empresa.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="inst-whatsapp"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              WhatsApp *
            </label>
            <input
              id="inst-whatsapp"
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(21) 99999-9999"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="inst-doc"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {kind === 'empresa' ? 'CNPJ (opcional)' : 'CPF (opcional)'}
            </label>
            <input
              id="inst-doc"
              type="text"
              value={document}
              onChange={(e) => setDocument(e.target.value)}
              placeholder="Apenas para validação"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="inst-state"
              className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700"
            >
              <MapPin className="h-3.5 w-3.5 text-[#0B4DA2]" />
              Estado (UF) *
            </label>
            <select
              id="inst-state"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            >
              {BRAZIL_STATES_HSP.map((item) => (
                <option key={item.state} value={item.state}>
                  {item.state} — {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="inst-city"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Cidade base *
            </label>
            <input
              id="inst-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex: Nova Iguaçu"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="inst-areas"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Cidades/regiões atendidas (separadas por vírgula)
          </label>
          <input
            id="inst-areas"
            type="text"
            value={serviceAreasText}
            onChange={(e) => setServiceAreasText(e.target.value)}
            placeholder="Ex: Mesquita, Nova Iguaçu, Rio de Janeiro, Duque de Caxias"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
          />
        </div>

        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-700">
            Especialidades *
          </span>
          <div className="flex flex-wrap gap-2">
            {SPECIALTY_OPTIONS.map((opt) => {
              const selected = specialties.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleSpecialty(opt.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? 'border-[#0B4DA2] bg-[#0B4DA2] text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="inst-reg"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Registro / Certificações (opcional)
            </label>
            <input
              id="inst-reg"
              type="text"
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="Ex: CREA / CFT / NR-10 / NR-35"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="inst-site"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Site ou Instagram (opcional)
            </label>
            <input
              id="inst-site"
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="inst-bio"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Apresentação curta (opcional)
          </label>
          <textarea
            id="inst-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Conte sua experiência, marcas que trabalha e diferenciais..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-[#0B4DA2] focus:bg-white"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FFA000] py-3 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          {loading ? 'Enviando cadastro...' : 'Enviar cadastro para análise'}
        </button>
      </form>
    </section>
  );
}
