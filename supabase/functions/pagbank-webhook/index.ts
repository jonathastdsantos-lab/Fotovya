import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PLAN_CONFIG: Record<
  string,
  { dbPlan: 'pro' | 'empresa'; limit: number; days: number }
> = {
  pro: { dbPlan: 'pro', limit: 999, days: 30 },
  passe_projeto: { dbPlan: 'pro', limit: 999, days: 60 },
  instalador_pro: { dbPlan: 'empresa', limit: 999, days: 30 },
  empresa: { dbPlan: 'empresa', limit: 999, days: 30 },
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const body = await req.json();
    const referenceId: string | undefined = body?.reference_id;
    const status: string | undefined = body?.charges?.[0]?.status ?? body?.status;

    if (!referenceId || status !== 'PAID') {
      return new Response('ignored', { status: 200 });
    }

    const [userId, planKey] = referenceId.split('::');
    const config = PLAN_CONFIG[planKey];

    if (!userId || !UUID_REGEX.test(userId) || !config) {
      return new Response('invalid reference', { status: 200 });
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
