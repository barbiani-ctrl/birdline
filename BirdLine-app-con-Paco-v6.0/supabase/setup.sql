-- BirdLine — tabelle per le notifiche push (da eseguire una volta in Supabase → SQL Editor)

create table if not exists public.bl_push_subs (
  endpoint   text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  sub        jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.bl_reminders (
  user_id  uuid not null references auth.users(id) on delete cascade,
  id       text not null,
  app      text not null,
  fire_at  timestamptz not null,
  title    text not null,
  body     text,
  url      text,
  sent     boolean not null default false,
  primary key (user_id, id)
);
create index if not exists bl_reminders_due on public.bl_reminders (sent, fire_at);

-- ogni utente vede e modifica solo le proprie righe
alter table public.bl_push_subs enable row level security;
alter table public.bl_reminders enable row level security;

drop policy if exists "own subs" on public.bl_push_subs;
create policy "own subs" on public.bl_push_subs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own reminders" on public.bl_reminders;
create policy "own reminders" on public.bl_reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- invio automatico ogni minuto (richiede le estensioni pg_cron e pg_net:
-- Database → Extensions → attivale prima di eseguire questa parte).
-- Sostituisci  IL-TUO-PROGETTO  e  LA-TUA-PAROLA-SEGRETA  (uguale al segreto CRON_SECRET).
select cron.schedule(
  'birdline-send-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://IL-TUO-PROGETTO.supabase.co/functions/v1/send-reminders',
    headers := '{"Content-Type":"application/json","x-cron-secret":"LA-TUA-PAROLA-SEGRETA"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
