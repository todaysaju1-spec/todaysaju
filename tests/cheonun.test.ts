import {test} from "node:test";
import {strict as assert} from "node:assert";
import {calculateSaju} from "ssaju";
import {makeSky,periods,mainPeriod,angles,areaOf,followSky,signal,columns,lights,monthly,stamp,readSky,annual,skyPrompt,overallLevel,combinesWorkAndMoney} from "../lib/cheonun";
import {lanternPaths} from "../lib/lantern";
import {splitSajuResultSections} from "../lib/saju-result-sections";
import {DAILY_TOPIC} from "../lib/topic-options";
import {NEW_YEAR} from "../lib/new-year-reading";

const now=new Date("2026-12-31T15:01Z");
const input={year:1993,month:3,day:18,hour:14,minute:11,gender:"남"} as const;
const chart=calculateSaju(input);
test("a supporting stem and a clash both appear in all summaries for the same year",()=>{
  const sample={...makeSky(chart,false,"guide","",undefined,now),
    natal:["癸巳","庚辰","戊寅","辛丑"],useful:"丁",cycles:[]};
  const p=annual(2027);
  const v=signal(sample,p);
  assert.match(v.reason,/丁\(불·정관\).*용신.*未\(흙·정인\).*축미충\(丑未\)/);
  assert.equal(v.level,2);
  assert.equal(v.breakdown,"재물 주의 · 일·사업 길 · 인연 평 · 생활 평");
  assert.match(signal(sample,p,"생활").reason,/癸·丁 천간충/);
  const otherHour={...sample,natal:["辛巳",...sample.natal.slice(1)]};
  assert.equal(signal(otherHour,p).breakdown,"재물 주의 · 일·사업 길 · 인연 평 · 생활 길");
  const archived=readSky(stamp("풀이",sample))!;
  const follow=followSky(archived,"2027년은 어때요?")!;
  for(const sky of [archived,{...sample,mode:"annual" as const},follow]){
    assert.deepEqual(signal(sky,p),v);
    assert.ok(skyPrompt(sky).includes(v.reason));
    assert.ok(skyPrompt(sky).includes(v.breakdown!));
  }
});
test("each period uses all four visible fields with half steps rounded toward 평",()=>{
  assert.equal(overallLevel([1,2,2,1]),2);
  assert.equal(overallLevel([3,3,2,2]),2);
  assert.equal(overallLevel([3,3,3,2]),3);
  assert.equal(overallLevel([1,1,1,2]),1);
  for(const unknown of [true,false])for(const mode of ["annual","daily","guide","life"] as const){
    const s=makeSky(chart,unknown,mode,"",undefined,now);
    for(const p of periods(s)){
      const parts=columns.slice(1).map(a=>signal(s,p,a));
      assert.equal(signal(s,p).level,overallLevel(parts.map(x=>x.level)));
      for(const v of parts)assert.ok(signal(s,p).breakdown?.includes(v.title+" "+lights[v.level].name));
    }
  }
  assert.ok(combinesWorkAndMoney("재물과 직업의 운"));
  assert.equal(new Set(lights.map((_,i)=>JSON.stringify(lanternPaths(i)))).size,5);
});
test("the ten-year matrix survives archiving and Korean midnight",()=>{
  const sky=makeSky(chart,false,"guide","",undefined,now);
  assert.equal(sky.date,"2027-01-01");
  const text=stamp("## 기질\n글@@@질문||질문",sky);
  assert.deepEqual(readSky(text),sky);
  assert.equal(splitSajuResultSections(text)[0].body,"글");
  assert.equal(text.split("@@@")[1],"질문||질문");
  assert.equal(readSky(text+"!"),undefined);
  assert.equal(readSky(stamp("글",{...sky,date:"2027-02-31"})),undefined);
  const board=periods(sky).flatMap(p=>columns.map(a=>signal(sky,p,a)));
  assert.equal(board.length,50);
  assert.ok(board.every(v=>lights[v.level]&&v.tip&&v.reason));
  for(const p of periods(sky))for(let m=1;m<=12;m++){
    assert.equal(monthly(p.year,m).pair,calculateSaju({...input,year:p.year,month:m,day:15}).pillars.month);
  }
});
test("time unknown omits hour, strength and useful stems; follow-ups keep or select a period",()=>{
  const s=makeSky(chart,true,"daily",DAILY_TOPIC,{category:DAILY_TOPIC,focus:"연애"},now);
  assert.equal(s.natal[0],"");
  assert.equal(areaOf(s),"인연");
  assert.equal(mainPeriod(s).unit,"일진");
  assert.deepEqual(mainPeriod(followSky(s,"언제 연락하죠?")!),mainPeriod(s));
  const year=makeSky(chart,true,"annual","",undefined,now);
  assert.equal(periods(year).length,12);
  assert.deepEqual(mainPeriod(followSky(year,"3월은요?")!),monthly(NEW_YEAR,3));
  for(const p of periods(year))assert.doesNotMatch(signal(year,p).reason,/시지|신강|신약|용신/);
  assert.ok(periods(makeSky(chart,false,"life","",undefined,now)).every(p=>p.unit==="대운"));
});
test("themed readings have specific choices and time spans",()=>{
  for(const category of ["연애/가족","상대방 속마음","직업운","금전/재물","사업운","건강운","삶의 전환점","인생 흐름"]){
    assert.ok(angles(makeSky(chart,false,"topic",category)).length>=3);
  }
  for(const [category,focus,n] of [["월별 풀이","앞으로 석 달",3],["연도별 흐름","앞으로 5년",5]] as const){
    const s=makeSky(chart,false,"topic",category,{category,focus,detail:"금전"},now);
    assert.equal(periods(s).length,n);
    assert.equal(areaOf(s),"재물");
  }
});
