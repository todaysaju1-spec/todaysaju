import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { hasNewYearReport, NEW_YEAR, NEW_YEAR_TITLE } from "@/lib/new-year-reading";
import { withReadingGuidance } from "@/lib/reading-guidance";
import { ANNUAL_COOKIE, ART_COOKIE, ART_PATH, ART_TTL_SECONDS, artworkPass, includesArtwork, issueReceipt } from "@/lib/artwork-access";
import { wantsPortrait } from "@/lib/portrait";
import { DAILY_TOPIC, normalizeChoice } from "@/lib/topic-options";
import { artKey } from "@/lib/art-library";
import { ticketCost } from "@/lib/ticket-packages";
import { yearRequest } from "@/lib/guide-letters";
import { calculateSaju } from "ssaju";
import { makeSky, skyPrompt, stamp, type Sky } from "@/lib/cheonun";
import { completeLifeReading, editLifeReading, editOutlook, lifeInstructions } from "@/lib/life-editor";
import { attachDecade, lifeCalendar } from "@/lib/life-decade";
import { categoryOf, measure } from "@/lib/consultation-metrics";
import { guestProof } from "@/lib/guest-conversion";

export const maxDuration = 300;

const FREE_SAJU_TITLE = "오늘의 무료 사주";
const FREE_SAJU_TYPE = "free";

const VALID_ACTIONS = ["analyze_saju", "follow_up", "menu_click", "premium_saju", "life_guide"] as const;
type Action = (typeof VALID_ACTIONS)[number];

