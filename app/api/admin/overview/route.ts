import { NextRequest, NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/admin-auth";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { NEW_YEAR_TITLE } from "@/lib/new-year-reading";
import { conversions, groupUsage } from "@/lib/consultation-metrics";
import { trafficReport, type PaidOrder, type TrafficRow } from "@/lib/traffic";

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequest(req);
  if (!auth.ok) return NextResponse.json({error:auth.message},{status:auth.status});
  const days = Number(req.nextUrl.searchParams.get("days"));
  if (![1,7,30].includes(days)) return NextResponse.json({error:"기간을 확인해 주세요."},{status:400});
  const now = new Date();
  const end = now.toISOString();
  const midnight = new Date(now.getTime() + 9*3600000).toISOString().slice(0,10);
  const start = new Date(Date.parse(midnight+"T00:00:00+09:00") - (days-1)*86400000).toISOString();
  const db = createSupabaseAdmin();
  const buyers:(PaidOrder & {created_at:string})[]=[];
  async function records<T>(table:string, fields:string, key:string, value:string) {
    const rows:T[]=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await db.from(table).select(fields).gte("created_at",start).lte("created_at",end)
        .eq(key,value).order("id").range(offset,offset+499);
      if(error || !data) throw new Error(table);
      rows.push(...(data as unknown as T[]));
      if(data.length<500) return rows;
    }
  }
  async function costSummary() {
    try{
      const calls=await records<{metadata:Parameters<typeof groupUsage>[0][number]}>("analytics_events","metadata","event_name","ai_usage_v1");
      return groupUsage(calls.map(r=>r.metadata));
    }catch{return null;}
  }
  async function count(table:string, filters: Record<string,string|boolean> = {}, date = "created_at") {
    let q = db.from(table).select("*",{count:"exact",head:true}).gte(date,start).lte(date,end);
    for (const [field,value] of Object.entries(filters)) q=q.eq(field,value);
    const {count,error} = await q;
    if(error || count === null) throw new Error(table);
    return count;
  }
  async function payments() {
    let revenue=0, orders=0, standard=0, premium=0;
    for(let offset=0;; offset+=500) {
      const {data,error}=await db.from("payment_logs").select("amount_krw,ticket_type,ticket_count,user_id,created_at,payment_id")
        .gte("created_at",start).lte("created_at",end).eq("status","PAID").like("order_name","[오늘의사주]%")
        .order("id").range(offset,offset+499);
      if(error || !data) throw new Error("payments");
      for(const row of data) {
        if(row.user_id)buyers.push({user_id:row.user_id,created_at:row.created_at,payment_id:row.payment_id});
        revenue+=row.amount_krw ?? 0;
        orders++;
        if(row.ticket_type==="premium") premium+=row.ticket_count ?? 0;
        if(row.ticket_type==="standard") standard+=row.ticket_count ?? 0;
      }
      if(data.length<500) return {revenue,orders,standard,premium};
    }
  }
  try {
    const history=(type:string)=>count("saju_history",{type});
    const events=(event_name:string)=>count("analytics_events",{event_name});
    const [paid,freeRows,menu,annual,allLife,guide,daily,follow,art,annualArt,checkout,failed,cancelled,links,costs,trafficRows] = await Promise.all([
      payments(),records<{user_id:string;created_at:string}>("saju_history","user_id,created_at","type","free"),history("menu"),count("saju_history",{type:"menu",title:NEW_YEAR_TITLE}),
      history("premium"),count("saju_history",{type:"premium",title:"인생 종합 대사전"}),history("standard"),history("followup"),
      count("saju_art_library",{},"received_at"),count("saju_art_library",{"selection->>annual":"true"},"received_at"),
      events("charge_modal_opened"),events("payment_failed"),events("payment_cancelled"),
      records<{user_id:string;metadata:{guest:string}}>("analytics_events","user_id,metadata","event_name","guest_returned"),
      costSummary(),
      records<TrafficRow>("analytics_events","metadata,user_id","event_name","traffic_v1").catch(()=>null),
    ]);
    const linked=new Map(links.filter(l=>l.user_id && l.metadata?.guest).map(l=>[l.metadata.guest,l.user_id]));
    const conversion=conversions(freeRows,buyers,linked);
    const traffic = trafficRows && trafficReport(trafficRows, buyers);
    return NextResponse.json({start,end,...paid,free:freeRows.length,conversion,costs,traffic,annual,topics:Math.max(0,menu-annual),life:Math.max(0,allLife-guide),guide,daily,follow,art,annualArt,checkout,failed,cancelled},
      {headers:{"Cache-Control":"private, no-store"}});
  } catch {
    return NextResponse.json({error:"집계 자료를 불러올 수 없습니다."},{status:503});
  }
}
