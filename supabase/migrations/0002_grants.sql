-- Data API 역할에 테이블 권한 부여.
-- 최근 Supabase 프로젝트는 SQL로 만든 테이블에 anon/authenticated 권한을 자동으로 주지 않아
-- "permission denied for table works" 가 난다. 실제 접근 범위는 0001의 RLS 정책이 제한한다.

grant usage on schema public to anon, authenticated;

-- 방문자(빌드·재생성 시 익명 조회): 읽기만. RLS가 공개·발행된 작품만 보이게 한다.
grant select on public.works, public.work_versions to anon;

-- 로그인 사용자: RLS가 관리자만 허용한다.
grant select, insert, update, delete on public.works, public.work_versions to authenticated;
grant select on public.admins to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
