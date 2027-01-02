import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PLAN_CONFIG: Record<
  string,
  { dbPlan: 'pro' | 'empresa'; limit: number; days: number; unitPrice: number }
> = {
  pro: { dbPlan: 'pro', limit: 999, days: 30, unitPrice: 14.9 },
  passe_projeto: { dbPlan: 'pro', limit: 999, days: 60, unitPrice: 24.9 },
  instalador_pro: { dbPlan: 'empresa', limit: 999, days: 30, unitPrice: 49.9 },
  empresa: { dbPlan: 'empresa', limit: 999, days: 30, unitPrice: 129.0 },
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const INADIMPLENCIA_STATUSES = [
  'rejected',
  'cancelled',
  'refunded',
  'charged_back',
];

async function notifyAdminPaymentEvent(payload: {
  eventType: 'pagamento' | 'inadimplencia';
  title: string;
  details: Record<string, unknown>;
}) {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    if (!supabaseUrl || !serviceKey) return;
    await fetch(`${supabaseUrl}/functions/v1/notify-admin-email`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Nunca falha o webhook por causa de notificação
  }
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const url = new URL(req.url);
    const queryTopic = url.searchParams.get('type') ?? url.searchParams.get('topic');
    const queryId = url.searchParams.get('data.id') ?? url.searchParams.get('id');

    let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const topic = body.type ?? queryTopic ?? '';
    const paymentId = String(body.data?.id ?? queryId ?? '').trim();

    if (topic !== 'payment' && !String(body.action ?? '').startsWith('payment.')) {
      return new Response('ignored: non-payment event', { status: 200 });
    }

    if (!paymentId || !/^\d+$/.test(paymentId)) {
      return new Response('ignored: invalid payment id', { status: 200 });
    }

    const mpAccessToken = Deno.env.get('MP_ACCESS_TOKEN');
    if (!mpAccessToken) {
      throw new Error('MP_ACCESS_TOKEN não configurado nos secrets do Supabase.');
    }

    // Consulta autoritativa do pagamento direto na API do Mercado Pago
    const verifyRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!verifyRes.ok) {
      const errText = await verifyRes.text();
      return new Response(
        `unauthorized or unverifiable payment: ${verifyRes.status} - ${errText}`,
        { status: 401 }
      );
    }

    const payment = await verifyRes.json();

    if (payment?.status !== 'approved') {
      if (INADIMPLENCIA_STATUSES.includes(String(payment?.status))) {
        await notifyAdminPaymentEvent({
          eventType: 'inadimplencia',
          title: `Pagamento ${payment.status} (ID ${paymentId})`,
          details: {
            'ID Pagamento': paymentId,
            Status: payment.status,
            Valor: `R$ ${Number(payment?.transaction_amount ?? 0).toFixed(2)}`,
            Referência: payment?.external_reference ?? '—',
            'E-mail pagador': payment?.payer?.email ?? '—',
          },
        });
      }
      return new Response(`ignored: status ${payment?.status}`, { status: 200 });
    }

    const referenceId: string | undefined = payment?.external_reference;
    if (!referenceId) {
      return new Response('ignored: missing external_reference', { status: 200 });
    }

    const [userId, planKey] = referenceId.split('::');
    const config = PLAN_CONFIG[planKey];

    if (!userId || !UUID_REGEX.test(userId) || !config) {
      return new Response('invalid reference', { status: 200 });
    }

    const paidAmount = Number(payment?.transaction_amount ?? 0);
    if (paidAmount < config.unitPrice) {
      return new Response('ignored: paid amount below plan price', { status: 200 });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + config.days);

    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({
        plan: config.dbPlan,
        ai_analyses_limit: config.limit,
        plan_expires_at: expiresAt.toISOString(),
      })
      .eq('id', userId);

    if (updateError) {
      throw new Error(`Erro ao atualizar plano: ${updateError.message}`);
    }

    await notifyAdminPaymentEvent({
      eventType: 'pagamento',
      title: `Pagamento aprovado — ${planKey}`,
      details: {
        'ID Pagamento': paymentId,
        Plano: `${planKey} (${config.dbPlan})`,
        Valor: `R$ ${paidAmount.toFixed(2)}`,
        'Usuário ID': userId,
        'E-mail pagador': payment?.payer?.email ?? '—',
        'Expira em': expiresAt.toLocaleDateString('pt-BR'),
      },
    });

    return new Response('ok', { status: 200 });
  } catch (err) {
    return new Response((err as Error).message, { status: 500 });
  }
});
