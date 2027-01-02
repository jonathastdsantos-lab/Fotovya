import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  Lock,
  Package,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  COMPATIBILITY_RULES,
  DB_CATEGORY_LABELS,
  MACRO_CATEGORIES,
  SPEC_FIELD_LABELS,
  TECHNICAL_STANDARDS,
  formatSpecValue,
} from '../data/equipmentTaxonomy';
import { supabase } from '../lib/supabaseClient';
import {
  evaluateBasicCompatibility,
  fetchEquipmentDocuments,
  fetchEquipmentPriceHistory,
  findSubstituteEquipment,
  type CompatibilityStatus,
  type EquipmentDocumentRow,
  type EquipmentPriceHistoryRow,
} from '../services/libraryService';

const COMPAT_BADGES: Record<CompatibilityStatus, { label: string; classes: string }> = {
  compativel: { label: 'Compatível', classes: 'bg-emerald-100 text-emerald-800' },
  restricoes: { label: 'Compatível com restrições', classes: 'bg-amber-100 text-amber-800' },
  incompativel: { label: 'Incompatível', classes: 'bg-red-100 text-red-700' },
  aguardando_validacao: { label: 'Aguardando validação', classes: 'bg-slate-200 text-slate-700' },
};

interface EquipmentLibraryProps {
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
}

