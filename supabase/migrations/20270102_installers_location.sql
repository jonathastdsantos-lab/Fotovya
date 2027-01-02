-- ============================================================
-- ADICIONA LOCALIZAÇÃO E RAIO DE ATENDIMENTO NOS INSTALADORES
-- Mantém blindagem de privacidade (installers_public não expõe
-- document, email, user_id nem cep exato).
-- ============================================================
alter table public.installers
  add column if not exists cep text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists service_radius_km integer not null default 50,
  add column if not exists serves_nationwide boolean not null default false;

create index if not exists idx_installers_city_state
  on public.installers (state, city, status);

-- Atualiza view pública para incluir raio de atendimento, nacional e coords
-- (mantém document, email, user_id e cep fora da view pública)
create or replace view public.installers_public as
select
  id,
  kind,
  business_name,
  contact_name,
  whatsapp,
  state,
  city,
  service_areas,
  specialties,
  registration_number,
  bio,
  website_url,
  verified,
  status,
  service_radius_km,
  serves_nationwide,
  latitude,
  longitude,
  created_at
from public.installers
where status = 'aprovado';

grant select on public.installers_public to anon, authenticated;
