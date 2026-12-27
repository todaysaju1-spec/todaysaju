import { splitSajuResultSections, OUTLOOK_HEADING } from "./saju-result-sections";
import type { ReadingChart } from "./reading-chart";

export const lifeInstructions = [
  "기존 소제목과 출력 구분자를 유지하고 각 장 첫 문장은 한 줄에 담길 구체적인 행동으로 시작한다. 2문장마다 빈 줄을 넣는다.",
  "먼저 내 명식에 있는 글자와 그 의미를 일상어로 연결하고, 선택지 두 가지를 비교할 장면과 판단 기준, 그대로 쓸 수 있는 말 한마디, 일주일 후 확인할 신호를 준다.",
  "연애·가족은 직장이나 사업 사례를 쓰지 않는다. 직업과 가족 구성은 추측하지 않는다. 과거 경험, 미래 사건, 확정적인 나이와 성취는 단정하지 않는다.",
  "건강은 하루 일정과 휴식의 균형만 다룬다. 체질·신체 기관·질병·증상·치료·영양·운동 처방을 말하지 않는다. 행운이나 액막이 효과도 보장하지 않는다.",
].join("\n");

// Avoid retaining health predictions in the paid body, archive and suggested questions.
const clinical = /체질|신체|질병|질환|증상|건강운|병원|진단|치료|병에|앓|발병|약해지|취약|다칠|사고수|부상|소화|위장|장염|혈압|혈액|면역|호흡기|심장|폐렴|간장|간담|장부의|간 기능|신장|방광|관절|척추|두통|통증|피로|불면|우울|신경계|불안장애|염증|순환기|당뇨|과로|수명|건강.{0,10}(?:주의|나빠|약하|위험|악화)/;
export function sentences(body:string) {
  return body.split(/\n+|(?<=[.!?。])\s+/).map(s=>s.trim()).filter(Boolean);
}

const titles = ["01. 타고난 기질과 성향", "02. 인생의 황금기", "03. 재물과 직업의 운", "04. 연애와 가족 관계", "05. 생활 리듬과 개운법"];

function chapterIndex(title:string) {
  if (/건강|개운법|생활 리듬/.test(title)) return 4;
  if (/연애|가족|애정/.test(title)) return 3;
  if (/재물|직업/.test(title)) return 2;
  if (/황금기|전성기/.test(title)) return 1;
  if (/여는 글|기질|성향/.test(title)) return 0;
  const number=title.match(/^0?([1-5])[.)]/);
  return number ? Number(number[1])-1 : -1;
}

export function completeLifeReading(text:string) {
  const chapters=splitSajuResultSections(text);
  return titles.every(title=>chapters.some(c=>c.title===title && c.body.trim()));
}

