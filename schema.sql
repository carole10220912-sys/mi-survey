-- 多元智慧評量表：資料庫設定（貼到 Supabase 的 SQL Editor 執行一次）

create table if not exists public.mi_responses (
  id uuid primary key default gen_random_uuid(),
  share_token uuid not null unique default gen_random_uuid(),
  version text not null check (version in ('adult','student')),
  name text not null check (char_length(name) between 1 and 30),
  age smallint not null check (age between 3 and 120),
  gender text not null check (gender in ('男','女','其他')),
  answers jsonb not null,
  scores jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.mi_responses enable row level security;

-- 任何人（填寫者）只能「新增」，不能讀取任何資料
drop policy if exists "anyone can insert" on public.mi_responses;
create policy "anyone can insert" on public.mi_responses
  for insert to anon, authenticated
  with check (
    jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) = 80
  );

-- 只有登入的管理者可以讀取與刪除
drop policy if exists "admin can read" on public.mi_responses;
create policy "admin can read" on public.mi_responses
  for select to authenticated using (true);

drop policy if exists "admin can delete" on public.mi_responses;
create policy "admin can delete" on public.mi_responses
  for delete to authenticated using (true);

-- 專屬結果連結：只憑私人代碼取得「姓名、版本、分數」，看不到答案和其他人的資料
create or replace function public.get_shared_result(p_token uuid)
returns table (name text, version text, scores jsonb)
language sql
security definer
set search_path = public
as $$
  select r.name, r.version, r.scores from public.mi_responses r where r.share_token = p_token;
$$;

revoke all on function public.get_shared_result(uuid) from public;
grant execute on function public.get_shared_result(uuid) to anon, authenticated;
