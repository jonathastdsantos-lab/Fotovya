-- ============================================================
-- SolarPlan — Schema PostgreSQL para Supabase
-- Execute este script no SQL Editor do seu projeto Supabase
-- ============================================================

-- 1. TIPOS ENUMERADOS (ENUMS)
create type public.user_role as enum ('cliente', 'admin');
create type public.user_plan as enum ('gratuito', 'pro', 'empresa');
create type public.system_type as enum ('on_grid', 'off_grid', 'hibrido');
create type public.equipment_category as enum (
  'painel',
  'inversor_on_grid',
  'inversor_off_grid',
  'bateria',
  'controlador',
  'protecao',
  'cabo',
  'estrutura'
);
create type public.project_status as enum ('rascunho', 'calculado', 'aprovado', 'concluido');

-- 2. TABELA DE PERFIS (Integrada ao auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text not null unique,
  role public.user_role not null default 'cliente',
  plan public.user_plan not null default 'gratuito',
  ai_analyses_used integer not null default 0,
  ai_analyses_limit integer not null default 3,
  plan_expires_at timestamptz,
  signup_source text,
  signup_ref text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, new.raw_user_meta_data->>'name', new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3. TABELA DE IRRADIAÇÃO SOLAR (HSP por estado/cidade)
create table public.irradiation_data (
  id bigserial primary key,
  state char(2) not null,
  city text,
  ibge_code text,
  hsp_avg numeric(4,2) not null,
  created_at timestamptz not null default now()
);

create index idx_irradiation_state on public.irradiation_data(state);

-- 4. TABELA DE EQUIPAMENTOS (Catálogo flexível com JSONB)
create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  category public.equipment_category not null,
  brand text not null,
  model text not null,
  specs jsonb not null default '{}'::jsonb,
  price_avg numeric(12,2) not null default 0,
  image_url text,
  buy_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index idx_equipment_category on public.equipment(category);

-- 5. TABELA DE PROJETOS
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Novo Projeto Solar',
  system_type public.system_type not null,
  state char(2) not null,
  city text,
  hsp_used numeric(4,2) not null,
  phase text,
  voltage integer,
  roof_type text,
  monthly_kwh numeric(10,2),
  daily_wh numeric(10,2),
  autonomy_days integer,
  battery_voltage integer,
  battery_type text,
  recommended_kwp numeric(8,2),
  estimated_cost numeric(12,2),
  client_notes text,
  status public.project_status not null default 'calculado',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_projects_user_id on public.projects(user_id);

-- 6. TABELA DE CARGAS DO PROJETO (Essencial para Off-Grid)
create table public.project_loads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  appliance_name text not null,
  qty integer not null default 1 check (qty > 0),
  watts numeric(8,2) not null check (watts > 0),
  hours_per_day numeric(5,2) not null check (hours_per_day >= 0),
  surge_factor numeric(4,2) not null default 1.0,
  simultaneous boolean not null default true
);

create index idx_project_loads_project_id on public.project_loads(project_id);

-- 7. TABELA DE ITENS DO PROJETO (Lista de compras / BOM)
create table public.project_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  equipment_id uuid references public.equipment(id) on delete set null,
  item_label text not null,
  qty integer not null default 1 check (qty > 0),
  unit_price numeric(12,2) not null default 0,
  notes text
);

create index idx_project_items_project_id on public.project_items(project_id);

-- 8. TABELA DE LEGISLAÇÃO E NORMAS TÉCNICAS
create table public.regulations (
  id bigserial primary key,
  system_type public.system_type not null,
  title text not null,
  summary text not null,
  source_url text,
  updated_at timestamptz not null default now()
);

-- 9. ROW LEVEL SECURITY (RLS)
alter table public.profiles enable row level security;
alter table public.irradiation_data enable row level security;
alter table public.equipment enable row level security;
alter table public.projects enable row level security;
alter table public.project_loads enable row level security;
alter table public.project_items enable row level security;
alter table public.regulations enable row level security;

