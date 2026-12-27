"use client";

import {useMemo,useState} from "react";
import {angles,annual,areaFor,areaOf,columns,lights,longPeriods,mainPeriod,monthly,periods,readSky,signal,type Sky,type Period,type Signal} from "@/lib/cheonun";

const glow=["#ff7975","#ffad57","#f8d364","#b7da68","#5ce6b3"];
export function Lamp({value}:{value:Signal}){
  return <span className="cu-lamp" data-level={value.level} title={value.reason}><i aria-hidden="true"/>{lights[value.level].name}</span>;
}

export function SkyBadge({sky,title,period}:{sky?:Sky;title:string;period?:Period}){
  if(!sky)return null;
  const area=areaFor(title);
  if(!period&&area==="종합"&&!/총운|황금기|전환|흐름|기질/.test(title))return null;
  return <Lamp value={signal(sky,period??mainPeriod(sky),area==="종합"?areaOf(sky):area)}/>;
}

function Legend({sky}:{sky:Sky}){
  return <details className="cu-legend">
    <summary>다섯 등불은 어떻게 정하나요?</summary>
    {lights.map((l,i)=><div key={l.name}><i style={{backgroundColor:glow[i]}}/>{l.name} · {l.action}</div>).reverse()}
    <p>일간 {sky.natal[1][0]}과 시기의 두 글자를 비교해요. {sky.natal[0]?"일간의 강약과 용신 후보, 겉에 드러난 오행의 분포를 참고해요.":"출생 시각 미상으로 시주와 강약·용신 판단을 제외했어요."} 대운의 배경에 분야별 십성과 합·충·형·파·해를 함께 살펴요. 같은 관계는 한 번만 반영해요.</p>
    <p>전통 명리를 바탕으로 오늘의사주가 정한 행동 기준입니다. 월운은 양력 각 달 15일 기준이에요. 재물은 소비 습관, 생활은 일정과 휴식에 관한 제안입니다.</p>
  </details>;
}

export function SavedSky({text}:{text:string}){
  const sky=useMemo(()=>readSky(text),[text]);
  return sky?<Cheonundo sky={sky} key={text.slice(-150)}/>:null;
}

export function Cheonundo({sky,year,openYear}:{sky:Sky;year?:number;openYear?:(i:number)=>void}){
  const [picked,pick]=useState<[number,number]>([-1,0]);
  const [row,col]=picked;
  const timeline=useMemo(()=>year?Array.from({length:12},(_,i)=>monthly(year,i+1)):periods(sky),[sky,year]);
  const options=angles(sky);
  const detail=options.length>0;
  const matrix=!detail&&!["daily","follow"].includes(sky.mode);
  const focus=areaOf(sky);
  const headings=matrix && sky.mode==="topic"?[focus]:columns;
  const base=mainPeriod(sky);
  const period=detail?base:timeline[row]??(year?annual(year):base);
  const chosen=detail?options[row]:undefined;
  const value=signal(sky,period,chosen?.[1]??(row<0?focus:headings[col]??focus),chosen);
  const light=lights[value.level];
  const caption=year?year+"년 월별":sky.mode==="guide"?"십 년":sky.mode==="annual"?"신년":sky.mode==="life"?"생애":sky.mode==="follow"?"추가 질문":sky.topic;
  const rowName=(p:Period)=>p.unit==="월운"?(sky.mode==="topic"?p.label:p.label.split(" ")[1]):p.unit==="대운"?p.year+"~":p.year+"";
  return <section className="cu-panel" aria-label="천운도">
    <div className="cu-sky">
      <div className="cu-title"><b>천운도</b><span>天 運 圖</span><em>{caption}</em></div>
      <div className="cu-spot" aria-live="polite">
        <svg aria-hidden="true" width="50" height="73" viewBox="0 0 50 73" style={{color:glow[value.level]}}>
          <path stroke="#e8bd73" d="M25 0v11m0 46v14m-3-10-1 9m7-9 1 9"/>
          <path d="M7 23 Q8 13 25 13T43 23L42 45Q40 55 25 55T8 45Z" fill="currentColor" stroke="#f7d69a"/>
          <path d="M17 15Q8 34 17 53M33 15Q42 34 33 53M25 15V54M7 24H43M7 44H43" fill="none" stroke="#4e2a18" opacity=".46"/>
          <path fill="#90562a" stroke="#f4d08b" d="M14 10h22v6H14zM14 52h22v6H14z"/>
          <ellipse cx="25" cy="34" rx="7" ry="10" fill="#fff6c3" opacity=".68"/>
        </svg>
        <div><small>{period.label} · {value.title}</small><strong style={{color:glow[value.level]}}>{light.name} <span>{light.action}</span></strong></div>
      </div>
      <p>{value.tip}</p>
      <div className="cu-why">{value.reason}</div>
      {openYear&&row>=0&&<button type="button" className="cu-jump" onClick={()=>openYear(row)}>{period.year}년 상세 풀이로 ›</button>}
    </div>
    {detail&&<div className="cu-choices">{options.map((a,i)=>{
      const v=signal(sky,base,a[1],a);
      return <button type="button" key={a[0]} aria-pressed={row===i} onClick={()=>pick([i,0])}>{a[0]}<Lamp value={v}/></button>;
    })}</div>}
    {matrix&&<div className="cu-table">
      <small>등불을 누르면 위에서 이유와 실천법을 볼 수 있어요.</small>
      <div className="cu-row"><b>{periodsLabel(timeline[0])}</b>{headings.map(h=><b key={h}>{h}</b>)}</div>
      {timeline.map((p,i)=><div className="cu-row" key={p.label} data-turn={p.unit==="세운"&&sky.cycles.some(c=>c[0]===p.year)}>
        <b>{rowName(p)}</b>
        {headings.map((h,j)=>{
          const v=signal(sky,p,h);
          return <button type="button" key={h} aria-pressed={row===i&&col===j} aria-label={p.label+" "+h+" "+lights[v.level].name}
            onClick={e=>{pick([i,j]);const el=e.currentTarget.closest(".cu-panel");if(el && el.getBoundingClientRect().top<65)el.scrollIntoView({block:"start"});}}><Lamp value={v}/></button>;
        })}
      </div>)}
      {timeline.some(p=>p.unit==="세운"&&sky.cycles.some(c=>c[0]===p.year))&&<small>왼쪽에 띠가 있는 해부터 새 대운이 시작돼요.</small>}
    </div>}
    <Legend sky={sky}/>
  </section>;
}
function periodsLabel(p?:Period){return p?.unit==="월운"?"월":p?.unit==="대운"?"시작":"연도";}
export function CycleBadge({title,sky}:{title:string;sky?:Sky}){
  const period=sky&&longPeriods(sky).find(p=>title.startsWith(p.year+"~"));
  return period?<SkyBadge sky={sky} title="" period={period}/>:null;
}
