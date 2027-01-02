-- ============================================================
-- Fotovya — Biblioteca Técnica de Equipamentos (ETAPA 1)
-- Migration 100% aditiva e retrocompatível com public.equipment.
-- Execute no SQL Editor do Supabase (pode reexecutar sem duplicar).
-- ============================================================

-- 1. CATEGORIAS (A–P)
create table if not exists public.equipment_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  description text,
  db_enum text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. SUBCATEGORIAS HIERÁRQUICAS
create table if not exists public.equipment_subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.equipment_categories(id) on delete cascade,
  slug text not null,
  label text not null,
  created_at timestamptz not null default now(),
  unique (category_id, slug)
);

-- 3. FABRICANTES
create table if not exists public.equipment_manufacturers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text,
  country text,
  website_url text,
  description text,
  categories text[] not null default '{}',
  status text not null default 'ativo' check (status in ('ativo', 'inativo')),
  created_at timestamptz not null default now()
);

-- 4. VÍNCULO OPCIONAL EM public.equipment (sem quebrar registros atuais)
alter table public.equipment
  add column if not exists manufacturer_id uuid references public.equipment_manufacturers(id) on delete set null,
  add column if not exists category_id uuid references public.equipment_categories(id) on delete set null,
  add column if not exists subcategory_id uuid references public.equipment_subcategories(id) on delete set null,
  add column if not exists description text,
  add column if not exists review_status text not null default 'pendente'
    check (review_status in ('pendente', 'revisado', 'referencia'));

-- 5. DOCUMENTOS TÉCNICOS (Datasheet, Manual, Certificado, Desenho, Garantia)
create table if not exists public.equipment_documents (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  doc_type text not null check (doc_type in ('datasheet', 'manual_instalacao', 'manual_operacao', 'certificado', 'desenho_tecnico', 'garantia', 'outro')),
  file_name text not null,
  file_url text not null,
  version text,
  source text,
  validation_status text not null default 'pendente' check (validation_status in ('pendente', 'validado', 'rejeitado')),
  uploaded_at timestamptz not null default now()
);

create index if not exists idx_eq_docs_equipment on public.equipment_documents(equipment_id);

-- 6. IMAGENS ADICIONAIS
create table if not exists public.equipment_images (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  image_url text not null,
  alt_text text,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_eq_imgs_equipment on public.equipment_images(equipment_id);

-- 7. HISTÓRICO DE PREÇOS
create table if not exists public.equipment_price_history (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipment(id) on delete cascade,
  price numeric(12,2) not null check (price >= 0),
  currency char(3) not null default 'BRL',
  supplier text,
  source_url text,
  availability text not null default 'disponivel',
  notes text,
  quoted_at timestamptz not null default now()
);

create index if not exists idx_eq_prices_equipment on public.equipment_price_history(equipment_id, quoted_at desc);

-- 8. COMPATIBILIDADE ENTRE EQUIPAMENTOS
create table if not exists public.equipment_compatibilities (
  id uuid primary key default gen_random_uuid(),
  equipment_a_id uuid not null references public.equipment(id) on delete cascade,
  equipment_b_id uuid not null references public.equipment(id) on delete cascade,
  status text not null default 'aguardando_validacao'
    check (status in ('compativel', 'restricoes', 'incompativel', 'aguardando_validacao')),
  notes text,
  checked_criteria jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (equipment_a_id, equipment_b_id),
  check (equipment_a_id <> equipment_b_id)
);

-- 9. HISTÓRICO DE IMPORTAÇÕES (CSV/XLSX/PDF)
create table if not exists public.equipment_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  source_type text not null check (source_type in ('csv', 'xlsx', 'pdf', 'manual_batch')),
  file_name text,
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  error_rows integer not null default 0,
  report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 10. SEGURANÇA: ROW LEVEL SECURITY (RLS)
-- ============================================================
alter table public.equipment_categories enable row level security;
alter table public.equipment_subcategories enable row level security;
alter table public.equipment_manufacturers enable row level security;
alter table public.equipment_documents enable row level security;
alter table public.equipment_images enable row level security;
alter table public.equipment_price_history enable row level security;
alter table public.equipment_compatibilities enable row level security;
alter table public.equipment_imports enable row level security;

-- Leitura pública para catálogo técnico
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'equipment_categories',
    'equipment_subcategories',
    'equipment_manufacturers',
    'equipment_documents',
    'equipment_images',
    'equipment_price_history',
    'equipment_compatibilities'
  ] loop
    execute format('drop policy if exists "Leitura pública %1$s" on public.%1$s', tbl);
    execute format('create policy "Leitura pública %1$s" on public.%1$s for select using (true)', tbl);
    execute format('drop policy if exists "Admin gerencia %1$s" on public.%1$s', tbl);
    execute format('create policy "Admin gerencia %1$s" on public.%1$s for all using (public.is_admin()) with check (public.is_admin())', tbl);
  end loop;
