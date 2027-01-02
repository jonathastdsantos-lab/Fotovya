import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  searchInstallersByProximity,
  sendQuoteRequest,
  type InstallerWithDistance,
} from '../services/installerService';
import type { SystemType } from '../utils/solarCalculator';

const UF_LIST = [
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
  'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO',
];

interface InstallerMatcherProps {
  projectId?: string | null;
  state?: string;
  defaultState?: string;
  defaultCity?: string;
  systemType: SystemType;
  projectTitle?: string;
  summaryText?: string;
  onOpenQuoteModal?: () => void;
  onOpenRegisterInstaller?: () => void;
}

export function InstallerMatcher({
  projectId = null,
  state,
  defaultState,
  defaultCity = '',
  systemType,
  projectTitle = 'Projeto Solar Fotovya',
  summaryText = '',
  onOpenQuoteModal,
  onOpenRegisterInstaller,
}: InstallerMatcherProps) {
  const initialState = defaultState || state || 'RJ';
  const [choice, setChoice] = useState<'contratar' | 'sozinho'>('contratar');

  const [cityInput, setCityInput] = useState(defaultCity);
  const [appliedCity, setAppliedCity] = useState(defaultCity);
  const [selectedState, setSelectedState] = useState(initialState);
  const [distanceFilter, setDistanceFilter] = useState<
    '30' | '100' | 'state' | 'all'
  >('state');

  const [installers, setInstallers] = useState<InstallerWithDistance[]>([]);
  const [loading, setLoading] = useState(false);
  const [sentIds, setSentIds] = useState<string[]>([]);

  useEffect(() => {
    if (choice !== 'contratar') return;
    setLoading(true);
    searchInstallersByProximity({
      clientCity: appliedCity,
      clientState: selectedState,
      systemType,
      maxDistanceFilter: distanceFilter,
    })
      .then(setInstallers)
      .catch(() => setInstallers([]))
      .finally(() => setLoading(false));
  }, [choice, appliedCity, selectedState, systemType, distanceFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedCity(cityInput.trim());
  };

  const handleContactInstaller = async (inst: InstallerWithDistance) => {
    if (!sentIds.includes(inst.id)) {
      sendQuoteRequest({
        project_id: projectId,
        installer_id: inst.id,
        client_name: 'Cliente Fotovya',
        client_whatsapp: '',
        notes: `Projeto: ${projectTitle} | Local: ${appliedCity || selectedState}`,
      })
        .then(() => setSentIds((prev) => [...prev, inst.id]))
        .catch(() => {});
    }

    const cleanPhone = inst.whatsapp.replace(/\D/g, '');
    const phone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const locationStr = appliedCity
      ? `${appliedCity} - ${selectedState}`
      : selectedState;

    const systemLabel =
      systemType === 'hibrido'
        ? 'Híbrido'
        : systemType === 'off_grid'
          ? 'Off-Grid'
          : 'On-Grid';

    const text = encodeURIComponent(
      `Olá ${inst.contact_name}! Montei o projeto "${projectTitle}" (${systemLabel}) na plataforma Fotovya para ${locationStr}.${
        summaryText ? ` Resumo: ${summaryText}.` : ''
      } Gostaria de solicitar um orçamento de instalação.`
    );

    window.open(
      `https://wa.me/${phone}?text=${text}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm print:hidden">
      <h3 className="text-lg font-bold text-[#062044]">
        Como você quer realizar seu projeto?
      </h3>
      <p className="mt-1 text-sm text-slate-500">
        Encontre instaladores e empresas por proximidade ou siga o guia técnico para montar sozinho.
      </p>

      {/* Seletor: Contratar vs Montar Sozinho */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setChoice('contratar')}
          className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
            choice === 'contratar'
              ? 'border-[#0B4DA2] bg-blue-50'
              : 'border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="h-5 w-5 shrink-0 text-[#0B4DA2]" />
          <div>
            <strong className="block text-sm text-[#062044]">
              Contratar instalador ou empresa
            </strong>
            <span className="text-xs text-slate-500">
              Busque profissionais mais perto ou na sua região
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setChoice('sozinho')}
          className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
            choice === 'sozinho'
              ? 'border-[#FFA000] bg-amber-50'
              : 'border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Wrench className="h-5 w-5 shrink-0 text-[#FFA000]" />
          <div>
            <strong className="block text-sm text-[#062044]">
              Montar sozinho (DIY)
            </strong>
            <span className="text-xs text-slate-500">
              Checklist de segurança, proteção e homologação
            </span>
          </div>
        </button>
      </div>

      {choice === 'contratar' ? (
        <div className="mt-6">
          {/* Barra de Busca por Localidade e Distância */}
          <form
            onSubmit={handleSearchSubmit}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="matcher-state"
                  className="mb-1 block text-[11px] font-semibold uppercase text-slate-500"
                >
                  Estado (UF)
                </label>
                <select
                  id="matcher-state"
                  name="matcher-state"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-[#062044] outline-none focus:border-[#0B4DA2]"
                >
                  {UF_LIST.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-6">
                <label
                  htmlFor="matcher-city"
                  className="mb-1 block text-[11px] font-semibold uppercase text-slate-500"
                >
                  Sua cidade (para ordenar por proximidade)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="matcher-city"
                    name="matcher-city"
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="Ex: Mesquita, Nova Iguaçu, Campinas..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-[#062044] outline-none focus:border-[#0B4DA2]"
                  />
                </div>
              </div>

              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#062044] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#0B4DA2]"
                >
                  <Search className="h-4 w-4" />
                  Buscar perto
                </button>
              </div>
            </div>

            {/* Filtros de alcance */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Navigation className="h-3.5 w-3.5 text-[#FFA000]" />
                Alcance:
              </span>
              {(
                [
                  { key: '30', label: 'Mais perto (até 30 km)' },
                  { key: '100', label: 'Região (até 100 km)' },
                  { key: 'state', label: `Todo o estado (${selectedState})` },
                  { key: 'all', label: 'Mais longe / Todo o Brasil' },
                ] as Array<{
                  key: '30' | '100' | 'state' | 'all';
                  label: string;
                }>
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDistanceFilter(opt.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    distanceFilter === opt.key
                      ? 'bg-[#0B4DA2] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </form>

          {/* Lista Ordenada por Proximidade */}
          <div className="mt-5">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-sm text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#0B4DA2]" />
                Calculando distância e buscando parceiros...
              </div>
            ) : installers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Nenhum instalador encontrado nesse raio de busca.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tente ampliar o alcance para{' '}
                  <button
                    type="button"
                    onClick={() => setDistanceFilter('state')}
                    className="font-bold text-[#0B4DA2] underline"
                  >
                    Todo o estado ({selectedState})
                  </button>{' '}
                  ou{' '}
                  <button
                    type="button"
                    onClick={() => setDistanceFilter('all')}
                    className="font-bold text-[#0B4DA2] underline"
                  >
                    Todo o Brasil
                  </button>
                  .
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {onOpenQuoteModal && (
                    <button
                      type="button"
                      onClick={onOpenQuoteModal}
                      className="rounded-xl bg-[#062044] px-4 py-2 text-xs font-bold text-[#FFA000] hover:bg-[#0B4DA2] hover:text-white"
                    >
                      Solicitar orçamento geral
                    </button>
                  )}
                  {onOpenRegisterInstaller && (
                    <button
                      type="button"
                      onClick={onOpenRegisterInstaller}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Cadastrar-se como parceiro
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {installers.map((inst) => (
                  <article
                    key={inst.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-[#0B4DA2]/40 hover:shadow-sm"
                  >
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            inst.proximityRank === 1
                              ? 'bg-emerald-100 text-emerald-800'
                              : inst.proximityRank === 2
                                ? 'bg-blue-100 text-[#0B4DA2]'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <MapPin className="h-3 w-3" />
                          {inst.proximityLabel}
                        </span>

                        {inst.verified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            <ShieldCheck className="h-3 w-3" />
                            Verificado
                          </span>
                        )}
                      </div>

                      <h4 className="text-base font-bold text-[#062044]">
                        {inst.business_name}
                      </h4>

                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <Building2 className="h-3.5 w-3.5" />
                        {inst.kind === 'empresa'
                          ? 'Empresa Integradora'
                          : 'Instalador Autônomo'}{' '}
                        • {inst.city}/{inst.state}
                      </p>

                      {inst.service_areas?.length > 0 && (
                        <p className="mt-1.5 text-[11px] text-slate-500">
                          <strong>Atende:</strong>{' '}
                          {inst.service_areas.slice(0, 5).join(', ')}
                          {inst.service_areas.length > 5 ? '...' : ''}
                        </p>
                      )}

                      {inst.bio && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          {inst.bio}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleContactInstaller(inst)}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-white transition hover:bg-[#1ebe5d]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Pedir orçamento no WhatsApp
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-slate-700">
          <h4 className="mb-2 font-bold text-[#062044]">
            Checklist rápido para instalação própria (DIY):
          </h4>
          <ul className="space-y-1.5 text-xs">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFA000]" />
              Confira a polaridade dos cabos solares (MC4) antes de conectar no inversor ou controlador MPPT.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFA000]" />
              Instale String Box CC, disjuntor adequado ao banco de baterias, DPS e aterramento das estruturas.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFA000]" />
              Para sistemas <strong>On-Grid</strong> e <strong>Híbridos</strong>, a homologação junto à concessionária exige assinatura de responsável técnico (ART/TRT).
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
