"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, BookOpen, ChevronRight, CircleHelp, UserRound, Volume2, VolumeX, X } from "lucide-react";
import { lifePlans, ticketCost, UNIT_PRICE } from "@/lib/ticket-packages";
import { NEW_YEAR_MENU, NEW_YEAR_TITLE } from "@/lib/new-year-reading";
import { choiceLabel, topicOptions, topicExample, type TopicChoice } from "@/lib/topic-options";
import { wantsPortrait } from "@/lib/portrait";
import { fields, stages, normalizeWork, workLabel, type Work } from "@/lib/reading-story";

export type Scene = "login" | "consult" | "input" | "analyzing" | "result";
export type Reading = "daily" | "theme" | "premium" | "guide" | "chart" | "newYear";
export const readingNames = { daily: "오늘의 사주", theme: "주제별 풀이", premium: lifePlans.premium.title, guide: lifePlans.guide.title, chart: "무료 명식표", newYear: NEW_YEAR_TITLE };
const standardPrice = UNIT_PRICE.toLocaleString("ko-KR");
const ReadingPreview = dynamic(()=>import("../saju/ReadingPreview"),{
  loading:()=> <p role="status" className="preview-loading">풀이를 펼치고 있어요…</p>,
});
const examples = [
  "오늘 중요한 결정을 내려도 괜찮을까요?", "그 사람은 저를 어떻게 생각할까요?",
  "이번 달에는 어떤 날을 눈여겨볼까요?", "내년에는 어떤 변화가 찾아올까요?",
  "지금 이직을 준비해도 괜찮을까요?", "돈을 모으려면 어떤 습관을 바꾸면 좋을까요?",
  "새로운 일에 도전하기 좋은 때는 언제일까요?", "좋아하는 사람에게 먼저 다가가도 될까요?",
  "요즘 어떤 생활 습관을 살피면 좋을까요?", "지금은 어떤 일에 집중하면 좋을까요?",
  "올해는 새 사업을 시작하기 좋은 시기일까요?",
];

type Props = {
  scene: Scene;
  navigate: (scene: Scene) => void;
  reading: Reading;
  choose: (reading: Reading) => void;
  themes: { title: string; desc: string }[];
  topic: number;
  selectTopic: (index: number) => void;
  question: string;
  choice: TopicChoice;
  setChoice: (choice: TopicChoice) => void;
  work: Work;
  setWork: (work: Work) => void;
  write: (value: string) => void;
  member: boolean;
  used: boolean;
  reopenToday: () => void;
  standard: number;
  busy: boolean;
  login: () => void;
  history: () => void;
  tickets: () => void;
  children: ReactNode;
};

// A short, inharmonic brass bell, only enabled by the visitor.
function Coin() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
    <circle cx="12" cy="12" r="10.6"/><circle cx="12" cy="12" r="8.3" strokeWidth=".7"/>
    <path d="M9 9h6v6H9zM12 5v2m0 10v2M5 12h2m10 0h2"/>
  </svg>;
}

function WindBell({ scene }: { scene: Scene }) {
  const [audio, setAudio] = useState<AudioContext | null>(null);
  useEffect(() => {
    if (!audio) return;
    let timer: number;
    function ring(ctx: AudioContext) {
      if (ctx.state === "closed") return;
      if (!document.hidden && ctx.state === "running") {
        const now = ctx.currentTime;
        const base = 1190 + Math.random() * 100;
        [1, 2.68, 4.95, 6.7].forEach((ratio, i) => {
          const tone = ctx.createOscillator();
          const gain = ctx.createGain();
          tone.frequency.value = base * ratio;
          gain.gain.setValueAtTime(0.00001, now);
          gain.gain.exponentialRampToValueAtTime(0.038 / (i + 1), now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.00001, now + 3.4 / (1 + i * 0.53));
          tone.connect(gain).connect(ctx.destination);
          tone.start(now);
          tone.stop(now + 3.5);
        });
      }
      timer = window.setTimeout(() => ring(ctx), 7500 + Math.random() * 8000);
    }
    ring(audio);
    return () => window.clearTimeout(timer);
  }, [audio, scene]);
  useEffect(() => () => { void audio?.close(); }, [audio]);

  async function toggle() {
    if (audio) return setAudio(null);
    if (!window.AudioContext) return;
    const ctx = new AudioContext();
    try { await ctx.resume(); setAudio(ctx); } catch { void ctx.close(); }
  }
  return <button className="hk-circle" aria-label={audio ? "풍경 소리 끄기" : "풍경 소리 켜기"} aria-pressed={!!audio} onClick={toggle}>
    {audio ? <Volume2 size={18}/> : <VolumeX size={18}/>}
  </button>;
}

