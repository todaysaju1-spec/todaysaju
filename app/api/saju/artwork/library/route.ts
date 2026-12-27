import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { ANNUAL_COOKIE, ART_COOKIE, ART_PATH, ART_TTL_SECONDS, artworkPass, validReceipt } from "@/lib/artwork-access";
import { artKey, validSelection, type ArtRecord, type ArtReceipt } from "@/lib/art-library";

// Re-open an existing entitlement. No analysis request or ticket transaction.
export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return new NextResponse(null, { status: 401 });
  const admin = createSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user || user.is_anonymous) return new NextResponse(null, { status: 401 });
  const body = await request.json().catch(() => null);
  const receipts: ArtReceipt[] = Array.isArray(body?.receipts) ? body.receipts.slice(0, 100) : [];
  const items = new Map<string, ArtRecord>();
  let synced = false;
  try {
    const result = await admin.from("saju_art_library").select("selection")
      .eq("user_id", user.id).order("received_at", { ascending: false });
    synced = !result.error;
    for (const row of result.data ?? []) {
      const item: ArtRecord = row.selection;
      if (validSelection(item)) items.set(artKey(item), item);
    }
  } catch { /* Signed receipts can restore this browser's library during outages. */ }
  const pending = new Map<string, ArtRecord>();
  for (const receipt of receipts) {
    if (!validReceipt(user.id, receipt)) continue;
    const { art, season, letter, verse, wish, annual, date, portrait } = receipt.item;
    const item = { art, season, letter, verse, wish, annual, date, portrait };
    const id = artKey(item);
    if (!items.has(id)) {
      items.set(id, item);
      pending.set(id, item);
    }
  }
  if (synced && pending.size) {
    try {
      const { error } = await admin.from("saju_art_library").upsert([...pending].map(([id, item]) => ({
        user_id: user.id, artwork_key: id, selection: item, received_at: item.date,
      })), { onConflict: "user_id,artwork_key", ignoreDuplicates: true });
      synced = !error;
    } catch { synced = false; }
  }
  const records = [...items.values()].sort((a,b) => b.date.localeCompare(a.date));
  const response = NextResponse.json({ records, synced }, { headers: { "Cache-Control": "private, no-store" } });
  const options = { httpOnly: true, sameSite: "strict" as const, secure: request.nextUrl.protocol === "https:",
    path: ART_PATH, maxAge: ART_TTL_SECONDS };
  if (records.length) response.cookies.set(ART_COOKIE, artworkPass(), options);
  for (const portrait of new Set(records.map(item => item.portrait))) {
    if (portrait) response.cookies.set("saju_face_" + portrait, artworkPass(false, portrait), options);
  }
  if (records.some(item => item.annual)) response.cookies.set(ANNUAL_COOKIE, artworkPass(true), options);
  return response;
}
