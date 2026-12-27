"use client";

import { useMemo, useState, useRef } from "react";
import type { ResultSection } from "@/lib/saju-result-sections";
import { sentences } from "@/lib/life-editor";
import { archivedChart, paintings, unpackBook } from "@/lib/life-book";
import { BookDownload, YearMap } from "./BookTools";
import LifeGuide from "./LifeGuide";
import type { ReadingChart } from "@/lib/reading-chart";
import { terms, subjects } from "@/lib/book-terms";
import ReadingOverview from "./ReadingOverview";
import { Cheonundo, CycleBadge, SkyBadge } from "./Cheonundo";
import { annual, type Sky } from "@/lib/cheonun";


export function Paragraphs({body}:{body:string}) {
  const parts=sentences(body);
  const output=[];
  for(let i=1;i<parts.length;i+=2) output.push(parts.slice(i,i+2).join(" "));
  return <div className="lb-prose">
    <p><strong>{parts[0]}</strong></p>
    {output.map((p,i)=><p key={i}>{p}</p>)}
  </div>;
}

function Notes({entry}:{entry:ResultSection}) {
  return <div className="lb-notes">
    {entry.body.split(/\n+/).map((line,index)=>{
      const [label,...value]=line.split(" · ");
      if (!value.length || label.length>15) return <p key={index}>{line}</p>;
      const practical=/해 볼 일|한 달 뒤|준비할 일|돌아볼 질문|전환점/.test(label);
      return <p key={index} className={practical?"lb-task":undefined}><b>{label}</b>{value.join(" · ")}</p>;
    })}
  </div>;
}

function Essays({entries,illustrate=false,sky}:{entries:ResultSection[];illustrate?:boolean;sky?:Sky}) {
  return <>{entries.map((e,i)=><details key={e.id} open={i===0} className="lb-entry">
    <summary><span>{e.title}</span><SkyBadge sky={sky} title={e.title}/></summary>
    {illustrate && paintings[i] && <div className="lb-painting" role="img" aria-label={paintings[i][1]}
      style={{backgroundImage:"url(/book/"+paintings[i][0]+".jpg)",backgroundPosition:"center "+paintings[i][2]+"%"}}/>}
    <Paragraphs body={e.body}/>
  </details>)}</>;
}

