"use client";

import {useMemo,useState} from "react";
import {angles,annual,areaFor,areaOf,columns,combinesWorkAndMoney,lights,longPeriods,mainPeriod,monthly,periods,readSky,signal,type Sky,type Period,type Signal} from "@/lib/cheonun";
import {glow,lanternPaths} from "@/lib/lantern";

function Lantern({level,large=false}:{level:number;large?:boolean}){
  return <svg className="cu-lantern" aria-hidden="true" viewBox="0 0 64 92" style={{color:glow[level]}}>
    {lanternPaths(level).map(([fill,d],i)=><path key={i} d={d} fill={fill}/>)}
    {large&&<>
      <path d="M32 0V8M3 16Q16 19 27 9H37Q48 19 61 16M10 25L13 58M54 25L51 58M19 27L21 60H43L45 27M12 61L21 66H43L52 61" stroke="#ffdaa1" strokeWidth="1" fill="none"/>
      <path d="M21 56Q32 50 36 36M29 49L27 39M32 45L41 42" stroke="#713527" strokeWidth="1.2" fill="none"/>
      {[ [36,36],[27,40],[39,43],[25,52] ].map(([x,y],i)=><g key={i} transform={`translate(${x},${y}) scale(${i?0.67:1})`}>
        {[0,72,144,216,288].map(a=><ellipse key={a} cy="-2.6" rx="1.8" ry="2.45" transform={`rotate(${a})`} fill="#b62b2a"/>)}
        <circle r="1.3" fill="#ffe4ad"/>
      </g>)}
    </>}
  </svg>;
}
export function Lamp({value}:{value:Signal}){
  return <span className="cu-lamp" data-level={value.level} title={value.reason}><Lantern level={value.level}/>{lights[value.level].name}</span>;
}

export function SkyBadge({sky,title,period}:{sky?:Sky;title:string;period?:Period}){
  if(!sky||title.includes("월별 흐름"))return null;
  const area=areaFor(title);
  if(combinesWorkAndMoney(title))return <span className="cu-double">{(["재물","일·사업"] as const).map(a=><span key={a}>{a} <Lamp value={signal(sky,period??mainPeriod(sky),a)}/></span>)}</span>;
  if(!period&&area==="종합"&&!/총운|황금기|전환|흐름|기질/.test(title))return null;
  return <Lamp value={signal(sky,period??mainPeriod(sky),area==="종합"?areaOf(sky):area)}/>;
}

function Legend({sky}:{sky:Sky}){
  return <details className="cu-legend">
    <summary>다섯 등불은 어떻게 정하나요?</summary>
    {lights.map((l,i)=><div key={l.name}><Lantern level={i}/>{l.name} · {l.action}</div>).reverse()}
    <p>종합은 재물·일과 사업·인연·생활의 다섯 단계 등급을 같은 비중으로 평균 낸 값이에요. 두 단계의 정중앙이면 평에 가까운 쪽을 택해요. 한 해의 종합과 특정 달의 종합은 각각 그 시기의 글자로 따로 살펴요.</p>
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
        <Lantern level={value.level} large/>
        <div><small>{period.label} · {value.title}</small><strong style={{color:glow[value.level]}}>{light.name} <span>{light.action}</span></strong></div>
      </div>
      {value.breakdown&&<div className="cu-breakdown">{value.breakdown.split(" · ").map(item=><span key={item}>{item}</span>)}</div>}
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