create policy "Irradiação pública para leitura"
  on public.irradiation_data for select using (true);

create policy "Equipamentos ativos públicos para leitura"
  on public.equipment for select using (active = true);

create policy "Legislação pública para leitura"
  on public.regulations for select using (true);

create policy "Usuário vê próprio perfil"
  on public.profiles for select using ((select auth.uid()) = id);

create policy "Usuário atualiza próprio perfil"
  on public.profiles for update using ((select auth.uid()) = id);

create policy "Admin gerencia todos os perfis"
  on public.profiles
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Impede auto-promoção para admin ou alteração indevida de plano por não-admins
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('role', true) = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.plan is distinct from old.plan
     or new.ai_analyses_used is distinct from old.ai_analyses_used
     or new.ai_analyses_limit is distinct from old.ai_analyses_limit
     or new.plan_expires_at is distinct from old.plan_expires_at then
    raise exception 'Acesso negado: apenas administradores podem alterar papel ou plano.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive on public.profiles;
create trigger trg_protect_profile_sensitive
  before update on public.profiles
  for each row execute procedure public.protect_profile_sensitive_columns();

create policy "Usuário gerencia próprios projetos"
  on public.projects for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário gerencia cargas dos próprios projetos"
  on public.project_loads for all
  using (exists (
    select 1 from public.projects p
    where p.id = project_loads.project_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.projects p
    where p.id = project_loads.project_id and p.user_id = (select auth.uid())
  ));

create policy "Usuário gerencia itens dos próprios projetos"
  on public.project_items for all
  using (exists (
    select 1 from public.projects p
    where p.id = project_items.project_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.projects p
    where p.id = project_items.project_id and p.user_id = (select auth.uid())
  ));

-- Admin: gerenciamento completo do catálogo de equipamentos
create policy "Admin gerencia todos os equipamentos"
  on public.equipment
  for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

-- 9B. TABELA DE LEADS / SOLICITAÇÕES DE ORÇAMENTO
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null,
  phone text not null,
  email text,
  city text,
  state char(2),
  system_type public.system_type not null,
  recommended_kwp numeric(8,2),
  daily_wh numeric(10,2),
  estimated_cost numeric(12,2),
  notes text,
  status text not null default 'novo',
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;

create policy "Qualquer pessoa pode enviar solicitação de orçamento"
  on public.leads
  for insert
  with check (true);

create policy "Admin gerencia todos os leads"
  on public.leads
  for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = (select auth.uid()) and profiles.role = 'admin'
    )
  );

-- ============================================================
-- 9C. MARKETPLACE: INSTALADORES, EMPRESAS E ORÇAMENTOS
-- ============================================================
create type public.installer_kind as enum ('autonomo', 'empresa');
create type public.installer_status as enum ('pendente', 'aprovado', 'rejeitado', 'inativo');
create type public.quote_status as enum ('nova', 'em_contato', 'orcamento_enviado', 'fechado', 'recusado');

create table if not exists public.installers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  kind public.installer_kind not null default 'autonomo',
  business_name text not null,
  contact_name text not null,
  document text,
  email text not null,
  whatsapp text not null,
  state char(2) not null,
  city text not null,
  service_areas text[] not null default '{}',
  specialties public.system_type[] not null default '{on_grid,off_grid}',
  registration_number text,
  bio text,
  website_url text,
  verified boolean not null default false,
  status public.installer_status not null default 'pendente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_installers_state_status on public.installers(state, status);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid not null references public.profiles(id) on delete cascade,
  installer_id uuid not null references public.installers(id) on delete cascade,
  client_name text not null,
  client_whatsapp text not null,
  notes text,
  status public.quote_status not null default 'nova',
  created_at timestamptz not null default now()
);

create index if not exists idx_quotes_installer on public.quote_requests(installer_id);
create index if not exists idx_quotes_client on public.quote_requests(client_id);

