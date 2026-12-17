create table public.assistant_query_cache (
  query_hash text primary key check (query_hash ~ '^[0-9a-f]{64}$'),
  answer text not null check (char_length(answer) between 1 and 1800),
  service_ids text[] not null default '{}',
  model text not null,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index assistant_query_cache_expires_at_idx
  on public.assistant_query_cache (expires_at);

alter table public.assistant_query_cache enable row level security;
revoke all on public.assistant_query_cache from public, anon, authenticated;
grant select, insert, update on public.assistant_query_cache to service_role;

create function public.prune_expired_assistant_query_cache()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.assistant_query_cache where expires_at <= now();
  return new;
end;
$$;

revoke all on function public.prune_expired_assistant_query_cache() from public, anon, authenticated;

create trigger prune_expired_assistant_query_cache
before insert on public.assistant_query_cache
for each row execute function public.prune_expired_assistant_query_cache();

comment on table public.assistant_query_cache is
  'Shared cache for AI answers. Original query text is deliberately not retained; entries expire after 30 days.';
