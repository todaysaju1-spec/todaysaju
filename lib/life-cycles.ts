import { CYCLE_HEADING } from "./saju-result-sections";
import type { calculateSaju } from "ssaju";

type Chart = ReturnType<typeof calculateSaju>;
type Cycle = Chart["daeun"]["list"][number];
const words = {
  비견: ["독립과 자기 기준","다른 사람의 속도에 휩쓸리지 않고 내 몫을 정하는 힘","혼자 결정할 일과 함께 정할 일을 구분해 보세요.","나에게 맞는 속도는 언제 알게 됐나요?","결정을 뒤집은 횟수가 줄었는지 살펴보세요."],
  겁재: ["협업과 경계","여럿이 가진 자원을 함께 쓰는 힘","일을 나눌 때 맡을 사람과 끝낼 날을 함께 적어 두세요.","함께할 때 내 몫이 지나치게 컸던 적은 없나요?","같은 일을 두 사람이 반복하지 않는지 점검하세요."],
  식신: ["연습과 결실","익숙한 기술을 꾸준히 갈고닦는 힘","잘하고 싶은 일을 작게 나눠 매주 한 번 결과물로 남겨 보세요.","내 손으로 만든 것 중 무엇이 오래 남았나요?","한 달 뒤 처음과 마지막 결과물의 차이를 비교해 보세요."],
  상관: ["표현과 개선","당연하게 여기던 방식을 바꾸자고 말하는 힘","바꾸고 싶은 일은 직접 해 본 대안과 함께 꺼내 보세요.","내 의견을 편하게 말할 수 있었던 상대는 누구였나요?","상대가 수긍한 부분과 아직 의견이 다른 부분을 구분해 보세요."],
  편재: ["기회와 선택","흩어진 자원을 엮어 새로운 가능성을 찾는 힘","새 제안 하나를 받아들인다면 대신 내려놓을 일도 하나 정하세요.","넓힌 일 중 계속하고 싶었던 일은 무엇이었나요?","새 활동에 들인 시간과 실제로 남은 것을 비교해 보세요."],
  정재: ["살림과 축적","반복되는 작은 결실을 모아 생활의 기반을 다지는 힘","고정 지출과 나를 위한 지출을 나눠 한 달치만 적어 보세요.","작은 약속을 지켜 가장 뿌듯했던 때를 떠올려 보세요.","예상과 실제 지출이 가장 달랐던 항목을 확인하세요."],
  편관: ["결단과 분담","갑작스러운 요구 앞에서 우선순위를 세우는 힘","기한이 겹칠 때는 꼭 지킬 한 가지와 미룰 한 가지를 먼저 알리세요.","혼자 감당하기 벅찬 순간에 어떤 도움이 필요했나요?","급한 부탁 때문에 취소한 개인 약속이 몇 번이었는지 세어 보세요."],
  정관: ["약속과 신뢰","역할과 책임을 분명하게 정하는 힘","중요한 약속은 서로 어떻게 이해했는지 각자 한 문장으로 말해 보세요.","내가 지키고 싶어서 고른 규칙은 무엇이었나요?","약속을 다시 설명해야 하는 일이 줄었는지 확인하세요."],
  편인: ["관찰과 재해석","익숙한 문제에서 남이 놓친 단서를 발견하는 힘","막힌 문제 하나를 다른 분야의 사람에게 설명하고 새로운 질문 하나를 받아 보세요.","관점을 바꾸자 풀린 문제는 무엇이었나요?","더 찾아본 자료 중 실제로 써먹은 것만 남겨 보세요."],
  정인: ["배움과 돌봄","도움을 받아들이고 배운 것을 내 것으로 만드는 힘","배운 방법 하나를 다음 날 내 말로 다시 설명해 보세요.","어떤 사람의 말이 나를 다시 시작하게 했나요?","받은 조언 가운데 생활에 정착한 것이 있는지 돌아보세요."],
} as const;

export function meaning(key: string) {
  if (!Object.hasOwn(words,key)) throw new Error("Unrecognized ten god");
  return words[key as keyof typeof words];
}

