import { test } from "node:test";
import { strict as assert } from "node:assert";
import { categoryOf, conversions, groupUsage, measure } from "../lib/consultation-metrics";
import { nextConsultation } from "../lib/next-consultation";
import { guestProof, verifiedGuest } from "../lib/guest-conversion";

test("recommend from the body and the reader's concern, never from generic headings or upsells", () => {
  const body = "## 일과 금전\n이번 달 고정비와 지출을 적어보세요. 동업을 고민한다면 먼저 역할을 정해 보세요.";
  const recommendation = nextConsultation(body, "동업을 시작할까요?");
  assert.equal(recommendation?.title, "사업운");
  assert.ok(recommendation && body.includes(recommendation.quote));
  assert.equal(nextConsultation(body,"생활비가 걱정돼요")?.title,"금전/재물");
  assert.equal(nextConsultation("## 일과 금전\n오늘은 천천히 가세요.@@@동업은 어떨까요?"),null);
  assert.equal(nextConsultation("## 오늘의 한마디\n연인과 대화할 시간을 따로 잡아 보세요.")?.title,"연애/가족");
});

test("count distinct readers who paid later, including a guest who changed id at login", () => {
  const visit=(user_id:string|null,t:number)=>({user_id,created_at:new Date(t).toISOString()});
  const free=[visit("guest",3),visit("member",6),visit("second",5),visit("second",6),visit(null,1)];
  const paid=[visit("member",4),visit("member",7),visit("second",4),visit("other",8)];
  assert.deepEqual(conversions(free,paid,new Map([["guest","member"]])),{visitors:2,buyers:1});
  assert.deepEqual(conversions([],paid,new Map()),{visitors:0,buyers:0});
});

test("guest attribution is short-lived and cannot be edited to point to a different person", () => {
  const old=process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_SERVICE_ROLE_KEY="test-only";
  try {
    const id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const token=guestProof(id)!;
    assert.equal(verifiedGuest(token),id);
    assert.equal(verifiedGuest("b"+token.slice(1)),null);
    assert.equal(verifiedGuest(token.replace(/\.\d{13}\./,".1000000000000.")),null);
    assert.equal(verifiedGuest(null),null);
  } finally {
    if(old===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY=old;
  }
});

const usage={promptTokenCount:2000,candidatesTokenCount:500,thoughtsTokenCount:1000};
const pro={model:"gemini-3.1-pro-preview",usage};
test("sum all five model responses, never count missing costs as zero",()=>{
  const life=measure("인생 사주",Array(5).fill(pro));
  assert.equal(life.calls,5);
  assert.equal(life.thinking,5000);
  assert.equal(life.usd?.toFixed(3),"0.110");
  const partial=measure("인생 사주",[pro]);
  const missing=measure("인생 사주",undefined);
  assert.equal(partial.usd,null);
  assert.equal(missing.usd,null);
  assert.equal(measure("직업운",[{ ...pro, model:"unknown"}]).usd,null);
  const [row]=groupUsage([life,partial,missing]);
  assert.equal(row.requests,3);
  assert.equal(row.priced,1);
  assert.equal(row.usd,life.usd);
});

test("distinguish free, paid, yearly and business readings, keeping private text out of metrics",()=>{
  assert.equal(categoryOf("analyze_saju",false,false,null),"오늘의 사주 · 무료");
  assert.equal(categoryOf("analyze_saju",true,false,null),"오늘의 사주 · 다시 풀기");
  assert.equal(categoryOf("menu_click",true,true,null),"2027 신년사주");
  assert.equal(categoryOf("menu_click",true,false,"사업운"),"사업운");
  assert.equal(categoryOf("menu_click",true,false,"personal text"),"기타 주제");
  const input=[{model:"gemini-3.8-flash",usage}];
  const before=measure("오늘의 사주 · 무료",input,new Date("2026-12-29"));
  const after=measure("오늘의 사주 · 무료",input,new Date("2027-01-02"));
  assert.equal(after.usd,2*before.usd!);
});
