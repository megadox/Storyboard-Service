-- Storyboard Service 초기 스키마 (docs/ARCHITECTURE.md §3)
-- Supabase SQL Editor에서 한 번 실행한다. 마이그레이션은 추가만.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  title text not null,
  logline text not null default '',
  genre text not null default '',
  length_label text not null default '',
  tags text[] not null default '{}',
  cover_image text,                                -- 이미지 해시 (works 버킷 img/{hash}-{w}.webp)
  status text not null default 'draft'
    check (status in ('draft','public','unlisted','archived')),
  sort_order int not null default 0,
  live_version int,                                -- 공개 중인 버전 (null = 미발행)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.work_versions (
  work_id uuid not null references public.works(id) on delete cascade,
  version int not null,
  snapshot jsonb not null,                         -- PublishedSnapshot (zod 검증 통과본, 이미지 참조는 해시)
  image_count int not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(),
  primary key (work_id, version)
);

create index if not exists works_sort_idx on public.works (sort_order, created_at desc);

create or replace function public.is_admin() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.admins enable row level security;
alter table public.works enable row level security;
alter table public.work_versions enable row level security;

-- admins: 본인 행만 읽기(관리자 확인용). 쓰기는 SQL Editor에서만.
drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select using (user_id = auth.uid());

-- works: 공개/링크공개 + 발행된 것만 누구나 읽기, 관리자는 전부
drop policy if exists works_read_public on public.works;
create policy works_read_public on public.works for select
  using (status in ('public','unlisted') and live_version is not null);
drop policy if exists works_admin_all on public.works;
create policy works_admin_all on public.works for all
  using (public.is_admin()) with check (public.is_admin());

-- work_versions: 공개 작품의 "공개 중인 버전"만 누구나 읽기, 관리자는 전부
drop policy if exists versions_read_live on public.work_versions;
create policy versions_read_live on public.work_versions for select
  using (exists (
    select 1 from public.works w
    where w.id = work_id and w.status in ('public','unlisted') and w.live_version = version
  ));
drop policy if exists versions_admin_all on public.work_versions;
create policy versions_admin_all on public.work_versions for all
  using (public.is_admin()) with check (public.is_admin());

-- Storage: 비공개 버킷 'works'. 방문자는 Vercel의 /img 경로(서버가 읽어 CDN 캐시)로만 본다.
insert into storage.buckets (id, name, public)
  values ('works', 'works', false)
  on conflict (id) do nothing;

drop policy if exists works_bucket_admin on storage.objects;
create policy works_bucket_admin on storage.objects for all
  using (bucket_id = 'works' and public.is_admin())
  with check (bucket_id = 'works' and public.is_admin());

-- 최초 1회: 관리자 계정을 Authentication에서 초대/생성한 뒤 아래를 실행
-- insert into public.admins (user_id) select id from auth.users where email = '관리자 이메일';
