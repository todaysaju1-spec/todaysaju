import type { ReadingChart } from "./reading-chart";
import { topicVerses } from "./reading-highlights";
import { elementsToArt, wishes } from "@/lib/saju-wallpaper";
import { paintingBalance, type Candidate } from "@/lib/painting-balance";

// These are wishes inspired by the seasons, not literal translations of the branches.
const motifs = {
  mouse: { char: "子", reading: "쥐 자", line: "고요한 틈에 새 뜻이 싹트길", theme: "한겨울의 고요 속에서 다음 일을 준비하는 시간", step: "잠들기 전 떠오른 생각을 하나만 적고, 아침에 다시 읽어 보세요." },
  ox: { char: "丑", reading: "소 축", line: "묵묵히 쌓은 힘이 봄을 맞길", theme: "겨울 끝에 흙이 봄을 기다리듯 기초를 다지는 시간", step: "미뤄 둔 준비물 하나를 오늘 꺼내서 내일 쓸 자리에 놓아 보세요." },
  tiger: { char: "寅", reading: "범 인", line: "망설인 자리에 첫걸음을 놓길", theme: "봄기운이 언 땅을 뚫고 올라오는 첫걸음", step: "아직 준비가 덜 됐다고 느끼는 일을 딱 10분만 시작해 보세요." },
  hare: { char: "卯", reading: "토끼 묘", line: "작은 새순도 제 빛을 찾길", theme: "새순이 잎을 펼치듯 가능성을 키우는 일", step: "지난달에 시작한 일 중 하나를 골라 이번 주에 한 번 더 해 보세요." },
  dragon: { char: "辰", reading: "별 진", line: "봄비 머금은 땅에 뿌리내리길", theme: "봄비를 머금은 땅처럼 자라날 자리를 마련하는 일", step: "새 일을 맡기 전에 이번 주 일정에서 비울 시간 하나를 먼저 표시하세요." },
  snake: { char: "巳", reading: "뱀 사", line: "묵은 틀을 벗고 새 길을 걷길", theme: "여름이 시작될 때처럼 바깥으로 움직여 보는 일", step: "익숙한 방식 한 가지를 바꿔 보고, 무엇이 편해졌는지 적어 보세요." },
  horse: { char: "午", reading: "낮 오", line: "한낮의 볕처럼 뜻이 선명하길", theme: "한낮의 볕처럼 뜻을 분명하게 드러내는 일", step: "다음 대화에서는 원하는 결과를 첫 문장에 담아 보세요." },
  goat: { char: "未", reading: "아닐 미", line: "여문 마음이 결실로 이어지길", theme: "늦여름 열매가 익을 때까지 한 가지를 돌보는 일", step: "진행 중인 일 하나를 골라 다음에 확인할 날짜를 달력에 적어 두세요." },
  monkey: { char: "申", reading: "펼 신", line: "갈고닦은 뜻을 세상에 펼치길", theme: "초가을에 첫 수확을 내놓듯 공들인 것을 보여 주는 일", step: "혼자 다듬고 있던 작업 하나를 믿을 만한 한 사람에게 보여 주세요." },
  rooster: { char: "酉", reading: "닭 유", line: "오래 다듬은 빛이 드러나길", theme: "가을 수확처럼 쌓아 온 것 중 알찬 부분을 가리는 일", step: "이번 주에 끝낸 일 중 남겨 두고 싶은 결과 하나를 골라 보세요." },
  dog: { char: "戌", reading: "개 술", line: "거둔 것을 온전히 지켜 내길", theme: "가을 끝에 수확물을 거두어 두는 마음", step: "다시 필요할 자료 하나를 1분 안에 찾을 수 있는 자리에 정리하세요." },
  boar: { char: "亥", reading: "돼지 해", line: "깊은 밤에도 내 길을 찾길", theme: "겨울의 문턱에서 잠시 걸음을 늦추고 돌아보는 시간", step: "다음 약속을 잡기 전에 지난번 가장 힘이 들었던 순간을 하나 떠올려 보세요." },
  warm: { char: "暖", reading: "따뜻할 난", line: "작은 온기로 마음이 녹아들길", theme: "차가운 날 문 앞에 등을 밝혀 먼저 온기를 건네는 마음", step: "연락을 미루던 사람 한 명에게 부탁보다 안부를 먼저 한 줄 건네 보세요." },
  dew: { char: "雨", reading: "비 우", line: "마른 땅에 단비가 스며들길", theme: "마른 땅에 스미는 물처럼 서두르던 일에 여유를 주는 마음", step: "답을 재촉받을 때 바로 약속하기 전에 가능한 시간을 확인하고 알려 주세요." },
} as const;

