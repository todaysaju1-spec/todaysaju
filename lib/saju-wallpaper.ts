import type { OhangKey } from "./saju-dashboard-utils";
import type { Inscription, Verse } from "./personal-painting";

export const auspicious = {
  wealth: { char: "富", reading: "부유할 부", name: "재물과 풍요", line: "들인 정성만큼 넉넉히 거두길",
    title: "모란과 금빛 잉어", meaning: "크고 화려한 꽃을 피우는 모란은 예부터 부귀와 풍요를 상징했어요. 모란 아래 금빛 잉어를 더해 힘써 얻은 결실을 오래 누리길 바라는 마음을 담았어요." },
  success: { char: "登", reading: "오를 등", name: "사업과 성공", line: "거센 물살 너머 뜻을 이루길",
    title: "폭포를 오르는 잉어", meaning: "용문을 뛰어넘은 잉어가 용이 된다는 이야기에서 나온 그림을 약리도라 해요. 물살을 거슬러 뛰는 순간에, 준비해 온 일이 큰 고비를 넘어 한 단계 더 나아가길 바라는 뜻을 담았어요." },
  love: { char: "和", reading: "화할 화", name: "사랑과 인연", line: "서로의 물결에 나란히 머물길",
    title: "연못의 원앙 한 쌍", meaning: "옛 그림에서 나란히 헤엄치는 원앙은 다정한 부부를 상징해요. 두 마리가 일으킨 물결이 만나듯 서로의 다름을 받아들이며 가까워지길 비는 그림이에요." },
  longlife: { char: "康", reading: "편안할 강", name: "건강과 장수", line: "오래도록 몸과 마음이 편안하길",
    title: "십장생의 뜰", meaning: "소나무와 학, 사슴처럼 오래 사는 것으로 여긴 동식물과 해와 산처럼 변함없는 자연을 한데 그린 십장생도에서 따왔어요. 소중한 사람과 평온한 날을 오래 나누길 바라는 마음이에요." },
  study: { char: "志", reading: "뜻 지", name: "시험과 합격", line: "한 장씩 쌓은 노력이 빛나길",
    title: "등불 아래 책거리", meaning: "책거리는 책과 문방구, 아끼는 물건을 함께 그린 옛 그림이에요. 차곡차곡 쌓인 책과 늦은 밤의 등불에, 꾸준히 익힌 것을 시험 날 차분히 펼치길 바라는 뜻을 담았어요." },
  peace: { char: "福", reading: "복 복", name: "평안과 액막이", line: "나쁜 일은 멀리, 좋은 소식은 가까이",
    title: "까치호랑이", meaning: "민화에서 호랑이는 액운을 막는 수호의 상징이고, 까치는 기쁜 소식을 전하는 새예요. 집 안에 복이 들길 바라며 새해에 그림을 걸던 풍습에서 영감을 받았어요." },
  family: { char: "家", reading: "집 가", name: "자녀와 가족", line: "우리 집에 웃음이 알알이 맺히길",
    title: "석류와 포도", meaning: "씨가 많은 석류와 넝쿨에 알알이 맺히는 포도에는 자손이 번성하길 바라는 뜻이 있었어요. 이 그림에는 가족 한 사람 한 사람이 제 모습대로 자라며 함께 웃길 바라는 마음을 담았어요." },
  dawn: { char: "始", reading: "비로소 시", name: "새로운 출발", line: "첫걸음에 아침빛이 깃들길",
    title: "아침 해를 향하는 학", meaning: "옛 그림에서 학은 고고함과 장수를 상징해요. 여기에 막 떠오른 해와 날개를 펼친 모습을 더해, 낯선 길에서도 자기 걸음으로 출발하길 바라는 뜻을 담았어요." },
} as const;
export type AuspiciousArt = keyof typeof auspicious;
export const wishKeys = Object.keys(auspicious) as AuspiciousArt[];
export const isAuspicious = (key: string): key is AuspiciousArt => Object.hasOwn(auspicious, key);

