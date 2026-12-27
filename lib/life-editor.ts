import { splitSajuResultSections, OUTLOOK_HEADING } from "./saju-result-sections";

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

export function editLifeReading(raw:string) {
  const [main,questions]=raw.split("@@@");
  const body=splitSajuResultSections(main).map(({title,body},i)=>{
    const heading=i===0 && title==="여는 글"?"01. 타고난 기질과 성향":title;
    const safe=sentences(body).filter(s=>!clinical.test(s));
    if (/건강|개운법|휴식/.test(heading) || i===4) {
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
