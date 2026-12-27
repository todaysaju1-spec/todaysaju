export type TopicChoice = { category: string; focus: string; detail: string; portrait?: "f" | "m" };
type Options = {
  legend: string;
  focus: string;
  choices: string[];
  detail: string;
  details: string[];
  guidance: string;
};

const areas = ["연애", "가족", "인간관계", "직장", "사업", "금전", "학업", "건강"];
const family = ["부부", "부모님", "자녀", "형제자매", "그 밖의 가족"];
export const DAILY_TOPIC = "오늘의 사주";
const dailyPlans: Record<string, [string[], string]> = {
  "일·사업": [["회의·발표", "면접", "중요한 결정", "계약·협상", "마감", "고객 응대"], "중요한 자리에서 제 의견을 어떻게 전하면 좋을까요?"],
  "돈·소비": [["큰 지출", "계약", "예산 점검", "장보기", "모임 비용 정산"], "오늘 돈을 쓰기 전에 무엇부터 확인하면 좋을까요?"],
  "연애": [["첫 만남", "데이트", "먼저 연락하기", "고백", "다툰 뒤 화해"], "오늘 상대에게 어떤 말로 마음을 전하면 좋을까요?"],
  "가족·친구": [["가족 모임", "친구와 약속", "안부 연락", "부탁하기", "갈등 풀기"], "서운했던 일을 오늘 어떻게 꺼내면 좋을까요?"],
  "건강·휴식": [["운동", "휴식", "수면 관리", "바쁜 하루", "생활 리듬 회복"], "오늘 무리하지 않으려면 일정을 어떻게 조절하면 좋을까요?"],
  "공부·시험": [["시험 당일", "자격증 준비", "수업·강의", "과제 마감", "복습"], "오늘 긴장을 덜고 집중하려면 무엇부터 해 볼까요?"],
  "이동·여행": [["출장", "장거리 이동", "여행 출발", "이사", "낯선 곳 방문"], "오늘 이동 일정에 여유를 두려면 무엇부터 챙겨야 할까요?"],
};
const options: Record<string, Options> = {
  [DAILY_TOPIC]: {
    legend: "오늘 어떤 하루를 보내시나요?", focus: "오늘의 관심사", detail: "오늘의 일정",
    choices: Object.keys(dailyPlans),
    details: ["평소 같은 하루", "중요한 약속", "새로운 도전", "바쁜 하루", "쉬는 날"],
    guidance: "오늘 하루에 집중한다. 일정이 있으면 그 직전에 해 볼 준비 한 가지와 그 자리에서 쓸 수 있는 말이나 행동을 구체적으로 제시한다. 건강과 관련된 선택은 생활 습관과 휴식만 다룬다.",
  },
  "상대방 속마음": {
    legend: "그 사람과의 사이", focus: "상대와의 관계", detail: "요즘 분위기",
    choices: ["짝사랑", "썸", "연인", "헤어진 사이", "친구", "직장 동료", "가족"],
    details: ["가까워지는 중", "연락이 뜸해짐", "표현이 모호함", "다툰 뒤", "다시 연락하는 중"],
    guidance: "상대의 마음을 단정하지 말고 확인할 수 있는 신호와 부담 없이 물을 말 한마디를 제시한다.",
  },
  "연애/가족": {
    legend: "마음에 걸리는 관계", focus: "누구와의 관계", detail: "고민하는 부분",
    choices: ["새로운 인연", "짝사랑", "썸", "연인", "헤어진 사이", ...family],
    details: ["대화를 여는 법", "서운함과 갈등", "신뢰 회복", "서로의 거리", "앞으로의 관계"],
    guidance: "선택한 관계에 맞춰 실제로 건넬 말과 상대의 경계를 존중할 행동을 제안한다. 가족 고민에 연애나 업무 예시를 섞지 않는다.",
  },
  "월별 풀이": {
    legend: "눈여겨볼 시기와 관심사", focus: "살펴볼 기간", detail: "관심사",
    choices: ["이번 달", "다음 달", "앞으로 석 달", "올해 남은 달"], details: areas,
    guidance: "현재 날짜를 기준으로 선택한 기간에 집중하고 달별로 준비할 행동을 구분한다.",
  },
  "연도별 흐름": {
    legend: "살펴볼 해와 관심사", focus: "살펴볼 기간", detail: "관심사",
    choices: ["올해", "내년", "앞으로 3년", "앞으로 5년"], details: areas,
    guidance: "선택한 기간과 영역을 중심으로 해마다 무엇을 준비할지 설명한다.",
  },
  "금전/재물": {
    legend: "돈의 흐름과 목표", focus: "관심 있는 돈", detail: "바라는 변화",
    choices: ["월급", "사업 수입", "부수입", "생활비", "목돈", "대출과 부채"],
    details: ["지출 줄이기", "저축 습관", "수입 늘리기", "빚 정리", "큰 지출 준비"],
    guidance: "계획을 확인할 생활 습관을 제안하고 투자 시점이나 수익을 예측하지 않는다.",
  },
  "삶의 전환점": {
    legend: "앞두고 있는 변화", focus: "변화의 종류", detail: "지금 단계",
    choices: ["이직", "이사", "결혼", "이별", "독립", "창업", "진학", "은퇴"],
    details: ["막연한 고민", "선택지 비교", "결정 직전", "준비 중", "적응 중"],
    guidance: "변화의 현재 단계에 맞춰 결정 전 확인할 기준이나 적응을 돕는 행동을 제안한다.",
  },
  "건강운": {
    legend: "몸과 마음을 돌보는 일상", focus: "살펴볼 습관", detail: "생활 리듬",
    choices: ["수면", "식사", "활동량", "마음 돌봄", "휴식과 회복"],
    details: ["규칙적인 편", "밤낮이 바뀜", "일정이 불규칙", "쉬는 시간 부족", "새 습관을 들이는 중"],
    guidance: "질환이나 건강 상태를 추정하지 않고 선택한 일상 습관과 휴식을 다룬다. 진단이나 치료 지시를 하지 않는다.",
  },
  "인생 흐름": {
    legend: "인생의 어느 길목인가요?", focus: "지금의 길목", detail: "살펴볼 방향",
    choices: ["새 출발", "자리 잡는 중", "성장하는 중", "정체기", "재정비", "은퇴 이후"],
    details: ["나의 강점", "관계와 가족", "일과 진로", "재물 관리", "배움과 도전", "마음의 여유"],
    guidance: "지금의 삶과 이어지는 다음 단계에 초점을 맞춰 선택한 방향에서 작은 행동을 제안한다.",
  },
  "사업운": {
    legend: "사업의 흐름과 고민", focus: "사업 단계", detail: "중요한 과제",
    choices: ["아이디어 구상", "창업 준비", "개업 초기", "운영 중", "확장 검토", "정리와 전환"],
    details: ["시작 시기", "동업과 계약", "고객 확보", "매출과 비용", "채용과 조직", "사업 확장"],
    guidance: "사업 단계와 과제에 맞춘 작은 실험과 결과를 판단할 기준을 제안한다.",
  },
};