interface LibraryEquipmentRow {
  id: string;
  category: string;
  subcategory?: string | null;
  brand: string;
  model: string;
  sku?: string | null;
  description?: string | null;
  specs: Record<string, unknown>;
  price_avg: number;
  image_url: string | null;
  buy_url: string | null;
  datasheet_url?: string | null;
  manual_url?: string | null;
  official_url?: string | null;
  applications?: string[] | null;
  availability?: string | null;
  data_status?: string | null;
  review_status?: string | null;
  active: boolean;
  updated_at?: string | null;
  created_at?: string | null;
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const APP_FILTERS = [
  { value: 'todos', label: 'Todas aplicações' },
  { value: 'on_grid', label: 'On-Grid' },
  { value: 'off_grid', label: 'Off-Grid' },
  { value: 'hibrido', label: 'Híbrido' },
  { value: 'portatil', label: 'Portátil' },
];

type SortOption = 'brand' | 'model' | 'price_asc' | 'price_desc' | 'updated';
type DetailTab = 'specs' | 'docs' | 'prices' | 'compat' | 'substitutes';

const FREE_PREVIEW_LIMIT = 6;

export function EquipmentLibrary({
  isAuthenticated = false,
  onRequireAuth,
  isAdmin = false,
  onOpenAdmin,
}: EquipmentLibraryProps) {
  const [items, setItems] = useState<LibraryEquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedMacro, setSelectedMacro] = useState<string>('todos');
  const [brandFilter, setBrandFilter] = useState<string>('todos');
  const [appFilter, setAppFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'confirmado' | 'referencia'>('todos');
  const [sortBy, setSortBy] = useState<SortOption>('brand');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [onlyDiffs, setOnlyDiffs] = useState(false);

  const [detailItem, setDetailItem] = useState<LibraryEquipmentRow | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('specs');
  const [detailDocs, setDetailDocs] = useState<EquipmentDocumentRow[]>([]);
  const [detailPrices, setDetailPrices] = useState<EquipmentPriceHistoryRow[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [compatTargetId, setCompatTargetId] = useState('');

  const [showRefTab, setShowRefTab] = useState<'nenhuma' | 'compatibilidade' | 'normas'>('nenhuma');

  useEffect(() => {
    const loadCatalog = async () => {
      if (!supabase) {
        setError('Catálogo indisponível no momento.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('equipment')
        .select('*')
        .eq('active', true)
        .order('brand', { ascending: true })
        .order('model', { ascending: true });

      if (fetchError) {
        setError('Não foi possível carregar a biblioteca de equipamentos.');
      } else {
        setItems((data ?? []) as LibraryEquipmentRow[]);
      }
      setLoading(false);
    };

    void loadCatalog();
  }, []);

  useEffect(() => {
    if (!detailItem) return;
    setDetailTab('specs');
    setCompatTargetId('');
    setLoadingDetail(true);
    Promise.all([
      fetchEquipmentDocuments(detailItem.id),
      fetchEquipmentPriceHistory(detailItem.id),
    ])
      .then(([docs, prices]) => {
        setDetailDocs(docs);
        setDetailPrices(prices);
      })
      .finally(() => setLoadingDetail(false));
  }, [detailItem]);

  const brands = useMemo(
    () =>
      Array.from(new Set(items.map((i) => i.brand.trim()).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b, 'pt-BR')
      ),
    [items]
  );

  const kpis = useMemo(() => {
    const uniqueCats = new Set(items.map((i) => i.category)).size;
    const pendingReview = items.filter(
      (i) => (i.review_status ?? 'pendente') !== 'revisado' && i.data_status !== 'confirmado'
    ).length;
    return {
      total: items.length,
      brands: brands.length,
      categories: uniqueCats,
      active: items.filter((i) => i.active).length,
      pendingReview,
    };
  }, [items, brands]);

  const macroCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const macro of MACRO_CATEGORIES) {
      counts[macro.id] = items.filter((item) =>
        macro.dbCategories.includes(item.category as never)
      ).length;
    }
    return counts;
  }, [items]);

  const filtered = useMemo(() => {
    const macroObj = MACRO_CATEGORIES.find((m) => m.id === selectedMacro);
    const term = search.trim().toLowerCase();

    const list = items.filter((item) => {
      const matchesMacro =
        !macroObj || macroObj.dbCategories.includes(item.category as never);
      const matchesBrand =
        brandFilter === 'todos' || item.brand === brandFilter;
      const matchesApp =
        appFilter === 'todos' ||
        (item.applications ?? []).includes(appFilter);
      const matchesTerm =
        !term ||
        item.brand.toLowerCase().includes(term) ||
        item.model.toLowerCase().includes(term) ||
        (item.subcategory ?? '').toLowerCase().includes(term) ||
        (item.sku ?? '').toLowerCase().includes(term);
      const itemStatus = item.data_status ?? 'referencia';
      const matchesStatus =
        statusFilter === 'todos' || itemStatus === statusFilter;
      return (
        matchesMacro &&
        matchesBrand &&
        matchesApp &&
        matchesTerm &&
        matchesStatus
      );
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'model':
          return a.model.localeCompare(b.model, 'pt-BR');
        case 'price_asc':
          return Number(a.price_avg) - Number(b.price_avg);
        case 'price_desc':
          return Number(b.price_avg) - Number(a.price_avg);
        case 'updated':
          return String(b.updated_at ?? b.created_at ?? '').localeCompare(
            String(a.updated_at ?? a.created_at ?? '')
          );
        case 'brand':
        default:
          return (
            a.brand.localeCompare(b.brand, 'pt-BR') ||
            a.model.localeCompare(b.model, 'pt-BR')
          );
      }
    });
  }, [items, selectedMacro, brandFilter, appFilter, search, statusFilter, sortBy]);

  const toggleCompare = (id: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const openDetails = (item: LibraryEquipmentRow) => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setDetailItem(item);
  };

  const visibleItems = isAuthenticated
    ? filtered
    : filtered.slice(0, FREE_PREVIEW_LIMIT);
  const lockedCount = Math.max(0, filtered.length - visibleItems.length);