alter table public.installers enable row level security;
alter table public.quote_requests enable row level security;

-- Leitura direta de installers restrita ao próprio dono e admin (protege CPF/CNPJ e e-mail)
create policy "Dono e admin veem cadastro completo de instalador"
  on public.installers for select
  using ((select auth.uid()) = user_id or public.is_admin());

-- View pública segura (sem CPF/CNPJ, sem e-mail pessoal, sem user_id)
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
  created_at
from public.installers
where status = 'aprovado';

grant select on public.installers_public to anon, authenticated;

create policy "Usuário autenticado pode se cadastrar como instalador"
  on public.installers for insert
  with check ((select auth.uid()) = user_id and status = 'pendente' and verified = false);

create policy "Instalador edita próprio cadastro"
  on public.installers for update
  using ((select auth.uid()) = user_id);

-- Impede auto-aprovação ou selo verificado falso por instaladores
create or replace function public.protect_installer_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('role', true) = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status
     or new.verified is distinct from old.verified
     or new.user_id is distinct from old.user_id then
    raise exception 'Acesso negado: apenas administradores podem aprovar ou verificar instaladores.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_installer_sensitive on public.installers;
create trigger trg_protect_installer_sensitive
  before update on public.installers
  for each row execute procedure public.protect_installer_sensitive_columns();

create policy "Admin gerencia todos os instaladores"
  on public.installers for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Cliente cria solicitação de orçamento"
  on public.quote_requests for insert
  with check ((select auth.uid()) = client_id);

create policy "Cliente e instalador veem seus orçamentos"
  on public.quote_requests for select
  using (
    (select auth.uid()) = client_id
    or public.is_admin()
    or exists (
      select 1 from public.installers i
      where i.id = quote_requests.installer_id and i.user_id = (select auth.uid())
    )
  );

create policy "Instalador e admin atualizam status de orçamento"
  on public.quote_requests for update
  using (
    public.is_admin()
    or exists (
      select 1 from public.installers i
      where i.id = quote_requests.installer_id and i.user_id = (select auth.uid())
    )
  );