export function topicOptions(category: string, focus = ""): Options | undefined {
  if (!Object.hasOwn(options, category)) return;
  const base = options[category];
  if (category === DAILY_TOPIC && Object.hasOwn(dailyPlans, focus)) return {...base, details: dailyPlans[focus][0]};
  if (category !== "연애/가족") return base;
  if (focus === "새로운 인연") return { ...base, details: ["만남의 기회", "어울리는 성향", "첫 대화", "관계의 속도"] };
  if (focus === "헤어진 사이") return { ...base, details: ["재회 고민", "다시 연락할지", "마음 정리"] };
  if (family.includes(focus)) return { ...base, details: ["대화와 화해", "돌봄과 역할", "서로의 거리", "독립과 경계", "가족의 변화"] };
  if (focus === "연인") return { ...base, details: [...base.details, "결혼 고민"] };
  if (focus) return { ...base, details: ["다가가는 법", "고백 고민", "연락의 간격", "관계의 속도"] };
  return base;
}

export function normalizeChoice(category: string, raw?: unknown): TopicChoice {
  const input = raw as Partial<TopicChoice> | null;
  const current = input?.category === category ? input : undefined;
  const focus = current?.focus && topicOptions(category)?.choices.includes(current.focus) ? current.focus : "";
  const detail = current?.detail && topicOptions(category, focus)?.details.includes(current.detail) ? current.detail : "";
  const portrait = focus === "새로운 인연" && (current?.portrait === "f" || current?.portrait === "m") ? current.portrait : undefined;
  return { category, focus, detail, portrait };
}

export function choiceLabel(choice: TopicChoice) {
  return [choice.focus, choice.detail].filter(Boolean).join(" · ");
}

export function topicExample(choice: TopicChoice, fallback: string) {
  const { focus, detail, category } = choice;
  if (category === DAILY_TOPIC) {
    if (detail && focus) return "오늘 ‘" + detail + "’에 앞서 무엇을 준비하면 좋을까요?";
    return Object.hasOwn(dailyPlans, focus) ? dailyPlans[focus][1] : fallback;
  }
  if (category === "연애/가족") {
    if (focus === "새로운 인연") return "어떤 자리에서 저와 잘 맞는 사람을 만날 수 있을까요?";
    if (focus === "헤어진 사이") return "연락하기 전에 제 마음을 어떻게 정리하면 좋을까요?";
    if (family.includes(focus)) return "가족과 의견이 다를 때 어떻게 이야기를 꺼내야 할까요?";
  }
  return choiceLabel(choice) ? [focus, detail].filter(Boolean).join(" · ") + "에 관해 무엇을 먼저 살펴보면 좋을까요?" : fallback;
}
