import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Responde ao preflight CORS do navegador
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { ideaText } = await req.json();

    if (!ideaText || typeof ideaText !== 'string' || !ideaText.trim()) {
      return new Response(
        JSON.stringify({ error: 'Texto do relato não informado.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY não configurada nos secrets do Supabase.');
    }

    const systemPrompt = `
Você é o consultor técnico de energia solar da plataforma Fotovya (Brasil).
Analise o relato do cliente e recomende o melhor tipo de sistema:
- "on_grid": foco em reduzir conta de luz onde há rede elétrica estável.
- "off_grid": local isolado, sítio/chácara sem rede ou independência total com baterias.
- "hibrido": local com rede elétrica, mas que sofre quedas frequentes ou cliente quer começar aos poucos com bateria/estação de energia.

Responda APENAS com um objeto JSON válido neste formato exato:
{
  "recommendedSystem": "on_grid" | "off_grid" | "hibrido",
  "title": "Título curto do sistema recomendado",
  "reasoning": "Explicação clara e direta (2 a 3 frases) adaptada ao que o cliente escreveu.",
  "detectedLoads": ["Lista legível de equipamentos citados"],
  "estimatedMonthlyKwh": null,
  "estimatedLoads": [
    {
      "name": "Ex: Geladeira",
      "qty": 1,
      "watts": 150,
      "hoursPerDay": 8,
      "surgeFactor": 4,
      "simultaneous": true
    }
  ],
  "nextSteps": ["3 a 4 passos práticos e técnicos para o cliente seguir"]
}

Regras:
- Se o cliente citar valor de conta em R$, estime "estimatedMonthlyKwh" considerando tarifa média aproximada de R$ 0,95/kWh (ex.: R$ 570 ≈ 600 kWh). Caso contrário, deixe null.
- Para cada equipamento citado (ex.: luzes, geladeira, TV, roteador, portão elétrico, bomba d'água, ar-condicionado), preencha "estimatedLoads" com valores médios realistas do mercado brasileiro. Se nenhum equipamento for citado, retorne array vazio [].
`.trim();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nRelato do cliente:\n"${ideaText.trim()}"` }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Erro na API do Gemini: ${response.status} - ${errBody}`);
    }

    const geminiData = await response.json();
    const rawJson = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawJson) {
      throw new Error('Resposta vazia do Gemini.');
    }

    const parsed = JSON.parse(rawJson);

    return new Response(
      JSON.stringify({
        recommendedSystem: parsed.recommendedSystem ?? 'on_grid',
        title: parsed.title ?? 'Sistema Solar Personalizado',
        reasoning: parsed.reasoning ?? '',
        detectedLoads: Array.isArray(parsed.detectedLoads) ? parsed.detectedLoads : [],
        estimatedMonthlyKwh:
          typeof parsed.estimatedMonthlyKwh === 'number'
            ? parsed.estimatedMonthlyKwh
            : null,
        estimatedLoads: Array.isArray(parsed.estimatedLoads)
          ? parsed.estimatedLoads
          : [],
        nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps : [],
        originalNotes: ideaText.trim(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
