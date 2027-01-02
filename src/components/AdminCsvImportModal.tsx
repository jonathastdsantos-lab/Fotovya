import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

interface AdminCsvImportModalProps {
  onClose: () => void;
  onImported: () => Promise<void>;
}

const CSV_TEMPLATE = [
  'category;brand;model;price_avg;image_url;buy_url;specs_json',
  'estacao_portatil;BLUETTI;AC50B;2990;;;{"wh":448,"continuous_w":700,"input_solar_w":200,"type":"litio_lifepo4"}',
  'estacao_portatil;EcoFlow;DELTA 2;6890;;;{"wh":1024,"continuous_w":1800,"input_solar_w":500,"type":"litio_lifepo4"}',
  'inversor_hibrido;Deye;SUN-5K-SG04LP1;8900;;;{"power_kw":5,"battery_v":48,"phase":"monofasico","voltage":220}',
  'microinversor;Hoymiles;HMS-2000-4T;2350;;;{"power_kw":2,"mppt_count":4,"voltage":220}',
].join('\n');

interface ParsedCsvRow {
  category: string;
  brand: string;
  model: string;
  price_avg: number;
  image_url: string | null;
  buy_url: string | null;
  specs: Record<string, unknown>;
  active: boolean;
}

function parseCsvText(raw: string): { rows: ParsedCsvRow[]; errors: string[] } {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return {
      rows: [],
      errors: ['Inclua o cabeçalho e pelo menos 1 linha de equipamento.'],
    };
  }

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const rows: ParsedCsvRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(delimiter).map((c) => c.trim());
    const [category, brand, model, priceRaw, imageUrl, buyUrl, specsRaw] = cols;

    if (!category || !brand || !model) {
      errors.push(`Linha ${i + 1}: category, brand e model são obrigatórios.`);
      continue;
    }

    const priceNum = Number((priceRaw || '0').replace(',', '.'));
    if (Number.isNaN(priceNum) || priceNum < 0) {
      errors.push(`Linha ${i + 1}: preço inválido ("${priceRaw}").`);
      continue;
    }

    let specs: Record<string, unknown> = {};
    if (specsRaw) {
      try {
        specs = JSON.parse(specsRaw) as Record<string, unknown>;
      } catch {
        errors.push(`Linha ${i + 1}: specs_json inválido.`);
        continue;
      }
    }

    rows.push({
      category,
      brand,
      model,
      price_avg: priceNum,
      image_url: imageUrl || null,
      buy_url: buyUrl || null,
      specs,
      active: true,
    });
  }

  return { rows, errors };
}

export function AdminCsvImportModal({
  onClose,
  onImported,
}: AdminCsvImportModalProps) {
  const [csvText, setCsvText] = useState(CSV_TEMPLATE);
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsed = parseCsvText(csvText);

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo-biblioteca-fotovya.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImport = async () => {
    if (!supabase) {
      setErrorMsg('Supabase não configurado.');
      return;
    }
    if (parsed.rows.length === 0) {
      setErrorMsg('Nenhuma linha válida para importar.');
      return;
    }

    setImporting(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      const { error } = await supabase.from('equipment').insert(parsed.rows);
      if (error) throw error;
      setResultMsg(`${parsed.rows.length} equipamento(s) importado(s) com sucesso!`);
      await onImported();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao importar. Confirme se o SQL das novas categorias foi executado no Supabase.'
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fotovya-navy/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Fechar importador CSV"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-bold text-fotovya-navy">
          Importar Equipamentos em Lote (CSV)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Cadastre dezenas ou centenas de modelos de uma só vez usando ponto e vírgula (<code>;</code>). Baixe o modelo abaixo se quiser editar no Excel/Google Sheets.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#062044] hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar modelo CSV
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B4DA2] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#062044]">
            <Upload className="h-3.5 w-3.5" />
            Enviar arquivo .csv
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <textarea
          rows={8}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] text-amber-300 outline-none focus:border-fotovya-solar"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-700">
            Linhas válidas prontas: <strong>{parsed.rows.length}</strong>
          </span>
          {parsed.errors.length > 0 && (
            <span className="font-semibold text-amber-700">
              {parsed.errors.length} aviso(s)
            </span>
          )}
        </div>

        {parsed.errors.length > 0 && (
          <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {parsed.errors.slice(0, 5).map((e) => (
              <div key={e}>{e}</div>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resultMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{resultMsg}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={importing || parsed.rows.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-fotovya-solar px-5 py-2 text-sm font-bold text-fotovya-navy transition hover:bg-fotovya-amber disabled:opacity-50"
          >
            {importing && <Loader2 className="h-4 w-4 animate-spin" />}
            Importar {parsed.rows.length} itens
          </button>
        </div>
      </div>
    </div>
  );
}
