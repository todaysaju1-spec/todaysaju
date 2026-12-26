import type { ReadingChart } from "./reading-chart";
import type { OhangKey as Element } from "./saju-dashboard-utils";
import { seasons } from "@/lib/saju-wallpaper";

// Editorial model, not a replacement for the source chart. See docs/gaeunhwa.md.
const cycle: Element[] = ["목", "화", "토", "금", "수"];
const stems = "甲乙丙丁戊己庚辛壬癸";
const stemElement = (s: string) => cycle[Math.floor(stems.indexOf(s) / 2)];
// ssaju 0.2.0, ordered by 정기, 중기, 여기, trailing empty slots omitted.
// Kept here so stored charts and unknown birth times need no synthetic pillar.
const hidden: Record<string, string> = {
  子: "癸", 丑: "己辛癸", 寅: "甲丙戊", 卯: "乙", 辰: "戊癸乙", 巳: "丙庚戊",
  午: "丁己", 未: "己乙丁", 申: "庚壬戊", 酉: "辛", 戌: "戊丁辛", 亥: "壬甲",
};
const months = "寅卯辰巳午未申酉戌亥子丑";
const temperature = [-1, 0, 0, 2, 3, 2, 1, 0, 0, -2, -3, -2];
const dryness = [0, 0, -1, 1, 1, 2, 1, 1, 2, -1, -1, -1];
const branchOrder = [2, 1, 3, 0]; // month, day, year, hour
const groups = [
  ["천간합", "甲己 乙庚 丙辛 丁壬 戊癸"],
  ["천간충", "甲庚 乙辛 丙壬 丁癸"],
  ["육합", "子丑 寅亥 卯戌 辰酉 巳申 午未"],
  ["육충", "子午 丑未 寅申 卯酉 辰戌 巳亥"],
  ["삼합", "申子辰 亥卯未 寅午戌 巳酉丑"],
  ["방합", "寅卯辰 巳午未 申酉戌 亥子丑"],
];
const balance = {
  신약: [4, 0, 0, 0, 4], 중간: [0, 0, 0, 0, 0], 신강: [0, 4, 3, 3, 0],
};
const precision = (n: number) => Math.round(n * 1e9) / 1e9;

export function paintingBalance({ pillars }: ReadingChart) {
  const day = pillars[1]![0];
  const month = pillars[2]![1].hanja;
  const index = months.indexOf(month);
  const branches = branchOrder.flatMap(i => pillars[i] ? [pillars[i]![1].hanja] : []);
  const symbols = new Set(pillars.flatMap(pair => pair?.map(s => s.hanja) ?? []));
  const relations = groups.flatMap(([name, sets]) => sets.split(" ")
    .filter(set => [...set].every(s => symbols.has(s)))
    .map(set => ({ name, set })));
  const weight = (symbol: string) => {
    const matches = relations.filter(r => r.set.includes(symbol));
    return matches.some(r => r.name.endsWith("충")) ? 0.8 : matches.length ? 0.9 : 1;
  };
  const mass = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  const roots: string[] = [];
  const details: string[] = [];
  pillars.forEach((pair, i) => {
    if (!pair) return;
    const [stem, branch] = pair;
    if (i !== 1) mass[stem.element] += weight(stem.hanja);
    const parts = [...hidden[branch.hanja]];
    const ratios = [6, 3, 1].slice(0, parts.length);
    const base = [1, 1.25, 2, 1][i] * weight(branch.hanja) / ratios.reduce((a, b) => a + b);
    parts.forEach((s, j) => { mass[stemElement(s)] += base * ratios[j]; });
    if (parts.some(s => stemElement(s) === day.element)) roots.push(branch.hanja);
    details.unshift(`${branch.hanja} 속 ${parts.join("·")}`);
  });
  const total = Object.values(mass).reduce((a,b) => a+b);
  const share = (e: Element) => mass[e] / total;
  const self = cycle.indexOf(day.element);
  const parent = cycle[(self + 4) % 5];
  const support = precision(share(day.element) + share(parent));
  const strength = support < .35 ? "신약" : support >= .5 ? "신강" : "중간";
  const heat = share("화") - share("수");
  const warm = temperature[index] + 3 * heat;
  const dry = dryness[index] + 2 * heat;
  const climate = precision(warm + dry / 2);
  const temper = climate > 1 ? "수" : climate < -1 ? "화" : null;
  const candidates = cycle.map((element, i) => {
    const relation = (i - self + 5) % 5;
    const force = balance[strength][relation];
    const weather = element === temper ? precision(Math.min(6, Math.abs(climate) * 1.25)) : 0;
    const scarcity = precision(Math.max(0, 2 - share(element) * 5));
    const branch = branches.find(s => stemElement(hidden[s][0]) === element && weight(s) === 1);
    const traces = [...new Set(branches.flatMap(b => [...hidden[b]]
      .filter(s => stemElement(s) === element).map(s => b + " 속 " + s)))];
    return { element, relation, branch, traces, force, weather, scarcity, score: precision(force + weather + scarcity) };
  }).sort((a,b) => b.score - a.score || (a.relation+4)%5 - (b.relation+4)%5);
  return {
    day, month, season: seasons[Math.floor(index / 3)],
    knownHour: !!pillars[0], parent, support, strength, roots: [...new Set(roots)],
    details, relations: relations.map(r => r.set + " " + r.name),
    warm, dry, temper, candidates,
  };
}
export type Candidate = ReturnType<typeof paintingBalance>["candidates"][number];
