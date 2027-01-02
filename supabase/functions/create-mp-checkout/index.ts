import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Catálogo autoritativo no servidor (nunca confiar no valor vindo do frontend)
const SERVER_PLANS: Record<string, { title: string; unitPrice: number }> = {
  pro: { title: 'Solar Pro (30 dias)', unitPrice: 29.9 },
  passe_projeto: { title: 'Passe Único Projeto (60 dias)', unitPrice: 49.9 },
  instalador_pro: { title: 'Instalador Pro (30 dias)', unitPrice: 99.0 },
  empresa: { title: 'Empresa Integradora (30 dias)', unitPrice: 249.0 },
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

    const mpAccessToken = Deno.env.get('MP_ACCESS_TOKEN');
    if (!mpAccessToken) {
      throw new Error('MP_ACCESS_TOKEN não configurado nos secrets do Supabase.');
    }

    const mpEnv = Deno.env.get('MP_ENV') ?? 'production';
    const siteUrl = Deno.env.get('SITE_URL') ?? 'https://fotovya.vercel.app';
    const webhookUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/mp-webhook`;
    const externalReference = `${user.id}::${planKey}`;

    const response = await fetch(
      'https://api.mercadopago.com/checkout/preferences',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          external_reference: externalReference,
          items: [
            {
              id: String(planKey),
              title: `Fotovya - ${serverPlan.title}`,
              quantity: 1,
              currency_id: 'BRL',
              unit_price: serverPlan.unitPrice,
            },
          ],
          payer: user.email ? { email: user.email } : undefined,
          back_urls: {
            success: `${siteUrl}/?pagamento=sucesso`,
            failure: `${siteUrl}/?pagamento=erro`,
            pending: `${siteUrl}/?pagamento=pendente`,
          },
          auto_return: 'approved',
          notification_url: webhookUrl,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result?.message ||
          result?.error ||
          'Erro ao criar checkout no Mercado Pago.'
      );
    }

    const paymentUrl =
      mpEnv === 'sandbox' ? result.sandbox_init_point : result.init_point;

    return new Response(
      JSON.stringify({ paymentUrl, preferenceId: result.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
