import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CATEGORIES = [
  'painel',
  'inversor_on_grid',
  'inversor_off_grid',
  'inversor_hibrido',
  'microinversor',
  'bateria',
  'estacao_portatil',
  'controlador',
  'protecao',
  'cabo',
  'estrutura',
  'monitoramento',
  'distribuicao',
  'aterramento',
  'bombeamento',
  'mobilidade_ev',
  'gerador',
  'ferramenta_epi',
  'usina',
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { pdfBase64, fileName } = await req.json();

    if (!pdfBase64 || typeof pdfBase64 !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Envie um arquivo PDF válido em base64.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Limite conservador (~6MB base64 ≈ 4.5MB PDF)
    if (pdfBase64.length > 8_500_000) {
      return new Response(
        JSON.stringify({ error: 'PDF muito grande. Envie um arquivo de até 6 MB.' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY não configurada nos secrets do Supabase.');
    }

    const prompt = `
Analise este datasheet técnico de equipamento de energia solar (${fileName ?? 'datasheet.pdf'}).
Extraia APENAS informações claramente presentes no documento. NÃO invente valores ausentes.

Retorne SOMENTE um objeto JSON válido neste formato:
{
  "category": "${VALID_CATEGORIES.join('" | "')}",
  "brand": "Fabricante exato",
  "model": "Modelo exato",
  "specs": {
    // Use apenas chaves aplicáveis encontradas no PDF:
    // painel: power_w, voc, vmp, isc, imp, efficiency, dimensions, weight_kg, ip_rating, warranty_years
    // inversor_on_grid / inversor_hibrido / microinversor: power_kw, max_dc_v, mppt_count, phase, voltage, efficiency, ip_rating, battery_v
    // inversor_off_grid: continuous_w, peak_w, battery_v, output_v, efficiency
    // bateria: voltage, ah, kwh, dod_pct, cycles, type, ip_rating
    // estacao_portatil: wh, continuous_w, peak_w, input_solar_w, type, ups_eps, transfer_ms
    // controlador: max_amps, max_pv_v, battery_v
    // protecao: type, max_v, max_amps, dps, breaker
    // cabo: section_mm2, max_v
    // bombeamento: power_w, battery_v, flow_m3h, head_mca
  },
  "summary": "Resumo técnico objetivo em 1 frase",
  "confidence": "alta" | "media" | "baixa",
  "review_note": "O que o admin deve revisar antes de publicar"
}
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
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: 'application/pdf',
                    data: pdfBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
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
      throw new Error('Não foi possível extrair dados deste PDF.');
    }

    const parsed = JSON.parse(rawText);
    const safeCategory = VALID_CATEGORIES.includes(parsed.category)
      ? parsed.category
      : 'painel';

    return new Response(
      JSON.stringify({
        category: safeCategory,
        brand: typeof parsed.brand === 'string' ? parsed.brand.trim() : '',
        model: typeof parsed.model === 'string' ? parsed.model.trim() : '',
        specs: parsed.specs && typeof parsed.specs === 'object' ? parsed.specs : {},
        summary: parsed.summary ?? '',
        confidence: parsed.confidence ?? 'media',
        review_note:
          parsed.review_note ??
          'Confira todos os números extraídos contra o PDF original e informe o preço médio antes de salvar.',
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