const ideas = {
  wood: ["새싹이 돋듯 작은 일을 시작하는 마음", "미뤄 둔 일의 첫 단계를 10분만 해 보세요."],
  fire: ["등불처럼 내 뜻을 밖으로 드러내는 마음", "마음속에만 두었던 제안을 한 문장으로 적어 상대에게 건네 보세요."],
  earth: ["땅을 다지듯 내 자리를 안정시키는 마음", "내일도 지킬 수 있는 작은 약속 하나를 정해 달력에 적어 보세요."],
  metal: ["쇠를 다듬듯 한 가지를 끝까지 완성하는 마음", "진행 중인 일 하나에 ‘여기까지 하면 끝’이라는 기준을 한 줄로 적어 보세요."],
  water: ["물이 흐르듯 막힌 곳에서 다른 길을 찾는 마음", "막힌 일 하나를 골라 평소와 다른 방법으로 풀어 본 사람에게 물어보세요."],
};
export const inscriptions = { ...wishes, ...motifs };
export type Inscription = keyof typeof inscriptions;

// Keep the choice of brush verse downstream of both rankings.
export const paintingLines = {
  ...topicVerses,
  봄신약: "여린 싹 곁에 따스한 볕이 들길",
  봄신강: "뻗은 가지마다 새 길이 열리길",
  여름신약: "짙은 그늘 아래 숨을 고르길",
  여름신강: "한여름의 빛을 널리 나누길",
  가을신약: "익어 가는 동안 뿌리가 깊어지길",
  가을신강: "여문 뜻이 누군가의 힘이 되길",
  겨울신약: "긴 밤에도 작은 불씨가 남길",
  겨울신강: "고요히 쌓은 힘이 멀리 흐르길",
} as const;
export type Verse = keyof typeof paintingLines;

function motifFor(candidate: Candidate) {
  const art = elementsToArt[candidate.element];
  const climate = candidate.weather > Math.max(candidate.force, candidate.scarcity);
  const match = (Object.keys(motifs) as (keyof typeof motifs)[]).find(k => motifs[k].char === candidate.branch);
  const motif = climate ? (candidate.element === "화" ? "warm" : "dew") : match;
  const [theme, practice] = motif ? [motifs[motif].theme, motifs[motif].step] : ideas[art];
  const key = motif ?? art;
  return { key, art, wish: inscriptions[key], theme, practice, climate, anchored: !!motif && !climate };
}

const roles = ["내 힘에 보태는", "내 생각을 밖으로 표현하는", "노력을 구체적인 결과로 바꾸는", "내 행동에 기준을 세우는", "배우고 쉬면서 힘을 기르는"];
const steps = [
  "혼자 결정하기 어려운 일이라면 비슷한 일을 해 본 사람 한 명과 각자의 기준을 적어 비교해 보세요.",
  "머릿속에만 있던 아이디어 하나를 세 문장으로 적어 들려주세요. 상대가 어떤 말로 요약하는지 들어보세요.",
  "이번 주에 끝낼 일 하나와 완료 여부를 확인할 수 있는 결과물 하나를 짝지어 적어 보세요.",
  "요청 하나를 더 받기 전에 오늘 할 수 있는 일의 범위와 마감 시간을 먼저 말해 보세요.",
  "막힌 부분에서 필요한 정보를 딱 하나만 적고, 그 답을 줄 수 있는 사람에게 질문해 보세요.",
];
const monthNames: Record<string,string> = { 寅:"인", 卯:"묘", 辰:"진", 巳:"사", 午:"오", 未:"미", 申:"신", 酉:"유", 戌:"술", 亥:"해", 子:"자", 丑:"축" };
function compare(first: Candidate, next: Candidate) {
  const runner = motifFor(next).wish;
  const diff = [first.force-next.force, first.weather-next.weather, first.scarcity-next.scarcity];
  const advantage = diff.indexOf(Math.max(...diff));
  const why = first.score === next.score ? "점수가 같아서 일간 다음부터 오행이 서로 생하는 순서로 먼저 만난 쪽을 골랐어요."
    : [`두 후보 중 ${roles[first.relation]} 쪽이 일간의 균형에 더 잘 맞았어요.`,
       `두 후보 중 ${first.element === "수" ? "열기를 식히고 마른 기운을 적시는" : "찬 기운을 덥히는"} 역할에 더 무게를 뒀어요.`,
       `태어난 달과 지장간의 비중까지 따지면 ${next.element}보다 ${first.element} 기운이 적게 드러나서 그쪽을 더 살렸어요.`][advantage];
  const close = first.score > next.score && first.score-next.score < 0.25;
  return { runner, comparison: `${runner.char}(${runner.reading})도 ${roles[next.relation]} 쪽으로 읽을 수 있어요. ${why}` +
    (close ? " 두 후보의 점수가 가까워 해석에 따라 순서가 바뀔 수 있어요." : "") };
}

