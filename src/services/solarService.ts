import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  BRAZIL_STATES_HSP,
  MOCK_EQUIPMENT_CATALOG,
  type CatalogEquipment,
  type EquipmentCategory,
} from '../data/mockCatalog';
import { MOCK_REGULATIONS, type RegulationItem } from '../data/regulations';
import type { SystemType } from '../utils/solarCalculator';

export interface SaveProjectPayload {
  title: string;
  system_type: SystemType | 'hibrido';
  state: string;
  city?: string;
  hsp_used: number;
  phase?: string;
  voltage?: number;
  roof_type?: string;
  monthly_kwh?: number;
  daily_wh?: number;
  autonomy_days?: number;
  battery_voltage?: number;
  battery_type?: string;
  recommended_kwp?: number;
  estimated_cost?: number;
  client_notes?: string;
  loads?: Array<{
    appliance_name: string;
    qty: number;
    watts: number;
    hours_per_day: number;
    surge_factor?: number;
    simultaneous?: boolean;
  }>;
  items?: Array<{
    equipment_id?: string | null;
    item_label: string;
    qty: number;
    unit_price: number;
    notes?: string;
  }>;
}

export async function getIrradiationData(state?: string) {
  if (!isSupabaseConfigured || !supabase) {
    return state
      ? BRAZIL_STATES_HSP.filter((s) => s.state === state.toUpperCase())
      : BRAZIL_STATES_HSP;
  }

  let query = supabase
    .from('irradiation_data')
    .select('id, state, city, hsp_avg')
    .order('state', { ascending: true });

  if (state) {
    query = query.eq('state', state.toUpperCase());
  }

  const { data, error } = await query;
  if (error) throw new Error(`Erro ao buscar irradiação: ${error.message}`);
  return data ?? [];
}

function formatEquipmentSummary(
  category: EquipmentCategory,
  specs: Record<string, string | number | boolean>,
  fallback: string
): string {
  const parts: string[] = [];

  if (category === 'painel') {
    if (specs.power_w) parts.push(`${specs.power_w}W`);
    if (specs.voc) parts.push(`Voc ${specs.voc}V`);
    if (specs.isc) parts.push(`Isc ${specs.isc}A`);
    if (specs.efficiency) parts.push(`Ef. ${specs.efficiency}%`);
  } else if (category === 'inversor_on_grid') {
    if (specs.power_kw) parts.push(`${specs.power_kw} kW`);
    if (specs.phase) parts.push(String(specs.phase));
    if (specs.voltage) parts.push(`${specs.voltage}V`);
    if (specs.mppt_count) parts.push(`${specs.mppt_count} MPPT`);
  } else if (category === 'inversor_off_grid') {
    if (specs.continuous_w) parts.push(`${specs.continuous_w}W cont.`);
    if (specs.peak_w) parts.push(`${specs.peak_w}W pico`);
    if (specs.battery_v) parts.push(`${specs.battery_v}V`);
    if (specs.output_v) parts.push(`Saída ${specs.output_v}V`);
  } else if (category === 'bateria') {
    if (specs.voltage) parts.push(`${specs.voltage}V`);
    if (specs.ah) parts.push(`${specs.ah}Ah`);
    if (specs.kwh) parts.push(`${specs.kwh} kWh`);
    if (specs.type) {
      parts.push(specs.type === 'litio_lifepo4' ? 'LiFePO4' : 'Estacionária');
    }
  } else if (category === 'controlador') {
    if (specs.max_amps) parts.push(`${specs.max_amps}A MPPT`);
    if (specs.max_pv_v) parts.push(`Máx ${specs.max_pv_v}V PV`);
    if (specs.battery_v) parts.push(`${specs.battery_v}V`);
  } else if (category === 'protecao') {
    if (specs.dps) parts.push('DPS');
    if (specs.breaker) parts.push('Disjuntor/Seccionadora');
    if (specs.max_v) parts.push(`Máx ${specs.max_v}V`);
  } else if (category === 'cabo') {
    if (specs.gauge_mm2 || specs.section_mm2) {
      parts.push(`${specs.gauge_mm2 ?? specs.section_mm2}mm²`);
    }
    if (specs.voltage_v || specs.max_v) {
      parts.push(`${specs.voltage_v ?? specs.max_v}V`);
    }
    if (specs.uv_resistant) parts.push('Proteção UV');
  } else if (category === 'estrutura') {
    if (specs.panels_per_kit) parts.push(`p/ ${specs.panels_per_kit} placas`);
    if (specs.material) parts.push(String(specs.material));
    if (specs.roof_type) parts.push(String(specs.roof_type));
  }

  return parts.length > 0 ? parts.join(' • ') : fallback;
}

