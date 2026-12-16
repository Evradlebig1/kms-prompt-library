-- Une table pour le contenu, une table pour les administrateurs.
create table admins(user_id uuid primary key references auth.users on delete cascade);
create table items(
  id text primary key,
  kind text not null check (kind in ('settings','prompt','category','platform','resource','product','video','social')),
  active boolean not null default true,
  data jsonb not null
);
alter table admins enable row level security;  -- aucune politique : invisible depuis le site
alter table items enable row level security;

create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from admins where user_id=auth.uid()) $$;

create policy lecture on items for select using (
  is_admin() or (active and coalesce(nullif(data->>'date','')::date,current_date)<=current_date));
create policy gestion on items for all using (is_admin()) with check (is_admin());

create function increment_copy(pid text) returns void language sql security definer set search_path=public as
$$ update items set data=jsonb_set(data,'{copies}',to_jsonb(coalesce((data->>'copies')::int,0)+1))
   where id=pid and kind='prompt' and active $$;
