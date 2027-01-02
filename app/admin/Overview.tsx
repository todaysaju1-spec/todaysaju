"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { RefreshCw, ChevronRight } from "lucide-react";
import type { CostRow } from "@/lib/consultation-metrics";
import type { TrafficReport } from "@/lib/traffic";
import Traffic from "./Traffic";

type Metrics = Record<"revenue"|"orders"|"premium"|"standard"|"free"|"annual"|"topics"|"life"|"guide"|"daily"|"follow"|"art"|"annualArt"|"checkout"|"failed"|"cancelled",number> & {
  start:string;end:string;conversion:{visitors:number;buyers:number};costs:CostRow[] | null;traffic:TrafficReport|null;
};
function AiCosts({rows}:{rows:CostRow[]|null}) {
  const [fx,setFx]=useState("1500");
  const amount=(usd:number)=>Number(fx)>0 ? (usd*Number(fx)).toLocaleString("ko-KR",{maximumFractionDigits:2})+"원":"—";
  const total=(rows??[]).reduce((n,r)=>n+r.usd,0);
  const missing=(rows??[]).reduce((n,r)=>n+r.requests-r.priced,0);
  const priced=rows?.some(row=>row.priced>0);
  return <article className="ops-cost">
    <div className="ops-top"><h3>상담별 AI 원가</h3>
      <label>환산 기준　1달러 <input type="number" min="1" max="100000" value={fx} onChange={e=>setFx(e.target.value)} aria-label="원 달러 환율"/> 원</label>
    </div>
    {!rows?.length ? <p>{rows ? "집계 시작 후 이 기간에 기록된 AI 사용량이 없습니다." : "AI 사용량을 불러올 수 없습니다."}</p> :
      <>
        <p>단가 적용분 합계　<b>{priced ? amount(total)+" · $"+total.toFixed(4) : "미집계"}</b>{missing>0 && `　비용 미확인 ${fmt(missing)}건 제외`}</p>
        <div className="ops-scroll"><table>
          <thead><tr>{["상담","집계 / 요청","건당 원가","합계","모델 응답","입력 토큰","출력 토큰","추론 토큰"].map(s=><th key={s}>{s}</th>)}</tr></thead>
          <tbody>{rows.map(r=><tr key={r.category}>
            <th>{r.category}<small>{r.models.join(", ")}</small></th><td>{fmt(r.priced)} / {fmt(r.requests)}</td>
            <td>{r.priced ? amount(r.usd/r.priced) : "—"}</td><td>{r.priced ? amount(r.usd) : "—"}</td>
            <td>{fmt(r.calls)}</td><td>{fmt(r.input)}</td><td>{fmt(r.output)}</td><td>{fmt(r.thinking)}</td>
          </tr>)}</tbody>
        </table></div>
      </>}
    <p>응답에서 받은 토큰 수에 호출 당시 <a href="https://aistudio.google.com/docs/pricing" target="_blank" rel="noreferrer">Gemini 표준 단가</a>를 적용한 추정액입니다. 인생 사주는 하위 분석까지 합칩니다. 평균은 비용을 계산한 요청만 포함하며, 기록을 남기지 못한 재시도·무료 할당량·세금은 반영하지 않습니다. 집계 시작 전 상담은 제외됩니다.</p>
  </article>;
}
const fmt = (n:number) => n.toLocaleString("ko-KR");
const kst = (s:string) => new Date(s).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul",month:"long",day:"numeric"});

