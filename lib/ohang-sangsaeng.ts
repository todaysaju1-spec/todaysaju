import { OHANG_THEME, type OhangKey } from "@/lib/saju-dashboard-utils";

/** 화면 위쪽부터 시계방향. 이 순서로 돌면 상생이 된다. */
export const OHANG_PENTAGON: OhangKey[] = ["화", "토", "금", "수", "목"];

export const OHANG_HANJA: Record<OhangKey, string> = {
  목: "木",
  화: "火",
  토: "土",
  금: "金",
  수: "水",
};

export const OHANG_NAME: Record<OhangKey, string> = {
  목: "목",
  화: "화",
  토: "토",
  금: "금",
  수: "수",
};

/** 24×24 viewBox 실루엣 — 나무·불·산·결정·물방울 */
export const OHANG_ICON_PATHS: Record<OhangKey, string> = {
  목: "M12 2.2 7.2 9.6h2.8L6.4 16.2H11V22h2v-5.8h4.6l-3.6-6.6h2.8L12 2.2z",
  화: "M12 21.6c3.7 0 6.7-2.6 6.7-6.1 0-3.2-2-5.3-4.2-7.8-.7 1.9-1.6 3.1-2.9 3.5.1-2.1-.3-5-.6-7.2-3.6 2.7-5.9 6.1-5.9 10.2 0 3.7 2.7 7.4 6.9 7.4z",
  토: "M1.8 20.5h20.4L15.5 7.1l-3.3 5.5-3.5-6.4L1.8 20.5z",
  금: "M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2L12 2.5z",
  수: "M12 3.1S5.6 11 5.6 15.5a6.4 6.4 0 0 0 12.8 0C18.4 11 12 3.1 12 3.1z",
};

export const SANGSAENG_CAPTION = "목생화 · 화생토 · 토생금 · 금생수 · 수생목";

export type PentagonPoint = {
  key: OhangKey;
  x: number;
  y: number;
  angle: number;
};

export function getPentagonPoints(cx: number, cy: number, radius: number): PentagonPoint[] {
  return OHANG_PENTAGON.map((key, index) => {
    const angle = ((-90 + index * 72) * Math.PI) / 180;
    return {
      key,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
      angle,
    };
  });
}

export function getOhangCounts(fiveElements: Record<string, number>) {
  const counts = Object.fromEntries(
    OHANG_PENTAGON.map((key) => [key, fiveElements[key] ?? 0]),
  ) as Record<OhangKey, number>;
  const max = Math.max(1, ...OHANG_PENTAGON.map((key) => counts[key]));
  const dominant = OHANG_PENTAGON.reduce((best, key) => (counts[key] > counts[best] ? key : best), OHANG_PENTAGON[0]);
  return { counts, max, dominant };
}

function outwardControl(
  from: { x: number; y: number },
  to: { x: number; y: number },
  cx: number,
  cy: number,
  bow: number,
) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const ox = mx - cx;
  const oy = my - cy;
  const len = Math.hypot(ox, oy) || 1;
  return { x: mx + (ox / len) * bow, y: my + (oy / len) * bow };
}

function shorten(from: { x: number; y: number }, to: { x: number; y: number }, pad: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x: from.x + (dx / len) * pad,
    y: from.y + (dy / len) * pad,
  };
}

function nodeRadius(count: number, max: number, base: number) {
  if (count <= 0) return base * 0.82;
  return base * (0.92 + 0.18 * (count / max));
}

export function drawOhangSangsaeng(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; w: number; h: number },
  fiveElements: Record<string, number>,
) {
  const { counts, max, dominant } = getOhangCounts(fiveElements);
  const cx = bounds.x + bounds.w / 2;
  const cy = bounds.y + bounds.h * 0.5;
  const radius = Math.min(bounds.w, bounds.h) * 0.3;
  const points = getPentagonPoints(cx, cy, radius);
  const baseR = Math.min(bounds.w, bounds.h) * 0.086;

  ctx.save();

  points.forEach((from, index) => {
    const to = points[(index + 2) % points.length];
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.strokeStyle = "rgba(122, 46, 36, 0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  points.forEach((from, index) => {
    const to = points[(index + 1) % points.length];
    const fromCount = counts[from.key];
    const toCount = counts[to.key];
    const start = shorten(from, to, nodeRadius(fromCount, max, baseR) + 10);
    const end = shorten(to, from, nodeRadius(toCount, max, baseR) + 16);
    const ctrl = outwardControl(start, end, cx, cy, 16);

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.stroke();

    const angle = Math.atan2(end.y - ctrl.y, end.x - ctrl.x);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - 12 * Math.cos(angle - 0.45), end.y - 12 * Math.sin(angle - 0.45));
    ctx.lineTo(end.x - 12 * Math.cos(angle + 0.45), end.y - 12 * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fillStyle = "#c9a227";
    ctx.fill();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 246, 232, 0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 162, 39, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#7a2e24";
  ctx.font = "700 20px 'Noto Serif KR', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("五行", cx, cy);

  points.forEach((point) => {
    const count = counts[point.key];
    const r = nodeRadius(count, max, baseR);
    const color = OHANG_THEME[point.key].solidHex;
    const faded = count <= 0;

    if (!faded) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, r + 8, 0, Math.PI * 2);
      ctx.fillStyle = `${OHANG_THEME[point.key].hex}33`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = faded ? 0.42 : 1;
    ctx.fill();

    if (point.key === dominant && count > 0) {
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.fillStyle = "#ffffff";
    ctx.save();
    const iconSize = r * 1.15;
    ctx.translate(point.x - iconSize / 2, point.y - iconSize / 2 - 1);
    ctx.scale(iconSize / 24, iconSize / 24);
    ctx.fill(new Path2D(OHANG_ICON_PATHS[point.key]));
    ctx.restore();
    ctx.globalAlpha = 1;

    const badgeR = 13;
    const bx = point.x + r * 0.72;
    const by = point.y + r * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = faded ? "#c4b09a" : "#1c140c";
    ctx.fill();
    ctx.fillStyle = "#fff6e8";
    ctx.font = "700 16px 'Noto Serif KR', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(count), bx, by + 1);

    const labelX = point.x + Math.cos(point.angle) * (r + 26);
    const labelY = point.y + Math.sin(point.angle) * (r + 26);
    ctx.fillStyle = faded ? "#8a7464" : "#3d2a1c";
    ctx.font = "700 22px 'Noto Serif KR', serif";
    ctx.fillText(`${OHANG_HANJA[point.key]} ${OHANG_NAME[point.key]}`, labelX, labelY);
  });

  ctx.restore();
}