function NewYearSun() {
  return <svg className="hk-sun" viewBox="0 0 100 52" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="49" cy="23" r="16" fill="#df5232" stroke="#ffd593"/>
    <path d="M49 1v3M35 4l2 3M63 4l-2 3M25 12l5 3m43-3-5 3" strokeWidth="1.4"/>
    <path d="M4 23h39m-25-4h19m23 8h34m-29-4h13m-5-4h14"/>
    <path d="M1 41Q10 39 21 30L32 36 43 26 53 32 59 30 77 40 97 43H1" fill="#762b20"/>
    <path d="M21 30l-5 8 9-6m10 8 8-14 2 9 5-4m25 6 7-6 14 9M9 46h37m6 0h33m-51 4h31"/>
  </svg>;
}

function ReadingEmblem({ id }: { id: Exclude<Reading, "chart" | "newYear" | "guide"> }) {
  return <svg className="hk-emblem" viewBox="0 0 48 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
    {id === "daily" && <>
      <path d="M15 21a9 9 0 1 1 18 0M24 3v4m-9-2 2 4M8 12l4 2m21-9-2 4m9 3-4 2"/>
      <path d="M2 26h7l8-6 9 6h10m-13-2 8-5 9 6h6M7 30h16m4 0h13m-23 3h12"/>
    </>}
    {id === "theme" && <>
      <path d="M3 16Q24-7 45 16L24 32ZM11 22q13-14 26 0M9 11l15 21-8-25m8-2v27l8-25m7 4L24 32"/>
      <circle cx="24" cy="31" r="2" fill="currentColor"/>
    </>}
    {id === "premium" && <>
      <path d="M25 4a14 14 0 1 0 12 20A15 15 0 0 1 25 4Z"/>
      <path d="M35 3q.5 7 6 8-5.5 1-6 8-1-7-6-8 5-1 6-8ZM42 18v5m-2.5-2.5h5M9 5v6m-3-3h6"/>
    </>}
  </svg>;
}

function ChoiceSeal({ animate, dial = false }: { animate: boolean; dial?: boolean }) {
  return <>
    {animate && <i className="hk-omen" aria-hidden="true">
      {dial && <svg className="hk-dial" viewBox="-60 -60 120 120" fill="none" stroke="currentColor" strokeWidth=".9">
        <circle r="49"/>
        <circle r="45" strokeDasharray="1 3.712" strokeWidth="3"/>
        <circle r="40"/>
        {Array.from({ length: 12 }, (_, i) =>
          <path key={i} transform={`rotate(${i * 30})`} d="M0-36V-49m0 0-2-3 2-5 2 5Z" fill="currentColor"/>)}
        <path d="M0-40 40 0 0 40-40 0ZM-28-28H28V28H-28Z" opacity=".55"/>
      </svg>}
      <b/><b/><b/><b/><b/>
    </i>}
    <svg className="hk-seal" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="1" stroke="currentColor"/>
      <path d="m5 10 3.5 4Q12 8 16 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </>;
}