export default function Overview({openPayments}:{openPayments:()=>void}) {
  const [days, setDays] = useState(7);
  const [attempt, retry] = useState(0);
  const [state, setState] = useState<Metrics | "error" | null>(null);
  useEffect(()=>{
    const controller = new AbortController();
    async function refresh() {
      const {data:{session}} = await supabase.auth.getSession();
      if(!session) throw new Error();
      const res = await fetch("/api/admin/overview?days="+days, {
        headers:{Authorization:"Bearer "+session.access_token},cache:"no-store",signal:controller.signal
      });
      if(!res.ok) throw new Error();
      const result = await res.json();
      if(!controller.signal.aborted) setState(result);
    }
    refresh().catch(()=>{if(!controller.signal.aborted)setState("error");});
    return ()=>controller.abort();
  },[days,attempt]);
  const data = state === "error" ? null : state;
  const rows = data ? [
    ["오늘의 사주 · 무료",data.free],["오늘의 사주 · 이용권",data.daily],["2027 신년사주",data.annual],
    ["주제별 풀이",data.topics],["인생 사주",data.life],["인생 종합 대사전",data.guide ?? 0],["추가 상담",data.follow],
  ] as const : [];
  const total=rows.reduce((n,row)=>n+row[1],0);
  return <section className="ops">
    <div className="ops-top">
      <div><h2>운영 현황</h2><p>{data ? kst(data.start)+" – "+kst(data.end)+" · 한국 시간" : "한국 시간 기준"}</p></div>
      <div className="ops-period">
        {[1,7,30].map(n=><button key={n} aria-pressed={days===n} onClick={()=>{if(n!==days){setState(null);setDays(n);}}}>{n===1?"오늘":n+"일"}</button>)}
        <button aria-label="새로고침" onClick={()=>{setState(null);retry(n=>n+1);}}><RefreshCw size={16}/></button>
      </div>
    </div>
    {!data ? <div role="status">{state==="error"?"통계를 불러오지 못했습니다. 새로고침을 눌러 다시 확인해 주세요.":"기록을 집계하고 있습니다…"}</div> :
    <>
      <div className="ops-summary">
        <div><p>오늘의사주 결제액</p><strong>{fmt(data.revenue)}원</strong><p>승인 기록 {fmt(data.orders)}건</p></div>
        <div><p>저장된 풀이</p><strong>{fmt(total)}건</strong><p>추가 상담 {fmt(data.follow)}건 포함</p></div>
        <div><p>2027 신년사주</p><strong>{fmt(data.annual)}건</strong><p>전체 풀이의 {total?(100*data.annual/total).toFixed(1):0}%</p></div>
        <div><p>무료 풀이 → 결제 전환율</p><strong>{data.conversion.visitors ? (100*data.conversion.buyers/data.conversion.visitors).toFixed(1)+"%" : "—"}</strong><p>{fmt(data.conversion.visitors)}명 중 {fmt(data.conversion.buyers)}명 결제</p></div>
      </div>
      <p>선택한 기간에 무료 풀이를 받고 기간 내에 결제까지 마친 비율입니다. 기존 구매자도 포함하며 한 사람의 반복 결제는 한 번만 셉니다. 회원과 연결되지 않은 비회원은 익명 계정별로 셉니다.</p>
      <Traffic data={data.traffic}/>
      <AiCosts rows={data.costs}/>
      <div className="ops-columns">
        <article><h3>상담별 이용 건수</h3>
          {rows.map(([name,n])=><div className="ops-row" key={name}><span>{name}</span><div><i style={{width:(total?n/total*100:0)+"%"}}/></div><b>{fmt(n)}</b></div>)}
          <p>저장된 상담 기록 기준입니다. 결제 건수와 다를 수 있어요.</p>
        </article>
        <article><h3>그림 보관함</h3><div className="ops-annual"><span>丁未 · 2027</span><b>첫 볕을 맞는 양</b><strong>{fmt(data.annualArt)}건</strong></div>
          <p>전체 보관 기록 {fmt(data.art)}건 중 신년 그림이 포함된 기록입니다. 같은 조합은 마지막으로 받은 날에 한 번만 집계합니다.</p>
        </article>
      </div>
      <article><h3>이용권 구매 흐름</h3>
        <p>충전된 복채 {fmt(data.standard)}냥 · 보너스 포함{data.premium>0 && ` · 사용 종료된 프리미엄 ${data.premium}장`}</p>
        <div className="ops-line"><span>충전창 열림 <b>{fmt(data.checkout)}</b></span><span>결제 실패 <b>{fmt(data.failed)}</b></span><span>사용자 취소 <b>{fmt(data.cancelled)}</b></span>
          <button onClick={openPayments}>결제 내역 열기 <ChevronRight size={16}/></button></div>
        <p>화면 이벤트는 반복될 수 있습니다. 결제액은 오늘의사주 주문명으로 저장된 승인 기록 기준이며 실제 취소·정산은 <a href="https://admin.portone.io/payments" target="_blank" rel="noreferrer">포트원 통합 결제</a>에서 확인하세요.</p>
      </article>
    </>}
  </section>;
}
