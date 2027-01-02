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

  return {
    status: 'aguardando_validacao',
    reason: 'Valide limites elétricos, faixa MPPT e instruções do datasheet oficial.',
  };
}
