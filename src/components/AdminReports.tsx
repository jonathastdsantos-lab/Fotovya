import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Copy,
  FolderKanban,
  HardHat,
  Loader2,
  MessageSquare,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

interface ReportProfile {
  id: string;
  created_at: string;
  signup_source?: string | null;
}

interface ReportProject {
  id: string;
  system_type: string;
  state: string;
  created_at: string;
}

interface ReportInstaller {
  id: string;
  state: string;
  status: string;
  created_at: string;
}

interface ReportLead {
  id: string;
  created_at: string;
}

export function AdminReports() {
  const [period, setPeriod] = useState<'7d' | 'all'>('7d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [profiles, setProfiles] = useState<ReportProfile[]>([]);
  const [projects, setProjects] = useState<ReportProject[]>([]);
  const [installers, setInstallers] = useState<ReportInstaller[]>([]);
  const [leads, setLeads] = useState<ReportLead[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!supabase) {
        setError('Supabase não configurado.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const [pRes, prRes, iRes, lRes] = await Promise.all([
          supabase.from('profiles').select('id, created_at, signup_source'),
          supabase.from('projects').select('id, system_type, state, created_at'),
          supabase.from('installers').select('id, state, status, created_at'),
          supabase.from('leads').select('id, created_at'),
        ]);

        if (pRes.error) {
          // Fallback caso signup_source ainda não tenha sido criado no banco
          const fallback = await supabase.from('profiles').select('id, created_at');
          if (fallback.error) throw fallback.error;
          setProfiles((fallback.data ?? []) as ReportProfile[]);
        } else {
          setProfiles((pRes.data ?? []) as ReportProfile[]);
        }

        setProjects((prRes.data ?? []) as ReportProject[]);
        setInstallers((iRes.data ?? []) as ReportInstaller[]);
        setLeads((lRes.data ?? []) as ReportLead[]);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Erro ao carregar relatório.'
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const cutoff = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.getTime();
  }, []);

  const inPeriod = (iso: string) =>
    period === 'all' || new Date(iso).getTime() >= cutoff;

  const filteredProfiles = profiles.filter((r) => inPeriod(r.created_at));
  const filteredProjects = projects.filter((r) => inPeriod(r.created_at));
  const filteredLeads = leads.filter((r) => inPeriod(r.created_at));
  const filteredInstallers = installers.filter((r) => inPeriod(r.created_at));

  const sourceBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of filteredProfiles) {
      const key = p.signup_source?.trim().toLowerCase() || 'direto';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredProfiles]);

  const installersByUf = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of installers) {
      const uf = i.state?.toUpperCase() || '-';
      map.set(uf, (map.get(uf) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [installers]);

  const projectByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of filteredProjects) {
      map.set(p.system_type, (map.get(p.system_type) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [filteredProjects]);

  const approvedInstallers = installers.filter(
    (i) => i.status === 'aprovado'
  ).length;

  const handleCopySummary = async () => {
    const label = period === '7d' ? 'Últimos 7 dias' : 'Todo o período';
    const lines = [
      `📊 *Relatório Fotovya (${label})*`,
      `• Cadastros: ${filteredProfiles.length}`,
      `• Projetos dimensionados: ${filteredProjects.length}`,
      `• Leads / Orçamentos: ${filteredLeads.length}`,
      `• Novos instaladores: ${filteredInstallers.length} (${approvedInstallers} aprovados no total)`,
      '',
      '*Origem dos cadastros:*',
      ...(sourceBreakdown.length > 0
        ? sourceBreakdown.map(([src, count]) => `• ${src}: ${count}`)
        : ['• Sem cadastros no período']),
      '',
      '*Instaladores por UF:*',
      ...(installersByUf.length > 0
        ? installersByUf.map(([uf, count]) => `• ${uf}: ${count}`)
        : ['• Nenhum instalador cadastrado']),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback silencioso
    }
  };

  return (
    <section className="mx-auto w-full max-w-6xl">
      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-[#062044] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
            Painel Administrativo • Fotovya
          </span>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold">
            <BarChart3 className="h-6 w-6 text-[#FFA000]" />
            Relatório Semanal
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Acompanhe origem dos cadastros, projetos, leads e cobertura de instaladores por UF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPeriod('7d')}
              className={`rounded-lg px-3 py-1.5 transition ${
                period === '7d'
                  ? 'bg-[#FFA000] text-[#062044]'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              7 dias
            </button>
            <button
              type="button"
              onClick={() => setPeriod('all')}
              className={`rounded-lg px-3 py-1.5 transition ${
                period === 'all'
                  ? 'bg-[#FFA000] text-[#062044]'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              Total
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar resumo
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="h-7 w-7 animate-spin text-[#0B4DA2]" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <Users className="h-5 w-5 text-[#0B4DA2]" />
              <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                Cadastros
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#062044]">
                {filteredProfiles.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <FolderKanban className="h-5 w-5 text-[#FFA000]" />
              <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                Projetos
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#062044]">
                {filteredProjects.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <MessageSquare className="h-5 w-5 text-emerald-600" />
              <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                Leads / Orçamentos
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#062044]">
                {filteredLeads.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <HardHat className="h-5 w-5 text-[#062044]" />
              <p className="mt-2 text-xs font-semibold uppercase text-slate-500">
                Instaladores
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#062044]">
                {approvedInstallers}
                <span className="ml-1 text-sm font-medium text-slate-400">
                  / {installers.length}
                </span>
              </p>
            </div>
          </div>

          {/* Detalhamento */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#062044]">
                Cadastros por Origem
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {sourceBreakdown.length === 0 ? (
                  <li className="text-slate-400">Sem cadastros no período.</li>
                ) : (
                  sourceBreakdown.map(([src, count]) => (
                    <li
                      key={src}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-medium capitalize text-slate-700">
                        {src}
                      </span>
                      <span className="font-bold text-[#062044]">{count}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#062044]">
                Projetos por Sistema
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {projectByType.length === 0 ? (
                  <li className="text-slate-400">Sem projetos no período.</li>
                ) : (
                  projectByType.map(([type, count]) => (
                    <li
                      key={type}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-medium uppercase text-slate-700">
                        {type.replace('_', '-')}
                      </span>
                      <span className="font-bold text-[#062044]">{count}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#062044]">
                Instaladores por UF
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {installersByUf.length === 0 ? (
                  <li className="text-slate-400">
                    Nenhum instalador cadastrado.
                  </li>
                ) : (
                  installersByUf.map(([uf, count]) => (
                    <li
                      key={uf}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span className="font-semibold text-slate-700">{uf}</span>
                      <span className="font-bold text-[#062044]">{count}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
