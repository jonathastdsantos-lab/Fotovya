import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { brand, model, category } = await req.json();

    if (!brand || !model) {
      return new Response(
        JSON.stringify({ error: 'Informe a marca e o modelo do equipamento.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY não configurada nos secrets do Supabase.');
    }

    const prompt = `
Você é um engenheiro especialista em equipamentos de energia solar no Brasil.
Com base nas fichas técnicas oficiais e na faixa média praticada no mercado brasileiro, estime os dados para:
Marca: ${brand}
Modelo: ${model}
Categoria: ${category ?? 'não especificada'}

Retorne APENAS um JSON válido neste formato exato:
{
  "price_avg": 0,
  "specs": {},
  "summary": "Resumo técnico objetivo em 1 frase",
  "confidence": "alta" | "media" | "baixa",
  "review_note": "Aviso curto sobre o que conferir antes de confirmar (ex.: confirmar preço atual e revisão do modelo)"
}

Campos recomendados em "specs" conforme a categoria:
- painel: power_w, voc, isc, efficiency
- inversor_on_grid: power_kw, phase ("monofasico"|"bifasico"|"trifasico"), voltage, mppt_count
- inversor_off_grid: continuous_w, peak_w, battery_v, output_v
- bateria: voltage, ah, kwh, type ("litio_lifepo4"|"chumbo_estacionaria")
- controlador: max_amps, max_pv_v, battery_v
- protecao: dps, breaker, max_v
- cabo: section_mm2, max_v
- estrutura: roof_type, panels_per_kit

Regras:
- Se não tiver certeza sobre algum valor técnico, omita-o de "specs" e use confidence "baixa" ou "media".
- "price_avg" deve ser uma estimativa realista em BRL (número inteiro ou decimal, sem "R$").
`.trim();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro na API Gemini: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error('Não foi possível extrair os dados do equipamento.');
    }

    const parsed = JSON.parse(rawText);

    // Tenta localizar uma imagem real do produto via API pública do Mercado Livre Brasil
    let imageUrl: string | null = null;
    let imageSource: string | null = null;
    try {
      const query = encodeURIComponent(`${brand} ${model}`.trim());
      const mlRes = await fetch(
        `https://api.mercadolibre.com/sites/MLB/search?q=${query}&limit=3`,
        {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (mlRes.ok) {
        const mlData = await mlRes.json();
        const firstWithThumb = Array.isArray(mlData?.results)
          ? mlData.results.find(
              (r: { thumbnail?: string }) =>
                typeof r?.thumbnail === 'string' && r.thumbnail.length > 0
            )
          : null;
        if (firstWithThumb?.thumbnail) {
          imageUrl = String(firstWithThumb.thumbnail)
            .replace(/^http:\/\//i, 'https://')
            .replace(/-I\.(jpg|jpeg|webp|png)$/i, '-O.$1');
          imageSource = 'Mercado Livre';
        }
      }
    } catch {
      // Fallback silencioso: não bloqueia o retorno da ficha técnica
    }

    return new Response(
      JSON.stringify({
        price_avg: Number(parsed.price_avg ?? 0),
        specs: parsed.specs ?? {},
        summary: parsed.summary ?? '',
        confidence: parsed.confidence ?? 'media',
        review_note:
          parsed.review_note ??
          'Confirme o preço atual em fornecedores e a revisão exata do modelo antes de salvar.',
        image_url: imageUrl,
        image_source: imageSource,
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
