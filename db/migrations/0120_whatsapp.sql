-- 0120: WhatsApp en la preapertura (DR86): teléfono con permiso, registro de mensajes y mail único a registros anteriores.
-- Solo service role: RLS sin policies y sin permisos para anon ni authenticated (por eso no hay grants por columna).

begin;

create table if not exists public.whatsapp_contacts (
  user_id uuid primary key references public.users (id) on delete cascade,
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  consent_text text not null,
  consent_version text not null,
  consented_at timestamptz not null default now(),
  opted_out_at timestamptz,
  opted_out_via text check (opted_out_via is null or opted_out_via in ('whatsapp', 'web')),
  guardian_user_id uuid references public.users (id) on delete set null,
  guardian_authorized_at timestamptz,
  guardian_text text,
  guardian_version text,
  wa_id text,
  wa_user_id text,
  updated_at timestamptz not null default now()
);
create index if not exists whatsapp_contacts_phone_idx on public.whatsapp_contacts (phone_e164);
create index if not exists whatsapp_contacts_wa_id_idx on public.whatsapp_contacts (wa_id);

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  wamid text not null unique,
  user_id uuid references public.users (id) on delete cascade,
  kind text,
  template text,
  status text not null default 'accepted' check (status in ('accepted', 'sent', 'delivered', 'read', 'failed')),
  error_code integer,
  created_at timestamptz not null default now(),
  status_at timestamptz not null default now()
);
create index if not exists whatsapp_messages_user_idx on public.whatsapp_messages (user_id, kind);

create table if not exists public.whatsapp_invite_mails (
  user_id uuid primary key references public.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);

alter table public.whatsapp_contacts enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.whatsapp_invite_mails enable row level security;
revoke all on table public.whatsapp_contacts from public, anon, authenticated;
revoke all on table public.whatsapp_messages from public, anon, authenticated;
revoke all on table public.whatsapp_invite_mails from public, anon, authenticated;

commit;

-- Verificación (correr aparte; esperado: 3 filas con rls = true y 0 filas de permisos):
-- select relname, relrowsecurity from pg_class where relname like 'whatsapp\_%' and relkind = 'r';
-- select table_name, grantee from information_schema.role_table_grants where table_name like 'whatsapp\_%' and grantee in ('anon','authenticated');