-- ============================================================
-- 9D. FUNIL DE VISITANTES (ANALYTICS ANÔNIMO / LGPD-FRIENDLY)
-- ============================================================
create table if not exists public.site_events (
  id bigserial primary key,
  session_id text not null,
  visitor_id text not null,
  user_id uuid references public.profiles(id) on delete set null,
  event_name text not null,
  source text,
  ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_events_session on public.site_events(session_id);
create index if not exists idx_site_events_created on public.site_events(created_at);

alter table public.site_events enable row level security;

create policy "Qualquer visitante pode registrar evento"
  on public.site_events for insert
  with check (true);

create policy "Apenas admin consulta eventos"
  on public.site_events for select
  using (public.is_admin());

-- 10. DADOS INICIAIS (SEED)
insert into public.irradiation_data (state, city, hsp_avg) values
  ('RJ', 'Média Estadual', 4.70),
  ('SP', 'Média Estadual', 4.55),
  ('MG', 'Média Estadual', 5.15),
  ('BA', 'Média Estadual', 5.65),
  ('CE', 'Média Estadual', 5.75),
  ('PE', 'Média Estadual', 5.55),
  ('GO', 'Média Estadual', 5.25),
  ('DF', 'Brasília', 5.30),
  ('PR', 'Média Estadual', 4.35),
  ('RS', 'Média Estadual', 4.20);

insert into public.equipment (category, brand, model, specs, price_avg) values
  ('painel', 'Canadian Solar', 'HiKu6 550W Mono PERC', '{"power_w": 550, "voc": 49.8, "isc": 14.0}', 680.00),
  ('painel', 'Jinko Solar', 'Tiger Neo 580W N-Type', '{"power_w": 580, "voc": 51.2, "isc": 14.4}', 760.00),
  ('inversor_on_grid', 'Deye', 'SUN-3K-G04 (3kW)', '{"power_kw": 3.0, "phase": "monofasico", "voltage": 220}', 2450.00),
  ('inversor_on_grid', 'Growatt', 'MIN 5000TL-X (5kW)', '{"power_kw": 5.0, "phase": "monofasico", "voltage": 220}', 3900.00),
  ('inversor_off_grid', 'Epever', 'IPower Plus 3000W 48V', '{"continuous_w": 3000, "peak_w": 6000, "battery_v": 48, "output_v": 220}', 2600.00),
  ('controlador', 'Epever', 'Tracer 6415AN MPPT 60A', '{"max_amps": 60, "max_pv_v": 150, "battery_v": "12/24/36/48"}', 1350.00),
  ('bateria', 'Deye', 'SE-G5.1 Pro LiFePO4 48V 100Ah', '{"voltage": 48, "ah": 100, "kwh": 5.12, "type": "litio_lifepo4"}', 8900.00),
  ('bateria', 'Moura Solar', '12MS234 Estacionária 12V 220Ah', '{"voltage": 12, "ah": 220, "kwh": 2.64, "type": "chumbo_estacionaria"}', 1650.00),
  ('protecao', 'Clamper', 'String Box Solar 2 Entradas 1000V', '{"dps": true, "breaker": true, "max_v": 1000}', 590.00),
  ('cabo', 'Conduspar', 'Cabo Solar 6mm² (Rolo 50m Vermelho/Preto)', '{"gauge_mm2": 6, "voltage_v": 1800, "uv_resistant": true}', 480.00),
  ('estrutura', 'Romagnole', 'Kit Estrutura Alumínio (p/ 4 placas)', '{"panels_per_kit": 4, "material": "Alumínio anodizado"}', 720.00);

insert into public.regulations (system_type, title, summary, source_url) values
  ('on_grid', 'Lei 14.300 (Marco Legal da GD)', 'Define as regras de compensação de energia (créditos solares) e transição de cobrança do Fio B para sistemas conectados à rede.', 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm'),
  ('on_grid', 'Homologação na Concessionária', 'Sistemas on-grid exigem parecer de acesso, projeto assinado por responsável técnico (ART/TRT) e troca do medidor bidirecional.', null),
  ('off_grid', 'Normas de Segurança (NBR 16690)', 'Estabelece requisitos para instalações elétricas de arranjos fotovoltaicos, incluindo aterramento, seccionamento CC e proteção contra surtos (DPS).', null),
  ('off_grid', 'Dispensa de Homologação na Rede', 'Sistemas 100% isolados da concessionária não precisam de parecer de acesso nem troca de medidor, mas seguem boas práticas de segurança elétrica.', null);

-- ============================================================
-- 10. EXPANSÃO DA BIBLIOTECA TÉCNICA DE EQUIPAMENTOS (RETROCOMPATÍVEL)
-- ============================================================
alter type public.equipment_category add value if not exists 'inversor_hibrido';
alter type public.equipment_category add value if not exists 'microinversor';
alter type public.equipment_category add value if not exists 'estacao_portatil';
alter type public.equipment_category add value if not exists 'monitoramento';
alter type public.equipment_category add value if not exists 'distribuicao';
alter type public.equipment_category add value if not exists 'aterramento';
alter type public.equipment_category add value if not exists 'bombeamento';
alter type public.equipment_category add value if not exists 'mobilidade_ev';
alter type public.equipment_category add value if not exists 'gerador';
alter type public.equipment_category add value if not exists 'ferramenta_epi';
alter type public.equipment_category add value if not exists 'usina';

alter table public.equipment
  add column if not exists subcategory text,
  add column if not exists sku text,
  add column if not exists applications text[] not null default '{}',
  add column if not exists datasheet_url text,
  add column if not exists manual_url text,
  add column if not exists official_url text,
  add column if not exists availability text not null default 'disponivel',
  add column if not exists data_status text not null default 'referencia',
  add column if not exists is_generic boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();
