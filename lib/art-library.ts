import { isAuspicious, isSeasonal, seasons, type AuspiciousArt, type Season } from "@/lib/saju-wallpaper";
import { inscriptions, personalPainting, paintingLines, type Inscription, type Verse } from "@/lib/personal-painting";
import type { ReadingChart } from "@/lib/reading-chart";
import { validPortrait, type PortraitKey } from "./portrait";
import type { landscapesBySeason } from "@/lib/saju-wallpaper";

// Only catalog references are retained. No profile, chart, question or report text.
export type ArtSelection = {
  art: keyof typeof landscapesBySeason;
  season: Season;
  letter: Inscription;
  verse?: Verse;
  wish: AuspiciousArt;
  portrait?: PortraitKey;
};
export type ArtRecord = ArtSelection & { annual: boolean; date: string };
export type ArtReceipt = { item: ArtRecord; proof: string };

export function artSelection(chart: ReadingChart, wish: AuspiciousArt): ArtSelection {
  const p = personalPainting(chart);
  return { art: p.art, season: p.analysis.season, letter: p.key, verse: p.verse, wish, portrait: chart.portrait };
}

export function validSelection(raw: unknown): raw is ArtSelection {
  if (!raw || typeof raw !== "object") return false;
  const s = raw as ArtSelection;
  return typeof s.art === "string" && isSeasonal(s.art) && seasons.includes(s.season)
    && typeof s.wish === "string" && isAuspicious(s.wish)
    && typeof s.letter === "string" && Object.hasOwn(inscriptions, s.letter)
    && !isAuspicious(s.letter) && s.letter !== "year2027"
    && (s.portrait === undefined || (validPortrait(s.portrait) && s.wish === "love" && s.verse === "사랑"))
    && (s.verse === undefined || (typeof s.verse === "string" && Object.hasOwn(paintingLines, s.verse)));
}

export function artKey(s: ArtRecord) {
  const key = [s.art, s.season, s.letter, s.verse ?? "", s.wish, s.annual ? "2027" : "-"].join("/");
  return s.portrait ? key + "/" + s.portrait : key;
}