export async function getEquipmentCatalog(
  category?: EquipmentCategory
): Promise<CatalogEquipment[]> {
  if (!isSupabaseConfigured || !supabase) {
    return category
      ? MOCK_EQUIPMENT_CATALOG.filter((item) => item.category === category)
      : MOCK_EQUIPMENT_CATALOG;
  }

  let query = supabase
    .from('equipment')
    .select('id, category, brand, model, specs, price_avg, image_url, buy_url')
    .eq('active', true)
    .order('price_avg', { ascending: true });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Erro ao buscar equipamentos: ${error.message}`);

  return (data ?? []).map((row) => {
    const cat = row.category as EquipmentCategory;
    const specs = (row.specs ?? {}) as Record<string, string | number | boolean>;
    return {
      id: row.id as string,
      category: cat,
      brand: row.brand as string,
      model: row.model as string,
      specs,
      priceAvg: Number(row.price_avg ?? 0),
      imageUrl: row.image_url as string | null,
      buyUrl: row.buy_url as string | null,
      summary: formatEquipmentSummary(cat, specs, `${row.brand} ${row.model}`),
    };
  });
}

export async function getRegulationsBySystem(
  systemType: SystemType
): Promise<RegulationItem[]> {
  if (!isSupabaseConfigured || !supabase) {
    return MOCK_REGULATIONS.filter((r) => r.systemType === systemType);
  }

  const { data, error } = await supabase
    .from('regulations')
    .select('id, system_type, title, summary, source_url')
    .eq('system_type', systemType);

  if (error) throw new Error(`Erro ao buscar legislação: ${error.message}`);

  return (data ?? []).map((row) => ({
    id: Number(row.id),
    systemType: row.system_type as SystemType,
    title: row.title as string,
    summary: row.summary as string,
    sourceUrl: row.source_url as string | null,
    tag: row.system_type === 'on_grid' ? 'On-Grid' : 'Off-Grid',
  }));
}

export async function saveSolarProject(payload: SaveProjectPayload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para salvar na nuvem.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Usuário precisa estar autenticado para salvar o projeto.');
  }

  const { loads, items, ...projectData } = payload;

  const { data: project, error: projectError } = await supabase
    .from('projects')
    .insert({
      ...projectData,
      user_id: user.id,
      status: 'calculado',
    })
    .select()
    .single();

  if (projectError || !project) {
    throw new Error(`Erro ao salvar projeto: ${projectError?.message}`);
  }

  if (loads && loads.length > 0) {
    const loadsToInsert = loads.map((load) => ({
      ...load,
      project_id: project.id,
      surge_factor: load.surge_factor ?? 1.0,
      simultaneous: load.simultaneous ?? true,
    }));

    const { error: loadsError } = await supabase
      .from('project_loads')
      .insert(loadsToInsert);

    if (loadsError) {
      throw new Error(`Projeto salvo, mas erro ao salvar cargas: ${loadsError.message}`);
    }
  }

  if (items && items.length > 0) {
    const itemsToInsert = items.map((item) => ({
      ...item,
      project_id: project.id,
    }));

    const { error: itemsError } = await supabase
      .from('project_items')
      .insert(itemsToInsert);

    if (itemsError) {
      throw new Error(`Projeto salvo, mas erro ao salvar itens: ${itemsError.message}`);
    }
  }

  return project;
}

export async function listUserProjects() {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('projects')
    .select(
      `
      *,
      project_loads (*),
      project_items (*)
    `
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Erro ao listar projetos: ${error.message}`);
  return data ?? [];
}

export async function deleteSolarProject(projectId: string) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não configurado.');
  }

  const { error } = await supabase.from('projects').delete().eq('id', projectId);
  if (error) throw new Error(`Erro ao excluir projeto: ${error.message}`);
}

export interface QuoteLeadPayload {
  name: string;
  phone: string;
  email?: string;
  city?: string;
  state: string;
  system_type: SystemType | 'hibrido';
  recommended_kwp?: number;
  daily_wh?: number;
  estimated_cost?: number;
  notes?: string;
}

export async function submitQuoteLead(payload: QuoteLeadPayload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não configurado. Verifique o arquivo .env.');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from('leads').insert({
    ...payload,
    user_id: user?.id ?? null,
    status: 'novo',
  });

  if (error) {
    throw new Error(`Erro ao enviar solicitação: ${error.message}`);
  }
}
