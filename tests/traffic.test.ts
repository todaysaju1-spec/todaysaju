import { test } from "node:test";
import { strict as assert } from "node:assert";
import { detectChannel, parseTouch, trafficReport, type Channel, type Stage } from "../lib/traffic";

const id = (n:number) => "00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const order = "SAJU-"+"1".repeat(24);
function visit(channel: Channel, browser: number, tab: number, stages: Stage[]) {
  return stages.map((stage,seq)=>({
    user_id:stage==="pay" ? "buyer" : null,
    metadata:{channel,visitor:id(browser),visit:id(tab),stage,seq,order},
  }));
}

test("explicit tags override referrals, app referrals work and lookalikes stay unknown",()=>{
  assert.equal(detectChannel("?utm_source=IG", "https://youtube.com/", ""), "instagram");
  assert.equal(detectChannel("?utm_source=youtube", "", "Instagram 01"), "youtube");
  assert.equal(detectChannel("?utm_source=yt", "", ""), "youtube");
  assert.equal(detectChannel("?utm_source=instagram", "", ""), "instagram");
  assert.equal(detectChannel("", "https://l.instagram.com/?u=abc", ""), "instagram");
  assert.equal(detectChannel("", "https://m.youtube.com/shorts/example", ""), "youtube");
  assert.equal(detectChannel("", "android-app://com.google.android.youtube", ""), "youtube");
  assert.equal(detectChannel("", "", "Mobile Instagram 123"), "instagram");
  assert.equal(detectChannel("", "https://notyoutube.com/", ""), null);
  assert.equal(detectChannel("", "https://instagram.com.example.org", ""), null);
  assert.equal(detectChannel("", "", ""), null);
});

test("only anonymous attributes and the order for checkout pass through",()=>{
  const {metadata} = visit("other",1,1,["visit"])[0];
  const touch = parseTouch({...metadata,name:"omitted",url:"omitted",birth:"omitted"});
  assert.deepEqual(touch,{visitor:id(1),visit:id(1),seq:0,stage:"visit",channel:"other"});
  for(const changes of [{stage:"approved"},{channel:"unknown"},{visitor:"invalid"},{seq:-1},{stage:"pay",order:"bad"}])
    assert.equal(parseTouch({...metadata,...changes}),null);
});

test("deduplicate per channel, sort out-of-order arrivals and never join two visits into one path",()=>{
  const full = visit("youtube",1,1,["visit","visit","consult","free_input","free_input","free_submit","free_result"]);
  const report = trafficReport([...full,...full,
    ...visit("youtube",1,2,["visit"]),
    ...visit("youtube",2,3,["visit","consult"]),
    ...visit("youtube",2,4,["visit","free_input","free_submit","free_result"]),
    ...visit("youtube",3,5,["visit"]),
    ...visit("instagram",1,6,["visit","consult","free_input"]),
    ...visit("other",4,7,["free_result","charge"]),
  ].reverse(),[]);
  assert.deepEqual(report.youtube.free,[3,2,1,1,1]);
  assert.deepEqual(report.instagram.free,[1,1,1,0,0]);
  assert.deepEqual(report.other.conversion,[0,0,0,0]);
});

test("returning after login preserves a free path, and verified orders match both id and member",()=>{
  const rows = visit("instagram",1,1,["visit","consult","free_input","free_submit","free_result",
    "login_prompt","login_start","visit","login_done","charge","pay","pay"]);
  const yes = trafficReport(rows,[{payment_id:order,user_id:"buyer"}]).instagram;
  assert.deepEqual(yes.login,[1,1,1]);
  assert.deepEqual(yes.conversion,[1,1,1,1]);
  assert.equal(yes.buyers,1);
  const no = trafficReport(rows,[{payment_id:order,user_id:"someone"},{payment_id:"unrelated",user_id:"buyer"}]).instagram;
  assert.deepEqual(no.purchase,[1,1,1,0]);
  assert.equal(no.buyers,0);
});

test("direct paid visits and interrupted sign-ins have independent denominators",()=>{
  const rows = visit("youtube",3,1,["visit","consult","charge","pay","login_prompt","login_start"]);
  const r = trafficReport(rows,[{payment_id:order,user_id:"buyer"}]).youtube;
  assert.deepEqual(r.conversion,[0,0,0,0]);
  assert.deepEqual(r.purchase,[1,1,1,1]);
  assert.deepEqual(r.login,[1,1,0]);
});
