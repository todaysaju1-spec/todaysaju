import { supabase } from "@/lib/supabase";
import { detectChannel, parseTouch, type Stage, type Touch } from "./traffic";
import { safeGetJSON, safeSetJSON, safeSessionGetJSON, safeSessionSetJSON } from "./safe-storage";

// 무료→결과→꼬리질문→구매 전환 흐름을 구분해서 보기 위한 최소 이벤트 로깅.
// 새 유료 분석 서비스를 붙이지 않고, 이미 쓰는 Supabase에 이벤트 이름만 남긴다.
// metadata에는 이름/생년월일/질문 원문/답변 원문 같은 개인정보·상담 내용을 절대 넣지 않는다.
export type AnalyticsEventName =
  | "traffic_v1"
  | "guest_returned"
  | "free_result_reached"
  | "followup_clicked"
  | "ticket_deduction_confirmed"
  | "followup_answered"
  | "followup_failed"
  | "charge_modal_opened"
  | "payment_succeeded"
  | "payment_failed"
  | "payment_cancelled";

export async function trackEvent(
  eventName: AnalyticsEventName,
  metadata: Record<string, string | number | boolean | null> = {}
): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    // 실패해도 화면 동작에 영향을 주면 안 되므로 결과를 기다리거나 던지지 않는다(fire-and-forget).
    void fetch("/api/analytics/track", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: JSON.stringify({ eventName, metadata }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // 분석 이벤트 전송 실패는 조용히 무시한다 — 서비스 이용에 영향 없어야 한다.
  }
}

const browserKey = "saju-browser-v1";
const visitKey = "saju-visit-v1";
const timeout = 30 * 60_000;
type Visit = Omit<Touch,"order"|"stage"> & { last: number };
let current: Visit | null = null;

// One local browser identifier, one independent visit per tab. Storage may be
// unavailable in embedded browsers, so keep a memory fallback for the page.
export function beginVisit(returning: boolean) {
  try {
    const now = Date.now();
    const previous = safeSessionGetJSON<Visit | null>(visitKey, null);
    const saved = safeGetJSON<{id:string; expires:number} | null>(browserKey, null);
    const source = detectChannel(location.search, document.referrer, navigator.userAgent);
    const valid = previous && now - previous.last < timeout &&
      parseTouch({...previous, stage:"visit"}) && (!saved || saved.id === previous.visitor);
    if (valid && (returning || !source || previous.channel === source)) {
      current = previous;
    } else {
      const visitor = saved && saved.expires > now ? saved.id : crypto.randomUUID();
      if (visitor !== saved?.id) safeSetJSON(browserKey,{id:visitor,expires:now + 30 * 86400000});
      current = { visitor, channel:source ?? "other", visit:crypto.randomUUID(), seq:0, last:now };
    }
    trackStage("visit");
  } catch { current = null; }
}

export function trackStage(stage: Stage, order?: string) {
  try {
    if (!current) return;
    if (Date.now() - current.last >= timeout) {
      beginVisit(false);
      if (!current || stage === "visit") return;
    }
    current.last = Date.now();
    current.seq++;
    safeSessionSetJSON(visitKey, current);
    const { visitor, visit, channel, seq } = current;
    void trackEvent("traffic_v1", {visitor,visit,channel,seq,stage,...(order ? {order} : {})});
  } catch { /* Analytics must never block a consultation or payment. */ }
}
