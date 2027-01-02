import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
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

interface SiteEventRow {
  session_id: string;
  user_id: string | null;
  event_name: string;
  source: string | null;
  created_at: string;
}

type SessionStage =
  | 'so_entrou'
  | 'usou_sem_login'
  | 'fez_login'
  | 'contatou_instalador';

interface SessionSummary {
  sessionId: string;
  source: string;
  lastSeen: string;
  stage: SessionStage;
  eventsCount: number;
}

const STAGE_META: Record<SessionStage, { label: string; badge: string }> = {
  so_entrou: {
    label: 'Só entrou (sem ação)',
    badge: 'bg-slate-100 text-slate-600',
  },
  usou_sem_login: {
    label: 'Usou sem cadastro',
    badge: 'bg-amber-100 text-amber-800',
  },
  fez_login: {
    label: 'Fez login / cadastro',
    badge: 'bg-blue-100 text-[#0B4DA2]',
  },
  contatou_instalador: {
    label: 'Contatou instalador',
    badge: 'bg-emerald-100 text-emerald-700',
  },
};

export function AdminReports() {
  const [period, setPeriod] = useState<'7d' | 'all'>('7d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [profiles, setProfiles] = useState<ReportProfile[]>([]);
  const [projects, setProjects] = useState<ReportProject[]>([]);
  const [installers, setInstallers] = useState<ReportInstaller[]>([]);
  const [leads, setLeads] = useState<ReportLead[]>([]);
  const [events, setEvents] = useState<SiteEventRow[]>([]);
  const [eventsTableReady, setEventsTableReady] = useState(true);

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
        const [pRes, prRes, iRes, lRes, eRes] = await Promise.all([
          supabase.from('profiles').select('id, created_at, signup_source'),
          supabase.from('projects').select('id, system_type, state, created_at'),
          supabase.from('installers').select('id, state, status, created_at'),
          supabase.from('leads').select('id, created_at'),
          supabase
            .from('site_events')
            .select('session_id, user_id, event_name, source, created_at')
            .order('created_at', { ascending: false })
            .limit(2000),
        ]);

        if (pRes.error) {
          const fallback = await supabase.from('profiles').select('id, created_at');
          if (fallback.error) throw fallback.error;
          setProfiles((fallback.data ?? []) as ReportProfile[]);
        } else {
          setProfiles((pRes.data ?? []) as ReportProfile[]);
        }

        if (eRes.error) {
          setEventsTableReady(false);
          setEvents([]);
        } else {
          setEventsTableReady(true);
          setEvents((eRes.data ?? []) as SiteEventRow[]);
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
  const filteredEvents = events.filter((e) => inPeriod(e.created_at));

  const sessions = useMemo<SessionSummary[]>(() => {
    const bySession = new Map<string, SiteEventRow[]>();
    for (const ev of filteredEvents) {
      const list = bySession.get(ev.session_id) ?? [];
      list.push(ev);
      bySession.set(ev.session_id, list);
    }

    const result: SessionSummary[] = [];
    for (const [sessionId, rows] of bySession.entries()) {
      const names = new Set(rows.map((r) => r.event_name));
      const hasContact =
        names.has('installer_whatsapp_click') ||
        names.has('quote_request_sent');
      const hasLogin =
        names.has('login_success') || rows.some((r) => Boolean(r.user_id));
      const hasUsed =
        names.has('idea_analyzed') ||
        names.has('wizard_started') ||
        names.has('project_calculated') ||
        names.has('quote_modal_open');

      let stage: SessionStage = 'so_entrou';
      if (hasContact) stage = 'contatou_instalador';
      else if (hasLogin) stage = 'fez_login';
      else if (hasUsed) stage = 'usou_sem_login';

      const source =
        rows.find((r) => r.source && r.source !== 'direto')?.source || 'direto';
      const lastSeen = rows
        .map((r) => r.created_at)
        .sort()
        .reverse()[0];

      result.push({
        sessionId,
        source,
        lastSeen,
        stage,
        eventsCount: rows.length,
      });
    }

    return result.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
  }, [filteredEvents]);

  const funnelCounts = useMemo(() => {
    const counts: Record<SessionStage, number> = {
      so_entrou: 0,
      usou_sem_login: 0,
      fez_login: 0,
      contatou_instalador: 0,
    };
    for (const s of sessions) {
      counts[s.stage] += 1;
    }
    return counts;
  }, [sessions]);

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

  const pct = (value: number) =>
    sessions.length > 0 ? Math.round((value / sessions.length) * 100) : 0;

  const handleCopySummary = async () => {
    const label = period === '7d' ? 'Últimos 7 dias' : 'Todo o período';
    const lines = [
      `📊 *Relatório Fotovya (${label})*`,
      `• Sessões únicas: ${sessions.length}`,
      `  - Só entrou (sem ação): ${funnelCounts.so_entrou}`,
      `  - Usou sem cadastro: ${funnelCounts.usou_sem_login}`,
      `  - Fez login / cadastro: ${funnelCounts.fez_login}`,
      `  - Contatou instalador: ${funnelCounts.contatou_instalador}`,
      `• Cadastros totais no período: ${filteredProfiles.length}`,
      `• Projetos dimensionados: ${filteredProjects.length}`,
      `• Leads / Orçamentos: ${filteredLeads.length}`,
      `• Instaladores: ${approvedInstallers} aprovados / ${installers.length} total`,
      '',
      '*Origem dos cadastros:*',
      ...(sourceBreakdown.length > 0
        ? sourceBreakdown.map(([src, count]) => `• ${src}: ${count}`)
        : ['• Sem cadastros no período']),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Silencioso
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
            Relatório e Funil de Visitantes
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Veja quem apenas entrou, quem usou sem cadastro, quem logou e quem chamou instaladores.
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

          {/* Funil de Visitantes (Anônimo / LGPD-friendly) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#062044]">
                <Activity className="h-5 w-5 text-[#FFA000]" />
                Funil de Visitantes ({sessions.length} sessões)
              </h2>
              <span className="text-[11px] text-slate-500">
                Visitantes sem login são rastreados de forma anônima (LGPD).
              </span>
            </div>

            {!eventsTableReady ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                A tabela <code>public.site_events</code> ainda não foi criada no Supabase. Rode o SQL enviado para ativar o funil de visitantes.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      {
                        key: 'so_entrou',
                        title: 'Só entrou (sem ação)',
                        bar: 'bg-slate-400',
                      },
                      {
                        key: 'usou_sem_login',
                        title: 'Usou sem cadastro',
                        bar: 'bg-[#FFA000]',
                      },
                      {
                        key: 'fez_login',
                        title: 'Fez login / cadastro',
                        bar: 'bg-[#0B4DA2]',
                      },
                      {
                        key: 'contatou_instalador',
                        title: 'Contatou instalador',
                        bar: 'bg-emerald-600',
                      },
                    ] as Array<{ key: SessionStage; title: string; bar: string }>
                  ).map((item) => {
                    const count = funnelCounts[item.key];
                    const percent = pct(count);
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <p className="text-xs font-semibold text-slate-600">
                          {item.title}
                        </p>
                        <p className="mt-1 text-2xl font-extrabold text-[#062044]">
                          {count}
                          <span className="ml-1.5 text-xs font-semibold text-slate-400">
                            ({percent}%)
                          </span>
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${item.bar}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Sessões recentes */}
                {sessions.length > 0 && (
                  <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[520px] text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Última atividade</th>
                          <th className="px-3 py-2.5 font-semibold">Origem</th>
                          <th className="px-3 py-2.5 font-semibold">Etapa alcançada</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sessions.slice(0, 15).map((s) => (
                          <tr key={s.sessionId} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-slate-600">
                              {new Date(s.lastSeen).toLocaleString('pt-BR')}
                            </td>
                            <td className="px-3 py-2 font-medium capitalize text-slate-700">
                              {s.source}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STAGE_META[s.stage].badge}`}
                              >
                                {STAGE_META[s.stage].label}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-[#062044]">
                              {s.eventsCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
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
