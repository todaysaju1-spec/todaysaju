-- 이용권 차감을 원자적으로 처리하는 RPC.
--
-- 문제: 기존 /api/saju/webhook 로직은 "잔액 조회 → n8n 호출 → 조회했던 값-1로 업데이트" 순서였다.
-- 같은 요청이 거의 동시에 두 번 들어오면(더블클릭, 네트워크 재시도 등) 둘 다 같은 잔액을 읽고
-- 둘 다 n8n을 호출한 뒤 똑같은 "잔액-1" 값을 덮어써서, 실제로는 2번 서비스했는데 1번만
-- 차감된 것처럼 DB에 남는 경합 조건(lost update)이 있었다.
--
-- 해결: UPDATE ... SET field = field - amount WHERE field >= amount 형태의 단일 원자 연산으로
-- "잔액 확인"과 "차감"을 한 문장에서 처리한다. 두 요청이 동시에 들어와도 Postgres가 행 잠금으로
-- 순서를 보장하므로, 잔액이 1장뿐이면 둘 중 하나만 성공하고 다른 하나는 실패를 돌려받는다.
--
-- ⚠️ 이 마이그레이션은 자동으로 실행되지 않습니다. Supabase SQL Editor(또는 CLI)에서
-- 직접 실행한 뒤에 app/api/saju/webhook/route.ts의 원자적 차감 코드를 배포해야 합니다.
-- (실행 전까지는 route.ts가 이 함수를 호출하도록 바꾸면 안 됩니다 — 함수가 없어 전부 실패합니다.)

create or replace function public.decrement_ticket_if_available(
  p_user_id uuid,
  p_field text,
  p_amount int default 1
)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_new_count int;
begin
  if p_amount is null or p_amount < 1 or p_field is null or p_field not in ('standard_ticket', 'premium_ticket') then
    raise exception 'invalid ticket field: %', p_field;
  end if;

  if p_field = 'standard_ticket' then
    update public.user_profiles
      set standard_ticket = standard_ticket - p_amount
      where id = p_user_id and standard_ticket >= p_amount
      returning standard_ticket into v_new_count;
  else
    update public.user_profiles
      set premium_ticket = premium_ticket - p_amount
      where id = p_user_id and premium_ticket >= p_amount
      returning premium_ticket into v_new_count;
  end if;

  -- v_new_count가 null이면 잔액 부족(또는 유저 없음) — 호출부에서 402로 처리한다.
  return v_new_count;
end;
$$;

-- 이 RPC는 서비스 역할(service role) 키로만 호출됩니다 — 일반 사용자가 직접 호출해
-- 자기 티켓을 마음대로 조작하지 못하도록 authenticated/anon에는 실행 권한을 주지 않습니다.
revoke execute on function public.decrement_ticket_if_available(uuid, text, int) from public, anon, authenticated;
grant execute on function public.decrement_ticket_if_available(uuid, text, int) to service_role;
