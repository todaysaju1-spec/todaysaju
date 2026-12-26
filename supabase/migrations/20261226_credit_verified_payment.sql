-- Only called after server verification of a PortOne payment.
create or replace function public.credit_saju_payment(
  p_id text, p_owner uuid, p_email text, p_name text, p_amount int,
  p_category text, p_count int, p_method text
) returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  previous public.payment_logs%rowtype;
  s int;
  p int;
  duplicate boolean;
begin
  if p_id !~ '^SAJU-[a-f0-9]{24}$' or p_count < 1 or p_amount < 1
    or p_category not in ('standard','premium') or p_method not in ('CARD','KAKAOPAY') then
    raise exception 'Invalid payment';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_id, 0));
  select * into previous from public.payment_logs where payment_id = p_id;
  duplicate := found;
  if duplicate then
    if previous.user_id is distinct from p_owner or previous.status is distinct from 'PAID'
      or previous.ticket_type is distinct from p_category or previous.ticket_count is distinct from p_count
      or previous.amount_krw is distinct from p_amount then raise exception 'Conflicting order'; end if;
    select standard_ticket, premium_ticket into strict s, p from public.user_profiles where id = p_owner;
  else
    insert into public.payment_logs(payment_id,user_id,user_email,order_name,amount_krw,ticket_type,ticket_count,pay_method,status)
      values(p_id,p_owner,p_email,p_name,p_amount,p_category,p_count,p_method,'PAID');
    update public.user_profiles set
      standard_ticket = coalesce(standard_ticket,0) + case when p_category='standard' then p_count else 0 end,
      premium_ticket = coalesce(premium_ticket,0) + case when p_category='premium' then p_count else 0 end
      where id = p_owner returning standard_ticket, premium_ticket into strict s,p;
  end if;
  return jsonb_build_object('success',true,'alreadyProcessed',duplicate,'standardTicket',coalesce(s,0),'premiumTicket',coalesce(p,0));
end; $$;
revoke execute on function public.credit_saju_payment(text,uuid,text,text,int,text,int,text) from public,anon,authenticated;
grant execute on function public.credit_saju_payment(text,uuid,text,text,int,text,int,text) to service_role;
