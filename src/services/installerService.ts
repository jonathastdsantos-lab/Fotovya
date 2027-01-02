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
  cep?: string;
  latitude?: number | null;
  longitude?: number | null;
  service_radius_km?: number;
  serves_nationwide?: boolean;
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
  cep?: string;
  latitude?: number | null;
  longitude?: number | null;
  service_radius_km?: number;
  serves_nationwide?: boolean;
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

export interface InstallerWithDistance extends InstallerRow {
  distanceKm: number | null;
  proximityLabel: string;
  proximityRank: number; // 1 = Mesma cidade, 2 = Região/Vizinho, 3 = Mesmo estado, 4 = Nacional
}

/**
 * Calcula distância em km entre duas coordenadas (Fórmula de Haversine)
 */
function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Geocodifica rapidamente uma cidade/UF no Brasil via Nominatim (OpenStreetMap)
 */
export async function geocodeCityState(
  city: string,
  state: string
): Promise<{ lat: number; lon: number } | null> {
  try {
    const query = encodeURIComponent(`${city}, ${state}, Brasil`);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${query}`,
      { headers: { 'Accept-Language': 'pt-BR' } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    if (!data?.[0]?.lat || !data[0].lon) return null;
    return {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
    };
  } catch {
    return null;
  }
}

/**
 * Busca e ordena instaladores/empresas do mais perto para o mais longe
 * usando a view pública `installers_public` (preserva blindagem de dados privados).
 */
export async function searchInstallersByProximity(params: {
  clientCity?: string;
  clientState: string;
  systemType: MarketplaceSystemType;
  maxDistanceFilter?: '30' | '100' | 'state' | 'all';
}): Promise<InstallerWithDistance[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  const {
    clientCity = '',
    clientState,
    systemType,
    maxDistanceFilter = 'state',
  } = params;

  const normClientState = clientState.toUpperCase();

  let query = supabase
    .from('installers_public')
    .select(
      'id, kind, business_name, contact_name, whatsapp, state, city, service_areas, specialties, registration_number, bio, website_url, verified, status, service_radius_km, serves_nationwide, latitude, longitude, created_at'
    )
    .contains('specialties', [systemType]);

  if (maxDistanceFilter !== 'all') {
    query = query.or(`state.eq.${normClientState},serves_nationwide.eq.true`);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Erro ao buscar instaladores: ${error.message}`);

  const rawList = (data ?? []) as Array<
    InstallerRow & {
      service_radius_km?: number;
      serves_nationwide?: boolean;
      latitude?: number | null;
      longitude?: number | null;
    }
  >;
  const normClientCity = normalizeText(clientCity);

  const clientCoords =
    normClientCity.length >= 2
      ? await geocodeCityState(clientCity, normClientState)
      : null;

  const enriched: InstallerWithDistance[] = rawList.map((inst) => {
    const instCityNorm = normalizeText(inst.city || '');
    const areasNorm = (inst.service_areas || []).map((a) => normalizeText(a));

    let distanceKm: number | null = null;
    if (
      clientCoords &&
      typeof inst.latitude === 'number' &&
      typeof inst.longitude === 'number'
    ) {
      distanceKm = haversineKm(
        clientCoords.lat,
        clientCoords.lon,
        inst.latitude,
        inst.longitude
      );
    }

    const isSameCity =
      normClientCity.length > 0 && instCityNorm === normClientCity;
    const isInServiceAreas =
      normClientCity.length > 0 &&
      areasNorm.some(
        (area) =>
          area.includes(normClientCity) || normClientCity.includes(area)
      );
    const isSameState = (inst.state || '').toUpperCase() === normClientState;

    let proximityRank = 4;
    let proximityLabel = `${inst.city} - ${inst.state}`;

    if (isSameCity || (distanceKm !== null && distanceKm <= 15)) {
      proximityRank = 1;
      proximityLabel =
        distanceKm !== null
          ? `Na sua cidade (~${distanceKm} km)`
          : `Na sua cidade (${inst.city})`;
    } else if (isInServiceAreas || (distanceKm !== null && distanceKm <= 80)) {
      proximityRank = 2;
      proximityLabel =
        distanceKm !== null
          ? `Região próxima (~${distanceKm} km)`
          : `Atende sua região (${inst.city})`;
    } else if (isSameState) {
      proximityRank = 3;
      proximityLabel =
        distanceKm !== null
          ? `${inst.city} - ${inst.state} (~${distanceKm} km)`
          : `Mesmo estado (${inst.city} - ${inst.state})`;
    } else {
      proximityRank = 4;
      proximityLabel = inst.serves_nationwide
        ? `Atende todo o Brasil (Base: ${inst.city}/${inst.state})`
        : `${inst.city} - ${inst.state}`;
    }

    return {
      ...inst,
      distanceKm,
      proximityRank,
      proximityLabel,
    };
  });

  const filteredByRange = enriched.filter((item) => {
    if (maxDistanceFilter === '30') {
      if (item.distanceKm !== null) return item.distanceKm <= 30;
      return item.proximityRank <= 2;
    }
    if (maxDistanceFilter === '100') {
      if (item.distanceKm !== null) return item.distanceKm <= 100;
      return item.proximityRank <= 2;
    }
    return true;
  });

  return filteredByRange.sort((a, b) => {
    if (a.proximityRank !== b.proximityRank) {
      return a.proximityRank - b.proximityRank;
    }
    if (
      a.distanceKm !== null &&
      b.distanceKm !== null &&
      a.distanceKm !== b.distanceKm
    ) {
      return a.distanceKm - b.distanceKm;
    }
    if (a.verified !== b.verified) {
      return a.verified ? -1 : 1;
    }
    return 0;
  });
}
