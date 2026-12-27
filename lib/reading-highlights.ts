import type { ResultSection } from "./saju-result-sections";
import type { AuspiciousArt } from "./saju-wallpaper";
import { choiceLabel, normalizeChoice, type TopicChoice } from "./topic-options";
import type { Work } from "./reading-story";

const topics = [
  ["총운", /총운|종합운/], ["일", /일과 사업|직업|사업운|직장/],
  ["재물", /재물|금전|소비/], ["인연", /연애|인간관계|애정/],
] as const;

// Only quote complete, short lines. Older reports don't always have a lead.
export function yearHighlights(sections: ResultSection[]) {
  return topics.flatMap(([label, pattern]) => {
    const section = sections.find(s => pattern.test(s.title));
    const line = section?.body.trim().match(/^[^\n.!?。]+[.!?。](?=\s|$)/u)?.[0];
    return section && line && line.length <= 80 ? [{ label, line, id: section.id }] : [];
  });
}

// Keep the consultation's intent separate from the natal element and season.
export const topicVerses = {
  마음: "말 사이의 마음이 들리길",
  월별: "달이 차고 기울 듯 때를 알길",
  연도: "해마다 내 걸음이 깊어지길",
  직업: "갈고닦은 재주가 제자리를 찾길",
  재물: "애써 모은 것이 오래 머물길",
  전환: "낯선 길에도 한 걸음 뗄 힘이 있길",
  사랑: "두 마음의 속도가 만나길",
  가족: "한 지붕 아래 서로의 볕이 되길",
  건강: "쉬어 가는 날에도 힘이 차오르길",
  흐름: "굽이마다 나의 길을 알아보길",
  사업: "작은 신뢰가 큰 결실로 이어지길",
  신년: "새해 첫 다짐이 섣달까지 닿길",
  인생: "오랜 세월에도 내 중심이 서길",
  오늘: "오늘 한 걸음에 온 마음을 담길",
} as const;
export type TopicVerse = keyof typeof topicVerses;
const topicKeys = new Map<string, TopicVerse>([
  ["상대방 속마음","마음"], ["월별 풀이","월별"], ["연도별 흐름","연도"],
  ["직업운","직업"], ["금전/재물","재물"], ["삶의 전환점","전환"],
  ["연애/가족","사랑"], ["건강운","건강"], ["인생 흐름","흐름"],
  ["사업운","사업"], ["인생 사주","인생"], ["오늘의 사주","오늘"],
]);

// Only these catalog keys belong on a snapshot, never the free-form question.
export function artForReading(category: string, question: string, work?: Work, choice?: TopicChoice) {
  const active = normalizeChoice(category, choice);
  const intent = category === "연애/가족" && active.focus ? active.focus : choiceLabel(active) || question;
  const wish = wishForReading(category, intent, work);
  const artVerse: TopicVerse | undefined = category.includes("신년") ? "신년"
    : category === "연애/가족" && wish === "family" ? "가족" : topicKeys.get(category);
  return { wish, artVerse };
}

export function wishForReading(category: string, question: string, work?: Work): AuspiciousArt {
  if (category === "상대방 속마음") {
    if (/가족|자녀|부모/.test(question)) return "family";
    if (/친구|직장 동료/.test(question)) return "peace";
  }
  const byTopic: Record<string, AuspiciousArt> = {
    "상대방 속마음":"love", "사업운":"success", "금전/재물":"wealth",
    "건강운":"longlife", "삶의 전환점":"dawn", "직업운":"success",
  };
  if (Object.hasOwn(byTopic, category)) return byTopic[category];
  if (/자녀|아이와|부모|가족|육아|아들|딸|형제|자매|어머니|아버지|엄마|아빠/.test(question)) return "family";
  if (category === "연애/가족" || /연애|연인|인연|짝사랑|결혼|재회|이별/.test(question)) return "love";
  if (/시험|합격|자격증|입시|학업/.test(question)) return "study";
  if (/건강|회복|체력/.test(question)) return "longlife";
  if (/저축|재물|지출|금전|생활비|돈·소비/.test(question)) return "wealth";
  if (/이사(?:를|하|할|가|\s|$)|이직|새로운 시작|이동·여행/.test(question)) return "dawn";
  if (/평안|마음의 평화|액막이/.test(question)) return "peace";
  if (/창업|사업|고객|매출|승진|직장|직업|진로/.test(question)) return "success";
  if (category.includes("신년") || category === "연도별 흐름") return "dawn";
  if (category === "월별 풀이" || category === "인생 흐름" || category === "인생 사주") return "peace";
  if (work?.stage === "사업 운영" || work?.stage === "창업 준비") return "success";
  if (work?.stage === "학생·학업") return "study";
  return "peace";
}

export const wishContext = {
  success: ["일", "잉어가 거슬러 오르는 물살을 지금 넘고 싶은 고비에 빗댔어요. 가장 자주 막히는 곳 한 군데를 먼저 바꾸고, 달라진 점을 살펴보세요."],
  wealth: ["재물", "피어난 모란과 연못에 머무는 잉어에, 애써 거둔 것을 잘 지키고 싶은 마음을 담았어요."],
  love: ["인연", "나란히 뜬 원앙처럼 서로의 속도를 맞춰 보세요. 내 이야기를 시작하기 전에 상대의 하루를 먼저 물어보는 거예요."],
  family: ["인연", "한 송이 안에서도 포도알은 저마다 다르게 자라요. 가족 한 사람씩 요즘 무엇이 좋은지 물어보세요."],
  longlife: ["총운", "십장생의 오래 푸른 소나무처럼 지치지 않고 이어갈 수 있도록, 쉬는 시간도 일정에 넣어 두세요."],
  study: ["총운", "한 권씩 쌓인 책처럼 오늘 익힌 것을 한 줄씩 남기는 습관을 떠올려 보세요."],
  dawn: ["총운", "아침빛을 향해 날개를 펴는 학에 새 출발의 뜻을 담았어요. 가장 작은 첫걸음부터 날짜를 정해 보세요."],
  peace: ["총운", "호랑이 곁의 까치에 마음 놓고 반가운 소식을 기다리는 여유를 담았어요."],
} as const;
