import { calculateSaju, type SajuResult } from "ssaju";
import { NEW_YEAR } from "./new-year-reading";
import type { OhangKey } from "./saju-dashboard-utils";
import type { Work } from "./reading-story";
import type { AuspiciousArt } from "./saju-wallpaper";
import type { TopicVerse } from "./reading-highlights";
import type { PortraitKey } from "./portrait";
import type { LifePlan } from "./ticket-packages";

// Snapshot only what was used for this reading. The editable form may belong to
// another person by the time the reader opens the result again.
export function readingChart(result: SajuResult, knownHour: boolean, yearly = false, work?: Work, artwork = false) {
  const counts: Record<OhangKey, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  const pillars = (["hour", "day", "month", "year"] as const).map(key => {
    if (key === "hour" && !knownHour) return null;
    const p = result.pillarDetails[key];
    return (["stem", "branch"] as const).map(part => {
      const element = p.element[part] as OhangKey;
      counts[element]++;
      return { hanja: p[part], sound: part === "stem" ? p.stemKo : p.branchKo, element };
    });
  });
  const year = yearly ? result.seyun.find(item => item.year === NEW_YEAR) : undefined;
  // On a solar term boundary the placeholder time can change the month/year
  // even after the hour pillar is removed. Do not present that month as certain.
  let termBoundary = false;
  if (!knownHour && artwork && result.input) {
    const start = calculateSaju({ ...result.input, hour: 0, minute: 0 }).pillars;
    const end = calculateSaju({ ...result.input, hour: 23, minute: 59 }).pillars;
    termBoundary = start.month !== end.month || start.year !== end.year;
  }
  return { pillars, counts, year, work, artwork, termBoundary };
}

export type ReadingChart = ReturnType<typeof readingChart> & { wish?: AuspiciousArt; artVerse?: TopicVerse; portrait?: PortraitKey; lifePlan?: LifePlan };
