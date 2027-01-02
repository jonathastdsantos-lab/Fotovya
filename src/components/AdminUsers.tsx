import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { notifyAdminEmail } from '../utils/adminNotify';

type UserPlan = 'gratuito' | 'pro' | 'empresa';

interface ProfileRow {
  id: string;
  name: string | null;
  email: string;
  role: 'cliente' | 'admin';
  plan: UserPlan;
  ai_analyses_used: number;
  ai_analyses_limit: number;
  created_at: string;
}

const PLAN_LIMITS: Record<UserPlan, number> = {
  gratuito: 3,
  pro: 50,
  empresa: 999,
};

export function AdminUsers() {
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadUsers = async () => {
    if (!supabase) {
      setError('Supabase não configurado.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setUsers((data ?? []) as ProfileRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handlePlanChange = async (userId: string, newPlan: UserPlan) => {
    if (!supabase) return;
    setError(null);
    const newLimit = PLAN_LIMITS[newPlan];

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ plan: newPlan, ai_analyses_limit: newLimit })
      .eq('id', userId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, plan: newPlan, ai_analyses_limit: newLimit } : u
      )
    );
    const targetUser = users.find((u) => u.id === userId);
    notifyAdminEmail({
      eventType: 'alteracao',
      title: `Plano alterado para ${newPlan.toUpperCase()}`,
      details: {
        Usuário: targetUser?.email ?? userId,
        'Plano anterior': targetUser?.plan ?? '—',
        'Novo plano': newPlan,
        'Novo limite IA': newLimit,
      },
    });
    setFeedback(`Plano atualizado para "${newPlan.toUpperCase()}".`);
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <section className="mx-auto w-full max-w-6xl">
      <div className="mb-6 rounded-2xl bg-[#062044] p-6 text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
          Painel Administrativo • Fotovya
        </span>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold">
          <Users className="h-6 w-6 text-[#FFA000]" />
          Usuários e Planos ({users.length})
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Gerencie o plano e o limite de análises com IA de cada usuário cadastrado.
        </p>
      </div>

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B4DA2]" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Usuário</th>
                <th className="px-4 py-3 font-semibold">Perfil</th>
                <th className="px-4 py-3 font-semibold">Uso de IA</th>
                <th className="px-4 py-3 font-semibold">Plano</th>
                <th className="px-4 py-3 font-semibold">Cadastro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#062044]">
                      {u.name || 'Sem nome'}
                    </div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium uppercase text-slate-600">
                    {u.role}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {u.ai_analyses_used ?? 0} / {u.ai_analyses_limit ?? 3}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Plano de ${u.email}`}
                      value={u.plan ?? 'gratuito'}
                      onChange={(e) =>
                        handlePlanChange(u.id, e.target.value as UserPlan)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#062044] outline-none focus:border-[#0B4DA2]"
                    >
                      <option value="gratuito">Gratuito (3 IA)</option>
                      <option value="pro">Pro (50 IA)</option>
                      <option value="empresa">Empresa (999 IA)</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(u.created_at).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
