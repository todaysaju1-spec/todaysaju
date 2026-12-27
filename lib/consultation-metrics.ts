// Only the application server supplies usage. Do not store the text, profile or question here.
export const topicNames = ["상대방 속마음","월별 풀이","연도별 흐름","직업운","금전/재물","삶의 전환점","연애/가족","건강운","인생 흐름","사업운"];
export const costCategories = ["오늘의 사주 · 무료","오늘의 사주 · 다시 풀기","2027 신년사주","인생 사주","인생 종합 대사전","추가 질문",...topicNames,"기타 주제"];
export function categoryOf(action:string, paid:boolean, annual:boolean, topic:unknown) {
  if (action==="analyze_saju") return costCategories[paid?1:0];
  if (action==="premium_saju") return "인생 사주";
  if (action==="life_guide") return "인생 종합 대사전";
  if (action==="follow_up") return "추가 질문";
  if (annual) return "2027 신년사주";
  return typeof topic==="string" && topicNames.includes(topic) ? topic : "기타 주제";
}

type ApiCall = { model?: unknown; usage?: Record<string,unknown> };
type Meter = { category:string; calls:number; input:number; output:number; thinking:number; usd:number|null; models:string[] };
const count = (n:unknown): n is number => typeof n==="number" && Number.isSafeInteger(n) && n>=0;

// Standard USD per million tokens. https://aistudio.google.com/docs/pricing
// Keep the price at execution time so historical costs don't change with a rate update.
function rates(model:string, prompt:number, date:Date) {
  if (model==="gemini-3.8-flash") return date.getTime() < Date.parse("2027-01-01T00:00:00Z") ? [0.75,3.75] : [1.5,7.5];
  if (model==="gemini-3.1-pro-preview") return prompt<=200000 ? [2,12] : [4,18];
  return null;
}

export function measure(category:string, raw:unknown, date=new Date()):Meter {
  const items:ApiCall[] = Array.isArray(raw) ? raw : [];
  const meter:Meter = {category,calls:items.length,input:0,output:0,thinking:0,usd:null,models:[]};
  let complete = items.length >= (category==="인생 종합 대사전" ? 6 : category==="인생 사주" ? 5 : 1);
  let usd = 0;
  for (const item of items) {
    const model=typeof item?.model==="string" && /^[\w.-]{1,100}$/.test(item.model) ? item.model : "unknown";
    if(!meter.models.includes(model)) meter.models.push(model);
    const u=item?.usage;
    const input=u?.promptTokenCount, output=u?.candidatesTokenCount, thinking=u?.thoughtsTokenCount ?? 0;
    if (!count(input)||!count(output)||!count(thinking)||!input) { complete=false;continue; }
    meter.input+=input;meter.output+=output;meter.thinking+=thinking;
    const rate=rates(model,input,date);
    if (!rate || u?.cachedContentTokenCount || u?.toolUsePromptTokenCount) {complete=false;continue;}
    usd+=(input*rate[0]+(output+thinking)*rate[1])/1e6;
  }
  meter.usd=complete ? usd : null;
  return meter;
}

export type CostRow = Omit<Meter,"usd"> & {usd:number; requests:number; priced:number};
export function groupUsage(records:Meter[]) {
  const rows:CostRow[]=[];
  for(const category of costCategories) {
    const entries=records.filter(item=>item?.category===category);
    if(!entries.length) continue;
    const row:CostRow={category,requests:entries.length,priced:0,input:0,output:0,thinking:0,usd:0,calls:0,models:[]};
    for(const entry of entries) {
      for(const key of ["input","output","thinking","calls"] as const) if(count(entry[key])) row[key]+=entry[key];
      if (typeof entry.usd==="number" && Number.isFinite(entry.usd) && entry.usd>=0) {row.priced++;row.usd+=entry.usd;}
      for(const id of entry.models ?? []) if(!row.models.includes(id))row.models.push(id);
    }
    rows.push(row);
  }
  return rows;
}

type Touch = {user_id:string|null;created_at:string};
export function conversions(free:Touch[], purchases:Touch[], linked:Map<string,string>) {
  const first = new Map<string,number>();
  for(const visit of free) {
    if(!visit.user_id)continue;
    const key=linked.get(visit.user_id) ?? visit.user_id;
    first.set(key,Math.min(first.get(key)??Infinity,Date.parse(visit.created_at)));
  }
  const buyers = new Set<string>();
  for(const p of purchases) {
    if(p.user_id && (first.get(p.user_id)??Infinity)<Date.parse(p.created_at)) buyers.add(p.user_id);
  }
  return {visitors:first.size,buyers:buyers.size};
}
