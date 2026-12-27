import { createHmac, timingSafeEqual } from "node:crypto";
import { artKey, validSelection, type ArtRecord, type ArtReceipt } from "./art-library";

export const ART_COOKIE = "saju_artwork";
export const ANNUAL_COOKIE = "saju_art_2027";
export const ART_PATH = "/api/saju/artwork";
export const ART_TTL_SECONDS = 24 * 60 * 60;

// Only a confirmed ticket debit on a main reading unlocks the artwork.
// A balance of zero is valid when the customer just used their last ticket.
export function includesArtwork(action: string, balance: number | undefined) {
  return ["analyze_saju", "menu_click", "premium_saju", "life_guide"].includes(action)
    && typeof balance === "number" && Number.isInteger(balance) && balance >= 0;
}

function signature(expires: string) {
  const key = process.env.SAJU_ARTWORK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing artwork signing key");
  return createHmac("sha256", key).update("saju:artwork:v1:" + expires).digest("base64url");
}

export function artworkPass(annual = false, portrait?: string) {
  const expires = String(Date.now() + ART_TTL_SECONDS * 1000);
  return expires + "." + signature(portrait ? "portrait:" + portrait + ":" + expires : annual ? "2027:" + expires : expires);
}

export function allowsArtwork(pass?: string, annual = false, portrait?: string) {
  if (!pass || !/^\d{13}\.[\w-]{43}$/.test(pass)) return false;
  const [expires, value] = pass.split(".");
  return Number(expires) > Date.now() && timingSafeEqual(Buffer.from(value), Buffer.from(signature(portrait ? "portrait:" + portrait + ":" + expires : annual ? "2027:" + expires : expires)));
}

function proof(owner: string, item: ArtRecord) {
  return signature(JSON.stringify(["collection", owner, artKey(item), item.date]));
}

export function issueReceipt(owner: string, raw: unknown, annual: boolean, includePortrait = false): ArtReceipt | undefined {
  if (!validSelection(raw)) return;
  const { art, season, letter, verse, wish } = raw;
  const item = { art, season, letter, verse, wish, annual, portrait: includePortrait ? raw.portrait : undefined, date: new Date().toISOString() };
  return { item, proof: proof(owner, item) };
}

export function validReceipt(owner: string, receipt: ArtReceipt) {
  const item = receipt?.item;
  return validSelection(item) && typeof item.annual === "boolean" &&
    typeof item.date === "string" && Number.isFinite(Date.parse(item.date)) &&
    typeof receipt.proof === "string" && /^[\w-]{43}$/.test(receipt.proof) &&
    timingSafeEqual(Buffer.from(receipt.proof), Buffer.from(proof(owner, item)));
}
