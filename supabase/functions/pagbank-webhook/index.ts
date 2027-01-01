import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PLAN_CONFIG: Record<
  string,
  { dbPlan: 'pro' | 'empresa'; limit: number; days: number; amountCents: number }
> = {
  pro: { dbPlan: 'pro', limit: 999, days: 30, amountCents: 2990 },
  passe_projeto: { dbPlan: 'pro', limit: 999, days: 60, amountCents: 4990 },
  instalador_pro: { dbPlan: 'empresa', limit: 999, days: 30, amountCents: 9900 },
  empresa: { dbPlan: 'empresa', limit: 999, days: 30, amountCents: 24900 },
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ORDER_ID_REGEX = /^ORDE_[A-Za-z0-9_-]+$/;

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const body = await req.json();
    const orderId: string | undefined = body?.id;

    if (!orderId || !ORDER_ID_REGEX.test(orderId)) {
      return new Response('ignored: missing or invalid order id', { status: 200 });
    }

    const pagbankToken = Deno.env.get('PAGBANK_TOKEN');
    const pagbankEnv = Deno.env.get('PAGBANK_ENV') ?? 'sandbox';

    if (!pagbankToken) {
      throw new Error('PAGBANK_TOKEN não configurado nos secrets do Supabase.');
    }

    const apiBase =
      pagbankEnv === 'production'
        ? 'https://api.pagseguro.com'
        : 'https://sandbox.api.pagseguro.com';

    // Consulta autoritativa do pedido direto na API do PagBank
    const verifyRes = await fetch(
      `${apiBase}/orders/${encodeURIComponent(orderId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${pagbankToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (!verifyRes.ok) {
      const errBody = await verifyRes.text();
      return new Response(
        `unauthorized or unverifiable order: ${verifyRes.status} - ${errBody}`,
        { status: 401 }
      );
    }

    const order = await verifyRes.json();
    const referenceId: string | undefined = order?.reference_id;
    const charges: Array<{ status?: string; amount?: { value?: number } }> =
      Array.isArray(order?.charges) ? order.charges : [];

    const paidCharge = charges.find((c) => c?.status === 'PAID');
    if (!referenceId || !paidCharge) {
      return new Response('ignored: order not paid', { status: 200 });
    }

    const [userId, planKey] = referenceId.split('::');
    const config = PLAN_CONFIG[planKey];

    if (!userId || !UUID_REGEX.test(userId) || !config) {
      return new Response('invalid reference', { status: 200 });
    }

    // Valida valor pago >= preço esperado do plano no servidor
    const paidAmount = Number(paidCharge?.amount?.value ?? 0);
    if (paidAmount < config.amountCents) {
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

    return new Response('ok', { status: 200 });
  } catch (err) {
    return new Response((err as Error).message, { status: 500 });
  }
});
