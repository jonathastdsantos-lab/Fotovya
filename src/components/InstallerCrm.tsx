import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

type QuoteStatus =
  | 'nova'
  | 'em_contato'
  | 'orcamento_enviado'
  | 'fechado'
  | 'recusado';

interface QuoteRow {
  id: string;
  client_name: string;
  client_whatsapp: string;
  notes: string | null;
  status: QuoteStatus;
  created_at: string;
}

const STATUS_LABELS: Record<QuoteStatus, { label: string; badge: string }> = {
  nova: { label: 'Nova', badge: 'bg-amber-100 text-amber-800' },
  em_contato: { label: 'Em contato', badge: 'bg-blue-100 text-[#0B4DA2]' },
  orcamento_enviado: {
    label: 'Orçamento enviado',
    badge: 'bg-indigo-100 text-indigo-700',
  },
  fechado: { label: 'Fechado', badge: 'bg-emerald-100 text-emerald-700' },
  recusado: { label: 'Recusado', badge: 'bg-slate-200 text-slate-600' },
};

export function InstallerCrm() {
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const loadQuotes = async () => {
      if (!supabase) {
        setError('Supabase não configurado.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const { data, error: fetchError } = await supabase
          .from('quote_requests')
          .select('id, client_name, client_whatsapp, notes, status, created_at')
          .order('created_at', { ascending: false });

        if (fetchError) throw fetchError;
        setQuotes((data ?? []) as QuoteRow[]);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'Erro ao carregar suas solicitações de orçamento.'
        );
      } finally {
        setLoading(false);
      }
    };

    void loadQuotes();
  }, []);

  const handleStatusChange = async (id: string, status: QuoteStatus) => {
    if (!supabase) return;
    setError(null);
    const { error: updateError } = await supabase
      .from('quote_requests')
      .update({ status })
      .eq('id', id);

    if (updateError) {
      setError(
        'Não foi possível atualizar o status. Verifique as permissões no banco.'
      );
      return;
    }

    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
    setFeedback(`Status atualizado para "${STATUS_LABELS[status].label}".`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const whatsappLink = (q: QuoteRow) => {
    const digits = q.client_whatsapp.replace(/\D/g, '');
    const phone = digits.startsWith('55') ? digits : `55${digits}`;
    const msg = `Olá, ${q.client_name}! Recebi sua solicitação de orçamento pela Fotovya e estou à disposição.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <section className="mx-auto max-w-4xl">
      <div className="mb-6 rounded-2xl bg-[#062044] p-6 text-white">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#FFA000]">
          Área do Instalador • Mini-CRM
        </span>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold">
          <ClipboardList className="h-6 w-6 text-[#FFA000]" />
          Meus Orçamentos ({quotes.length})
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Acompanhe apenas as solicitações enviadas para o seu perfil (isoladas com segurança).
        </p>
      </div>

      {feedback && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B4DA2]" />
        </div>
      ) : quotes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-600">
          Você ainda não recebeu solicitações de orçamento pela plataforma.
        </div>
      ) : (
        <div className="space-y-3">
          {quotes.map((q) => (
            <article
              key={q.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[#062044]">{q.client_name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_LABELS[q.status].badge}`}
                  >
                    {STATUS_LABELS[q.status].label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  WhatsApp: {q.client_whatsapp} •{' '}
                  {new Date(q.created_at).toLocaleDateString('pt-BR')}
                </p>
                {q.notes && (
                  <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    {q.notes}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <select
                  aria-label={`Status do orçamento de ${q.client_name}`}
                  value={q.status}
                  onChange={(e) =>
                    handleStatusChange(q.id, e.target.value as QuoteStatus)
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-[#062044]"
                >
                  {(Object.keys(STATUS_LABELS) as QuoteStatus[]).map((key) => (
                    <option key={key} value={key}>
                      {STATUS_LABELS[key].label}
                    </option>
                  ))}
                </select>
                <a
                  href={whatsappLink(q)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