const pillars = [["day","태어난 날","가까운 관계"],["month","태어난 달","일상과 일"],["hour","태어난 시각","오래 키워 갈 계획"],["year","태어난 해","가족과 주변 환경"]] as const;
export const unions = ["子丑","寅亥","卯戌","辰酉","巳申","午未"];
export const clashes = ["子午","丑未","寅申","卯酉","辰戌","巳亥"];

// Show one verifiable comparison. A repeated branch is not a prediction.
export function compareBranch(chart:Chart, branch:string, known:boolean) {
  const positions = pillars.filter(([p])=>known || p!=="hour");
  for (const [pairs,name,idea] of [
    [clashes,"충","기존 방식과 다른 요구가 만날 때 무엇을 조정할지"],
    [unions,"육합","서로 필요한 것을 맞바꿀 여지가 어디에 있는지"],
    [null,"반복","익숙한 선택을 이번에도 되풀이할지"],
  ] as const) {
    const found = positions.find(([p])=>{
      const other = chart.pillarDetails[p].branch;
      return pairs ? other !== branch && pairs.some(pair=>pair.includes(branch)&&pair.includes(other)) : other===branch;
    });
    if (found) {
      const [p,when,area]=found;
      return when+"의 "+chart.pillarDetails[p].branch+" 글자와 이번 "+branch+"의 관계를 ‘"+name+"’으로 읽어요. "+area+"에서 "+idea+" 살펴보세요.";
    }
  }
  return "태어난 달의 "+chart.pillarDetails.month.branch+" 글자와 이번 "+branch+" 사이에 직접적인 육합이나 충은 없어요. 두 글자만으로 변화를 예상하기보다 일상에서 아래 기준을 시험해 보세요.";
}

export function cycleNotes(chart:Chart, start:number, known:boolean) {
  const cycles=chart.daeun.list;
  const first = cycles[0];
  const out = [CYCLE_HEADING,"대운은 약 10년씩 이어지는 삶의 배경이에요. 태어난 때부터 첫 대운 전까지는 별도로 보고, 지나온 시기는 기억을 돌아보는 질문으로 읽어 주세요. 나이는 대운표의 시작 연도를 따르므로 생일 기준 만 나이와 다를 수 있어요. 구간은 추정치이며 수명이나 사건을 뜻하지 않아요."];
  if(first && first.startYear>chart.input.year) {
    out.push("## "+chart.input.year+"~"+(first.startYear-1)+"년 · 첫 대운 전\n태어난 달의 기둥 · "+chart.pillars.month+"\n돌아볼 질문 · 처음 무언가를 배울 때 편했던 환경을 떠올려 보세요. 곁에서 보여 주는 사람과 혼자 해 볼 시간 중 무엇이 더 필요했나요?");
  }
  for(const [i,d] of cycles.entries()){
    if(i>=8 && d.startYear>start+19) break;
    const a=meaning(d.stemTenGod),b=meaning(d.branchTenGod);
    const state=d.startYear>start?"앞으로":d.startYear+10>start?"지금":"지나온 길";
    const prev=cycles[i-1];
    const change=prev ? "앞선 "+prev.ganzhi+" 대운의 ‘"+meaning(prev.stemTenGod)[0]+"’에서 ‘"+a[0]+"’으로 초점이 옮겨가요." : "";
    out.push(["## "+d.startYear+"~"+(d.startYear+9)+"년 · "+a[0],
      state+" · "+d.ganzhi+" 대운 · "+d.stemTenGod+" / "+d.branchTenGod+" · "+d.startAge+"~"+d.endAge+"세",
      "두 기운 · "+a[1]+(d.stemTenGod===d.branchTenGod?"이 두 글자에 거듭 나타나요.":"과 "+b[1]+"을 함께 읽어요."),
      "내 명식 · "+compareBranch(chart,d.branch,known),
      change && "달라지는 점 · "+change,
      state==="지나온 길"?"돌아볼 질문 · "+b[3]: "준비할 일 · "+b[2],
    ].filter(Boolean).join("\n"));
  }
  return out.join("\n\n");
}

export function cycleFor(cycles:Cycle[], year:number) {
  return cycles.find(d=>d.startYear<=year && year<d.startYear+10);
}
