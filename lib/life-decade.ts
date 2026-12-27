import { calculateSaju } from "ssaju";
import { DECADE_HEADING } from "./saju-result-sections";

// The year stem describes the theme. The branch supplies a concrete exercise.
const themes = {
  비견: ["나만의 기준", "나와 비슷한 처지의 사람을 보며 원하는 삶을 더 분명히 그려 보는 해예요.", "남과 비교하는 일이 생기면 작년의 나보다 나아지고 싶은 점을 한 줄만 적어 보세요."],
  겁재: ["함께 쓰는 시간과 돈", "가까운 사이에서도 나눌 수 있는 몫과 지키고 싶은 몫을 구분하는 데 의미가 있어요.", "함께 계획한 일은 시작 전에 각자가 맡을 시간과 비용을 말로 맞춰 보세요."],
  식신: ["꾸준히 만드는 힘", "손에 익은 일을 천천히 다듬을수록 무엇이 편하고 즐거운지 알아차리기 좋아요.", "일주일에 한 번씩 한 달간 해 볼 취미나 연습을 정하고 첫날과 마지막 날의 기록을 비교하세요."],
  상관: ["표현과 변화", "오래된 방식에 의문이 생길 때, 내 생각을 어떤 말로 전할지 살펴보는 해예요.", "불편한 점을 꺼낼 때 바라는 변화와 직접 도울 수 있는 부분을 한 가지씩 함께 말해 보세요."],
  편재: ["새로운 기회와 여유", "관심사가 넓어질 때 여러 제안 중 무엇을 시험해 볼지 정하는 과정에 주목해요.", "새로운 제안을 받으면 들일 수 있는 시간과 비용의 상한부터 적고 작게 시도해 보세요."],
  정재: ["생활의 기반", "매달 반복되는 수입과 지출, 작은 약속을 꾸준히 관리하는 힘에 초점을 둬요.", "세 달치 자동 결제 목록에서 자주 쓰는 것과 한 번도 쓰지 않은 것을 구분해 보세요."],
  편관: ["부담을 나누는 힘", "예상보다 큰 역할을 맡았을 때 어디까지 혼자 감당할 수 있는지 돌아보는 해예요.", "일정이 겹칠 때 우선순위 두 개와 다른 사람에게 도움을 청할 일 하나를 구분해 보세요."],
  정관: ["약속과 신뢰", "내가 맡은 역할과 상대의 기대를 맞춰 가는 일이 관계의 기준이 될 수 있어요.", "가까운 사람과 정한 약속을 각자 어떻게 이해했는지 한 문장씩 말해 보세요."],
  편인: ["다르게 바라보는 시간", "익숙한 질문을 다른 방향에서 풀어 보며 내게 맞는 배움의 방식을 찾는 해예요.", "오래 막힌 질문을 다른 분야에서 일하는 사람에게 물어보고 새로운 관점 하나를 기록하세요."],
  정인: ["배움과 회복", "필요한 도움을 받아들이고 배운 것을 내 것으로 소화하는 시간에 의미를 둬요.", "누군가에게 배운 방법을 다음 날 내 말로 설명해 보고 이해가 안 된 대목을 다시 물어보세요."],
} as const;

function theme(key: string) {
  if (!Object.hasOwn(themes, key)) throw new Error("Missing annual reading");
  return themes[key as keyof typeof themes];
}

export function lifeDecade(input: unknown, unknownHour: boolean, now = new Date()) {
  if (!input || typeof input !== "object") throw new Error("Missing birth data");
  const {year,month,day,hour,minute,gender} = input as ReturnType<typeof calculateSaju>["input"];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2100 || date.getUTCFullYear() !== year || date.getUTCMonth()+1 !== month ||
      date.getUTCDate() !== day || (gender !== "남" && gender !== "여") ||
      (!unknownHour && (!Number.isInteger(hour) || !Number.isInteger(minute) || hour! < 0 || hour! > 23 || minute! < 0 || minute! > 59))) {
    throw new Error("Invalid birth data");
  }
  const start = Number(new Intl.DateTimeFormat("en", {year:"numeric",timeZone:"Asia/Seoul"}).format(now));
  // ssaju returns five preceding years and four following the reference year.
  const result = calculateSaju({year,month,day,gender,hour:unknownHour ? undefined : hour,minute:unknownHour ? undefined : minute,
    now:new Date(`${start+5}-06-15T12:00:00+09:00`)});
  const years = result.seyun;
  if (years.length !== 10 || years.some((y,i) => y.year !== start+i)) throw new Error("Incomplete decade");
  const chapters = years.map(y => {
    const [title, meaning] = theme(y.tenGodStem);
    const [, , practice] = theme(y.tenGodBranch);
    const cycle = result.daeun.list.find(d => d.startYear <= y.year && d.startYear + 10 > y.year);
    const backdrop = cycle ? `\n${cycle.ganzhi} 대운(${cycle.startYear}~${cycle.startYear+9}) · ${theme(cycle.stemTenGod)[0]}` : "";
    return `## ${y.year}년 ${y.ganzhi} · ${title}\n${y.tenGodStem} · ${meaning}${backdrop}\n해 볼 일(${y.tenGodBranch}) · ${practice}`;
  });
  return [
    DECADE_HEADING,
    `태어난 날의 윗글자 ${result.dayStem}을 기준으로 해마다 들어오는 두 글자를 비교했어요. 위 글자로 그해의 주제를, 아래 글자로 생활 속에서 해 볼 일을 골랐어요. 대운은 약 10년 단위의 큰 흐름이에요. 연도는 입춘 기준이며 실제 사건을 예고하지 않아요.` +
      (unknownHour ? " 출생 시각을 몰라 절기 경계와 대운 시작 시점은 달라질 수 있어요." : ""),
    ...chapters,
  ].join("\n\n");
}

export function attachDecade(text: string, decade: string) {
  const i = text.indexOf("@@@");
  return (i < 0 ? text : text.slice(0, i)).trimEnd() + "\n\n" + decade + (i < 0 ? "" : "\n" + text.slice(i));
}
