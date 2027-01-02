export const channels = ["youtube", "instagram", "other"] as const;
export type Channel = typeof channels[number];
export const stages = [
  "visit", "consult", "free_input", "free_submit", "free_result",
  "login_prompt", "login_start", "login_done", "charge", "pay",
] as const;
export type Stage = typeof stages[number];
export const paths = {
  free: ["visit", "consult", "free_input", "free_submit", "free_result"],
  login: ["login_prompt", "login_start", "login_done"],
  purchase: ["visit", "charge", "pay", "approved"],
  conversion: ["free_result", "charge", "pay", "approved"],
} as const;
export type Path = keyof typeof paths;

// Only a channel label leaves the browser. A campaign tag takes precedence over the referrer.
export function detectChannel(search: string, referrer: string, agent: string): Channel | null {
  const source = new URLSearchParams(search).get("utm_source")?.trim().toLowerCase();
  if (source) {
    if (["youtube", "yt", "youtu.be", "youtube_shorts"].includes(source)) return "youtube";
    if (["instagram", "ig", "insta"].includes(source)) return "instagram";
    return "other";
  }
  let host = "";
  try { host = new URL(referrer).hostname; } catch { /* no referrer */ }
  if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|com\.google\.android\.youtube)$/.test(host)) return "youtube";
  if (/(^|\.)(instagram\.com|instagr\.am|com\.instagram\.android)$/.test(host)) return "instagram";
  if (/\bInstagram\b/i.test(agent)) return "instagram";
  if (/\bYouTube\//i.test(agent)) return "youtube";
  return null;
}

export type Touch = {
  visitor: string;
  visit: string;
  channel: Channel;
  seq: number;
  stage: Stage;
  order?: string;
};
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
export function parseTouch(value: unknown): Touch | null {
  if (!value || typeof value !== "object") return null;
  const { visitor, visit, channel, seq, stage, order } = value as Touch;
  if (typeof visitor !== "string" || !uuid.test(visitor) || typeof visit !== "string" || !uuid.test(visit)
    || !channels.includes(channel) || !stages.includes(stage) || !Number.isSafeInteger(seq) || seq < 0) return null;
  const touch: Touch = { visitor, visit, channel, seq, stage };
  if (stage === "pay") {
    if (typeof order !== "string" || !/^SAJU-[a-f0-9]{24}$/.test(order)) return null;
    touch.order = order;
  }
  return touch;
}

export type TrafficRow = { metadata: unknown; user_id: string | null };
export type PaidOrder = { payment_id: string; user_id: string };
export type TrafficReport = Record<Channel, Record<Path, number[]> & { buyers: number }>;

// Follow an ordered path within one visit, then deduplicate each step by browser.
// Sequence numbers survive OAuth and are independent of network arrival order.
export function trafficReport(rows: TrafficRow[], orders: PaidOrder[]): TrafficReport {
  const approved = new Map(orders.map(o => [o.payment_id, o.user_id]));
  const visits = new Map<string, (Touch & { paid: boolean })[]>();
  for (const row of rows) {
    const event = parseTouch(row.metadata);
    if (!event) continue;
    const key = [event.channel, event.visitor, event.visit].join("/");
    const list = visits.get(key) ?? [];
    const paid = !!event.order && !!row.user_id && approved.get(event.order) === row.user_id;
    list.push({ ...event, paid });
    visits.set(key, list);
  }
  const report = {} as TrafficReport;
  for (const channel of channels) {
    const buyers = new Set<string>();
    const counts = {} as Record<Path, Set<string>[]>;
    const keys = Object.keys(paths) as Path[];
    for (const key of keys) counts[key] = paths[key].map(() => new Set<string>());
    for (const list of visits.values()) {
      if (list[0].channel !== channel) continue;
      list.sort((a,b) => a.seq - b.seq);
      const start = list.findIndex(e => e.stage === "visit");
      if (start < 0) continue;
      const { visitor } = list[start];
      const sequence: (Stage | "approved")[] = [];
      for (const event of list.slice(start)) {
        sequence.push(event.stage);
        if (event.paid) {
          sequence.push("approved");
          buyers.add(visitor);
        }
      }
      for (const key of keys) {
        let i = 0;
        for (const stage of sequence) {
          if (paths[key][i] === stage) {
            counts[key][i].add(visitor);
            i++;
          }
        }
      }
    }
    const sizes = (path: Path) => counts[path].map(s => s.size);
    report[channel] = { free: sizes("free"), login: sizes("login"), purchase: sizes("purchase"),
      conversion: sizes("conversion"), buyers: buyers.size };
  }
  return report;
}
