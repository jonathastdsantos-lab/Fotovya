import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Package,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdminCsvImportModal } from './AdminCsvImportModal';
import { AdminEquipmentDocsModal } from './AdminEquipmentDocsModal';
import { supabase } from '../lib/supabaseClient';
import type { EquipmentCategory } from '../data/mockCatalog';

interface EquipmentAdminRow {
  id: string;
  category: EquipmentCategory;
  brand: string;
  model: string;
  specs: Record<string, unknown>;
  price_avg: number;
  image_url: string | null;
  buy_url: string | null;
  active: boolean;
  created_at: string;
}

const CATEGORY_OPTIONS: Array<{ value: EquipmentCategory; label: string }> = [
  { value: 'painel', label: 'Painel Solar' },
  { value: 'inversor_on_grid', label: 'Inversor On-Grid' },
  { value: 'inversor_off_grid', label: 'Inversor Off-Grid' },
  { value: 'bateria', label: 'Bateria' },
  { value: 'controlador', label: 'Controlador MPPT/PWM' },
  { value: 'protecao', label: 'Proteção / String Box' },
  { value: 'cabo', label: 'Cabo Solar' },
  { value: 'estrutura', label: 'Estrutura de Fixação' },
];

const SPEC_TEMPLATES: Record<EquipmentCategory, Record<string, unknown>> = {
  painel: { power_w: 550, voc: 49.8, isc: 14.0 },
  inversor_on_grid: { power_kw: 3.0, phase: 'monofasico', voltage: 220 },
  inversor_off_grid: { continuous_w: 3000, peak_w: 6000, battery_v: 48, output_v: 220 },
  bateria: { voltage: 48, ah: 100, kwh: 5.12, type: 'litio_lifepo4' },
  controlador: { max_amps: 60, max_pv_v: 150, battery_v: '12/24/36/48' },
  protecao: { dps: true, breaker: true, max_v: 1000 },
  cabo: { section_mm2: 6, color: 'preto/vermelho', max_v: 1500 },
  estrutura: { roof_type: 'ceramico', panels_per_kit: 4 },
};

