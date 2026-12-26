import { createHmac, timingSafeEqual } from "node:crypto";

// Attribution only. This proof never authorizes access to a reading or to an account.
function sign(value:string) {
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key ? createHmac("sha256",key).update("guest-conversion-v1:"+value).digest("base64url") : null;
}
export function guestProof(id:string) {
  const value=id+"."+Date.now();
  const signature=sign(value);
  return signature ? value+"."+signature : undefined;
}
export function verifiedGuest(proof:unknown) {
  if(typeof proof!=="string" || !/^[a-f0-9-]{36}\.\d{13}\.[a-zA-Z0-9_-]{43}$/.test(proof))return null;
  const [id,stamp,mac]=proof.split(".");
  const elapsed=Date.now()-Number(stamp);
  if(elapsed<0||elapsed>30*60*1000)return null;
  const expected=sign(id+"."+stamp);
  return expected && timingSafeEqual(Buffer.from(mac),Buffer.from(expected)) ? id : null;
}
