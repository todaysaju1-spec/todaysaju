import { splitSajuResultSections } from "./saju-result-sections";

// Match the actual advice, excluding universal headings and the model's suggested questions.
const themes = [
  ["사업운", /동업|창업|사업|매장|사업자|거래처|매출|사업 확장|공동 대표/g,
    "혼자 결정할 일과 함께할 일을 어떻게 나눌까요?", "사업에서 내가 맡기 좋은 역할과 동업 전에 맞춰 볼 조건을 짚어 드려요."],
  ["직업운", /이직|퇴사|직장|승진|면접|취업|부서|커리어|마감|업무|직무|일의 순서/g,
    "내게 맞는 일의 방식은 무엇일까요?", "어떤 환경에서 강점이 살아나는지, 일이 겹칠 때 무엇부터 정리할지 살펴봐요."],
  ["금전/재물", /지출|고정비|구독|저축|소비|생활비|가계부|예산|수입|재물|금전|충동구매/g,
    "돈이 새기 쉬운 순간은 언제일까요?", "평소 소비를 결정하는 습관과 이번 달에 먼저 점검할 지출을 함께 살펴봐요."],
  ["연애/가족", /연애|연인|배우자|가족|부모님|친구|고백|부부|애정|화해|인연|데이트/g,
    "가까운 사람에게 어떤 말부터 건네면 좋을까요?", "내 마음을 전하는 방식과 오해를 줄일 수 있는 대화의 시작을 짚어 드려요."],
  ["상대방 속마음", /상대의 마음|속마음|상대방의 말|상대방의 반응|답장|연락|썸|거리감/g,
    "상대와의 거리를 어떻게 좁히면 좋을까요?", "상대의 마음을 단정하지 않고, 실제로 살펴볼 신호와 부담 없이 건넬 말을 찾아봐요."],
  ["삶의 전환점", /새 출발|전환점|이사|진로|중요한 결정|새로운 도전|갈림길|변화의 시기/g,
    "결정을 앞두고 먼저 살필 것은 무엇일까요?", "지금 바꿔 볼 일과 시간을 두고 살필 일을 나눠 작은 첫걸음을 정해 봐요."],
  ["건강운", /수면|잠자리|휴식|피로|체력|과로|밤잠|생활 리듬/g,
    "일과 휴식의 균형을 어떻게 잡을까요?", "하루 중 무리하기 쉬운 때와 일상에서 쉬어 가는 습관을 살펴봐요."],
] as const;

export function nextConsultation(text: string, concern = "") {
  let best: {title:string; question:string; note:string; quote:string; score:number} | null = null;
  for (const section of splitSajuResultSections(text)) {
    for (const line of section.body.split(/(?<=[.!?。])\s+|\n/)) {
      const quote = line.replace(/^[\s>•-]+/, "").trim();
      if (quote.length < 7 || /결제|유료|프리미엄|이용권|복채|https?:|@@@|[|]{2}/.test(quote)) continue;
      for (const [title, terms, question, note] of themes) {
        const hits = new Set(quote.match(terms)).size;
        if (!hits) continue;
        const score = hits + (concern.match(terms) ? 6 : 0) + (/한마디|한 가지/.test(section.title) ? 2 : 0);
        if (!best || score > best.score) best = {title,question,note,quote:quote.length>130 ? quote.slice(0,127)+"…" : quote,score};
      }
    }
  }
  return best;
}