// Earlier books with a preamble sometimes saved two routines instead of chapter 4.
// Reconstruct a labeled exercise from the natal day, without rewriting stored history.
export function bookChapters(front:string, chart?:ReadingChart|null, calendar="") {
  const entries=splitSajuResultSections(front);
  if (entries.filter(e=>e.title===titles[4]).length<2 || entries.some(e=>chapterIndex(e.title)===3)) return entries;
  const day=chart?.pillars[1];
  const actions={
    목:"같이 시작하고 싶은 일을 꺼낼 때 상대가 편한 속도를 물어보세요.",
    화:"반가운 마음을 표현한 뒤 상대가 대답할 여백을 남겨 보세요.",
    토:"늘 맡아 온 가족의 일도 이번에는 둘이 어떻게 나눌지 물어보세요.",
    금:"고민을 듣고 해결책이 떠오를 때, 조언을 원하는지 먼저 물어보세요.",
    수:"상대의 말을 오래 듣고 난 뒤 내 바람도 한 문장으로 전해 보세요.",
  };
  // History stores the calendar but not the original chart. Use only explicit day references.
  const stem=day?.[0].hanja ?? calendar.match(/태어난 날의 윗글자 ([甲乙丙丁戊己庚辛壬癸])/)?.[1];
  const branch=day?.[1].hanja ?? calendar.match(/태어난 날의 ([子丑寅卯辰巳午未申酉戌亥]) 글자/)?.[1];
  const elements:Record<string,keyof typeof actions>={寅:"목",卯:"목",巳:"화",午:"화",丑:"토",辰:"토",未:"토",戌:"토",申:"금",酉:"금",子:"수",亥:"수"};
  const element=day?.[1].element ?? (branch && elements[branch]);
  const examples=splitSajuResultSections(calendar).flatMap(({title,body})=>{
    const year=title.match(/^\d{4}년/)?.[0];
    const relation=body.match(/태어난 날의 . 글자와 이번 (.)의 관계를 ‘(충|육합)’/);
    if(!year || !relation || !branch) return [];
    return [year+"에는 "+branch+"와 "+relation[1]+"의 "+relation[2]+"을 관계를 돌아보는 단서로 삼아 보세요. "+
      (relation[2]==="충"?"가족과 휴일 계획이 엇갈리면, 각자 포기하기 어려운 시간 하나를 먼저 정하고 남은 시간에 함께할 일을 고르세요.":"두 사람이 함께 해 보고 싶은 일을 한 가지씩 적고, 둘 다 편한 날짜에 한 시간만 먼저 해 보세요.")];
  }).slice(0,2);
  const intro=stem && branch && element ? "태어난 날의 두 글자 "+stem+branch+"에서 아래 글자 "+branch+"("+element+")는 가까운 관계를 살피는 자리예요. "+actions[element] : "가까운 사이일수록 상대가 어떤 도움을 바라는지 먼저 물어보세요.";
  return titles.map((title,i)=>{
    const group=entries.filter(e=>chapterIndex(e.title)===i);
    const body=i===3 ? [intro,...examples,"연인이나 가족이 힘든 하루를 이야기하면 “오늘은 그냥 들어 줄까, 같이 방법을 찾아볼까?”라고 건네 보세요. 일주일 후에는 어떤 대화에서 서로의 말을 덜 끊었는지 돌아보세요."].join(" ")
      : i===4 ? group.reduce((a,b)=>a.length>b.body.length?a:b.body,"") : group.map(e=>e.body).join("\n");
    return {id:"chapter-"+i,title:i===3?title+" · 명식으로 보는 실천":title,body};
  }).filter(e=>e.body);
}

export function editLifeReading(raw:string) {
  const [main,questions]=raw.split("@@@");
  const groups=new Map<string,string[]>();
  for(const {title,body} of splitSajuResultSections(main)){
    const heading=titles[chapterIndex(title)]??title;
    if(!groups.has(heading)) groups.set(heading,[]);
    if(body.trim()) groups.get(heading)!.push(body);
  }
  const body=Array.from(groups).map(([heading,parts])=>{
    if(!parts.length) return "";
    const body=parts.join("\n");
    const safe=sentences(body).filter(s=>!clinical.test(s));
    if (heading===titles[4]) {
      // Use a nonclinical exercise instead of inferring physiology from the pillars.
      const routine=safe.filter(s=>/휴식|일정|여유|계획|여백|취미|산책|일기|기록|멈추|쉬어|쉬는|쉴 시간/.test(s)
        && !/섭취|음식|약물|해야만|반드시|확실|증진|건강|몸|치유|운동/.test(s)).slice(0,2);
      return ["## 05. 생활 리듬과 개운법","이번 주에는 가장 바쁜 날에 나를 위한 빈칸을 하나 남겨 보세요.",
        ...routine,
        "일정이 자꾸 밀린다면 약속 사이에 10분을 비워 두세요. 반대로 하루를 시작하기가 어렵다면 기분 좋게 끝낼 수 있는 짧은 취미부터 달력에 넣어 보세요.",
        "일주일 뒤 계획했던 쉼을 실제로 지킨 날을 세어 보세요. 자꾸 미뤘다면 시간을 더 짧게 잡거나 다른 일과 순서를 바꿔 보세요.",
        "사주로 건강 상태를 판단하지 않아요. 이 장은 하루를 돌아보는 생활 제안이에요."].join("\n\n");
    }
    if (!safe.length) return "";
    return "## "+heading+"\n"+safe.join(" ");
  }).filter(Boolean).join("\n\n");
  const next=questions?.split("||").filter(s=>!clinical.test(s)).join("||");
  return body+(next?"\n@@@"+next:"");
}

export function editOutlook(raw:string) {
  const blocks=splitSajuResultSections(raw).map(({title,body})=>{
    const safe=sentences(body).filter(s=>!clinical.test(s));
    if(!safe.length) return "";
    return "## "+(clinical.test(title) || title.length>38 ? "앞으로의 선택" : title)+"\n"+safe.join(" ");
  }).filter(Boolean);
  return blocks.length ? OUTLOOK_HEADING+"\n"+blocks.join("\n\n") : "";
}
