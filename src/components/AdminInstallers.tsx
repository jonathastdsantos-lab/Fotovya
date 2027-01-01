import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Power,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { InstallerRow, InstallerStatus } from '../services/installerService';

interface AdminInstallerRow extends InstallerRow {
  document: string | null;
}

const STATUS_BADGE: Record<InstallerStatus, { label: string; classes: string }> = {
  pendente: { label: 'Pendente', classes: 'bg-amber-100 text-amber-800' },
  aprovado: { label: 'Aprovado', classes: 'bg-emerald-100 text-emerald-700' },
  rejeitado: { label: 'Rejeitado', classes: 'bg-red-100 text-red-700' },
  inativo: { label: 'Inativo', classes: 'bg-slate-200 text-slate-600' },
};

export function AdminInstallers() {
  const [installers, setInstallers] = useState<AdminInstallerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'todos' | InstallerStatus>('pendente');
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadInstallers = async () => {
    if (!supabase) {
      setError('Supabase não configurado.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('installers')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setInstallers((data ?? []) as AdminInstallerRow[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar instaladores. Verifique se sua conta é admin.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInstallers();
  }, []);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const updateStatus = async (item: AdminInstallerRow, newStatus: InstallerStatus) => {
    if (!supabase) return;
    setActionId(item.id);
    setError(null);
    try {
      const { error: updateError } = await supabase
        .from('installers')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', item.id);

      if (updateError) throw updateError;
      setInstallers((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: newStatus } : row))
      );
      flash(`Cadastro de "${item.business_name}" marcado como ${newStatus}.`);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o status.'
      );
    } finally {
      setActionId(null);
    }
  };

  const toggleVerified = async (item: AdminInstallerRow) => {
    if (!supabase) return;
    setActionId(item.id);
    setError(null);
    try {
      const nextVerified = !item.verified;
      const { error: updateError } = await supabase
        .from('installers')
        .update({ verified: nextVerified, updated_at: new Date().toISOString() })
        .eq('id', item.id);

      if (updateError) throw updateError;
      setInstallers((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, verified: nextVerified } : row
        )
      );
      flash(
        nextVerified
          ? `Selo Verificado concedido para "${item.business_name}".`
          : `Selo Verificado removido de "${item.business_name}".`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível alterar o selo verificado.'
      );
    } finally {
      setActionId(null);
    }
  };

  const filtered =
    filter === 'todos'
      ? installers
      : installers.filter((inst) => inst.status === filter);

  const pendingCount = installers.filter((i) => i.status === 'pendente').length;

  return (
    <section className="mx-auto w-full max-w-6xl">
      {/* Cabeçalho Fotovya */}
      <div className="mb-6 rounded-2xl bg-[#062044] p-6 text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
          Painel Administrativo • Fotovya
        </span>
        <h1 className="mt-1 text-2xl font-bold">Instaladores e Empresas</h1>
        <p className="mt-1 text-sm text-slate-300">
          Aprove, rejeite, desative ou conceda o selo Verificado aos parceiros cadastrados.
        </p>
      </div>

      {/* Filtros */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'pendente', label: `Pendentes (${pendingCount})` },
              { key: 'aprovado', label: 'Aprovados' },
              { key: 'rejeitado', label: 'Rejeitados' },
              { key: 'inativo', label: 'Inativos' },
              { key: 'todos', label: 'Todos' },
            ] as Array<{ key: 'todos' | InstallerStatus; label: string }>
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-[#062044] text-[#FFA000]'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedbacks */}
      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Lista */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mb-3 h-7 w-7 animate-spin text-[#0B4DA2]" />
          <p className="text-sm font-medium">Carregando cadastros...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <UserCheck className="mb-3 h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">
            Nenhum instalador neste filtro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const badge = STATUS_BADGE[item.status];
            const isBusy = actionId === item.id;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                      {item.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0B4DA2]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verificado
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <Building2 className="h-3.5 w-3.5" />
                      {item.kind === 'empresa' ? 'Empresa' : 'Autônomo'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#062044]">
                    {item.business_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Responsável:{' '}
                    <strong className="text-slate-700">{item.contact_name}</strong>
                    {item.document ? ` • ${item.document}` : ''}
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#FFA000]" />
                      {item.city} - {item.state}
                      {item.service_areas?.length > 0 && (
                        <span className="text-slate-400">
                          ({item.service_areas.join(', ')})
                        </span>
                      )}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-[#0B4DA2]" />
                      {item.whatsapp}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-[#0B4DA2]" />
                      {item.email}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.specialties.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-700"
                      >
                        {spec.replace('_', '-')}
                      </span>
                    ))}
                    {item.registration_number && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        Reg: {item.registration_number}
                      </span>
                    )}
                  </div>

                  {item.bio && (
                    <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      {item.bio}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                  {item.status !== 'aprovado' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateStatus(item, 'aprovado')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Aprovar
                    </button>
                  )}

                  {item.status === 'aprovado' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleVerified(item)}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        item.verified
                          ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          : 'bg-[#0B4DA2] text-white hover:bg-[#062044]'
                      }`}
                    >
                      {item.verified ? (
                        <>
                          <ShieldOff className="h-4 w-4" />
                          Remover selo
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          Marcar Verificado
                        </>
                      )}
                    </button>
                  )}

                  {item.status === 'pendente' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateStatus(item, 'rejeitado')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Rejeitar
                    </button>
                  )}

                  {item.status === 'aprovado' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => updateStatus(item, 'inativo')}
                      title="Desativar instalador"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
