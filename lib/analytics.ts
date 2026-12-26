import { supabase } from "@/lib/supabase";

// 무료→결과→꼬리질문→구매 전환 흐름을 구분해서 보기 위한 최소 이벤트 로깅.
// 새 유료 분석 서비스를 붙이지 않고, 이미 쓰는 Supabase에 이벤트 이름만 남긴다.
// metadata에는 이름/생년월일/질문 원문/답변 원문 같은 개인정보·상담 내용을 절대 넣지 않는다.
export type AnalyticsEventName =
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
    });
  } catch {
    // 분석 이벤트 전송 실패는 조용히 무시한다 — 서비스 이용에 영향 없어야 한다.
  }
}
