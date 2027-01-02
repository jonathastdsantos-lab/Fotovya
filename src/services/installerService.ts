import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { SystemType } from '../utils/solarCalculator';

export type MarketplaceSystemType = SystemType | 'hibrido';
export type InstallerKind = 'autonomo' | 'empresa';
export type InstallerStatus = 'pendente' | 'aprovado' | 'rejeitado' | 'inativo';

export interface InstallerRow {
  id: string;
  user_id?: string | null;
  kind: InstallerKind;
  business_name: string;
  contact_name: string;
  email?: string;
  whatsapp: string;
  state: string;
  city: string;
  service_areas: string[];
  specialties: MarketplaceSystemType[];
  registration_number: string | null;
  bio: string | null;
  website_url: string | null;
  verified: boolean;
  status: InstallerStatus;
  created_at: string;
}

export interface RegisterInstallerPayload {
  kind: InstallerKind;
  business_name: string;
  contact_name: string;
  document?: string;
  email: string;
  whatsapp: string;
  state: string;
  city: string;
  service_areas: string[];
  specialties: MarketplaceSystemType[];
  registration_number?: string;
  bio?: string;
  website_url?: string;
}

export async function registerInstaller(payload: RegisterInstallerPayload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não configurado.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Faça login para cadastrar seu perfil de instalador ou empresa.');
  }

  const { data, error } = await supabase
    .from('installers')
    .insert({
      ...payload,
      user_id: user.id,
      state: payload.state.toUpperCase(),
      status: 'pendente',
    })
    .select()
    .single();

  if (error) throw new Error(`Erro ao enviar cadastro: ${error.message}`);
  return data as InstallerRow;
}

export async function findRecommendedInstallers(params: {
  state: string;
  systemType: MarketplaceSystemType;
}): Promise<InstallerRow[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('installers_public')
    .select(
      'id, kind, business_name, contact_name, whatsapp, state, city, service_areas, specialties, registration_number, bio, website_url, verified, status, created_at'
    )
    .eq('state', params.state.toUpperCase())
    .contains('specialties', [params.systemType])
    .order('verified', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) throw new Error(`Erro ao buscar instaladores: ${error.message}`);
  return (data ?? []) as InstallerRow[];
}

export async function sendQuoteRequest(payload: {
  project_id?: string | null;
  installer_id: string;
  client_name: string;
  client_whatsapp: string;
  notes?: string;
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não configurado.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Faça login para solicitar orçamento.');
  }

  const { data, error } = await supabase
    .from('quote_requests')
    .insert({
      ...payload,
      client_id: user.id,
    })
    .select()
    .single();

  if (error) throw new Error(`Erro ao enviar solicitação: ${error.message}`);
  return data;
}
