import type { ResultSection } from "./saju-result-sections";
import type { AuspiciousArt } from "./saju-wallpaper";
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

// Store just the chosen motif on the reading snapshot, never the free-form question.
export function wishForReading(category: string, question: string, work?: Work): AuspiciousArt {
  const byTopic: Record<string, AuspiciousArt> = {
    "상대방 속마음":"love", "사업운":"success", "금전/재물":"wealth",
    "건강운":"longlife", "삶의 전환점":"dawn", "직업운":"success",
  };
  if (Object.hasOwn(byTopic, category)) return byTopic[category];
  if (/자녀|아이와|부모님|가족|육아/.test(question)) return "family";
  if (category === "연애/가족" || /연애|연인|인연|짝사랑|결혼|재회/.test(question)) return "love";
  if (/시험|합격|자격증|입시|학업/.test(question)) return "study";
  if (/건강|회복|체력/.test(question)) return "longlife";
  if (/저축|재물|지출|금전|생활비/.test(question)) return "wealth";
  if (/이사(?:를|하|할|가|\s|$)|이직|새로운 시작/.test(question)) return "dawn";
  if (/평안|마음의 평화|액막이/.test(question)) return "peace";
  if (/창업|사업|고객|매출/.test(question) || work?.stage === "사업 운영" || work?.stage === "창업 준비") return "success";
  if (work?.stage === "학생·학업") return "study";
  return category.includes("신년") ? "dawn" : "peace";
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
