import { supabase } from '../lib/supabaseClient';

export interface EquipmentCategoryRow {
  id: string;
  slug: string;
  label: string;
  description: string | null;
  db_enum: string | null;
  sort_order: number;
}

export interface EquipmentSubcategoryRow {
  id: string;
  category_id: string;
  slug: string;
  label: string;
}

export interface EquipmentManufacturerRow {
  id: string;
  name: string;
  logo_url: string | null;
  country: string | null;
  website_url: string | null;
  description: string | null;
  categories: string[];
  status: 'ativo' | 'inativo';
}

export interface EquipmentDocumentRow {
  id: string;
  equipment_id: string;
  doc_type: string;
  file_name: string;
  file_url: string;
  version: string | null;
  source: string | null;
  validation_status: 'pendente' | 'validado' | 'rejeitado';
  uploaded_at: string;
}

export interface EquipmentPriceHistoryRow {
  id: string;
  equipment_id: string;
  price: number;
  currency: string;
  supplier: string | null;
  source_url: string | null;
  availability: string;
  notes: string | null;
  quoted_at: string;
}

export type CompatibilityStatus =
  | 'compativel'
  | 'restricoes'
  | 'incompativel'
  | 'aguardando_validacao';

export async function fetchLibraryCategories(): Promise<EquipmentCategoryRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('equipment_categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) return [];
  return (data ?? []) as EquipmentCategoryRow[];
}

export async function fetchLibrarySubcategories(): Promise<EquipmentSubcategoryRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('equipment_subcategories')
    .select('*')
    .order('label', { ascending: true });
  if (error) return [];
  return (data ?? []) as EquipmentSubcategoryRow[];
}

export async function fetchManufacturers(): Promise<EquipmentManufacturerRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('equipment_manufacturers')
    .select('*')
    .order('name', { ascending: true });
  if (error) return [];
  return (data ?? []) as EquipmentManufacturerRow[];
}

