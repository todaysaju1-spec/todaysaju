"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { channels, paths, type Channel, type Path, type TrafficReport } from "@/lib/traffic";

const names = {youtube:"유튜브", instagram:"인스타그램", other:"기타·직접"};
const labels = {
  visit:"사이트 방문", consult:"상담 선택 화면", free_input:"무료 입력 화면", free_submit:"무료 풀이 신청",
  free_result:"무료 결과 도달", login_prompt:"로그인 안내", login_start:"로그인 시도",
  login_done:"로그인 완료", charge:"충전창 열기", pay:"결제 시도", approved:"결제 승인",
};
const options = {free:"무료 풀이", login:"로그인", purchase:"전체 결제", conversion:"무료 후 결제"};
const descriptions = {
  free:"상담 선택 후 무료 입력 화면을 연 사람을 추적합니다. 다른 상품을 고른 경우에도 다음 단계에 포함되지 않습니다.",
  login:"로그인 안내를 본 사람부터 시작합니다. 이미 로그인한 방문자는 이 과정을 건너뛸 수 있습니다.",
  purchase:"전체 방문자 중 복채 충전창을 열고 결제까지 이어진 사람을 집계합니다. 무료 풀이 없이 바로 구매한 경우도 포함합니다.",
  conversion:"무료 결과를 받은 뒤 같은 방문에서 복채 충전창을 연 사람과 결제한 사람을 집계합니다.",
};
const fmt = (n:number) => n.toLocaleString("ko-KR");
const rate = (n:number, base:number) => base ? (100*n/base).toFixed(1)+"%" : "—";

function ProfileLinks() {
  const [status, setStatus] = useState("");
  return <details className="traffic-links">
    <summary>채널별 프로필 링크 복사</summary>
    <p>앱에서 출처가 사라져도 구분할 수 있도록 각 프로필에 아래 주소를 사용하세요. 기존 ig 태그도 인식합니다.</p>
    {(["youtube","instagram"] as const).map(channel=>{
      const url = "https://www.todaysajupro.com/?utm_source="+channel+"&utm_medium=social&utm_content=link_in_bio";
      return <div key={channel}>
        <label>{names[channel]}<input readOnly value={url} onFocus={e=>e.currentTarget.select()}/></label>
        <button onClick={async()=>{
          try {
            await navigator.clipboard.writeText(url);
            setStatus(channel);
          } catch { setStatus("error"); }
        }}>{status===channel ? <Check size={15}/> : <Copy size={15}/>}
          {status===channel ? "복사됨" : "복사"}</button>
      </div>;
    })}
    {status==="error" && <p role="alert">주소를 눌러 선택한 다음 직접 복사해 주세요.</p>}
  </details>;
}

function ChannelCard({channel, data, path}:{channel:Channel; data:TrafficReport[Channel]; path:Path}) {
  const counts = data[path];
  const visitors = data.free[0];
  const drops = counts.map((count,i)=>i ? counts[i-1]-count : 0);
  const maximum = Math.max(...drops);
  return <section className={"traffic-card "+channel}>
    <h4><i aria-hidden="true"/>{names[channel]}</h4>
    <strong>{fmt(visitors)}<small>명 방문</small></strong>
    <div className="traffic-summary">
      <span>무료 결과 <b>{fmt(data.conversion[0])}명</b></span>
      <span>결제 <b>{fmt(data.buyers)}명</b></span>
    </div>
    <div className="traffic-pass">경로 완료율 <b>{rate(counts[counts.length-1],counts[0])}</b></div>
    <ol>
      {paths[path].map((stage,i)=>{
        const count = counts[i];
        return <li key={stage}>
          <div><span>{labels[stage]}</span><b>{fmt(count)}명</b></div>
          <div className="traffic-bar"><i style={{width:(counts[0] ? count*100/counts[0] : 0)+"%"}}/></div>
          <small className={maximum && drops[i]===maximum ? "traffic-loss" : ""}>
            {!i ? "이 경로의 시작" : counts[i-1] ?
              "이탈 "+fmt(drops[i])+"명 · "+rate(drops[i],counts[i-1]) : "이전 단계 도달자 없음"}
          </small>
        </li>;
      })}
    </ol>
  </section>;
}

export default function Traffic({data}:{data:TrafficReport|null}) {
  const [path,setPath] = useState<Path>("free");
  return <article className="traffic">
    <div className="ops-top">
      <h3>채널별 방문과 이탈</h3>
      <div className="ops-period" role="group" aria-label="분석할 경로">
        {(Object.keys(options) as Path[]).map(k=><button key={k} aria-pressed={k===path} onClick={()=>setPath(k)}>{options[k]}</button>)}
      </div>
    </div>
    {!data ? <p role="alert">채널 통계를 불러오지 못했습니다. 새로고침해 주세요.</p> :
      <>
        <p>{descriptions[path]} 이탈은 직전 단계에서 다음 단계로 넘어가지 않은 인원과 비율입니다. 가장 많은 인원이 빠진 구간은 주황색으로 표시합니다.</p>
        {!channels.some(c=>data[c].free[0]) && <p className="traffic-empty">선택 기간에 기록된 방문이 없습니다. 추적을 시작한 이후의 방문부터 표시됩니다.</p>}
        <div className="traffic-grid">
          {channels.map(channel=><ChannelCard key={channel} channel={channel} data={data[channel]} path={path}/>)}
        </div>
        <p>선택 기간에 같은 채널로 여러 번 들어와도 브라우저당 한 명으로 셉니다. 다른 기기·앱·채널에서는 각각 집계됩니다. 경로 완료율은 같은 방문에서 첫 단계부터 마지막까지 순서대로 도달한 비율입니다. 30분간 활동이 없으면 새 방문으로 봅니다.</p>
        <p>출처 태그와 이전 사이트·앱으로 구분하고, 확인되지 않은 방문은 기타·직접에 포함합니다. 결제는 방문 중 시도한 주문과 승인 기록이 일치한 경우만 포함합니다. 로그인한 관리자 활동과 추적 시작 전 기록은 제외합니다.</p>
      </>}
    <ProfileLinks/>
  </article>;
}
