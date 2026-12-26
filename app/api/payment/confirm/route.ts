import { orderTitle, verifiedMethod } from "@/lib/payment-order";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { getTicketPackageById } from "@/lib/ticket-packages";

async function verifyRequestUser(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { ok: false as const, status: 401, message: "로그인이 필요합니다." };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    return { ok: false as const, status: 500, message: "서버 설정 오류" };
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error,
  } = await userClient.auth.getUser();

  if (error || !user) {
    return { ok: false as const, status: 401, message: "유효하지 않은 세션입니다." };
  }

  return { ok: true as const, user };
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyRequestUser(request);
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;

    const body = await request.json();
    const paymentId = body?.paymentId as string | undefined;
    const packageId = body?.packageId as string | undefined;

    if (user.is_anonymous || typeof paymentId !== "string" || !/^SAJU-[a-f0-9]{24}$/.test(paymentId)) {
      return NextResponse.json({ error: "오늘의사주 주문번호를 확인해 주세요." }, { status: 400 });
    }
    const portoneSecret = process.env.PORTONE_API_SECRET;
    if (!portoneSecret) {
      console.error("PORTONE_API_SECRET이 설정되지 않았습니다.");
      return NextResponse.json({ error: "결제 검증 서버 설정 오류" }, { status: 500 });
    }

    const portoneRes = await fetch(
      `https://api.portone.io/payments/${encodeURIComponent(paymentId)}`,
      { headers: { Authorization: `PortOne ${portoneSecret}` } }
    );

    if (!portoneRes.ok) {
      console.error("PortOne 결제 조회 실패:", portoneRes.status);
      return NextResponse.json({ error: "결제 정보를 확인할 수 없습니다." }, { status: 502 });
    }

    const payment = await portoneRes.json();

    let product: unknown;
    try { product = JSON.parse(payment.customData)?.packageId; } catch { product = null; }
    const pkg = typeof product === "string" ? getTicketPackageById(product) : null;
    const method = pkg && verifiedMethod(payment, paymentId, user.id, pkg);
    if (!pkg || !method || (packageId && packageId !== pkg.id)) {
      return NextResponse.json({ error: "주문 및 결제 정보 확인이 필요합니다." }, { status: 409 });
    }
    const { data, error } = await createSupabaseAdmin().rpc("credit_saju_payment", {
      p_id: paymentId, p_owner: user.id, p_email: user.email ?? "", p_name: orderTitle(pkg),
      p_amount: pkg.price, p_category: pkg.category, p_count: pkg.tickets, p_method: method,
    });
    if (error || !data?.success) {
      console.error("이용권 반영 오류", error?.code);
      return NextResponse.json({ error: "이용권 반영 확인이 필요합니다." }, { status: 503 });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("결제 검증 API 에러:", err);
    return NextResponse.json(
      { error: "서버 오류" },
      { status: 500 }
    );
  }
}
