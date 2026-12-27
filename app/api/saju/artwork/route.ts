import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { allowsArtwork, ART_COOKIE, ANNUAL_COOKIE } from "@/lib/artwork-access";
import { validPortrait } from "@/lib/portrait";
import { isAuspicious, phoneAsset, seasonIds, seasons, wishes, type Art } from "@/lib/saju-wallpaper";

export async function GET(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!allowsArtwork(request.cookies.get(ART_COOKIE)?.value)) {
    return new Response(null, { status: 403, headers });
  }

  const portrait = request.nextUrl.searchParams.get("portrait");
  if (portrait !== null) {
    if (!validPortrait(portrait) || !allowsArtwork(request.cookies.get("saju_face_" + portrait)?.value, false, portrait)) {
      return new Response(null, { status: 403, headers });
    }
    const bytes = await readFile(join(process.cwd(), "assets", "saju-art", "portraits", portrait + ".webp"));
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": "image/webp", "Cross-Origin-Resource-Policy": "same-origin" },
    });
  }

  const key = request.nextUrl.searchParams.get("art");
  if (!key || !Object.hasOwn(wishes, key)) return new Response(null, { status: 404, headers });

  const phone = request.nextUrl.searchParams.get("phone") === "1";
  const selected = request.nextUrl.searchParams.get("season");
  const season = seasons.find(s => seasonIds[s] === selected);
  const thumbnail = request.nextUrl.searchParams.get("thumb") === "1";
  if (key === "year2027") {
    if (!phone || selected !== null || thumbnail) return new Response(null, { status: 404, headers });
    if (!allowsArtwork(request.cookies.get(ANNUAL_COOKIE)?.value, true)) return new Response(null, { status: 403, headers });
  }
  if ((selected !== null && (!phone || !season || isAuspicious(key))) ||
      (thumbnail && (!phone || !isAuspicious(key))) ||
      (!phone && isAuspicious(key) && key !== "peace")) {
    return new Response(null, { status: 404, headers });
  }
  // Older downloads without a season keep their original composition.
  const folder = thumbnail ? "thumbs" : season ? "seasons" : phone ? "phone" : "wide";
  const file = season ? phoneAsset(key as Art, season) : key;
  const bytes = await readFile(join(process.cwd(), "assets", "saju-art", folder, file + ".webp"));
  return new Response(new Uint8Array(bytes), {
    headers: { ...headers, "Content-Type": "image/webp", "Cross-Origin-Resource-Policy": "same-origin" },
  });
}