export function personalPainting(chart: ReadingChart) {
  const analysis = paintingBalance(chart);
  const { day, month, season, knownHour, strength, roots, candidates, relations } = analysis;
  const [first, second] = candidates;
  const pick = motifFor(first);
  const { theme } = pick;
  // Saved readings without a topic keep their original inscription.
  const verse = chart.artVerse ?? (pick.anchored || pick.climate || strength === "중간" ? undefined : `${season}${strength}` as Verse);
  const wish = verse ? { ...pick.wish, line: paintingLines[verse] } : pick.wish;
  const basis = knownHour ? "" : "출생 시각을 몰라 시주를 뺀 여섯 글자로만 살펴봤어요. " +
    (chart.termBoundary ? "이날은 절기가 바뀌어 출생 시각에 따라 월주와 추천이 달라질 수 있어요. 화면의 월주를 기준으로 잠정 해석했어요. " : "");
  const direction = { 신약:"나를 받쳐 줄 힘을 먼저 살폈어요.", 신강:"이미 가진 힘을 어디에 쓸지 살폈어요.", 중간:"일간의 힘이 중간 범위라 계절과 오행 분포로 후보를 비교했어요." }[strength];
  const visible = chart.counts[first.element];
  const trace = first.traces.length ? `아래 글자 안에 숨은 기운인 지장간을 보면 ${first.traces.join(", ")}에도 ${first.element} 기운이 있어요.` : "지장간에도 이 기운은 보이지 않아요.";
  const reason = `${basis}명식의 달은 ${season}의 ${monthNames[month]}월(${month})이고, 나를 나타내는 일간은 ${day.hanja}(${day.sound}${day.element})입니다. ${direction} ` +
    (first.weather ? `${first.element === "수" ? "열기와 건조함을 누그러뜨리는 물" : "서늘한 기운을 덥히는 불"}에 계절 점수를 더했어요. ` : "") +
    `겉글자에 ${first.element} 기운은 ${visible}개예요. ${trace}`;
  const meaning = (pick.anchored ? `명식 아래 줄에서 ${first.element} 기운을 대표하고 합이나 충에 묶이지 않은 글자가 ${wish.char}입니다. ` : "") +
    `이번에는 ${first.element} 기운을 ${roles[first.relation]} 힘으로 읽었어요. ${wish.char}(${wish.reading})에 담은 뜻은 ‘${theme}’입니다.`;
  const grounding = roots.length ? `${roots.join("·")} 속에 일간과 같은 ${day.element} 기운이 있어요. 이를 통근이라고 해요.`
    : `아래 글자 속에 일간과 같은 ${day.element} 기운이 직접 뿌리내린 곳은 없어요.`;
  const note = relations.length ? `${relations.join(", ")} 관계가 보여요. 합은 서로 묶이고 충은 마주 보는 관계예요. 해당 글자의 비중만 낮춰 계산했어요.`
    : "이 계산에 반영하는 합이나 충은 보이지 않아요.";
  const practice = pick.anchored || pick.climate || strength === "중간" ? pick.practice : steps[first.relation];
  return { ...pick, wish, verse, practice, reason, meaning, grounding, note, analysis, ...compare(first, second) };
}