  const comparedItems = items.filter((i) => compareIds.includes(i.id));
  const compareSpecKeys = Array.from(
    new Set(comparedItems.flatMap((i) => Object.keys(i.specs ?? {})))
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      {/* Cabeçalho */}
      <div className="mb-6 rounded-3xl bg-[#062044] p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFA000]">
              <Layers className="h-4 w-4" />
              Biblioteca Técnica • Fotovya
            </span>
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Biblioteca de Equipamentos
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Catálogo técnico de equipamentos para projetos fotovoltaicos: módulos, inversores, baterias, estações portáteis (Bluetti, EcoFlow), proteções, cabos e estruturas.
            </p>
          </div>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FFA000] px-4 py-2.5 text-xs font-bold text-[#062044] transition hover:bg-[#FFB703]"
            >
              <Settings className="h-4 w-4" />
              Gerenciar / Importar
            </button>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setShowRefTab((prev) =>
                prev === 'compatibilidade' ? 'nenhuma' : 'compatibilidade'
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              showRefTab === 'compatibilidade'
                ? 'bg-[#FFA000] text-[#062044]'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
            Matriz de Compatibilidade
          </button>

          <button
            type="button"
            onClick={() =>
              setShowRefTab((prev) => (prev === 'normas' ? 'nenhuma' : 'normas'))
            }
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              showRefTab === 'normas'
                ? 'bg-[#FFA000] text-[#062044]'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Scale className="h-4 w-4" />
            Normas Técnicas (ABNT/NR)
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'Equipamentos', value: kpis.total },
          { label: 'Fabricantes', value: kpis.brands },
          { label: 'Categorias ativas', value: kpis.categories },
          { label: 'Ativos', value: kpis.active },
          { label: 'Pendentes revisão', value: kpis.pendingReview },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          >
            <span className="text-[11px] font-medium text-slate-500">
              {card.label}
            </span>
            <p className="mt-0.5 text-xl font-extrabold text-[#062044]">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Painéis de Referência Técnica */}
      {showRefTab === 'compatibilidade' && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-[#062044]">
            Matriz de compatibilidade entre equipamentos
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {COMPATIBILITY_RULES.map((rule) => (
              <div
                key={rule.pair}
                className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <p className="font-bold text-[#062044]">{rule.pair}</p>
                <p className="mt-0.5 text-slate-600">{rule.check}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {showRefTab === 'normas' && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-[#062044]">
            Principais normas técnicas associadas
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {TECHNICAL_STANDARDS.map((std) => (
              <div
                key={std.code}
                className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <p className="font-bold text-[#0B4DA2]">{std.code}</p>
                <p className="mt-0.5 text-slate-600">{std.subject}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Barra de Pesquisa e Filtros Avançados */}
      <div className="mb-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="library-search"
            name="library-search"
            aria-label="Buscar equipamento por marca, modelo, subcategoria ou SKU"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar marca, modelo, subcategoria ou SKU..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2]"
          />
        </div>

        <select
          id="library-brand-filter"
          name="library-brand-filter"
          aria-label="Filtrar por fabricante"
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4DA2]"
        >
          <option value="todos">Todos fabricantes</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          id="library-app-filter"
          name="library-app-filter"
          aria-label="Filtrar por aplicação"
          value={appFilter}
          onChange={(e) => setAppFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4DA2]"
        >
          {APP_FILTERS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          id="library-status-filter"
          name="library-status-filter"
          aria-label="Filtrar por status técnico"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'todos' | 'confirmado' | 'referencia'
            )
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4DA2]"
        >
          <option value="todos">Todos status</option>
          <option value="confirmado">Datasheet confirmado</option>
          <option value="referencia">Referência técnica</option>
        </select>

        <select
          id="library-sort"
          name="library-sort"
          aria-label="Ordenar equipamentos"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-[#0B4DA2]"
        >
          <option value="brand">Ordenar: Fabricante</option>
          <option value="model">Ordenar: Modelo</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
          <option value="updated">Mais recentes</option>
        </select>
      </div>

      {/* Sub-barra: contagem, alternância Cards/Tabela e Comparar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          Exibindo <strong>{visibleItems.length}</strong> de {filtered.length}{' '}
          {!isAuthenticated && lockedCount > 0 ? '(prévia gratuita)' : 'equipamentos'}
        </span>

        <div className="flex items-center gap-2">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFA000] px-3.5 py-1.5 text-xs font-bold text-[#062044] transition hover:bg-[#FFB703]"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Comparar ({compareIds.length}/4)
            </button>
          )}

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Visualizar em cards"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'cards'
                  ? 'bg-[#062044] text-[#FFA000]'
                  : 'text-slate-500 hover:text-[#062044]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Visualizar em tabela"
              className={`rounded-md p-1.5 transition ${
                viewMode === 'table'
                  ? 'bg-[#062044] text-[#FFA000]'
                  : 'text-slate-500 hover:text-[#062044]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Pills das macro categorias */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedMacro('todos')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            selectedMacro === 'todos'
              ? 'bg-[#062044] text-[#FFA000]'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          Todas ({items.length})
        </button>
        {MACRO_CATEGORIES.map((macro) => {
          const count = macroCounts[macro.id] ?? 0;
          return (
            <button
              key={macro.id}
              type="button"
              onClick={() => setSelectedMacro(macro.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedMacro === macro.id
                  ? 'bg-[#062044] text-[#FFA000]'
                  : count > 0
                  ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  : 'border border-dashed border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-600'
              }`}
            >
              {macro.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Conteúdo */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
          <Loader2 className="mb-3 h-7 w-7 animate-spin text-[#0B4DA2]" />
          <p className="text-sm font-medium">Carregando biblioteca...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package className="mx-auto mb-3 h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-[#062044]">
            Nenhum equipamento encontrado com esses filtros.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const isSelected = compareIds.includes(item.id);
            const confirmed = item.data_status === 'confirmado';
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-[#0B4DA2]/40 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4DA2]">
                      {DB_CATEGORY_LABELS[item.category] ?? item.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        confirmed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {confirmed ? 'Datasheet OK' : 'Referência'}
                    </span>
                  </div>

                  {item.image_url ? (
                    <div className="mb-3 flex h-32 items-center justify-center rounded-xl bg-slate-50 p-2">
                      <img
                        src={item.image_url}
                        alt={`${item.brand} ${item.model}`}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : null}

                  <h3 className="text-sm font-bold text-[#062044]">
                    {item.brand}
                  </h3>
                  <p className="text-xs text-slate-600">{item.model}</p>

                  {item.price_avg > 0 && (
                    <p className="mt-2 text-base font-extrabold text-[#062044]">
                      {BRL.format(Number(item.price_avg))}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(item.specs ?? {})
                      .slice(0, 3)
                      .map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          {SPEC_FIELD_LABELS[k] ?? k}: {formatSpecValue(v)}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openDetails(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#062044] transition hover:bg-slate-200"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Detalhes
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-[#FFA000] text-[#062044]'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <GitCompareArrows className="h-3.5 w-3.5" />
                    )}
                    Comparar
                  </button>

                  {item.buy_url && (
                    <a
                      href={item.buy_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0B4DA2] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#062044]"
                    >
                      Ver preço
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Fabricante / Modelo</th>
                <th className="px-4 py-3 font-semibold">Categoria</th>
                <th className="px-4 py-3 font-semibold">Especificações</th>
                <th className="px-4 py-3 font-semibold">Preço médio</th>
                <th className="px-4 py-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.map((item) => {
                const isSelected = compareIds.includes(item.id);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#062044]">{item.brand}</div>
                      <div className="text-slate-600">{item.model}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#0B4DA2]">
                        {DB_CATEGORY_LABELS[item.category] ?? item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {Object.entries(item.specs ?? {})
                        .slice(0, 2)
                        .map(([k, v]) => `${SPEC_FIELD_LABELS[k] ?? k}: ${formatSpecValue(v)}`)
                        .join(' • ') || '—'}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#062044]">
                      {item.price_avg > 0 ? BRL.format(Number(item.price_avg)) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(item)}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-[#062044] hover:bg-slate-200"
                        >
                          Detalhes
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`rounded-lg px-2 py-1 font-semibold ${
                            isSelected
                              ? 'bg-[#FFA000] text-[#062044]'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {isSelected ? 'OK' : '+'}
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

      {/* Banner de desbloqueio para visitantes sem login */}
      {!loading && !error && !isAuthenticated && filtered.length > 0 && (
        <div className="mt-6 rounded-3xl border border-[#FFA000]/40 bg-gradient-to-br from-[#062044] to-[#0B4DA2] p-8 text-center text-white shadow-lg">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFA000]/20 text-[#FFA000]">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-extrabold sm:text-2xl">
            {lockedCount > 0
              ? `Mais ${lockedCount} equipamentos esperando por você`
              : 'Desbloqueie a Biblioteca Técnica completa'}
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200">
            Crie sua conta gratuita ou faça login para acessar todos os <strong>{items.length} equipamentos</strong>, fichas técnicas completas, comparador lado a lado, compatibilidade, histórico de preços e documentos.
          </p>
          <button
            type="button"
            onClick={() => onRequireAuth?.()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FFA000] px-6 py-3 text-sm font-bold text-[#062044] shadow-md transition hover:bg-[#FFB703]"
          >
            <Lock className="h-4 w-4" />
            Entrar ou Criar Conta Grátis
          </button>
        </div>
      )}

      {/* Modal Detalhes com Abas */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setDetailItem(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Fechar ficha técnica"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4DA2]">
              {DB_CATEGORY_LABELS[detailItem.category] ?? detailItem.category}
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#062044]">
              {detailItem.brand} {detailItem.model}
            </h2>
            {detailItem.price_avg > 0 && (
              <p className="mt-1 text-lg font-extrabold text-emerald-700">
                Preço médio: {BRL.format(Number(detailItem.price_avg))}
              </p>
            )}

            {/* Abas */}
            <div className="mt-4 flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
              {(
                [
                  { id: 'specs', label: 'Especificações' },
                  { id: 'docs', label: 'Documentos' },
                  { id: 'prices', label: 'Preços' },
                  { id: 'compat', label: 'Compatibilidade' },
                  { id: 'substitutes', label: 'Substitutos' },
                ] as Array<{ id: DetailTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    detailTab === t.id
                      ? 'bg-[#062044] text-[#FFA000]'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              {detailTab === 'specs' && (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {Object.entries(detailItem.specs ?? {}).length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">
                      Sem especificações técnicas cadastradas.
                    </p>
                  ) : (
                    Object.entries(detailItem.specs ?? {}).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                      >
                        <span className="font-medium text-slate-500">
                          {SPEC_FIELD_LABELS[key] ?? key}
                        </span>
                        <span className="text-right font-bold text-[#062044]">
                          {formatSpecValue(value)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === 'docs' && (
                <div className="space-y-2 text-xs">
                  {loadingDetail ? (
                    <p className="text-slate-500">Carregando documentos...</p>
                  ) : (
                    <>
                      {detailDocs.map((doc) => (
                        <a
                          key={doc.id}
                          href={doc.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                        >
                          <span className="font-semibold text-[#062044]">
                            {doc.file_name}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#0B4DA2]" />
                        </a>
                      ))}
                      {detailItem.datasheet_url && (
                        <a
                          href={detailItem.datasheet_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50"
                        >
                          <span className="font-semibold text-[#062044]">
                            Datasheet oficial
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#0B4DA2]" />
                        </a>
                      )}
                      {detailDocs.length === 0 && !detailItem.datasheet_url && (
                        <p className="rounded-xl bg-slate-50 p-4 text-slate-500">
                          Nenhum PDF ou manual anexado ainda para este modelo.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {detailTab === 'prices' && (
                <div className="space-y-2 text-xs">
                  {loadingDetail ? (
                    <p className="text-slate-500">Carregando histórico...</p>
                  ) : detailPrices.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-slate-500">
                      Nenhuma cotação histórica registrada além do preço médio atual.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                        <div>
                          <span className="text-[10px] text-slate-500">Mínimo</span>
                          <p className="font-bold text-emerald-700">
                            {BRL.format(Math.min(...detailPrices.map((p) => Number(p.price))))}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500">Média</span>
                          <p className="font-bold text-[#062044]">
                            {BRL.format(
                              detailPrices.reduce((acc, p) => acc + Number(p.price), 0) /
                                detailPrices.length
                            )}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500">Máximo</span>
                          <p className="font-bold text-amber-700">
                            {BRL.format(Math.max(...detailPrices.map((p) => Number(p.price))))}
                          </p>
                        </div>
                      </div>
                      {detailPrices.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                        >
                          <div>
                            <p className="font-bold text-[#062044]">
                              {BRL.format(Number(p.price))}
                            </p>
                            <p className="text-slate-500">
                              {p.supplier || 'Referência'} •{' '}
                              {new Date(p.quoted_at).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          {p.source_url && (
                            <a
                              href={p.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-semibold text-[#0B4DA2] hover:underline"
                            >
                              Fonte
                            </a>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              {detailTab === 'compat' && (() => {
                const target = items.find((i) => i.id === compatTargetId);
                const evaluation = target
                  ? evaluateBasicCompatibility(detailItem, target)
                  : null;
                return (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-semibold text-[#062044]">
                        Testar compatibilidade com outro equipamento:
                      </label>
                      <select
                        value={compatTargetId}
                        onChange={(e) => setCompatTargetId(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#0B4DA2] focus:bg-white"
                      >
                        <option value="">Selecione um equipamento...</option>
                        {items
                          .filter((i) => i.id !== detailItem.id)
                          .map((i) => (
                            <option key={i.id} value={i.id}>
                              [{DB_CATEGORY_LABELS[i.category] ?? i.category}] {i.brand} {i.model}
                            </option>
                          ))}
                      </select>
                    </div>

                    {evaluation && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${COMPAT_BADGES[evaluation.status].classes}`}
                        >
                          {COMPAT_BADGES[evaluation.status].label}
                        </span>
                        <p className="mt-2 text-slate-700">{evaluation.reason}</p>
                      </div>
                    )}

                    <p className="rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900">
                      Nunca considere a compatibilidade definitiva apenas pela tensão nominal: confirme sempre limites de corrente, Voc, faixa MPPT e protocolo BMS no datasheet oficial.
                    </p>
                  </div>
                );
              })()}

              {detailTab === 'substitutes' && (() => {
                const subs = findSubstituteEquipment(detailItem, items);
                if (subs.length === 0) {
                  return (
                    <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                      Nenhum substituto cadastrado na mesma categoria ainda.
                    </p>
                  );
                }
                return (
                  <div className="space-y-2 text-xs">
                    {subs.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setDetailItem(sub)}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#0B4DA2]/40 hover:bg-slate-50"
                      >
                        <div>
                          <p className="font-bold text-[#062044]">
                            {sub.brand} {sub.model}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {DB_CATEGORY_LABELS[sub.category] ?? sub.category}
                          </p>
                        </div>
                        <span className="font-bold text-emerald-700">
                          {sub.price_avg > 0 ? BRL.format(Number(sub.price_avg)) : '—'}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {detailItem.official_url && (
                <a
                  href={detailItem.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#062044] hover:bg-slate-200"
                >
                  Fabricante
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              {detailItem.buy_url && (
                <a
                  href={detailItem.buy_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFA000] px-4 py-2 text-xs font-bold text-[#062044] hover:bg-[#FFB703]"
                >
                  Ver preço / comprar
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Comparador Técnico (até 4) */}
      {showCompareModal && comparedItems.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-5xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowCompareModal(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Fechar comparador"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pr-8">
              <h2 className="text-xl font-bold text-[#062044]">
                Comparador técnico ({comparedItems.length}/4)
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={onlyDiffs}
                  onChange={(e) => setOnlyDiffs(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Mostrar apenas diferenças
              </label>
            </div>

            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-3 py-2.5 font-semibold text-slate-500">
                    Característica
                  </th>
                  {comparedItems.map((item) => (
                    <th key={item.id} className="px-3 py-2.5 font-bold text-[#062044]">
                      {item.brand} {item.model}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-3 py-2 font-semibold text-slate-600">Preço médio</td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="px-3 py-2 font-bold text-emerald-700">
                      {item.price_avg > 0 ? BRL.format(Number(item.price_avg)) : '—'}
                    </td>
                  ))}
                </tr>
                {compareSpecKeys.map((specKey) => {
                  const vals = comparedItems.map((i) =>
                    formatSpecValue(i.specs?.[specKey])
                  );
                  const hasDiff = new Set(vals).size > 1;
                  if (onlyDiffs && !hasDiff) return null;
                  return (
                    <tr
                      key={specKey}
                      className={hasDiff ? 'bg-amber-50/50' : ''}
                    >
                      <td className="px-3 py-2 font-medium text-slate-500">
                        {SPEC_FIELD_LABELS[specKey] ?? specKey}
                      </td>
                      {vals.map((v, idx) => (
                        <td
                          key={`${comparedItems[idx].id}-${specKey}`}
                          className="px-3 py-2 text-[#062044]"
                        >
                          {v}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCompareIds([]);
                  setShowCompareModal(false);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Limpar comparação
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
