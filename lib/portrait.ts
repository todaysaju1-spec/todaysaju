import type { ReadingChart } from "./reading-chart";
import type { TopicChoice } from "./topic-options";

export const expressions = {
  wood: ["웃음이 먼저 닿는 사람", "새순처럼 뻗는 목(木)의 기운을 살며시 눈가에 번지는 웃음에 담았어요.", "처음 해 보는 일도 함께 웃으며 시도할 수 있는 사람을 떠올려 보세요."],
  fire: ["눈빛에 온기가 번지는 사람", "따뜻한 불빛 같은 화(火)의 기운을 눈을 맞추며 건네는 미소에 담았어요.", "농담을 주고받다가도 진심을 말할 때는 귀 기울여 주는지 살펴보세요."],
  earth: ["천천히 이야기를 듣는 사람", "흙처럼 포근한 토(土)의 기운을 가만히 고개를 기울인 표정에 담았어요.", "말이 잠시 끊겨도 편안하게 기다려 주는 순간을 눈여겨보세요."],
  metal: ["마음의 기준이 또렷한 사람", "곧게 다듬은 금(金)의 기운을 안경 너머의 선명한 시선에 담았어요.", "의견이 다를 때도 자신의 생각을 차분히 말하고 내 뜻을 존중하는지 살펴보세요."],
  water: ["여운을 오래 간직하는 사람", "물결처럼 깊어지는 수(水)의 기운을 먼 곳을 바라보는 눈빛에 담았어요.", "무심코 건넨 말을 다음 만남에서 기억해 주는 순간을 떠올려 보세요."],
  peak: ["먼 길을 함께 바라보는 사람", "높은 산처럼 굳센 토(土)의 기운을 멀리 시선을 둔 단단한 표정에 담았어요.", "긴 계획을 말할 때 서로의 속도를 먼저 물어볼 수 있는지 살펴보세요."],
} as const;
export type PortraitKey = `${"f" | "m"}-${keyof typeof expressions}`;
export function validPortrait(value: unknown): value is PortraitKey {
  return typeof value === "string" && /^[fm]-/.test(value) && Object.hasOwn(expressions, value.slice(2));
}
export function wantsPortrait(choice?: TopicChoice) {
  return choice?.category === "연애/가족" && choice.focus === "새로운 인연";
}
export function portraitFor(chart: ReadingChart, choice?: TopicChoice): PortraitKey | undefined {
  const branch = chart.pillars[1]?.[1];
  if (!chart.artwork || !branch || !wantsPortrait(choice)) return;
  const element = ({목:"wood",화:"fire",토:"earth",금:"metal",수:"water"} as const)[branch.element];
  const expression = element === "earth" && /辰|戌/.test(branch.hanja) ? "peak" : element;
  const version = choice?.portrait ?? (branch.hanja.charCodeAt(0) % 2 ? "f" : "m");
  return `${version}-${expression}`;
}