export function AdminEquipment() {
  const [items, setItems] = useState<EquipmentAdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'todos' | EquipmentCategory>('todos');
  const [mediaFilter, setMediaFilter] = useState<'todos' | 'sem_link' | 'sem_foto' | 'completos'>('todos');
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [draftMedia, setDraftMedia] = useState<
    Record<string, { image_url: string; buy_url: string }>
  >({});
  const [savingRowId, setSavingRowId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [docsTarget, setDocsTarget] = useState<{ id: string; label: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [category, setCategory] = useState<EquipmentCategory>('painel');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [priceAvg, setPriceAvg] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [buyUrl, setBuyUrl] = useState('');
  const [specsText, setSpecsText] = useState(
    JSON.stringify(SPEC_TEMPLATES.painel, null, 2)
  );
  const [active, setActive] = useState(true);
  const [lookingUp, setLookingUp] = useState(false);
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [lookupHint, setLookupHint] = useState<{
    summary: string;
    confidence: string;
    reviewNote: string;
    imageSource?: string | null;
    imageFound?: boolean;
  } | null>(null);
  const [imagePreviewError, setImagePreviewError] = useState(false);

  const handleExtractPdf = async (file: File | undefined) => {
    if (!file) return;
    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }
    if (file.type !== 'application/pdf') {
      setError('Selecione um arquivo PDF (.pdf).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('O PDF deve ter no máximo 6 MB.');
      return;
    }

    setError(null);
    setLookupHint(null);
    setExtractingPdf(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = String(reader.result ?? '');
          const comma = res.indexOf(',');
          resolve(comma >= 0 ? res.slice(comma + 1) : res);
        };
        reader.onerror = () => reject(new Error('Falha ao ler o arquivo PDF.'));
        reader.readAsDataURL(file);
      });

      const { data, error: fnError } = await supabase.functions.invoke<{
        category?: string;
        brand?: string;
        model?: string;
        specs?: Record<string, unknown>;
        summary?: string;
        confidence?: string;
        review_note?: string;
        error?: string;
      }>('extract-equipment-datasheet', {
        body: { pdfBase64: base64, fileName: file.name },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      if (data?.category && CATEGORY_OPTIONS.some((o) => o.value === data.category)) {
        setCategory(data.category as EquipmentCategory);
      }
      if (data?.brand) setBrand(data.brand);
      if (data?.model) setModel(data.model);
      if (data?.specs && typeof data.specs === 'object') {
        setSpecsText(JSON.stringify(data.specs, null, 2));
      }

      setLookupHint({
        summary: data?.summary ?? `Extraído de ${file.name}.`,
        confidence: data?.confidence ?? 'media',
        reviewNote:
          data?.review_note ??
          'Revise todos os dados contra o PDF original e preencha o preço médio antes de salvar.',
        imageFound: false,
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao extrair dados do datasheet PDF.'
      );
    } finally {
      setExtractingPdf(false);
    }
  };

  const handleLookupSpecs = async () => {
    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }
    if (!brand.trim() || !model.trim()) {
      setError('Preencha Marca e Modelo antes de buscar a ficha técnica.');
      return;
    }

    setError(null);
    setLookupHint(null);
    setImagePreviewError(false);
    setLookingUp(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke<{
        price_avg?: number;
        specs?: Record<string, unknown>;
        summary?: string;
        confidence?: string;
        review_note?: string;
        image_url?: string | null;
        image_source?: string | null;
        error?: string;
      }>('lookup-equipment-specs', {
        body: { brand: brand.trim(), model: model.trim(), category },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      if (typeof data?.price_avg === 'number' && data.price_avg > 0) {
        setPriceAvg(String(data.price_avg));
      }
      if (data?.specs && typeof data.specs === 'object') {
        setSpecsText(JSON.stringify(data.specs, null, 2));
      }
      const foundImage =
        typeof data?.image_url === 'string' && data.image_url.trim().length > 0;
      if (foundImage && data?.image_url) {
        setImageUrl(data.image_url.trim());
      }
      setLookupHint({
        summary: data?.summary ?? '',
        confidence: data?.confidence ?? 'media',
        reviewNote:
          data?.review_note ??
          'Confirme o preço atual em fornecedores antes de salvar.',
        imageSource: data?.image_source ?? null,
        imageFound: foundImage,
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao buscar ficha técnica com IA.'
      );
    } finally {
      setLookingUp(false);
    }
  };

  const loadItems = async () => {
    if (!supabase) {
      setError('Supabase não configurado. Verifique o arquivo .env.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('equipment')
        .select('*')
        .order('category', { ascending: true })
        .order('brand', { ascending: true });

      if (fetchError) throw fetchError;
      setItems((data ?? []) as EquipmentAdminRow[]);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar equipamentos.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const flashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setCategory('painel');
    setBrand('');
    setModel('');
    setPriceAvg('');
    setImageUrl('');
    setBuyUrl('');
    setSpecsText(JSON.stringify(SPEC_TEMPLATES.painel, null, 2));
    setActive(true);
    setError(null);
    setLookupHint(null);
    setImagePreviewError(false);
    setIsModalOpen(true);
  };

  const openEditModal = (item: EquipmentAdminRow) => {
    setEditingId(item.id);
    setCategory(item.category);
    setBrand(item.brand);
    setModel(item.model);
    setPriceAvg(String(item.price_avg));
    setImageUrl(item.image_url ?? '');
    setBuyUrl(item.buy_url ?? '');
    setSpecsText(JSON.stringify(item.specs ?? {}, null, 2));
    setActive(item.active);
    setError(null);
    setLookupHint(null);
    setImagePreviewError(false);
    setIsModalOpen(true);
  };

  const handleCategoryChange = (newCat: EquipmentCategory) => {
    setCategory(newCat);
    if (!editingId) {
      setSpecsText(JSON.stringify(SPEC_TEMPLATES[newCat], null, 2));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase não configurado.');
      return;
    }

    let parsedSpecs: Record<string, unknown> = {};
    try {
      parsedSpecs = JSON.parse(specsText || '{}') as Record<string, unknown>;
    } catch {
      setError('O campo de Especificações Técnicas (JSON) contém um erro de sintaxe.');
      return;
    }

    const numericPrice = Number(priceAvg.replace(',', '.'));
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Informe um preço médio válido.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category,
        brand: brand.trim(),
        model: model.trim(),
        price_avg: numericPrice,
        image_url: imageUrl.trim() || null,
        buy_url: buyUrl.trim() || null,
        specs: parsedSpecs,
        active,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from('equipment')
          .update(payload)
          .eq('id', editingId);

        if (updateError) throw updateError;
        flashSuccess('Equipamento atualizado com sucesso!');
      } else {
        const { error: insertError } = await supabase
          .from('equipment')
          .insert(payload);

        if (insertError) throw insertError;
        flashSuccess('Equipamento cadastrado com sucesso!');
      }

      setIsModalOpen(false);
      await loadItems();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar. Verifique se sua conta possui permissão de admin.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: EquipmentAdminRow) => {
    if (!supabase) return;
    setError(null);
    try {
      const { error: updateError } = await supabase
        .from('equipment')
        .update({ active: !item.active })
        .eq('id', item.id);

      if (updateError) throw updateError;
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, active: !row.active } : row
        )
      );
      flashSuccess(
        item.active ? 'Equipamento desativado.' : 'Equipamento ativado.'
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar status.');
    }
  };

  const handleDelete = async (item: EquipmentAdminRow) => {
    if (!supabase) return;
    const ok = window.confirm(
      `Excluir definitivamente "${item.brand} ${item.model}"? Para apenas ocultar do catálogo, prefira desativar.`
    );
    if (!ok) return;

    setError(null);
    try {
      const { error: deleteError } = await supabase
        .from('equipment')
        .delete()
        .eq('id', item.id);

      if (deleteError) throw deleteError;
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      flashSuccess('Equipamento excluído.');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir equipamento.'
      );
    }
  };

  const handleSaveRowMedia = async (item: EquipmentAdminRow) => {
    if (!supabase) return;
    const draft = draftMedia[item.id] ?? {
      image_url: item.image_url ?? '',
      buy_url: item.buy_url ?? '',
    };
    setSavingRowId(item.id);
    setError(null);
    try {
      const nextImage = draft.image_url.trim() || null;
      const nextBuy = draft.buy_url.trim() || null;
      const { error: updateError } = await supabase
        .from('equipment')
        .update({ image_url: nextImage, buy_url: nextBuy })
        .eq('id', item.id);

      if (updateError) throw updateError;
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? { ...row, image_url: nextImage, buy_url: nextBuy }
            : row
        )
      );
      flashSuccess(`Links/foto de "${item.brand} ${item.model}" salvos!`);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Erro ao salvar link/foto.'
      );
    } finally {
      setSavingRowId(null);
    }
  };

  const toggleQuickEditMode = () => {
    if (!quickEditMode) {
      const initial: Record<string, { image_url: string; buy_url: string }> = {};
      for (const item of items) {
        initial[item.id] = {
          image_url: item.image_url ?? '',
          buy_url: item.buy_url ?? '',
        };
      }
      setDraftMedia(initial);
    }
    setQuickEditMode((prev) => !prev);
  };

  const activeItems = items.filter((i) => i.active);
  const withBuyUrlCount = activeItems.filter((i) => Boolean(i.buy_url?.trim())).length;
  const withImageCount = activeItems.filter((i) => Boolean(i.image_url?.trim())).length;

  const filteredItems = items.filter((item) => {
    const matchesCat =
      categoryFilter === 'todos' || item.category === categoryFilter;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.brand.toLowerCase().includes(term) ||
      item.model.toLowerCase().includes(term);
    const hasLink = Boolean(item.buy_url?.trim());
    const hasImage = Boolean(item.image_url?.trim());
    const matchesMedia =
      mediaFilter === 'todos' ||
      (mediaFilter === 'sem_link' && !hasLink) ||
      (mediaFilter === 'sem_foto' && !hasImage) ||
      (mediaFilter === 'completos' && hasLink && hasImage);
    return matchesCat && matchesSearch && matchesMedia;
  });

  const getCategoryLabel = (cat: EquipmentCategory) =>
    CATEGORY_OPTIONS.find((opt) => opt.value === cat)?.label ?? cat;

  return (
    <section className="mx-auto w-full max-w-6xl">
      {/* Cabeçalho Fotovya */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl bg-fotovya-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-fotovya-solar">
            Painel Administrativo • Fotovya
          </span>
          <h1 className="mt-1 text-2xl font-bold">Catálogo de Equipamentos</h1>
          <p className="mt-1 text-sm text-slate-300">
            Cadastre, edite preços médios e controle os itens recomendados pela plataforma.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleQuickEditMode}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              quickEditMode
                ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Link2 className="h-4 w-4" />
            {quickEditMode ? 'Concluir Links & Fotos' : 'Links & Fotos (Rápido)'}
          </button>

          <button
            type="button"
            onClick={() => setIsCsvModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
          >
            <Upload className="h-4 w-4" />
            Importar CSV
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-fotovya-solar px-4 py-2.5 text-sm font-bold text-fotovya-navy transition hover:bg-fotovya-amber"
          >
            <Plus className="h-4 w-4" />
            Novo Equipamento
          </button>
        </div>
      </div>

      {/* Cobertura de links de afiliado e fotos */}
      {!loading && activeItems.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#062044]">
              <Link2 className="h-4 w-4 text-[#0B4DA2]" />
              Links de compra (afiliado):{' '}
              <strong>
                {withBuyUrlCount}/{activeItems.length}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#062044]">
              <ImageIcon className="h-4 w-4 text-[#FFA000]" />
              Fotos reais:{' '}
              <strong>
                {withImageCount}/{activeItems.length}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'todos', label: 'Todos' },
                { key: 'sem_link', label: 'Sem link' },
                { key: 'sem_foto', label: 'Sem foto' },
                { key: 'completos', label: 'Completos' },
              ] as const
            ).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setMediaFilter(chip.key)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  mediaFilter === chip.key
                    ? 'bg-[#062044] text-[#FFA000]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feedbacks */}
      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Barra de busca e filtro */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por marca ou modelo..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-fotovya-blue focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as 'todos' | EquipmentCategory)
          }
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none transition focus:border-fotovya-blue"
        >
          <option value="todos">Todas as categorias</option>
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mb-3 h-7 w-7 animate-spin text-fotovya-blue" />
          <p className="text-sm font-medium">Carregando catálogo...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Package className="mb-3 h-8 w-8 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">
            Nenhum equipamento encontrado.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Equipamento</th>
                <th className="px-4 py-3 font-semibold">Categoria</th>
                <th className="px-4 py-3 font-semibold">Preço médio</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const draft = draftMedia[item.id] ?? {
                  image_url: item.image_url ?? '',
                  buy_url: item.buy_url ?? '',
                };
                const searchQuery = encodeURIComponent(
                  `${item.brand} ${item.model}`
                );
                return (
                <tr key={item.id} className="transition hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-fotovya-navy">
                      {item.brand}
                    </div>
                    <div className="text-xs text-slate-500">{item.model}</div>
                    {!quickEditMode && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.buy_url?.trim()
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          <Link2 className="h-2.5 w-2.5" />
                          {item.buy_url?.trim() ? 'Link OK' : 'Sem link'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            item.image_url?.trim()
                              ? 'bg-blue-50 text-[#0B4DA2]'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <ImageIcon className="h-2.5 w-2.5" />
                          {item.image_url?.trim() ? 'Foto OK' : 'Sem foto'}
                        </span>
                      </div>
                    )}
                    {quickEditMode && (
                      <div className="mt-2.5 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="url"
                            value={draft.buy_url}
                            onChange={(e) =>
                              setDraftMedia((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...draft,
                                  buy_url: e.target.value,
                                },
                              }))
                            }
                            placeholder="URL de compra / afiliado (https://...)"
                            className="w-full min-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-fotovya-blue"
                          />
                          <a
                            href={`https://lista.mercadolivre.com.br/${searchQuery}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buscar no Mercado Livre"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-fotovya-blue hover:text-fotovya-blue"
                          >
                            ML
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="url"
                            value={draft.image_url}
                            onChange={(e) =>
                              setDraftMedia((prev) => ({
                                ...prev,
                                [item.id]: {
                                  ...draft,
                                  image_url: e.target.value,
                                },
                              }))
                            }
                            placeholder="URL da foto (https://...)"
                            className="w-full min-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-fotovya-blue"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRowMedia(item)}
                            disabled={savingRowId === item.id}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#062044] px-2.5 py-1.5 text-[11px] font-bold text-[#FFA000] transition hover:bg-[#0B4DA2] hover:text-white disabled:opacity-50"
                          >
                            {savingRowId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Save className="h-3 w-3" />
                            )}
                            Salvar
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-fotovya-blue">
                      {getCategoryLabel(item.category)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-slate-900">
                    {Number(item.price_avg).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        item.active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setDocsTarget({
                            id: item.id,
                            label: `${item.brand} ${item.model}`,
                          })
                        }
                        title="Documentos, imagens e histórico de preços"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-fotovya-blue hover:bg-blue-50 hover:text-fotovya-blue"
                      >
                        <FileText className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Editar"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-fotovya-blue hover:bg-blue-50 hover:text-fotovya-blue"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleActive(item)}
                        title={item.active ? 'Desativar' : 'Ativar'}
                        className={`rounded-lg border border-slate-200 p-1.5 transition ${
                          item.active
                            ? 'text-amber-600 hover:border-amber-300 hover:bg-amber-50'
                            : 'text-emerald-600 hover:border-emerald-300 hover:bg-emerald-50'
                        }`}
                      >
                        <Power className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Excluir"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {docsTarget && (
        <AdminEquipmentDocsModal
          equipmentId={docsTarget.id}
          equipmentLabel={docsTarget.label}
          onClose={() => setDocsTarget(null)}
        />
      )}

      {/* Modal de Importação CSV em Lote */}
      {isCsvModalOpen && (
        <AdminCsvImportModal
          onClose={() => setIsCsvModalOpen(false)}
          onImported={loadItems}
        />
      )}

      {/* Modal de Cadastro / Edição */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-fotovya-navy/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="mb-1 text-xl font-bold text-fotovya-navy">
              {editingId ? 'Editar Equipamento' : 'Novo Equipamento'}
            </h2>
            <p className="mb-5 text-xs text-slate-500">
              Preencha os dados para exibição nas recomendações da Fotovya.
            </p>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      handleCategoryChange(e.target.value as EquipmentCategory)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Preço médio (R$)
                  </label>
                  <input
                    type="text"
                    required
                    value={priceAvg}
                    onChange={(e) => setPriceAvg(e.target.value)}
                    placeholder="Ex: 680.00"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Marca
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Ex: Canadian Solar"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Modelo
                  </label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Ex: HiKu6 550W Mono"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#062044] transition hover:bg-slate-100">
                  {extractingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0B4DA2]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#0B4DA2]" />
                  )}
                  {extractingPdf
                    ? 'Lendo PDF...'
                    : 'Extrair de Datasheet PDF (IA)'}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={extractingPdf}
                    className="hidden"
                    onChange={(e) => {
                      void handleExtractPdf(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleLookupSpecs}
                  disabled={lookingUp || !brand.trim() || !model.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFA000]/15 px-3 py-1.5 text-xs font-bold text-[#062044] transition hover:bg-[#FFA000]/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {lookingUp ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0B4DA2]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#FFA000]" />
                  )}
                  {lookingUp ? 'Buscando ficha...' : 'Buscar ficha e preço com IA'}
                </button>
              </div>

              {lookupHint && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#062044]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">Resultado sugerido pela IA</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800 ring-1 ring-amber-200">
                      Confiança: {lookupHint.confidence}
                    </span>
                  </div>
                  {lookupHint.summary && (
                    <p className="mt-1 text-slate-700">{lookupHint.summary}</p>
                  )}
                  <p className="mt-1 font-medium text-amber-800">
                    {lookupHint.reviewNote}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    {lookupHint.imageFound
                      ? `Imagem preenchida automaticamente (${lookupHint.imageSource ?? 'fonte externa'}). Confira a prévia abaixo.`
                      : 'Nenhuma imagem automática encontrada para este modelo. Use "Buscar foto no Google" abaixo.'}
                  </p>
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-700">
                    URL da Imagem (opcional)
                  </label>
                  {brand.trim() && model.trim() && (
                    <a
                      href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                        `${brand.trim()} ${model.trim()}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B4DA2] hover:underline"
                    >
                      Buscar foto no Google
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImagePreviewError(false);
                  }}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                />
                {imageUrl.trim() && !imagePreviewError && (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={imageUrl.trim()}
                      alt={`${brand} ${model}`.trim() || 'Prévia do equipamento'}
                      onError={() => setImagePreviewError(true)}
                      className="h-14 w-14 rounded-lg bg-white object-contain p-1 ring-1 ring-slate-200"
                    />
                    <span className="text-[11px] text-slate-600">
                      Prévia da imagem carregada.
                    </span>
                  </div>
                )}
                {imageUrl.trim() && imagePreviewError && (
                  <p className="mt-1 text-[11px] text-red-600">
                    Não foi possível carregar essa imagem. Cole outra URL direta (.jpg, .png ou .webp).
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Link de Compra / Afiliado (opcional)
                </label>
                <input
                  type="url"
                  value={buyUrl}
                  onChange={(e) => setBuyUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-fotovya-blue focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Especificações Técnicas (JSON)
                </label>
                <textarea
                  rows={5}
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-xs text-amber-300 outline-none focus:border-fotovya-solar"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-fotovya-blue"
                />
                Equipamento ativo no catálogo público
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-fotovya-blue px-5 py-2 text-sm font-semibold text-white transition hover:bg-fotovya-navy disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingId ? 'Salvar alterações' : 'Cadastrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
