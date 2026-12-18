-- Hollybrook personalised villages: paste all of this into Supabase → SQL Editor → Run.
-- Visitors never touch the tables directly: everything goes through the functions below,
-- so nobody can read the email list or edit someone else's village.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- leads (the email list)
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  name        text,
  consent     boolean not null default false,
  source      text,                      -- e.g. utm_source or the village they came from
  created_at  timestamptz not null default now()
);
create unique index if not exists leads_email_key on public.leads (lower(email));
alter table public.leads enable row level security;   -- no policies: closed to the public

-- ---------------------------------------------------------------- villages
create table if not exists public.villages (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]{3,70}$'),
  lead_id     uuid references public.leads(id) on delete set null,
  data        jsonb not null,
  edit_token  uuid not null default gen_random_uuid(),
  views       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.villages enable row level security; -- no policies: closed to the public

-- ---------------------------------------------------------------- functions the site calls
create or replace function public.register_lead(p_email text, p_name text, p_consent boolean, p_source text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_consent is not true then raise exception 'consent required'; end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p_email) > 200 then raise exception 'invalid email'; end if;
  insert into leads (email, name, consent, source) values (lower(trim(p_email)), left(p_name, 80), true, left(p_source, 120))
  on conflict ((lower(email))) do update set name = coalesce(excluded.name, leads.name)
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.create_village(p_lead uuid, p_slug_base text, p_data jsonb)
returns table (slug text, edit_token uuid) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare v_base text; v_slug text; v_try int := 0;
begin
  if not exists (select 1 from leads where id = p_lead) then raise exception 'unknown lead'; end if;
  if octet_length(p_data::text) > 30000 then raise exception 'too much data'; end if;
  v_base := left(regexp_replace(lower(coalesce(p_slug_base, 'village')), '[^a-z0-9]+', '-', 'g'), 50);
  v_base := trim(both '-' from v_base); if length(v_base) < 3 then v_base := 'village'; end if;
  loop
    v_slug := v_base || '-' || substr(md5(random()::text), 1, 4);
    exit when not exists (select 1 from villages v where v.slug = v_slug);
    v_try := v_try + 1; if v_try > 20 then raise exception 'could not make a link'; end if;
  end loop;
  return query insert into villages (slug, lead_id, data) values (v_slug, p_lead, p_data) returning villages.slug, villages.edit_token;
end $$;

create or replace function public.update_village(p_slug text, p_token uuid, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if octet_length(p_data::text) > 30000 then raise exception 'too much data'; end if;
  update villages set data = p_data, updated_at = now() where slug = p_slug and edit_token = p_token;
  return found;
end $$;

create or replace function public.get_village(p_slug text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  update villages set views = views + 1 where slug = p_slug returning data into v;
  return v;
end $$;

revoke all on function public.register_lead, public.create_village, public.update_village, public.get_village from public;
grant execute on function public.register_lead, public.create_village, public.update_village, public.get_village to anon, authenticated;

-- ---------------------------------------------------------------- photo + voice-note storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('village-photos', 'village-photos', true, 6291456,
        array['image/jpeg', 'image/webp', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/wav', 'audio/x-m4a'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload village photos" on storage.objects;
create policy "upload village photos" on storage.objects for insert to anon
  with check (bucket_id = 'village-photos' and (storage.foldername(name))[1] = 'v');

-- ---------------------------------------------------------------- handy views for you (dashboard only)
create or replace view public.lead_report as
  select l.email, l.name, l.source, l.created_at, count(v.id) as villages, coalesce(sum(v.views), 0) as total_views
  from leads l left join villages v on v.lead_id = l.id group by l.id order by l.created_at desc;
revoke all on public.lead_report from anon, authenticated;
