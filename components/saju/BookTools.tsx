"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { yearCue, type Book } from "@/lib/life-book";

export function BookDownload({book}:{book:Book}) {
  const [state,setState]=useState<"idle"|"loading"|"error">("idle");
  const [file,setFile]=useState("");
  const name="오늘의사주-인생종합대사전"+(book.years[0]?"-"+book.years[0].title.slice(0,4):"")+".pdf";
  useEffect(()=>()=>{if(file) URL.revokeObjectURL(file);},[file]);
  const prepare=async()=>{
    setState("loading");
    try {
      const {makeBookPdf}=await import("@/lib/book-pdf");
      const bytes=await makeBookPdf(book);
      const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:"application/pdf"}));
      setFile(url);
      const a=document.createElement("a");
      a.href=url;a.download=name;a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove();
      setState("idle");
    } catch {setState("error");}
  };
  return <div className="lb-export">
    {file?<a download={name} href={file}><Download size={18}/> PDF 다시 저장</a>:
      <button type="button" disabled={state==="loading"} onClick={prepare}><Download size={18}/>
        {state==="loading"?"글꼴과 삽화를 담고 있어요…":state==="error"?"PDF 다시 만들기":"대사전 PDF 소장하기"}</button>}
    <small role="status">{state==="error"?"PDF를 만들지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.":
      file?<a href={file} target="_blank" rel="noopener">PDF 열기 · 휴대폰에서는 공유 메뉴에서 파일로 저장하세요.</a>:
      "탈퇴 전까지 장기 보관 · PDF 저장은 횟수 제한 없이 무료예요."}</small>
  </div>;
}

export function YearMap({years,open}:{years:Book["years"];open:(i:number)=>void}) {
  return <div className="lb-map">
    <h3>십 년을 한눈에</h3>
    <p>연도를 누르면 그해의 풀이가 열려요. 붉은 선은 대운이 바뀌는 해예요.</p>
    <div><span>연도</span><span>올해의 초점</span><span>함께 조율</span><span>다시 점검</span></div>
    {years.map((year,i)=>{
      const cue=yearCue(year);
      return <button key={year.id} type="button" data-turn={cue.change} onClick={()=>open(i)}>
        <b>{cue.date.slice(0,4)}{cue.change&&<small>전환</small>}</b><span>{cue.theme}</span><span>{cue.join}</span><span>{cue.adjust}</span>
      </button>;
    })}
  </div>;
}