function getKSTDayBounds() {
  const kstDateStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
  return {
    start: `${kstDateStr}T00:00:00+09:00`,
    end: `${kstDateStr}T23:59:59.999+09:00`,
  };
}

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
    const action = body?.action as Action;

    if (!VALID_ACTIONS.includes(action)) {
      return NextResponse.json({ error: "알 수 없는 요청입니다." }, { status: 400 });
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!webhookUrl) {
      return NextResponse.json({ error: "운세 서버가 설정되지 않았습니다." }, { status: 500 });
    }

    const admin = createSupabaseAdmin();

    const guide = action === "life_guide";
    const useTicket = guide ||
      action === "menu_click" ||
      action === "premium_saju" ||
      action === "follow_up" ||
      (action === "analyze_saju" && body.useTicket === true);
    const newYear = action === "menu_click" && body.category === NEW_YEAR_TITLE;
    let ticketAmount = 0;

    if (action === "analyze_saju" && !useTicket) {
      const { start, end } = getKSTDayBounds();
      const { data: historyToday, error: historyError } = await admin
        .from("saju_history")
        .select("id, title, type")
        .eq("user_id", user.id)
        .gte("created_at", start)
        .lte("created_at", end);

      if (historyError) {
        console.error("무료 사주 중복 체크 에러:", historyError);
        return NextResponse.json({ error: "무료 이용 내역을 확인할 수 없습니다." }, { status: 503 });
      } else {
        const alreadyUsed = (historyToday ?? []).some(
          (row) => row.title === FREE_SAJU_TITLE || row.type === FREE_SAJU_TYPE
        );
        if (alreadyUsed) {
          return NextResponse.json({ error: "오늘의 무료 사주를 이미 이용하셨습니다." }, { status: 409 });
        }
      }
    }

    if (useTicket) {
      // n8n을 호출하기 전에 먼저 잔액을 한 번 읽어, 명백히 부족한 경우 불필요한 n8n 호출(과금)을 막는다.
      // 이 조회 자체는 원자적이지 않지만, 실제 차감(아래, n8n 성공 이후)이 원자적이므로
      // 여기서 통과했다고 해서 차감이 보장되는 건 아니다 — 최종 방어선은 아래쪽 RPC 호출이다.
      const { data: profile, error: profileError } = await admin
        .from("user_profiles")
        .select("standard_ticket")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        return NextResponse.json({ error: "프로필 조회 중 오류가 발생했습니다." }, { status: 500 });
      }

      const cost = ticketCost(guide ? "guide" : action === "premium_saju", newYear);
      ticketAmount = cost.amount;
      if ((newYear || guide || action === "premium_saju") && body.confirmedCost !== ticketAmount) {
        return NextResponse.json({error:"이용권 정보가 변경됐어요. 새로고침 후 사용 수량을 다시 확인해 주세요."},{status:409});
      }
      if ((profile.standard_ticket || 0) < ticketAmount) {
        return NextResponse.json({ error: "이용권이 부족합니다." }, { status: 402 });
      }
    }

    const instant=new Date();
    let calendar: ReturnType<typeof lifeCalendar> | undefined;
    if (guide) {
      try {
        calendar = lifeCalendar(body.guideInput, body.unknownHour === true,instant);
      } catch {
        return NextResponse.json({error:"10년 흐름을 계산하지 못했어요. 생년월일과 시간을 확인해 주세요. 복채는 차감되지 않았어요."},{status:400});
      }
    }
    const category = action === "analyze_saju" ? DAILY_TOPIC
      : action === "menu_click" && typeof body.category === "string" ? body.category : "";
    const choice = normalizeChoice(category, body.topicChoice);
    let sky:Sky|undefined;
    const unknown=body.unknownHour===true;
    if(action!=="follow_up" && (calendar || body.skyInput)){
      try {
        const {year,month,day,hour,minute,gender}=body.skyInput??{};
        const input=calendar?.result??calculateSaju({year,month,day,gender,hour:unknown?undefined:hour,minute:unknown?undefined:minute,now:instant});
        sky=makeSky(input,unknown,guide?"guide":action==="premium_saju"?"life":newYear?"annual":action==="analyze_saju"?"daily":"topic",category,choice,instant);
      } catch {
        return NextResponse.json({error:"천운도에 필요한 날짜를 확인해 주세요. 복채가 차감되지 않았습니다."},{status:400});
      }
    }
    const n8nPayload: Record<string, unknown> = {
      action: guide ? "premium_saju" : action,
      name: body.name,
      sajuData: action === "follow_up" ? body.sajuData
        : withReadingGuidance(calendar?.chart ?? body.sajuData, newYear, body.unknownHour === true, body.work, useTicket,
            category, choice),
      maritalStatus: body.maritalStatus,
      hasChildren: body.hasChildren,
      question: body.question,
      category: body.category,
      // 같은 결과 화면에서 이미 오간 꼬리질문 Q&A 목록(follow_up에서만 사용). n8n 워크플로우가
      // 이 필드를 프롬프트에 반영해야 실제로 "이전 답변을 기억하는" 효과가 생긴다.
      previousFollowUps: Array.isArray(body.previousFollowUps) ? body.previousFollowUps : undefined,
      ...(newYear ? { targetYear: NEW_YEAR } : {
        partnerData: body.partnerFields?.partnerData,
        partnerSajuData: body.partnerFields?.partnerSajuData,
      }),
    };

    const isLife = guide || action === "premium_saju";
    if (isLife) n8nPayload.sajuData += "\n"+lifeInstructions;
    const guidance=sky?skyPrompt(sky):"";
    if(sky)n8nPayload.sajuData+=guidance;
    const requestReading = async (payload: Record<string,unknown>) => {
      try {
        const response = await fetch(webhookUrl, {
          method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),
          signal:AbortSignal.timeout(275000),
        });
        if (response.ok) return await response.json();
      } catch { /* No charge when a required chapter could not be retrieved. */ }
    };
    const [data,outlook] = await Promise.all([
      requestReading(n8nPayload),
      calendar ? requestReading(yearRequest(calendar.chart,calendar.facts+guidance,body.question)) : undefined,
    ]);
    const calls=[data,outlook].flatMap(block=>Array.isArray(block?.ai_usage)?block.ai_usage:[]);
    try {
      const category = categoryOf(action,useTicket,newYear,body.category);
      const {error}=await admin.from("analytics_events").insert({
        event_name:"ai_usage_v1", metadata:measure(category,calls),
      });
      if(error) console.error("AI 사용량 집계 오류",error.code);
    } catch { console.error("AI 사용량 기록 불가"); }
    if (!data) return NextResponse.json({ error: "운세 서버 통신이 지연되고 있습니다." }, { status: 502 });
    const text = typeof data?.result_text === "string" ? data.result_text.trim() : "";
    const main = text.split(action === "follow_up" ? "||" : "@@@")[0].trim();
    if (!main) {
      return NextResponse.json({ error: "풀이가 도착하지 않았어요. 잠시 후 다시 시도해 주세요." }, { status: 502 });
    }
    if (newYear && !hasNewYearReport(text)) {
      return NextResponse.json(
        { error: "신년사주에서 2027년 열두 달의 풀이를 모두 확인할 수 없어요. 이용권은 차감되지 않았습니다. 다시 시도해 주세요." },
        { status: 502 }
      );
    }

    const edited = isLife ? editLifeReading(text) : text;
    const comparison = calendar && typeof outlook?.result_text==="string" ? editOutlook(outlook.result_text) : "";
    if (calendar && (!completeLifeReading(edited) || comparison.length<200)) {
      return NextResponse.json({error:"대사전의 모든 장을 받지 못했어요. 복채는 차감되지 않았어요."},{status:502});
    }
    const report = stamp(calendar ? attachDecade(edited, calendar.compose()+"\n\n"+comparison) : edited,sky);
    let newTicketCount: number | undefined;
    let historyId: string | undefined;
    if (guide) {
      const {data: saved,error} = await admin.rpc("purchase_life_book",{p_user_id:user.id,p_content:report});
      if (!error && saved?.balance === -1) {
        return NextResponse.json({error:"복채가 부족해요."},{status:402});
      }
      if (error || !Number.isInteger(saved?.balance) || saved.balance<0 || !saved.id) {
        return NextResponse.json({error:"대사전 저장을 확인하지 못했어요. 다시 신청하기 전에 마이페이지의 사주 보관함을 확인해 주세요."},{status:503});
      }
      newTicketCount=saved.balance;
      historyId=saved.id;
    } else if (useTicket) {
      const { data: decrementResult, error: deductError } = await admin.rpc("decrement_ticket_if_available", {
        p_user_id: user.id,
        p_field: "standard_ticket",
        p_amount: ticketAmount,
      });

      if (deductError) {
        console.error("티켓 차감 RPC 오류", deductError.code);
        return NextResponse.json({ error: "이용권 처리 결과를 확인할 수 없습니다. 보유 내역을 확인해 주세요." }, { status: 503 });
      }
      if (!Number.isInteger(decrementResult) || decrementResult < 0) {
        return NextResponse.json({ error: "사용 가능한 이용권이 없습니다. 보유 내역을 확인해 주세요." }, { status: 402 });
      }
      newTicketCount = decrementResult;
    }

    // Occasionally the model starts directly with the opening paragraph, omitting its heading.
    const needsDailyHeading = action === "analyze_saju" && !main.startsWith("#") && main.includes("\n## 일과 금전");
    const artwork = includesArtwork(action, newTicketCount);
    const receipt = artwork ? issueReceipt(user.id, body.artSelection, newYear, wantsPortrait(choice)) : undefined;
    let archived = false;
    if (receipt) {
      // A collection outage must not turn a completed debit into a failed reading.
      try {
        const { error } = await admin.from("saju_art_library").upsert({
          user_id: user.id, artwork_key: artKey(receipt.item), selection: receipt.item, received_at: receipt.item.date,
        }, { onConflict: "user_id,artwork_key" });
        archived = !error;
      } catch { /* The browser retains a signed, account-bound copy. */ }
    }
    const response = NextResponse.json({
      guestProof: user.is_anonymous && !useTicket ? guestProof(user.id) : undefined,
      artwork,
      receipt, archived, historyId,
      result_text: needsDailyHeading ? `## 오늘의 한마디\n${report}` : report,
      standardTicket: newTicketCount,
    });
    if (artwork) {
      const options = {
        httpOnly: true, sameSite: "strict" as const, secure: request.nextUrl.protocol === "https:",
        path: ART_PATH, maxAge: ART_TTL_SECONDS,
      };
      response.cookies.set(ART_COOKIE, artworkPass(), options);
      const portrait = receipt?.item.portrait;
      if (portrait) response.cookies.set("saju_face_" + portrait, artworkPass(false, portrait), options);
      if (newYear) response.cookies.set(ANNUAL_COOKIE, artworkPass(true), options);
    }
    return response;
  } catch (err) {
    console.error("사주 웹훅 API 에러:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "서버 오류" },
      { status: 500 }
    );
  }
}
