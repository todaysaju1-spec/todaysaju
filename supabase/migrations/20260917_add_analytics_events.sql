-- 무료→결과→꼬리질문→구매 전환 흐름을 확인하기 위한 최소한의 이벤트 로그 테이블.
-- 새 유료 분석 서비스(믹스패널/앰플리튜드 등)를 붙이는 대신, 이미 쓰고 있는 Supabase 안에
-- 이벤트 이름과 비개인정보 메타데이터만 남긴다. 이름/생년월일/질문 원문/답변 원문은 절대 넣지 않는다.
--
-- ⚠️ 이 마이그레이션도 자동으로 실행되지 않습니다. Supabase SQL Editor(또는 CLI)에서 직접 실행해야
-- /api/analytics/track이 정상 동작합니다(테이블이 없으면 해당 API가 계속 에러 로그만 남기고
-- 요청 자체는 실패하지 않도록 만들어 두었습니다 — 화면 동작에는 영향 없습니다).

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  user_id uuid references auth.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_event_name_created_at_idx
  on public.analytics_events (event_name, created_at desc);

alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from public, anon, authenticated;
grant select, insert on public.analytics_events to service_role;

-- 클라이언트는 이 테이블을 직접 읽거나 쓰지 않는다(서버의 서비스 role 키로만 insert).
-- RLS를 켜두고 아무 정책도 만들지 않음으로써, 혹시 있을 클라이언트 직접 접근을 원천 차단한다.
