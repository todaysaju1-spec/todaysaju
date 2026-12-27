"use client";

import {useState} from "react";
import Image from "next/image";
import {ArrowUpRight, ChevronLeft, ChevronRight} from "lucide-react";
import {Lamp} from "./Cheonundo";
import {lights} from "@/lib/cheonun";
import {ticketCost, UNIT_PRICE} from "@/lib/ticket-packages";
import {NEW_YEAR_TITLE} from "@/lib/new-year-reading";
import sample from "@/lib/reading-preview.json";

// Excerpts from the service for one fictional profile. No account, receipt or paid art URL.
const chapters = [
  {name:"연애 풀이",title:"첫 만남의 대화",kind:"theme",image:"/book/love.jpg",action:"연애 풀이 선택하기"},
  {name:"신년사주",title:NEW_YEAR_TITLE,kind:"newYear",image:"/samples/spring.webp",action:"신년사주 선택하기"},
  {name:"대사전",title:"인생 종합 대사전",kind:"guide",image:"/book/garden.jpg",action:"대사전 선택하기"},
  {name:"그림",title:"인연을 담은 두 폭",kind:"theme",image:"/book/water.jpg",action:"연애 풀이 선택하기"},
] as const;
type Kind=typeof chapters[number]["kind"];

function LovePage(){
  return <>
    <small>연애·가족　/　새로운 인연</small>
    <h3>“{sample.question}”</h3>
    <p>{sample.focus}</p>
    <blockquote>{sample.action}</blockquote>
    <details><summary>이 사람의 명식은 어떻게 읽었나요?</summary><p>{sample.nature}</p></details>
    <div className="rp-portrait">
      <Image src="/samples/future.webp" width={96} height={96} alt="부드럽게 웃는 인물을 그린 연필 초상화" unoptimized/>
      <div><b>미래의 인연 얼굴</b><p>‘새로운 인연’을 고르면 명식의 분위기를 담은 상상 초상화도 함께 드려요.</p></div>
    </div>
  </>;
}

function YearPage(){
  const [index,select]=useState(2);
  const month=sample.months[index];
  return <>
    <small>정미년　/　월별 천운도</small>
    <h3>어느 달이 궁금하세요?</h3>
    <div className="rp-months" role="group" aria-label="월별 풀이 선택">
      {sample.months.map(({month,level},i)=><button type="button" key={month} aria-pressed={index===i} onClick={()=>select(i)}>
        {month}월<Lamp value={{level,title:"종합",reason:lights[level].action,tip:""}}/>
      </button>)}
    </div>
    <blockquote aria-live="polite"><b>{month.month}월 · {lights[month.level].action}</b>{month.body}</blockquote>
    <p className="rp-note">등불은 그달에 어떻게 행동할지 정하는 데 참고하세요. 전체 풀이에서는 재물, 일·사업, 인연, 생활도 따로 살펴볼 수 있어요.</p>
  </>;
}

const pages=["표지","십 년의 등불","나의 명식","2027년 해설","타고난 기질과 성향"];
function BookPage(){
  const [page,setPage]=useState(1);
  return <>
    <div className="rp-pages">
      <button aria-label="앞 지면" type="button" disabled={page===0} onClick={()=>setPage(page-1)}><ChevronLeft/></button>
      <b aria-live="polite">{pages[page]}　{page+1} / {pages.length}</b>
      <button aria-label="다음 지면" type="button" disabled={page===pages.length-1} onClick={()=>setPage(page+1)}><ChevronRight/></button>
    </div>
    <a className="rp-sheet" href={`/samples/guide.pdf#page=${page+1}`} target="_blank" rel="noopener">
      <Image width={594} height={880} unoptimized src={`/samples/page-${page+1}.webp`} alt={pages[page]+" 지면 크게 보기"}/>
    </a>
    <a className="rp-pdf" href="/samples/guide.pdf" target="_blank" rel="noopener">발췌본 5쪽 PDF 열기 <ArrowUpRight size={17}/></a>
    <p className="rp-note">2026년에 만든 예시입니다. 내 대사전은 상담한 해부터 10년을 담아 탈퇴 전까지 보관해요.</p>
  </>;
}

function ArtPage(){
  return <>
    <small>연애 풀이　/　그림 보관함</small>
    <h3>이 인연에 어울리는 그림</h3>
    <div className="rp-art">
      <figure><Image src="/samples/rain.webp" alt="여름 계곡의 폭포" width={240} height={534} unoptimized/><figcaption>개운화 · 비 우 雨</figcaption></figure>
      <figure><Image src="/samples/ducks.webp" alt="달빛 아래 원앙 한 쌍" width={240} height={534} unoptimized/><figcaption>길상화 · 화할 화 和</figcaption></figure>
    </div>
    <p>이 명식에는 흙의 기운이 많아요. 마른 땅에 비가 스미듯 대화에 여유가 생기길 바라며 폭포와 ‘雨’를 골랐어요.</p>
    <p>나란히 헤엄치는 원앙에는 서로의 다름을 받아들이며 가까워지길 바라는 마음을 담았어요.</p>
    <p className="rp-note">새 유료 풀이에는 개운화와 길상화를 한 점씩 골라 드려요. 한자와 글귀를 담아 휴대폰 배경화면으로 저장할 수 있어요. 추가 질문은 제외됩니다.</p>
  </>;
}

export default function ReadingPreview({choose}:{choose:(kind:Kind)=>void}){
  const [tab,setTab]=useState(0);
  const {title,image,kind,action}=chapters[tab];
  const cost=ticketCost(kind==="guide"?"guide":false,kind==="newYear");
  return <>
    <div className="rp-tabs" role="group" aria-label="둘러볼 풀이">
      {chapters.map(({name},i)=><button type="button" key={name} aria-pressed={tab===i} onClick={()=>setTab(i)}>{name}</button>)}
    </div>
    <div className="rp-leaves" key={tab} data-page={tab} tabIndex={0} role="region" aria-label={title+" 예시"}>
      <div className="rp-painting" style={{backgroundImage:`url(${image})`}}>
        <div><span>가상 인물의 AI 풀이 발췌</span><strong>{title}</strong></div>
      </div>
      <div className="rp-ink" tabIndex={0} role="region" aria-label={title+" 내용"}>
        {[<LovePage key="love"/>,<YearPage key="annual"/>,<BookPage key="guide"/>,<ArtPage key="art"/>][tab]}
      </div>
    </div>
    <div className="rp-bottom">
      <div><strong>{cost.label} · {(cost.amount*UNIT_PRICE).toLocaleString("ko-KR")}원</strong><span>미리보기는 무료예요</span></div>
      <button type="button" onClick={()=>choose(kind)}>{action}<ChevronRight size={18} aria-hidden="true"/></button>
    </div>
  </>;
}