function Consultation({ reading, choose, themes, topic, selectTopic, choice, setChoice, question, write, work, setWork, navigate, used, member, login, tickets, busy, reopenToday }: Props) {
  // Replay the ornament even on a repeated selection, keeping focus on the same button.
  const [reveal, setReveal] = useState({ group: "", turn: 0 });
  const life = reading === "premium" || reading === "guide";
  function revealChoice(group: "plan" | "topic") {
    setReveal(previous => ({ group, turn: previous.turn + 1 }));
  }
  const options = topicOptions(choice.category, choice.focus);
  const loveIndex = themes.findIndex(t => t.title === "연애/가족");
  const daily = used ? "저장본 무료" : "하루 1회 무료";
  const example = reading === "newYear" ? "2027년에 새로운 일을 시작하기 좋은 달은 언제일까요?"
    : reading === "theme" ? topicExample(choice, examples[topic]) : reading === "daily" ? topicExample(choice, examples[0]) : examples[9];
  const hint = {
    newYear: `${NEW_YEAR_MENU.desc}을 살펴요. 복채 세 냥(3,000원)을 사용해요.`,
    daily: used ? "저장된 풀이는 무료예요. 새로 풀이할 때만 복채 한 냥을 사용해요." : "오늘의 일과 금전, 인연과 대화, 지금 해 볼 한 가지를 짚어요.",
    theme: themes[topic].desc + "에 관해 살펴요. 복채 한 냥(1,000원)을 사용해요.",
    premium: "받고 싶은 인생 풀이를 하나 골라 주세요.",
    guide: "받고 싶은 인생 풀이를 하나 골라 주세요.",
    chart: "",
  };
  return <>
    <h1>무엇이 가장 마음에 걸리나요?</h1>
    <div className="hk-plans" role="group" aria-label="상담 종류">
      <button className="hk-new-year" aria-pressed={reading === "newYear"} onClick={() => { choose("newYear"); revealChoice("plan"); }}>
        <NewYearSun/>
        <strong>{NEW_YEAR_TITLE}</strong>
        <span>복채 세 냥</span>
        {reading === "newYear" && <ChoiceSeal key={reveal.turn} animate={reveal.group === "plan"} dial/>}
      </button>
      {(["daily", "theme", "premium"] as const).map((id, i) =>
        <button key={id} aria-pressed={reading === id || (id === "premium" && life)} onClick={() => { choose(id === "premium" && life ? reading : id); revealChoice("plan"); }}>
          <ReadingEmblem id={id}/>
          {(reading === id || (id === "premium" && life)) && <ChoiceSeal key={reveal.turn} animate={reveal.group === "plan"} dial/>}
          <strong>{readingNames[id]}</strong><span>{[daily, "복채 한 냥", "복채 5냥 · 10냥"][i]}</span>
        </button>)}
    </div>
    {reading === "theme" && <div className="hk-topics" role="group" aria-label="풀이 주제">
      {themes.map(({ title }, i) => title !== "오늘의 운세" &&
        <button key={title} aria-pressed={topic === i} onClick={() => { selectTopic(i); revealChoice("topic"); }}>
          {title}{topic === i && <ChoiceSeal key={reveal.turn} animate={reveal.group === "topic"}/>}
        </button>)}
    </div>}
    {reading === "theme" && loveIndex > 0 && <button type="button" className="hk-portrait-entry"
      aria-pressed={wantsPortrait(choice)} onClick={() => {
        selectTopic(loveIndex);
        if (!wantsPortrait(choice)) setChoice({category:"연애/가족",focus:"새로운 인연",detail:""});
        revealChoice("topic");
      }}>
      <span>미래의 인연 얼굴</span><small>연애 풀이 포함 · 복채 한 냥</small>
    </button>}
    <p className="hk-hint" aria-live="polite">
      <span key={reveal.turn} className={reveal.group ? "hk-reveal" : undefined}>{hint[reading]}</span>
    </p>
    {life && <fieldset className="hk-life-plans">
      <legend className="sr-only">인생 풀이 선택</legend>
      {(["premium","guide"] as const).map(id => <label key={id}>
        <input type="radio" name="life-plan" value={id} checked={reading === id}
          aria-label={lifePlans[id].title + " · " + ticketCost(id,false).label} onChange={() => choose(id)}/>
        <span>
          <strong>{lifePlans[id].title}</strong>
          <b>복채 {lifePlans[id].amount}냥</b>
          <span>{id === "premium"
            ? "타고난 기질과 전환기, 직업·재물, 연애·가족, 건강을 종합해 풀어요. 상대 정보를 적으면 궁합도 살펴요."
            : "인생 사주에 생애 전환기와 10년 연표, 해마다 살펴볼 두 달과 실천법을 더해요. 탈퇴 전까지 보관하고 삽화가 담긴 PDF로 소장할 수 있어요."}</span>
        </span>
      </label>)}
      <p aria-live="polite">{lifePlans[reading].title} 선택 · {ticketCost(reading,false).label}({(lifePlans[reading].amount * UNIT_PRICE).toLocaleString("ko-KR")}원)
        {reading === "guide" && " · 5냥을 따로 내지 않아요."}</p>
    </fieldset>}
    {reading === "daily" && used && <button className="hk-gold hk-saved" onClick={reopenToday} disabled={busy}>
      <BookOpen size={20}/>오늘 받은 풀이 다시 읽기 · 무료
    </button>}
    {options ? <fieldset className="hk-life">
      <legend>{options.legend} <span>선택</span></legend>
      <div>
        <select aria-label={options.focus} value={choice.focus}
          onChange={e => {
            const focus = e.target.value;
            const valid = topicOptions(choice.category, focus)?.details.includes(choice.detail);
            if (question === example) write("");
            setChoice({ category: choice.category, focus, detail: valid ? choice.detail : "" });
          }}>
          <option value="">{options.focus}</option>
          {options.choices.map(name => <option key={name}>{name}</option>)}
        </select>
        <select aria-label={options.detail} value={choice.detail}
          onChange={e => { if (question === example) write(""); setChoice({ ...choice, detail: e.target.value }); }}>
          <option value="">{options.detail}</option>
          {options.details.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <p>{reading === "daily" ? used ? "선택한 내용은 새로 풀이할 때만 반영돼요. 저장된 풀이는 바뀌지 않아요." : "고른 일정에 맞춰 오늘 해 볼 일을 짚어요. 비워 두면 하루 전반을 살펴요." : "고른 내용을 중심으로 풀어드려요. 더 자세한 사연은 아래에 적어 주세요."}</p>
    </fieldset> : <fieldset className="hk-life">
      <legend>지금 하는 일과 상황 <span>선택</span></legend>
      <div>
        <select aria-label="관심 분야나 직업" value={work.field ?? ""} onChange={e => setWork(normalizeWork({ ...work, field: e.target.value }))}>
          <option value="">직업·관심 분야</option>
          {Object.keys(fields).map(name => <option key={name}>{name}</option>)}
        </select>
        <select aria-label="현재 상황" value={work.stage ?? ""} onChange={e => setWork(normalizeWork({ ...work, stage: e.target.value }))}>
          <option value="">현재 상황</option>
          {Object.keys(stages).map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <p>선택하면 그 상황에 맞춰 풀어드려요. 목록에 없는 일은 고민에 적어 주세요.</p>
    </fieldset>}
    {wantsPortrait(choice) && <fieldset className="hk-life hk-face-choice">
      <legend>미래의 인연 얼굴 <span>상상화 한 점</span></legend>
      <div>
        <select aria-label="초상화에 담을 인물" value={choice.portrait ?? ""}
          onChange={e => setChoice({ ...choice, portrait: e.target.value as TopicChoice["portrait"] })}>
          <option value="">인물은 맡길게요</option>
          <option value="f">여성 초상</option>
          <option value="m">남성 초상</option>
        </select>
      </div>
      <p>태어난 날의 기운에 맞춰 AI로 그린 연필 초상화 중 한 점을 골라요. 실제 인연의 외모를 예측할 수는 없어요.</p>
    </fieldset>}
    <div className="hk-question">
      <div>
        <label htmlFor="hk-concern">상담에 참고할 고민 <span>선택</span></label>
        {!question.trim() && <button onClick={() => write(example)}>예시 넣기</button>}
      </div>
      <textarea id="hk-concern" rows={2} maxLength={200} value={question} onChange={e => write(e.target.value)} placeholder={example}/>
    </div>
    {!member && (reading !== "daily" || used)
      ? <button className="hk-gold" onClick={login}>로그인하고 이어가기 <ChevronRight size={19}/></button>
      : <button className="hk-gold" onClick={() => navigate("input")}>
        {reading === "daily" ? used ? "새로 풀이하기 · 복채 한 냥" : "오늘의 사주 무료로 시작하기" : life ? lifePlans[reading].title + " 정보 입력하기" : "사주 정보 입력하기"} <ChevronRight size={19}/>
      </button>}
    <div className="hk-links">
      <button onClick={() => { choose("chart"); navigate("input"); }}><BookOpen aria-hidden="true"/> 무료 명식표 보기</button>
      {!member && !used && reading === "daily" && <button onClick={login}><UserRound aria-hidden="true"/> 회원 로그인</button>}
      {member && <button onClick={tickets}><Coin/> 복채 충전</button>}
    </div>
  </>;
}

export default function HanokHouse(props: Props) {
  const { scene, navigate, reading, member, used, login, history, tickets, busy, standard } = props;
  const garden = scene === "login";
  const locked = busy || scene === "analyzing";
  const guide = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const [previewOpen,setPreviewOpen]=useState(false);
  function openPreview(){
    preview.current?.showModal();
    setPreviewOpen(true);
  }
  function selectPreview(kind:"theme"|"guide"|"newYear"){
    preview.current?.close();
    props.choose(kind);
    if(kind==="theme"){
      const index=props.themes.findIndex(t=>t.title==="연애/가족");
      if(index>=0){
        props.selectTopic(index);
        if(!wantsPortrait(props.choice))props.setChoice({category:"연애/가족",focus:"새로운 인연",detail:""});
      }
    }
    move("consult");
  }
  const [crossing, setCrossing] = useState(false);
  const transition = useRef<number[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => () => transition.current.forEach(window.clearTimeout), []);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (scene !== "login") panel.current?.focus({ preventScroll: true });
  }, [scene]);

  function move(next: Scene) {
    if (locked || crossing || scene === next) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (!garden && next !== "login")) {
      navigate(next);
      return;
    }
    setCrossing(true);
    transition.current = [
      window.setTimeout(() => navigate(next), 430),
      window.setTimeout(() => setCrossing(false), 1050),
    ];
  }
  const back = scene === "consult" ? "login" : "consult";
  return (
    <div className="hk-house" data-scene={scene}>
      <div className="hk-scenery" aria-hidden="true">
        <div className="hk-garden"/><div className="hk-study"/>
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
          left: (3 + i * 37 % 92) + "%", top: (44 + i * 19 % 54) + "%",
          width: 1 + i % 3, animationDuration: 4 + i % 6 + "s", animationDelay: -i * 0.69 + "s"
        }}/>)}
      </div>
      <header className="hk-header">
        <button className="hk-logo" onClick={() => move("login")} aria-label="오늘의사주 PRO 마당으로" disabled={locked}>
          <svg viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" aria-hidden="true">
            <path d="M10 19a12 12 0 0 1 24 0M3 19q7 3 19-6 12 9 19 6M4 22q7 4 18-3 11 7 18 3M11 24v10m22-10v10M7 35h30M17 34v-9h10v9m-5-9v9m-5-5h10M22 10v3M3 19l-1-2m39 2 1-2"/>
          </svg>오늘의사주<b>PRO</b>
        </button>
        <nav aria-label="사주관 메뉴">
          <WindBell scene={scene}/>
          <button aria-label="이용 안내" onClick={() => guide.current?.showModal()}><CircleHelp size={17}/><span>이용 안내</span></button>
          {member && <button className="hk-tickets" aria-label={`복채 충전, 보유 ${standard}냥`} disabled={locked} onClick={tickets}>
            <Coin/><span>복채 {standard}냥</span>
          </button>}
          <button aria-label={member ? "마이페이지" : "로그인"} onClick={member ? history : login} disabled={locked}><UserRound size={17}/><span>{member ? "마이페이지" : "로그인"}</span></button>
        </nav>
      </header>
      {garden ? (
        <section className="hk-welcome">
          <h1>달빛 아래,<br/><span>마음을 묻다</span><small aria-hidden="true">運</small></h1>
          <p>오늘 밤, 어떤 고민을 안고 오셨나요?<span>차 한 잔 곁에 두고 당신의 사주를 펼쳐 볼게요.</span></p>
          <div>
            <button className="hk-gold" onClick={() => move("consult")} disabled={locked || crossing}>
              사주관 들어가기
              <svg width="30" height="18" viewBox="0 0 30 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M1 10h27l-8-7"/></svg>
            </button>
            <button className="hk-new-year" onClick={() => { props.choose("newYear"); move("consult"); }} disabled={locked || crossing}>
              <NewYearSun/>{NEW_YEAR_TITLE}<ChevronRight size={18}/>
            </button>
            <button className="preview-invite" type="button" aria-haspopup="dialog" onClick={openPreview} disabled={locked||crossing}>
              <BookOpen size={21} aria-hidden="true"/>풀이 미리보기<ChevronRight size={17} aria-hidden="true"/>
            </button>
            <p><Coin/> {used ? "오늘 받은 풀이와 명식표는 다시 봐도 무료" : member ? "오늘의 사주 하루 1회 무료 · 명식표 무료" : "로그인 없이 오늘의 사주 하루 1회 무료"}</p>
          </div>
        </section>
      ) : (
        <div className="hk-desk" key={scene} ref={panel} tabIndex={-1}>
          {scene !== "analyzing" && <button className="hk-back" disabled={locked} onClick={() => move(back)}>
            <ArrowLeft size={16}/>{back === "login" ? "마당으로" : "상담 선택으로"}
          </button>}
          {scene === "consult" && <Consultation {...props}/>}
          {scene === "input" && <>
            <p className="hk-brow">{wantsPortrait(props.choice) ? "미래의 인연 얼굴 · 연애 풀이" : reading === "theme" ? props.themes[props.topic].title : readingNames[reading]}</p>
            <h1>태어난 날을 알려주세요</h1>
            {(reading === "theme" || reading === "daily") && choiceLabel(props.choice) && <p className="hk-hint">{choiceLabel(props.choice)}
              {wantsPortrait(props.choice) && (props.choice.portrait === "f" ? " · 여성 초상" : props.choice.portrait === "m" ? " · 남성 초상" : " · 인물 자동 선택")}
            </p>}
            {reading !== "chart" && workLabel(props.work) && <p className="hk-hint">{workLabel(props.work)}</p>}
            {reading !== "chart" && props.question.trim() && <p className="hk-hint">“{props.question.trim()}”</p>}
          </>}
          {props.children}
        </div>
      )}
      {crossing && <div className="hk-doors" aria-hidden="true"><i/><i/></div>}
      <dialog className="preview-dialog" ref={preview} aria-labelledby="preview-title" onClose={()=>setPreviewOpen(false)}
        onClick={e=>{if(e.target===e.currentTarget)preview.current?.close();}}>
        <div className="preview-frame">
          <header><h2 id="preview-title"><BookOpen size={21} aria-hidden="true"/>풀이 미리보기</h2>
            <button type="button" aria-label="미리보기 닫기" onClick={()=>preview.current?.close()}><X size={23}/></button>
          </header>
          {previewOpen&&<ReadingPreview choose={selectPreview}/>}
        </div>
      </dialog>
      <dialog className="hk-guide hk-paper" ref={guide} aria-labelledby="hk-guide-title">
        <button aria-label="안내 닫기" onClick={() => guide.current?.close()}><X size={22}/></button>
        <h2 id="hk-guide-title">사주관 이용 안내</h2>
        <h3>무료 명식표와 오늘의 사주</h3>
        <p>이름과 생년월일을 입력하면 명식표를 무료로 볼 수 있어요. 오늘의 사주 풀이는 하루 한 번 무료예요.</p>
        <h3>복채 한 냥 · {standardPrice}원</h3>
        <p>주제별 풀이 한 가지, 오늘의 사주 새로 풀이, 추가 질문에 각각 한 냥씩 사용해요. 저장된 풀이는 무료로 다시 읽을 수 있어요.</p>
        <h3>{NEW_YEAR_TITLE} · 세 냥 (3,000원)</h3>
        <p>열두 달의 흐름과 정미년 특별 그림을 담았어요. 복채가 두 냥 있다면 한 냥만 더 충전하세요.</p>
        <h3>인생 사주 · 다섯 냥 (5,000원)</h3>
        <p>기질과 전환기, 직업과 재물, 관계와 건강을 종합해 풀이해요. 궁합이 궁금하다면 상대 정보도 함께 입력해 주세요.</p>
        <h3>인생 종합 대사전 · 열 냥 (10,000원)</h3>
        <p>인생 사주에 생애 시기별 해설, 10년 연표와 해마다 짚어 볼 두 달, 내 풀이 검색과 명리 용어 풀이를 더해요. 마이페이지의 사주 보관함에서 탈퇴 전까지 다시 읽고 무료로 PDF를 저장할 수 있어요.</p>
        <h3>미래의 인연 얼굴 · 한 냥 (1,000원)</h3>
        <p>주제별 풀이에서 ‘미래의 인연 얼굴’을 눌러 보세요. ‘연애/가족’에서 ‘새로운 인연’을 선택해도 같은 연애 풀이와 상상화를 받아요.</p>
        <p>복채로 새 풀이를 받으면 두 폭의 그림을 골라 드려요. 개운화에는 명식에 어울리는 한자와 상담 주제에 맞춘 글귀를, 길상화에는 이번 고민에 담긴 소망을 담아요.</p>
        <p>2027 신년사주에는 정미년 특별 그림도 함께 드려요. ‘나의 그림 보관함’에서 언제든 휴대폰 배경화면으로 저장할 수 있어요.</p>
        <p>무료 사주에는 그림이 없어요. 추가 질문은 기존 풀이를 이어가며 새 그림을 드리지 않아요.</p>
        <p>유료 풀이는 로그인 후 이용권 사용을 확인해야 시작돼요. AI 풀이 내용은 참고용으로만 살펴주세요.</p>
        {member && <p>복채를 {standard}냥 보유하고 있어요.</p>}
        <button className="hk-gold" disabled={locked} onClick={() => { guide.current?.close(); if (garden) move("consult"); }}>
          {garden ? "사주관 들어가기" : "돌아가기"}
        </button>
      </dialog>
    </div>
  );
}
