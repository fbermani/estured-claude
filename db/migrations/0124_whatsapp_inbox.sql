-- 0123: bandeja de WhatsApp en el panel admin. Conversaciones y mensajes entrantes/salientes.
-- Solo service role: RLS sin policies y sin permisos para anon ni authenticated (igual que 0120).

begin;

create table if not exists public.whatsapp_conversations (
  id uuid primary key default gen_random_uuid(),
  peer text not null unique,
  phone_e164 text check (phone_e164 is null or phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  user_id uuid references public.users (id) on delete set null,
  last_inbound_at timestamptz,
  last_message_at timestamptz not null default now(),
  unread_count integer not null default 0 check (unread_count >= 0),
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_conversations_last_idx on public.whatsapp_conversations (last_message_at desc);

create table if not exists public.whatsapp_chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.whatsapp_conversations (id) on delete cascade,
  direction text not null check (direction in ('in', 'out')),
  wamid text unique,
  body text not null check (char_length(body) between 1 and 4096),
  sent_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists whatsapp_chat_messages_conv_idx on public.whatsapp_chat_messages (conversation_id, created_at);

alter table public.whatsapp_conversations enable row level security;
alter table public.whatsapp_chat_messages enable row level security;
revoke all on table public.whatsapp_conversations from public, anon, authenticated;
revoke all on table public.whatsapp_chat_messages from public, anon, authenticated;

commit;

-- Verificación (correr aparte; esperado: 2 filas con rls = true y 0 filas de permisos):
-- select relname, relrowsecurity from pg_class where relname in ('whatsapp_conversations', 'whatsapp_chat_messages') and relkind = 'r';
-- select table_name, grantee from information_schema.role_table_grants where table_name in ('whatsapp_conversations', 'whatsapp_chat_messages') and grantee in ('anon','authenticated');