end $$;

-- Log de importações: apenas admin
drop policy if exists "Admin gerencia equipment_imports" on public.equipment_imports;
create policy "Admin gerencia equipment_imports"
  on public.equipment_imports for all
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- 11. SEED DE CATEGORIAS (A–P)
-- ============================================================
insert into public.equipment_categories (slug, label, description, db_enum, sort_order) values
  ('modulos', 'Módulos fotovoltaicos', 'Monocristalino, PERC, TOPCon, HJT, bifacial, flexível, portátil e BIPV', 'painel', 1),
  ('inversores', 'Inversores', 'On-grid, off-grid, híbrido, microinversor, string, central e bombeamento', 'inversor_on_grid', 2),
  ('baterias', 'Baterias e armazenamento', 'LiFePO4, lítio NMC, AGM, GEL, chumbo-ácido, OPzS/OPzV e BESS', 'bateria', 3),
  ('estacoes-portateis', 'Estações portáteis de energia', 'Bluetti, EcoFlow, Anker SOLIX, Jackery, ALLPOWERS, Pecron e Zendure', 'estacao_portatil', 4),
  ('controladores', 'Controladores', 'MPPT, PWM, lítio, bombeamento e híbridos', 'controlador', 5),
  ('protecao', 'Proteção elétrica', 'Disjuntores CC/CA, fusíveis gPV/NH, DPS, String Box, DR e seccionadoras', 'protecao', 6),
  ('cabos-conectores', 'Cabos e conectores', 'Cabos solares, CA, CC, bateria, MC4, terminais, eletrodutos e canaletas', 'cabo', 7),
  ('estruturas', 'Estruturas', 'Telhados, laje, solo, carport, tracker, trilhos e fixadores', 'estrutura', 8),
  ('monitoramento', 'Monitoramento e automação', 'Dataloggers, smart meters, TCs, sensores, CLPs, EMS e SCADA', 'monitoramento', 9),
  ('transformadores-distribuicao', 'Transformadores e distribuição', 'Transformadores, QGBT, quadros de distribuição, barramentos e cubículos', 'distribuicao', 10),
  ('aterramento-spda', 'Aterramento e SPDA', 'Hastes, cobre nu, conectores, BEP, caixas de inspeção e captadores', 'aterramento', 11),
  ('bombeamento', 'Bombeamento solar', 'Bombas submersíveis, superfície, centrífugas, controladores e sensores', 'bombeamento', 12),
  ('mobilidade-ev', 'Mobilidade elétrica', 'Wallbox, carregadores monofásicos/trifásicos, portáteis e conectores EV', 'mobilidade_ev', 13),
  ('fontes-complementares', 'Fontes complementares', 'Geradores, aerogeradores, microturbinas e sistemas ATS', 'gerador', 14),
  ('ferramentas-epi', 'Ferramentas e segurança', 'Multímetros, alicates MC4, megômetros, terrômetros e EPIs', 'ferramenta_epi', 15),
  ('usinas', 'Usinas solares', 'Inversores centrais, trackers, subestações, BESS industrial e SCADA', 'usina', 16)
on conflict (slug) do nothing;