const pages=["첫 장","생애","10년","분야별","찾기"];
export default function LifeBook({text,chart}:{text:string;chart?:ReadingChart|null}) {
  const content=useMemo(()=>unpackBook(text,chart),[text,chart]);
  const {years,yearNote,lifeNote,cycles,chapters,outlook,sky}=content;
  const displayChart=chart??archivedChart(content);
  const [page,setPage]=useState(0);
  const [selected,select]=useState(0);
  const [cycleId,setCycleId]=useState("");
  const [query,setQuery]=useState("");
  const book=useRef<HTMLElement>(null);
  const current=cycles.find(e=>e.body.startsWith("지금 ·"));
  const next=cycles.find(e=>e.body.startsWith("앞으로 ·"));
  const summary=outlook[0]??chapters[0];
  const q=query.trim();
  const matches=q?[...chapters,...outlook,...years,...cycles].filter(e=>(e.title+e.body).includes(q)):[];
  const go=(i:number)=>{
    setPage(i);
    requestAnimationFrame(()=>book.current?.scrollIntoView({block:"start"}));
  };
  const focus=years[selected];
  if(!outlook.length) return <article className="lb">
    <BookDownload book={content}/><LifeGuide text={text} expanded/><Essays entries={chapters} illustrate/>
  </article>;
  return <article className="lb" ref={book} aria-label="나의 인생 종합 대사전">
    <nav aria-label="대사전 목차">
      {pages.map((p,i)=><button type="button" key={p} aria-pressed={i===page} onClick={()=>go(i)}>{p}</button>)}
    </nav>
    {page===0 && <>
      <div className="lb-cover">
        <small>나의 대운 <i aria-hidden="true">運</i></small>
        {[current,next].map((cycle,i)=>cycle&&<button key={cycle.title} onClick={()=>{setCycleId(cycle.id);go(1);}}>
          <span>{i?"다음":"현재"} · {cycle.title.split(" · ")[0]}　{cycle.body.split(" · ")[1]}</span>
          <strong>{cycle.title.split(" · ")[1]} <em>›</em></strong>
        </button>)}
        {!current&&!next&&<button onClick={()=>go(1)}>지나온 생애 흐름 펼치기 ›</button>}
      </div>
      <h3>십 년의 갈림길</h3>
      {summary && <Paragraphs body={sentences(summary.body).slice(0,3).join(" ")}/>}
      <BookDownload book={content}/>
      {sky&&<Cheonundo sky={sky} openYear={i=>{select(i);go(2);}}/>}
      <YearMap years={years} open={i=>{select(i);go(2);}}/>
      <button className="lb-link" onClick={()=>go(2)}>10년 종합 해설과 연도별 풀이 <b>›</b></button>
      {displayChart && <ReadingOverview chart={displayChart}/>}
      <button className="lb-link" onClick={()=>go(3)}>기질부터 생활 리듬까지 다섯 장 읽기 <b>›</b></button>
    </>}
    {page===1 && <>
      <h3>나의 생애 흐름</h3>
      <p className="lb-note">{lifeNote?.body}</p>
      {cycles.map(e=><details key={e.id} open={cycleId ? e.id===cycleId : e===(current??next)} className="lb-entry lb-period">
        <summary><span>{e.title.replace(" · ","\n")}</span><CycleBadge title={e.title} sky={sky}/>{e===current&&<small>현재</small>}</summary>
        <Notes entry={e}/>
      </details>)}
    </>}
    {page===2 && <>
      <h3>해마다 달라지는 선택</h3>
      <div className="lb-years" role="group" aria-label="연도 선택">
        {years.map((e,i)=><button key={e.id} aria-pressed={i===selected} onClick={()=>select(i)}>{e.title.slice(0,4)}</button>)}
      </div>
      {focus&&<section className="lb-year" aria-live="polite">
        <h4>{focus.title} <SkyBadge sky={sky} period={annual(Number(focus.title.slice(0,4)))} title=""/></h4>
        <Notes entry={focus}/>
      </section>}
      {sky&&focus&&<Cheonundo key={focus.title} sky={sky} year={Number(focus.title.slice(0,4))}/>}
      <details className="lb-entry"><summary>두 달을 고른 기준</summary><p className="lb-note">{yearNote?.body}</p></details>
      <h3>십 년의 갈림길</h3>
      <Essays entries={outlook}/>
    </>}
    {page===3 && <>
      <h3>내 삶을 읽는 다섯 장</h3>
      {sky&&<p className="lb-note">등불은 상담 당시 대운을 기준으로 읽어요.</p>}
      <Essays entries={chapters} illustrate sky={sky}/>
    </>}
    {page===4 && <>
      <h3>내 풀이에서 찾기</h3>
      <input type="search" aria-label="내 풀이와 명리 용어 검색" value={query} onChange={e=>setQuery(e.target.value)} placeholder="예) 2027년, 가족, 정관"/>
      {q&&<><p className="lb-note" role="status">풀이 {matches.length}곳 · 용어 {terms.filter(t=>t.join(" ").includes(q)).length}개</p>
        {matches.map((e,i)=><details className="lb-entry" key={q+i} open={i===0}><summary>{e.title}</summary>
          {(years.includes(e)||cycles.includes(e))?<Notes entry={e}/>:<Paragraphs body={e.body}/>}</details>)}</>}
      {!q&&<><p className="lb-note">궁금한 대목을 찾아 일상에서 한 번 해 보세요.</p>
        {subjects.map(([label,pattern,exercise],i)=>{
          const entry=chapters[[0,1,2,2,3,4][i]];
          if(!entry)return null;
          const excerpt=sentences(entry.body).filter(s=>pattern.test(s)).slice(0,2).join(" ");
          return <details key={label} className="lb-entry"><summary>{label}</summary>
            <Paragraphs body={excerpt || sentences(entry.body)[0]}/><p className="lb-term"><b>해 볼 일</b> {exercise}</p></details>;
        })}</>}
      <h3>명리 용어 풀이</h3>
      {terms.filter(t=>t.join(" ").includes(q)).map(([name,value])=><p key={name} className="lb-term"><b>{name}</b> {value}</p>)}
    </>}
    {page>0&&<button className="lb-link" onClick={()=>go(0)}>첫 장으로 돌아가기 <b>↑</b></button>}
  </article>;
}
