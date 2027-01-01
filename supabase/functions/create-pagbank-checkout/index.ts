import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Catálogo autoritativo no servidor (nunca confiar no valor vindo do frontend)
const SERVER_PLANS: Record<string, { title: string; amountCents: number }> = {
  pro: { title: 'Solar Pro', amountCents: 2990 },
  passe_projeto: { title: 'Passe Único Projeto', amountCents: 4990 },
  instalador_pro: { title: 'Instalador Pro', amountCents: 9900 },
  empresa: { title: 'Empresa Integradora', amountCents: 24900 },
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Sessão inválida.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { planKey } = await req.json();
    const serverPlan = SERVER_PLANS[String(planKey ?? '')];

    if (!serverPlan) {
      return new Response(
        JSON.stringify({ error: 'Plano inválido.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const pagbankToken = Deno.env.get('PAGBANK_TOKEN');
    const pagbankEnv = Deno.env.get('PAGBANK_ENV') ?? 'sandbox'; // 'sandbox' ou 'production'

    if (!pagbankToken) {
      throw new Error('PAGBANK_TOKEN não configurado nos secrets do Supabase.');
    }

    const apiBase =
      pagbankEnv === 'production'
        ? 'https://api.pagseguro.com'
        : 'https://sandbox.api.pagseguro.com';

    const referenceId = `${user.id}::${planKey}`;
    const siteUrl = Deno.env.get('SITE_URL') ?? 'https://fotovya.vercel.app';
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/pagbank-webhook`;

    const response = await fetch(`${apiBase}/checkouts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${pagbankToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        reference_id: referenceId,
        customer_modifiable: true,
        items: [
          {
            reference_id: planKey,
            name: `Fotovya - ${serverPlan.title}`,
            quantity: 1,
            unit_amount: serverPlan.amountCents,
          },
        ],
        payment_methods: [{ type: 'PIX' }, { type: 'CREDIT_CARD' }],
        redirect_url: `${siteUrl}/?pagamento=sucesso`,
        notification_urls: [webhookUrl],
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result?.error_messages?.[0]?.description || 'Erro ao criar checkout PagBank.'
      );
    }

    const payLink = result?.links?.find(
      (l: { rel?: string; href?: string }) => l.rel === 'PAY'
    )?.href;

    return new Response(
      JSON.stringify({ paymentUrl: payLink, checkoutId: result.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