export const annual = {
  year2027: { char: "祥", reading: "상서로울 상", name: "2027 정미년", title: "첫 볕을 맞는 양", line: "정미년, 걸음마다 복이 깃들길" },
} as const;
export const wishes = {
  wood: { char: "生", reading: "날 생", name: "새로운 시작", color: "청색", line: "작은 싹도 제때에 숲이 되길" },
  fire: { char: "明", reading: "밝을 명", name: "밝은 길", color: "적색", line: "마음에 밝힌 등불이 길을 비추길" },
  earth: { char: "安", reading: "편안할 안", name: "든든한 터전", color: "황색", line: "걸음마다 단단한 땅이 받쳐 주길" },
  metal: { char: "成", reading: "이룰 성", name: "결실", color: "백색", line: "정성 들인 일이 모양을 갖추길" },
  water: { char: "流", reading: "흐를 류", name: "순조로운 흐름", color: "흑색", line: "막힌 마음에 새 물길이 열리길" },
  ...auspicious,
  ...annual,
} as const;
export type Art = keyof typeof wishes;
export const seasons = ["봄", "여름", "가을", "겨울"] as const;
export type Season = typeof seasons[number];
export const seasonIds = { 봄: "spring", 여름: "summer", 가을: "autumn", 겨울: "winter" } as const;
export const landscapesBySeason = {
  wood: { 봄: "꽃 핀 산마루의 소나무", 여름: "비 갠 대숲", 가을: "한옥 뜰의 은행나무", 겨울: "눈을 이고 선 소나무" },
  fire: { 봄: "꽃가지 사이의 등불", 여름: "연못 위의 연등", 가을: "단풍길의 등불", 겨울: "눈 내리는 처마의 홍등" },
  earth: { 봄: "새싹이 돋는 다랑논", 여름: "푸른 논과 흙길", 가을: "황금빛 들녘", 겨울: "눈 덮인 장독대" },
  metal: { 봄: "꽃 아래 대장간", 여름: "숲속의 범종", 가을: "단풍 산사의 종", 겨울: "눈 속 대장간" },
  water: { 봄: "꽃잎 흐르는 나루", 여름: "계곡의 폭포", 가을: "달빛 어린 강", 겨울: "눈길 아래 흐르는 물" },
} satisfies Record<Exclude<Art, AuspiciousArt | keyof typeof annual>, Record<Season, string>>;
export const isSeasonal = (key: string): key is keyof typeof landscapesBySeason => Object.hasOwn(landscapesBySeason, key);
export function sceneName(art: Art, season: Season) {
  return isSeasonal(art) ? landscapesBySeason[art][season] : wishes[art].title;
}
export function phoneAsset(art: Art, season: Season) {
  return isSeasonal(art) ? art + "-" + seasonIds[season] : art;
}
export const elementsToArt = { 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" } as const;
export function accentElements(counts: Record<OhangKey, number>) {
  const min = Math.min(...Object.values(counts));
  return (Object.keys(elementsToArt) as OhangKey[]).filter(e => counts[e] === min);
}
export function phoneHeight(w: number, h: number) {
  if (Math.min(w, h) > 600) return 2340;
  const ratio = Math.max(w, h) / Math.min(w, h);
  return ratio >= 1.55 && ratio <= 2.55 ? Math.round(1080 * ratio) : 2340;
}

// Only predefined art and wishes are composited. Never embed profile or form data.
export async function wallpaperSvg(key: Art, height: number, painting: string, showWish = true, inscriptionKey: Inscription = key, blackInk = false, seasonalVerse?: Verse) {
  // Keep the brush lettering out of the initial page and plain wallpaper downloads.
  const frame = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1080" height="${height}" viewBox="0 0 1080 ${height}">
    <image width="1080" height="${height}" preserveAspectRatio="xMidYMid slice" xlink:href="${painting}"/>`;
  if (!showWish) return frame + "</svg>";
  const { lettering, brushVerses } = await import("@/lib/wallpaper-lettering");
  const { title } = lettering[inscriptionKey];
  const verse = seasonalVerse ? brushVerses[seasonalVerse] : lettering[inscriptionKey].verse;
  const gold = isSeasonal(key) ? { metal: "#fff0c4", fire: "#ffba74", wood: "#b9ddc7", earth: "#efbc60", water: "#bbdaf1" }[key] : "#fac885";
  const inscription = `
    <defs>
      <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
        <stop offset="62%" stop-color="#090e19" stop-opacity="0"/>
        <stop offset="78%" stop-color="#080d18" stop-opacity=".64"/>
        <stop offset="100%" stop-color="#070d16" stop-opacity=".16"/>
      </linearGradient>
      <linearGradient id="ink" x1="0" x2="0.25" y1="0" y2="1">
        <stop stop-color="#fff6d8"/>
        <stop offset="1" stop-color="${gold}"/>
      </linearGradient>
    </defs>
    <rect width="1080" height="${height}" fill="url(#shade)"/>
    <g transform="translate(540 ${Math.round(height * .757)})">
      ${blackInk ? `
      <g fill="#ffedc9" transform="translate(0 -10) rotate(-5) scale(1 1.08)">
        <path opacity=".92" d="M-141 -78 Q-15 -124 120 -92 L108 -87 134 -86 117 -77 143 -74 128 -69 Q146 -21 132 42 L145 43 130 48 137 65 102 66 133 73 Q0 68 -129 89 L-111 82 -147 84 -127 77 -138 74 -129 68 Q-152 22 -138 -53 L-149 -54 -139 -58 -155 -62 -125 -68Z"/>
        <path opacity=".7" d="M-144 -81 Q-67 -111 86 -100 Q-25 -105 -144 -81 M-132 94 Q-24 69 135 80 Q12 77 -132 94 M-148 -5 L-144 59 -151 23Z M145 -50 L137 35 144 9Z"/>
      </g>
      <g fill="#141414" transform="translate(0 -20) scale(.78)">${title}</g>` : `
      <g fill="#0f0c0a" opacity=".55" transform="translate(1 5)">${title}</g>
      <g fill="url(#ink)">${title}</g>`}
      <g transform="translate(104 ${blackInk ? 13 : 33}) rotate(-4)">
        <path fill="#bd3825" d="M1 4Q2 0 7 1L40 0Q45 2 44 7L45 43L39 46L2 45L0 37Z"/>
        <path fill="none" stroke="#ffddaa" stroke-width="2.6" d="M5 5L40 4V41L5 40ZM9 20Q16 20 22 11Q29 20 36 20M9 34H36M14 34V23H31V34M22 24V33"/>
      </g>
      <g transform="translate(1 157)" fill="#100d0b" opacity=".74">${verse}</g>
      <g transform="translate(0 153)" fill="#fff3d8">${verse}</g>
    </g>`;
  return frame + inscription + "</svg>";
}
