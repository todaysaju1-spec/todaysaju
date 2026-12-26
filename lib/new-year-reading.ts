import { calculateSaju, type SajuResult } from "ssaju";

// The published n8n menu branch matches this exact title and numeric targetYear.
export const NEW_YEAR = 2027;
export const NEW_YEAR_TITLE = `${NEW_YEAR} 신년사주`;
export const NEW_YEAR_MENU = {
  title: NEW_YEAR_TITLE,
  desc: "정미년 총운과 일·재물·인연, 열두 달의 흐름",
  icon: "🌅",
};

// ssaju uses "now" for both 세운 and 월운. Use a date past 입춘, even for December orders.
export function newYearReference() {
  return new Date(`${NEW_YEAR}-02-15T12:00:00+09:00`);
}

export function newYearChart(result: SajuResult) {
  // ssaju 0.2 numbers 寅 (February) as month 1. January is the preceding year's 丑.
  const previous = calculateSaju({
    ...result.input,
    now: new Date(`${NEW_YEAR - 1}-12-15T12:00:00+09:00`),
  });
  const months = [previous.wolun[11], ...result.wolun.slice(0, 11)];
  const chart = result.toCompact().split(/## (?:월운|만세력)/)[0].trim();
  return [
    chart,
    `\n## 월운 ${NEW_YEAR} (양력 각 달 15일 기준, 월주는 절기에 따라 바뀜)`,
    ...months.map((m, i) => `${i + 1}월 ${m.ganzhi} ${m.stemTenGod}/${m.branchTenGod} ${m.stage12}`),
  ].join("\n");
}

export function hasNewYearReport(text: unknown) {
  if (typeof text !== "string") return false;
  const main = text.split("@@@")[0];
  const months = new Set(Array.from(main.matchAll(/(?:^|\D)(1[0-2]|0?[1-9])\s*월/g), match => Number(match[1])));
  return main.includes(String(NEW_YEAR)) && months.size === 12;
}
