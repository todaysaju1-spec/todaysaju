import type { ReadingChart } from "./reading-chart";
import type { OhangKey } from "./saju-dashboard-utils";

// These are interpretive analogies, never predictions or prerequisites for a job.
export const landscapes = {
  목: { art: "wood", title: "벼랑에 뿌리내린 소나무", image: "산안개 너머로 가지를 펼친 소나무", gift: "작은 가능성을 오래 키우는 힘", condition: "한 번에 한 가지를 꾸준히 돌볼 시간이 있을 때" },
  화: { art: "fire", title: "꽃가지를 밝히는 등불", image: "달밤의 처마 아래 꽃을 비추는 등불", gift: "다른 사람이 미처 보지 못한 점을 드러내는 힘", condition: "누구에게 무엇을 보여 줄지 선명할 때" },
  토: { art: "earth", title: "산자락에 층층이 놓인 논", image: "황금빛 들판과 산 아래 작은 마을", gift: "여러 일을 안정된 순서로 엮는 힘", condition: "반복할 일과 바꿀 일을 구분할 수 있을 때" },
  금: { art: "metal", title: "깊은 숲속의 대장간", image: "소나무 숲속 대장간의 모루와 화로", gift: "복잡한 것을 다듬어 쓸모 있는 형태로 만드는 힘", condition: "무엇을 완성으로 볼지 먼저 정했을 때" },
  수: { art: "water", title: "산굽이를 감아 도는 강", image: "달빛이 비치는 강물과 작은 나룻배", gift: "막힌 곳을 찾아 다른 길을 여는 힘", condition: "여러 가능성을 직접 비교할 수 있을 때" },
} as const;

export const fields = {
  "IT·AI 개발": ["화", "화면에 정보를 비추는 일", "금", "기능을 정밀하게 다듬고 오류를 찾는 일"],
  "콘텐츠·마케팅": ["화", "메시지를 눈에 띄게 전하는 일", "수", "사람들이 어디에서 관심을 잃는지 읽는 일"],
  "교육·연구": ["목", "배움이 자라도록 돕는 일", "금", "근거를 검토해 핵심을 가리는 일"],
  "판매·매장 운영": ["화", "상품의 매력을 보여 주는 일", "토", "손님이 다시 찾을 만큼 품질을 일정하게 지키는 일"],
  "기획·사무": ["토", "흩어진 일을 일정으로 묶는 일", "수", "부서 사이에 필요한 정보를 잇는 일"],
  "제조·기술": ["금", "재료를 정확하게 가공하는 일", "토", "공정의 기준을 꾸준히 지키는 일"],
  "디자인·예술": ["목", "발상을 여러 시안으로 키우는 일", "화", "감각을 눈에 보이게 표현하는 일"],
  "상담·돌봄": ["수", "말의 흐름을 듣고 마음을 읽는 일", "목", "작은 변화를 꾸준히 돕는 일"],
  "물류·유통": ["수", "물건과 정보가 흐르는 길을 찾는 일", "금", "수량과 시간을 정확히 맞추는 일"],
} as const;

export const stages = {
  "사업 운영": "이번 주에 고객이 두 번 이상 물어본 내용을 하나 골라 안내를 고쳐 보세요. 다음 주에 같은 질문이 줄었는지 살펴보세요.",
  "창업 준비": "만들려는 것의 작은 견본을 한 사람에게 건네 보세요. 옆에서 설명하지 않아도 쓸 수 있는지 지켜보세요.",
  "직장 생활": "다음 일을 시작하기 전에 완료 예시 하나를 동료와 골라 보세요. 지난번보다 수정 요청이 줄었는지 비교해 보세요.",
  "프리랜서": "새 의뢰를 받으면 결과물과 수정 범위를 세 줄로 먼저 보내세요. 중간에 다시 협의할 일이 줄었는지 확인해 보세요.",
  "취업·이직 준비": "마음에 드는 공고 세 곳의 공통 조건에 밑줄을 긋고, 그 조건을 보여 줄 경험 한 가지를 적어 보세요.",
  "학생·학업": "배운 것 하나를 친구에게 1분 안에 설명해 보세요. 막힌 부분만 다음 날 다시 읽어 보세요.",
  "휴식·전환기": "한 주 동안 무리 없이 마친 일에 표시를 남겨 보세요. 반복할 수 있는 일 하나만 다음 주 일정에 넣어 보세요.",
} as const;

export type Work = { field?: keyof typeof fields; stage?: keyof typeof stages };

export function normalizeWork(raw: unknown): Work {
  if (!raw || typeof raw !== "object") return {};
  const { field, stage } = raw as Record<string, unknown>;
  return {
    field: typeof field === "string" && Object.hasOwn(fields, field) ? field as Work["field"] : undefined,
    stage: typeof stage === "string" && Object.hasOwn(stages, stage) ? stage as Work["stage"] : undefined,
  };
}

export function workLabel(work: Work) {
  return [work.field, work.stage].filter(Boolean).join(" · ");
}

const fieldByElement: Record<OhangKey, keyof typeof fields> = {
  목: "교육·연구", 화: "콘텐츠·마케팅", 토: "기획·사무", 금: "제조·기술", 수: "물류·유통",
};

const focus = {
  목: "가지처럼 늘어나는 여러 아이디어 중 하나를 선택해 보세요.",
  화: "사람들에게 꼭 보여 주고 싶은 한 가지를 골라 보세요.",
  토: "꾸준히 쌓아 온 자료 중 다시 꺼내 쓸 만한 것을 골라 보세요.",
  금: "서로 다른 기준을 한 가지로 좁혀 보세요.",
  수: "자주 오가는 이야기에서 반복되는 질문을 찾아보세요.",
};

export function personalStory(chart: ReadingChart) {
  const day = chart.pillars[1]![0];
  const scene = landscapes[day.element];
  const work = normalizeWork(chart.work);
  const field = work.field ?? fieldByElement[day.element];
  const [first, one, second, two] = fields[field];
  const peak = Math.max(...Object.values(chart.counts));
  const leading = (Object.keys(chart.counts) as OhangKey[]).filter(k => chart.counts[k] === peak);
  const motif = leading.includes(day.element) ? day.element : leading[0];
  const clue = day.hanja === "庚" && motif === "목"
    ? "숲은 여러 가능성, 모루 위의 쇠는 그중 하나를 다듬어 만든 결과물이에요."
    : focus[motif];
  return {
    ...scene,
    caption: `일간 ${day.sound}${day.element}에서 떠올린 풍경이에요. 겉글자 중 ${leading.join("·")}${leading.length > 1 ? " 각" : ""} ${peak}개가 눈에 띄어요. ${clue}`,
    workTitle: work.field ? field : `직업 예시 · ${field}`,
    connection: `‘${one}’은 ${first}, ‘${two}’은 ${second}의 성질에 빗댈 수 있어요.`,
    practice: work.field === "IT·AI 개발" && work.stage === "사업 운영"
      ? "고객이 다시 쓸 이유가 될 기능 하나를 고르세요. 일주일간 처음 사용한 사람 중 7일 안에 다시 온 비율을 개선 전후로 비교해 보세요."
      : work.stage ? stages[work.stage] : "최근 가장 수월하게 끝낸 일 하나를 떠올려 보세요. 그때 도움이 됐던 조건을 다음 일에도 마련해 보세요.",
    stage: work.stage,
  };
}