export async function upsertManufacturer(payload: {
  name: string;
  country?: string | null;
  website_url?: string | null;
  description?: string | null;
  status?: 'ativo' | 'inativo';
}): Promise<EquipmentManufacturerRow> {
  if (!supabase) throw new Error('Supabase não configurado.');
  const { data, error } = await supabase
    .from('equipment_manufacturers')
    .insert({
      name: payload.name.trim(),
      country: payload.country?.trim() || null,
      website_url: payload.website_url?.trim() || null,
      description: payload.description?.trim() || null,
      status: payload.status ?? 'ativo',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as EquipmentManufacturerRow;
}

export async function fetchEquipmentDocuments(
  equipmentId: string
): Promise<EquipmentDocumentRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('equipment_documents')
    .select('*')
    .eq('equipment_id', equipmentId)
    .order('uploaded_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as EquipmentDocumentRow[];
}

export async function fetchEquipmentPriceHistory(
  equipmentId: string
): Promise<EquipmentPriceHistoryRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('equipment_price_history')
    .select('*')
    .eq('equipment_id', equipmentId)
    .order('quoted_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as EquipmentPriceHistoryRow[];
}

/**
 * Avaliação básica de compatibilidade técnica entre dois equipamentos.
 * Nunca confirma compatibilidade apenas pela tensão nominal.
 */
export function evaluateBasicCompatibility(
  a: { category: string; specs: Record<string, unknown> },
  b: { category: string; specs: Record<string, unknown> }
): { status: CompatibilityStatus; reason: string } {
  const pair = [a.category, b.category];

  // Bateria + Inversor Off-Grid / Híbrido
  if (
    pair.includes('bateria') &&
    (pair.includes('inversor_off_grid') || pair.includes('inversor_hibrido'))
  ) {
    const bat = a.category === 'bateria' ? a : b;
    const inv = a.category === 'bateria' ? b : a;
    const batV = Number(bat.specs?.voltage ?? 0);
    const invV = Number(inv.specs?.battery_v ?? 0);
    if (!batV || !invV) {
      return {
        status: 'aguardando_validacao',
        reason: 'Tensão nominal ausente na ficha técnica de um dos itens.',
      };
    }
    if (batV !== invV) {
      return {
        status: 'incompativel',
        reason: `Tensão incompatível: bateria ${batV}V vs inversor ${invV}V.`,
      };
    }
    return {
      status: 'restricoes',
      reason: `Mesma tensão (${batV}V). Valide corrente máxima de carga/descarga e protocolo BMS (CAN/RS485).`,
    };
  }

  // Painel + Controlador MPPT
  if (pair.includes('painel') && pair.includes('controlador')) {
    const panel = a.category === 'painel' ? a : b;
    const ctrl = a.category === 'painel' ? b : a;
    const voc = Number(panel.specs?.voc ?? 0);
    const maxPvV = Number(ctrl.specs?.max_pv_v ?? 0);
    if (!voc || !maxPvV) {
      return {
        status: 'aguardando_validacao',
        reason: 'Informe Voc do painel e tensão máxima FV do controlador.',
      };
    }
    if (voc > maxPvV) {
      return {
        status: 'incompativel',
        reason: `Voc de 1 painel (${voc}V) excede o limite do controlador (${maxPvV}V).`,
      };
    }
    const maxInSeries = Math.floor(maxPvV / (voc * 1.15));
    return {
      status: 'restricoes',
      reason: `Compatível com até ~${Math.max(1, maxInSeries)} painel(is) em série (margem térmica de 15%). Confirme Isc e potência máx. no datasheet.`,
    };
  }

  // Painel + Estação Portátil
  if (pair.includes('painel') && pair.includes('estacao_portatil')) {
    const panel = a.category === 'painel' ? a : b;
    const station = a.category === 'painel' ? b : a;
    const panelW = Number(panel.specs?.power_w ?? 0);
    const maxSolarW = Number(station.specs?.input_solar_w ?? 0);
    if (!panelW || !maxSolarW) {
      return {
        status: 'aguardando_validacao',
        reason: 'Verifique faixa de tensão solar, corrente máxima e conectores no manual.',
      };
    }
    if (panelW > maxSolarW) {
      return {
        status: 'incompativel',
        reason: `Potência do painel (${panelW}W) acima da entrada solar máxima da estação (${maxSolarW}W).`,
      };
    }
    return {
      status: 'restricoes',
      reason: `Potência dentro do limite (${panelW}W ≤ ${maxSolarW}W). Confirme obrigatoriamente Voc, corrente máxima e tipo de conector (MC4/XT60).`,
    };
  }

  // Proteção + Bateria
  if (pair.includes('protecao') && pair.includes('bateria')) {
    const prot = a.category === 'protecao' ? a : b;
    const bat = a.category === 'protecao' ? b : a;
    const maxV = Number(prot.specs?.max_v ?? 0);
    const batV = Number(bat.specs?.voltage ?? 0);
    if (!maxV || !batV) {
      return {
        status: 'aguardando_validacao',
        reason: 'Confirme se o dispositivo é adequado para corrente contínua (CC) e sua capacidade de interrupção.',
      };
    }
    if (batV > maxV) {
      return {
        status: 'incompativel',
        reason: `Tensão do banco (${batV}V) excede a tensão máxima da proteção (${maxV}V).`,
      };
    }
    return {
      status: 'restricoes',
      reason: `Tensão suportada (${batV}V ≤ ${maxV}V). Valide corrente nominal, curva e capacidade de interrupção CC.`,
    };
  }

  return {
    status: 'aguardando_validacao',
    reason: 'Valide limites elétricos, faixa MPPT e instruções do datasheet oficial.',
  };
}

export interface LibraryCatalogItem {
  id: string;
  category: string;
  brand: string;
  model: string;
  specs: Record<string, unknown>;
  price_avg: number;
}

/**
 * Sugere produtos substitutos na mesma categoria, ordenados por proximidade de preço.
 */
export function findSubstituteEquipment<T extends LibraryCatalogItem>(
  baseItem: T,
  catalog: T[],
  limit = 4
): T[] {
  const basePrice = Number(baseItem.price_avg ?? 0);
  return catalog
    .filter((item) => item.id !== baseItem.id && item.category === baseItem.category)
    .sort((a, b) => {
      if (basePrice <= 0) return Number(a.price_avg) - Number(b.price_avg);
      return (
        Math.abs(Number(a.price_avg) - basePrice) -
        Math.abs(Number(b.price_avg) - basePrice)
      );
    })
    .slice(0, limit);
}

/**
 * Busca equipamentos de uma categoria alvo e classifica a compatibilidade
 * em relação ao equipamento de referência (pronto para integração com BOM/dimensionador).
 */
export function findCompatibleEquipmentForCategory<T extends LibraryCatalogItem>(
  targetCategory: string,
  referenceItem: LibraryCatalogItem,
  catalog: T[]
): Array<{ item: T; status: CompatibilityStatus; reason: string }> {
  const order: Record<CompatibilityStatus, number> = {
    compativel: 0,
    restricoes: 1,
    aguardando_validacao: 2,
    incompativel: 3,
  };

  return catalog
    .filter((item) => item.category === targetCategory)
    .map((item) => ({
      item,
      ...evaluateBasicCompatibility(referenceItem, item),
    }))
    .filter((entry) => entry.status !== 'incompativel')
    .sort((a, b) => order[a.status] - order[b.status]);
}
