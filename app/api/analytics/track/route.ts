import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { verifiedGuest } from "@/lib/guest-conversion";
import { parseTouch } from "@/lib/traffic";

// 무료 결과 도달 / 꼬리질문 클릭 / 차감 확인 / 답변 완료 / 구매창 진입 / 결제 성공·실패·취소를
// 구분해서 기록하기 위한 최소 이벤트 로그. 이름/생년월일/질문 원문/답변 원문 등 개인정보나
// 상담 내용은 절대 metadata에 넣지 않는다 — event_name과 카테고리/금액 같은 비식별 값만 허용한다.
const ALLOWED_EVENTS = [
  "traffic_v1",
  "guest_returned",
  "free_result_reached",
  "followup_clicked",
  "ticket_deduction_confirmed",
  "followup_answered",
  "followup_failed",
  "charge_modal_opened",
  "payment_succeeded",
  "payment_failed",
  "payment_cancelled",
] as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const eventName = body?.eventName;

    if (typeof eventName !== "string" || !ALLOWED_EVENTS.includes(eventName as (typeof ALLOWED_EVENTS)[number])) {
      return NextResponse.json({ error: "알 수 없는 이벤트입니다." }, { status: 400 });
    }

    const touch = eventName === "traffic_v1" ? parseTouch(body?.metadata) : null;
    if (eventName === "traffic_v1" && !touch) return NextResponse.json({ok:false},{status:400});
    const host = request.headers.get("host")?.split(":")[0].toLowerCase() ?? request.nextUrl.hostname;
    if (touch && !["www.todaysajupro.com","todaysajupro.com"].includes(host)) {
      return NextResponse.json({ok:true});
    }
    // user_id는 세션에서만 뽑는다(본문으로 받지 않음) — 다른 사람 id로 이벤트를 남기지 못하게.
    // (app/api/saju/webhook/route.ts의 verifyRequestUser와 동일한 방식: anon 키 클라이언트에
    // 요청의 Authorization 헤더를 그대로 실어 토큰을 검증한다.)
    const authHeader = request.headers.get("Authorization");
    let userId: string | null = null;
    let member = false;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (authHeader?.startsWith("Bearer ") && supabaseUrl && anonKey) {
      try {
        const userClient = createClient(supabaseUrl, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: authHeader } },
        });
        const { data } = await userClient.auth.getUser();
        userId = data.user?.id ?? null;
        member = !!data.user && !data.user.is_anonymous;
        const email = data.user?.email?.toLowerCase();
        if (touch && email && (process.env.ADMIN_EMAILS ?? "").split(",")
          .some(admin => admin.trim().toLowerCase() === email)) {
          return NextResponse.json({ok:true});
        }
      } catch {
        // 세션 확인 실패해도 이벤트 자체는 익명으로 기록한다.
      }
    }

    let metadata:Record<string,unknown> = {};
    if (touch) {
      if ((touch.stage === "pay" || touch.stage === "login_done") && !member)
        return NextResponse.json({ok:false},{status:400});
      metadata = touch;
      if (touch.stage !== "pay") userId = null;
    } else if (eventName==="guest_returned") {
      const guest = verifiedGuest(body?.metadata?.proof);
      if(!member || !guest || guest===userId) return NextResponse.json({ok:false},{status:400});
      metadata={guest};
    } else {
      for (const key of ["viaTicket","type","category","tickets","intent","via","stage"]) {
        const value=body?.metadata?.[key];
        if(typeof value==="boolean" || Number.isSafeInteger(value) ||
          (typeof value==="string" && /^[a-z_]{1,30}$/.test(value))) metadata[key]=value;
      }
    }

    const admin = createSupabaseAdmin();
    const { error } = await admin.from("analytics_events").insert({
      event_name: eventName,
      user_id: userId,
      metadata,
    });

    if (error) {
      // 아직 마이그레이션(analytics_events 테이블)이 적용되지 않은 환경에서도 화면 동작에는
      // 영향이 없어야 하므로, 실패는 로그만 남기고 200으로 응답한다.
      console.error("analytics_events insert 실패(마이그레이션 미적용일 수 있음):", error.message);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("analytics track API 에러:", err);
    return NextResponse.json({ ok: true });
  }
}
