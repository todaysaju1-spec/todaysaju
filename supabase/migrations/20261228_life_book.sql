begin;
do $$
declare j record;
begin
  select jobid,command into strict j from cron.job where jobname='archive-and-delete-old-saju';
  if position('인생 종합 대사전' in j.command)=0 then
    if j.command not ilike '%DELETE FROM public.saju_history%' or position('WHERE created_at' in j.command)=0 then
      raise exception 'Unexpected history schedule';
    end if;
    perform cron.alter_job(j.jobid, command := replace(j.command,'WHERE created_at',
      'WHERE (type IS DISTINCT FROM ''premium'' OR title IS DISTINCT FROM ''인생 종합 대사전'') AND created_at'));
  end if;
end $$;
create or replace function public.purchase_life_book(p_user_id uuid,p_content text)
returns jsonb language plpgsql security invoker set search_path = pg_catalog, public as $$
declare balance integer; book_id uuid;
begin
  if p_user_id is null or nullif(trim(p_content),'') is null then raise exception 'Missing book'; end if;
  balance := public.decrement_ticket_if_available(p_user_id,'standard_ticket',10);
  if balance is null or balance < 0 then return jsonb_build_object('balance',-1); end if;
  insert into public.saju_history(user_id,type,title,content)
    values(p_user_id,'premium','인생 종합 대사전',p_content) returning id into book_id;
  return jsonb_build_object('balance',balance,'id',book_id);
end $$;
revoke execute on function public.purchase_life_book(uuid,text) from public,anon,authenticated;
grant execute on function public.purchase_life_book(uuid,text) to service_role;
commit;
