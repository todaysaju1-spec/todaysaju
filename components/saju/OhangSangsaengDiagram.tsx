import { OHANG_THEME } from "@/lib/saju-dashboard-utils";
import {
  getOhangCounts,
  getPentagonPoints,
  OHANG_HANJA,
  OHANG_ICON_PATHS,
  OHANG_NAME,
  SANGSAENG_CAPTION,
  type PentagonPoint,
} from "@/lib/ohang-sangsaeng";

type OhangSangsaengDiagramProps = {
  fiveElements: Record<string, number>;
};

function nodeRadius(count: number, max: number) {
  if (count <= 0) return 22;
  return 24 + 5 * (count / max);
}

function shorten(from: PentagonPoint, to: PentagonPoint, pad: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: from.x + (dx / len) * pad, y: from.y + (dy / len) * pad };
}

export default function OhangSangsaengDiagram({ fiveElements }: OhangSangsaengDiagramProps) {
  const { counts, max, dominant } = getOhangCounts(fiveElements);
  const cx = 150;
  const cy = 132;
  const radius = 78;
  const points = getPentagonPoints(cx, cy, radius);

  const arrows = points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    const start = shorten(from, to, nodeRadius(counts[from.key], max) + 6);
    const end = shorten(to, from, nodeRadius(counts[to.key], max) + 11);
    const mx = (start.x + end.x) / 2;
    const my = (start.y + end.y) / 2;
    const ox = mx - cx;
    const oy = my - cy;
    const len = Math.hypot(ox, oy) || 1;
    return {
      key: `${from.key}-${to.key}`,
      d: `M ${start.x} ${start.y} Q ${mx + (ox / len) * 14} ${my + (oy / len) * 14} ${end.x} ${end.y}`,
    };
  });

  const keuk = points.map((from, index) => {
    const to = points[(index + 2) % points.length];
    return { key: `${from.key}-keuk-${to.key}`, x1: from.x, y1: from.y, x2: to.x, y2: to.y };
  });

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 300 268"
        className="w-full max-w-[340px] mx-auto block"
        role="img"
        aria-label={`오행 상생표. ${Object.entries(counts)
          .map(([key, count]) => `${key} ${count}`)
          .join(", ")}`}
      >
        <defs>
          <marker
            id="sangsaeng-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 10 5 L 0 8.8 Z" fill="#c9a227" />
          </marker>
          {points.map((point) => (
            <radialGradient id={`ohang-glow-${point.key}`} key={point.key} cx="50%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
              <stop offset="55%" stopColor={OHANG_THEME[point.key].solidHex} />
              <stop offset="100%" stopColor={OHANG_THEME[point.key].solidHex} />
            </radialGradient>
          ))}
        </defs>

        {keuk.map((line) => (
          <line
            key={line.key}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="rgba(122,46,36,0.16)"
            strokeWidth="1.2"
            strokeDasharray="5 5"
          />
        ))}

        {arrows.map((arrow) => (
          <path
            key={arrow.key}
            d={arrow.d}
            fill="none"
            stroke="#c9a227"
            strokeWidth="2.2"
            strokeLinecap="round"
            markerEnd="url(#sangsaeng-arrow)"
          />
        ))}

        <circle cx={cx} cy={cy} r={20} fill="rgba(255,246,232,0.94)" stroke="rgba(201,162,39,0.55)" strokeWidth="1.4" />
        <text
          x={cx}
          y={cy + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#7a2e24"
          fontSize="12"
          fontWeight="700"
          style={{ fontFamily: "var(--font-noto-serif-kr), serif" }}
        >
          五行
        </text>

        {points.map((point) => {
          const count = counts[point.key];
          const r = nodeRadius(count, max);
          const faded = count <= 0;
          const labelX = point.x + Math.cos(point.angle) * (r + 18);
          const labelY = point.y + Math.sin(point.angle) * (r + 18);
          const badgeX = point.x + r * 0.7;
          const badgeY = point.y + r * 0.7;

          return (
            <g key={point.key} opacity={faded ? 0.42 : 1}>
              {!faded && (
                <circle cx={point.x} cy={point.y} r={r + 7} fill={OHANG_THEME[point.key].hex} opacity={0.18} />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={r}
                fill={`url(#ohang-glow-${point.key})`}
                stroke={point.key === dominant && !faded ? "#c9a227" : "rgba(255,255,255,0.35)"}
                strokeWidth={point.key === dominant && !faded ? 2.4 : 1}
              />
              <g transform={`translate(${point.x} ${point.y}) scale(${(r * 1.05) / 24}) translate(-12 -12)`}>
                <path d={OHANG_ICON_PATHS[point.key]} fill="#ffffff" />
              </g>
              <circle cx={badgeX} cy={badgeY} r={8} fill={faded ? "#c4b09a" : "#1c140c"} />
              <text
                x={badgeX}
                y={badgeY + 0.5}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#fff6e8"
                fontSize="9"
                fontWeight="700"
              >
                {count}
              </text>
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={faded ? "#8a7464" : "#3d2a1c"}
                fontSize="11"
                fontWeight="700"
                style={{ fontFamily: "var(--font-noto-serif-kr), serif" }}
              >
                {OHANG_HANJA[point.key]} {OHANG_NAME[point.key]}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-center text-[10px] md:text-xs text-[#7a2e24]/80 font-bold tracking-wide mt-0.5">
        {SANGSAENG_CAPTION}
      </p>
      <p className="text-center text-[9px] md:text-[10px] text-[#8a7464] mt-0.5">실선 상생 · 점선 상극</p>
    </div>
  );
}
