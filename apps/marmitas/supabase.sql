-- Rodar uma vez no Supabase (SQL Editor), no mesmo projeto do Treino.
create table public.marmitas_dados (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- RLS: cada pessoa só lê e grava a própria linha
alter table public.marmitas_dados enable row level security;

create policy "cada um ve e grava o seu" on public.marmitas_dados
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

revoke all on public.marmitas_dados from anon;
grant select, insert, update, delete on public.marmitas_dados to authenticated;