-- ============================================================
-- 12. SEED DE SUBCATEGORIAS PRINCIPAIS
-- ============================================================
with sub(cat_slug, slug, label) as (
  values
    ('modulos','monocristalino','Monocristalino'),
    ('modulos','perc','PERC'),
    ('modulos','topcon','TOPCon'),
    ('modulos','hjt','HJT'),
    ('modulos','bifacial','Bifacial'),
    ('modulos','half-cell','Half-cell'),
    ('modulos','flexivel','Flexível'),
    ('modulos','portatil','Portátil'),
    ('modulos','bipv','BIPV / Telha solar'),
    ('inversores','on-grid','On-grid'),
    ('inversores','off-grid','Off-grid'),
    ('inversores','hibrido','Híbrido'),
    ('inversores','microinversor','Microinversor'),
    ('inversores','string','Inversor string'),
    ('inversores','central','Inversor central'),
    ('inversores','carregador','Inversor carregador'),
    ('inversores','bombeamento','Inversor de bombeamento'),
    ('baterias','lifepo4','LiFePO4'),
    ('baterias','nmc','Lítio NMC'),
    ('baterias','agm','AGM'),
    ('baterias','gel','GEL'),
    ('baterias','chumbo-acido','Chumbo-ácido'),
    ('baterias','opzs-opzv','OPzS / OPzV'),
    ('baterias','bess','BESS industrial'),
    ('estacoes-portateis','bluetti','Bluetti'),
    ('estacoes-portateis','ecoflow','EcoFlow'),
    ('estacoes-portateis','anker-solix','Anker SOLIX'),
    ('estacoes-portateis','jackery','Jackery'),
    ('estacoes-portateis','allpowers','ALLPOWERS'),
    ('estacoes-portateis','pecron','Pecron'),
    ('estacoes-portateis','zendure','Zendure'),
    ('controladores','mppt','MPPT'),
    ('controladores','pwm','PWM'),
    ('protecao','disjuntor-cc','Disjuntor CC'),
    ('protecao','disjuntor-ca','Disjuntor CA'),
    ('protecao','dps-cc','DPS CC'),
    ('protecao','dps-ca','DPS CA'),
    ('protecao','string-box-cc','String Box CC'),
    ('protecao','string-box-ca','String Box CA'),
    ('protecao','fusivel-gpv','Fusível gPV'),
    ('cabos-conectores','cabo-solar','Cabo solar CC'),
    ('cabos-conectores','mc4','Conector MC4'),
    ('cabos-conectores','aterramento','Cabo de aterramento'),
    ('estruturas','ceramico','Telhado cerâmico'),
    ('estruturas','metalico','Telhado metálico'),
    ('estruturas','fibrocimento','Fibrocimento'),
    ('estruturas','laje','Laje'),
    ('estruturas','solo','Solo'),
    ('estruturas','carport','Carport'),
    ('estruturas','tracker','Tracker'),
    ('monitoramento','datalogger','Datalogger'),
    ('monitoramento','smart-meter','Smart Meter'),
    ('bombeamento','submersivel','Bomba submersível'),
    ('bombeamento','superficie','Bomba de superfície'),
    ('mobilidade-ev','wallbox','Wallbox')
)
insert into public.equipment_subcategories (category_id, slug, label)
select c.id, s.slug, s.label
from sub s
join public.equipment_categories c on c.slug = s.cat_slug
on conflict (category_id, slug) do nothing;

-- ============================================================
-- 13. SEED DE FABRICANTES DE REFERÊNCIA (SEM DUPLICADOS)
-- ============================================================
insert into public.equipment_manufacturers (name, website_url) values
  ('Growatt', 'https://www.growatt.com'),
  ('Deye', 'https://www.deyeinverter.com'),
  ('Solis', 'https://www.solisinverters.com'),
  ('GoodWe', 'https://www.goodwe.com'),
  ('Sungrow', 'https://www.sungrowpower.com'),
  ('Huawei', 'https://solar.huawei.com'),
  ('Fronius', 'https://www.fronius.com'),
  ('SMA', 'https://www.sma.de'),
  ('Victron Energy', 'https://www.victronenergy.com'),
  ('WEG', 'https://www.weg.net'),
  ('Hoymiles', 'https://www.hoymiles.com'),
  ('SAJ', 'https://www.saj-electric.com'),
  ('BLUETTI', 'https://br.bluettipower.com'),
  ('EcoFlow', 'https://br.ecoflow.com'),
  ('Anker SOLIX', 'https://www.anker.com'),
  ('Jackery', 'https://www.jackery.com'),
  ('ALLPOWERS', 'https://iallpowers.com'),
  ('Pecron', 'https://www.pecron.com'),
  ('Zendure', 'https://zendure.com'),
  ('Jinko Solar', 'https://www.jinkosolar.com'),
  ('LONGi', 'https://www.longi.com'),
  ('Trina Solar', 'https://www.trinasolar.com'),
  ('Canadian Solar', 'https://www.csisolar.com'),
  ('JA Solar', 'https://www.jasolar.com'),
  ('Risen', 'https://en.risenenergy.com'),
  ('BYD', 'https://www.byd.com'),
  ('Dyness', 'https://www.dyness.com'),
  ('Pylontech', 'https://en.pylontech.com.cn'),
  ('Moura', 'https://www.moura.com.br'),
  ('Schneider Electric', 'https://www.se.com'),
  ('ABB', 'https://global.abb'),
  ('Siemens', 'https://www.siemens.com'),
  ('Clamper', 'https://www.clamper.com.br'),
  ('Epever', 'https://www.epever.com')
on conflict (name) do nothing;
