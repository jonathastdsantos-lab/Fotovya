-- ============================================================
-- Fotovya — Log de Notificações Administrativas
-- Acesso restrito EXCLUSIVAMENTE ao usuário admin.
-- ============================================================
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (
    event_type in ('cadastro', 'alteracao', 'pagamento', 'inadimplencia', 'lead')
  ),
  title text not null,
  details jsonb not null default '{}'::jsonb,
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_notifications_created
  on public.admin_notifications (created_at desc);

alter table public.admin_notifications enable row level security;

drop policy if exists "Admin gerencia notificações" on public.admin_notifications;
create policy "Admin gerencia notificações"
  on public.admin_notifications for all
  using (public.is_admin())
  with check (public.is_admin());
