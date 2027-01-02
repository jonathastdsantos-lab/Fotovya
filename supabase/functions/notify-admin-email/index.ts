import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_TYPES = [
  'cadastro',
  'alteracao',
  'pagamento',
  'inadimplencia',
  'lead',
] as const;

type EventType = (typeof VALID_TYPES)[number];

const BADGE_STYLE: Record<EventType, { label: string; bg: string; fg: string }> = {
  cadastro: { label: 'Novo Cadastro', bg: '#E0F2FE', fg: '#0B4DA2' },
  alteracao: { label: 'Alteração', bg: '#FEF3C7', fg: '#92400E' },
  pagamento: { label: 'Pagamento Aprovado', bg: '#DCFCE7', fg: '#166534' },
  inadimplencia: { label: 'Alerta / Inadimplência', bg: '#FEE2E2', fg: '#991B1B' },
  lead: { label: 'Novo Orçamento / Lead', bg: '#EDE9FE', fg: '#5B21B6' },
};

function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Não autorizado.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const eventType: EventType = VALID_TYPES.includes(body?.eventType)
      ? body.eventType
      : 'alteracao';
    const title = String(body?.title ?? 'Notificação Fotovya').slice(0, 180);
    const details =
      body?.details && typeof body.details === 'object' ? body.details : {};

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const resendKey = Deno.env.get('RESEND_API_KEY');
    const adminEmail =
      Deno.env.get('ADMIN_EMAIL') ?? 'contato.sublimegestao@gmail.com';
    const fromEmail =
      Deno.env.get('RESEND_FROM') ?? 'Fotovya <onboarding@resend.dev>';

    let emailSent = false;
    let skipReason: string | null = null;

    if (resendKey && adminEmail) {
      const badge = BADGE_STYLE[eventType];
      const rowsHtml = Object.entries(details)
        .map(
          ([k, v]) =>
            `<tr>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;">${escapeHtml(k)}</td>
              <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#062044;font-size:13px;">${escapeHtml(v)}</td>
            </tr>`
        )
        .join('');

      const html = `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#ffffff;">
          <div style="background:#062044;padding:20px 24px;color:#ffffff;">
            <div style="font-size:20px;font-weight:800;font-style:italic;">Foto<span style="color:#FFA000;">vya</span></div>
            <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">Central de Notificações Admin</div>
          </div>
          <div style="padding:24px;">
            <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${badge.bg};color:${badge.fg};font-size:11px;font-weight:700;">
              ${badge.label}
            </span>
            <h2 style="margin:12px 0 16px;color:#062044;font-size:18px;">${escapeHtml(title)}</h2>
            ${
              rowsHtml
                ? `<table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">${rowsHtml}</table>`
                : ''
            }
            <p style="margin:20px 0 0;font-size:11px;color:#94a3b8;">
              Enviado em ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}
            </p>
          </div>
        </div>
      `;

      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `[Fotovya] ${badge.label}: ${title}`,
          html,
        }),
      });

      emailSent = resendRes.ok;
      if (!resendRes.ok) {
        skipReason = `Resend ${resendRes.status}: ${await resendRes.text()}`;
      }
    } else {
      skipReason = 'RESEND_API_KEY não configurada nos secrets do Supabase.';
    }

    // Registra histórico no banco (ignora erro se migration ainda não foi rodada)
    await supabaseAdmin
      .from('admin_notifications')
      .insert({
        event_type: eventType,
        title,
        details,
        email_sent: emailSent,
      })
      .then(() => {})
      .catch(() => {});

    return new Response(
      JSON.stringify({ ok: true, emailSent, skipReason }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
