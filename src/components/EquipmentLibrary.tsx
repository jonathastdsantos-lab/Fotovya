import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Layers,
  Loader2,
  Package,
  Scale,
  Search,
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

interface LibraryEquipmentRow {
  id: string;
  category: string;
  subcategory?: string | null;
  brand: string;
  model: string;
  sku?: string | null;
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
  is_generic?: boolean | null;
  active: boolean;
}

const BRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function EquipmentLibrary() {
  const [items, setItems] = useState<LibraryEquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedMacro, setSelectedMacro] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'confirmado' | 'referencia'>('todos');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [detailItem, setDetailItem] = useState<LibraryEquipmentRow | null>(null);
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
        .order('category', { ascending: true })
        .order('brand', { ascending: true });

      if (fetchError) {
        setError('Não foi possível carregar a biblioteca de equipamentos.');
      } else {
        setItems((data ?? []) as LibraryEquipmentRow[]);
      }
      setLoading(false);
    };

    void loadCatalog();
  }, []);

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

    return items.filter((item) => {
      const matchesMacro =
        !macroObj || macroObj.dbCategories.includes(item.category as never);
      const matchesTerm =
        !term ||
        item.brand.toLowerCase().includes(term) ||
        item.model.toLowerCase().includes(term) ||
        (item.subcategory ?? '').toLowerCase().includes(term) ||
        (item.sku ?? '').toLowerCase().includes(term);
      const itemStatus = item.data_status ?? 'referencia';
      const matchesStatus =
        statusFilter === 'todos' || itemStatus === statusFilter;
      return matchesMacro && matchesTerm && matchesStatus;
    });
  }, [items, selectedMacro, search, statusFilter]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const comparedItems = items.filter((i) => compareIds.includes(i.id));
  const compareSpecKeys = Array.from(
    new Set(comparedItems.flatMap((i) => Object.keys(i.specs ?? {})))
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      {/* Banner */}
      <div className="mb-6 rounded-3xl bg-[#062044] p-6 text-white sm:p-8">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFA000]">
          <Layers className="h-4 w-4" />
          Biblioteca Técnica • Fotovya
        </span>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          Catálogo de equipamentos solares
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Consulte módulos, inversores, baterias, estações portáteis (Bluetti, EcoFlow), proteções, cabos e estruturas. Compare fichas técnicas e confira regras de compatibilidade e normas.
        </p>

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

      {/* Filtros */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar marca, modelo, subcategoria ou SKU..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0B4DA2]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'todos' | 'confirmado' | 'referencia'
            )
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#0B4DA2]"
        >
          <option value="todos">Todos os registros</option>
          <option value="confirmado">Datasheet confirmado</option>
          <option value="referencia">Referência técnica</option>
        </select>

        {compareIds.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCompareModal(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FFA000] px-4 py-2.5 text-sm font-bold text-[#062044] transition hover:bg-[#FFB703]"
          >
            <GitCompareArrows className="h-4 w-4" />
            Comparar ({compareIds.length}/3)
          </button>
        )}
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

      {/* Lista */}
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
            Nenhum equipamento cadastrado nessa categoria ainda.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Estamos expandindo o catálogo continuamente — você pode importar produtos em lote pelo painel Admin.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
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
                    onClick={() => setDetailItem(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#062044] transition hover:bg-slate-200"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Ficha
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
      )}

      {/* Modal Ficha Técnica */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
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

            <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {Object.entries(detailItem.specs ?? {}).length === 0 ? (
                <p className="p-4 text-xs text-slate-500">
                  Sem especificações técnicas adicionais cadastradas.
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

            <div className="mt-5 flex flex-wrap gap-2">
              {detailItem.datasheet_url && (
                <a
                  href={detailItem.datasheet_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#062044] hover:bg-slate-200"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Datasheet
                </a>
              )}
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

      {/* Modal Comparador Técnico */}
      {showCompareModal && comparedItems.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#062044]/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-4xl overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowCompareModal(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Fechar comparador"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="mb-4 text-xl font-bold text-[#062044]">
              Comparador técnico ({comparedItems.length})
            </h2>

            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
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
                {compareSpecKeys.map((specKey) => (
                  <tr key={specKey}>
                    <td className="px-3 py-2 font-medium text-slate-500">
                      {SPEC_FIELD_LABELS[specKey] ?? specKey}
                    </td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="px-3 py-2 text-[#062044]">
                        {formatSpecValue(item.specs?.[specKey])}
                      </td>
                    ))}
                  </tr>
                ))}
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
