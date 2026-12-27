import { test } from "node:test";
import { strict as assert } from "node:assert";
import { artForReading, topicVerses } from "../lib/reading-highlights";
import { DAILY_TOPIC, normalizeChoice, topicExample, topicOptions } from "../lib/topic-options";
import { withReadingGuidance } from "../lib/reading-guidance";
import { portraitFor, validPortrait } from "../lib/portrait";
import { intentCost, packageForShortage, ticketCost } from "../lib/ticket-packages";
import { attachDecade, lifeDecade } from "../lib/life-decade";
import { bookChapters, completeLifeReading, editLifeReading, editOutlook } from "../lib/life-editor";
import { CYCLE_HEADING, lifeOverview, splitSajuResultSections } from "../lib/saju-result-sections";
import type { ReadingChart } from "../lib/reading-chart";

test("all non-career themes use their own choices and do not inherit job prompts", () => {
  for (const category of ["상대방 속마음", "연애/가족", "건강운", "사업운", "금전/재물", "월별 풀이", "연도별 흐름", "인생 흐름", "삶의 전환점"]) {
    const opts = topicOptions(category)!;
    assert.ok(opts.choices.length && opts.details.length);
    for (const focus of opts.choices) {
      const detail = topicOptions(category, focus)!.details[0];
      const choice = normalizeChoice(category, { category, focus, detail });
      const prompt = withReadingGuidance("명식", false, false, {field:"IT·AI 개발"}, true, category, choice);
      assert.ok(typeof prompt === "string");
      assert.ok(prompt.includes(focus + " · " + detail));
      assert.ok(!prompt.includes("IT·AI 개발"));
      const selection = artForReading(category, "", undefined, choice);
      assert.ok(selection.artVerse && topicVerses[selection.artVerse]);
    }
  }
  assert.match(String(withReadingGuidance("명식", false, false, {field:"IT·AI 개발"}, true, "직업운")), /IT·AI 개발/);
});

test("family, love and portrait use the active topic only", () => {
  const category = "연애/가족";
  const family = normalizeChoice(category, {category,focus:"부모님",detail:"고백 고민",portrait:"m"});
  assert.equal(family.detail, "");
  assert.deepEqual(artForReading(category, "", undefined, family), {wish:"family",artVerse:"가족"});
  assert.equal(normalizeChoice("사업운", family).focus, "");
  assert.equal(normalizeChoice(category, {category,focus:"기타 내용"}).focus, "");
  const choice = normalizeChoice(category, {category,focus:"새로운 인연",portrait:"f"});
  const chart = {artwork:true, pillars:[null,[{},{element:"수",hanja:"子"}]]} as ReadingChart;
  assert.equal(portraitFor(chart, family), undefined);
  assert.equal(portraitFor({...chart,artwork:false}, choice), undefined);
  assert.equal(portraitFor(chart, choice), "f-water");
  assert.equal(validPortrait("m-water"), true);
  assert.equal(validPortrait("m-unknown"), false);
  assert.deepEqual(artForReading(category,"",undefined,choice),{wish:"love",artVerse:"사랑"});
});

test("bokchae prices use a single balance", () => {
  assert.deepEqual(ticketCost(true,false), {amount:5,label:"복채 다섯 냥"});
  assert.equal(ticketCost(false,true).amount,3);
  assert.equal(ticketCost(false,false).amount,1);
  assert.equal(intentCost("premium").amount,5);
  assert.equal(intentCost("guide").amount,10);
  assert.equal(packageForShortage(10).tickets,13);
});

test("daily plans follow the selected interest on free and paid readings", () => {
  const category = DAILY_TOPIC;
  const options = topicOptions(category)!;
  assert.equal(options.choices.length, 7);
  for (const focus of options.choices) {
    const detail = topicOptions(category,focus)!.details[0];
    const choice = normalizeChoice(category, {category,focus,detail});
    assert.ok(topicExample(choice,"").includes(detail));
    for (const paid of [true,false]) {
      const prompt = String(withReadingGuidance("명식",false,false,{field:"IT·AI 개발"},paid,category,choice));
      assert.ok(prompt.includes(focus + " · " + detail));
      assert.ok(!prompt.includes("IT·AI 개발"));
    }
  }
  assert.equal(normalizeChoice(category,{category,focus:"돈·소비",detail:"데이트"}).detail,"");
  assert.equal(normalizeChoice("연애/가족",{category,focus:"연애",detail:"데이트"}).focus,"");
});

test("life guide adds ten KST years before follow-ups and preserves the original overview", () => {
  const birth = {year:1993,month:3,day:18,hour:14,minute:11,gender:"남"};
  const start = new Date("2026-12-31T15:00:00Z");
  for (const unknown of [true,false]) {
    const decade = lifeDecade(birth,unknown,start);
    const [yearBlock,cycleBlock] = decade.split(CYCLE_HEADING);
    const [, ...years] = splitSajuResultSections(yearBlock);
    assert.match(cycleBlock,/지금 ·/);
    assert.match(cycleBlock,/돌아볼 질문/);
    assert.match(cycleBlock,/준비할 일/);
    assert.equal(years.length,10);
    years.forEach(({title,body}, i) => {
      assert.ok(title.startsWith((2027+i)+"년"));
      assert.match(body,/해 볼 일/);
      assert.match(body,/명리의 근거/);
      assert.match(body,/한 달 뒤/);
      assert.equal(body.match(/월 .{2} · (육합|충)/g)?.length,2);
    });
    const report = attachDecade("## 총운\n기질@@@질문",decade);
    assert.equal(lifeOverview(report),"## 총운\n기질");
    assert.ok(report.endsWith("@@@질문"));
  }
  assert.throws(()=>lifeDecade({...birth,month:2,day:31},false,start));
});

test("a separate preamble cannot bump the relationships chapter into health",()=>{
  const source="여는 문장입니다.\n### 01. 타고난 기질과 성향\n첫 장입니다.\n### 02. 인생의 황금기\n흐름입니다.\n### 03. 재물과 직업의 운\n직업입니다.\n### 04. 연애와 가족 관계\n함께 저녁을 먹어요.\n### 05. 건강과 개운법\n휴식을 계획하세요.";
  const edited=editLifeReading(source);
  assert.ok(completeLifeReading(edited));
  const parts=bookChapters(edited);
  assert.equal(parts.length,5);
  assert.match(parts[0].body,/여는 문장.*첫 장/);
  assert.match(parts[3].body,/저녁/);
  const broken=edited.replace("## 04. 연애와 가족 관계","## 05. 생활 리듬과 개운법");
  assert.equal(completeLifeReading(broken),false);
  assert.match(bookChapters(broken)[3].title,/연애와 가족 관계/);
  assert.equal(bookChapters(broken).length,5);
  assert.match(bookChapters(broken,null,"태어난 날의 윗글자 甲과 각 해의 두 글자\n태어난 날의 子 글자와 이번 午")[3].body,/甲子.*子\(수\)/);
});

test("health predictions stay out of the reading, year comparison and questions",()=>{
  const source="계획을 적어 보세요. 소화 불량이 오기 쉬운 체질입니다.\n### 05. 건강과 개운법\n신장 질환에 주의하세요. 주말에는 휴식 시간을 정하세요.@@@위장이 약한가요?||시간을 어떻게 나눌까요?";
  const edited = editLifeReading(source);
  assert.doesNotMatch(edited,/소화|체질|신장|위장/);
  assert.match(edited,/생활 리듬/);
  assert.match(edited,/@@@시간을/);
  assert.doesNotMatch(editOutlook(source),/질환|체질/);
});

test("different birth pillars and cycles change the same year",()=>{
  const input={year:1992,month:9,day:20,hour:8,minute:30,gender:"남"};
  const date=new Date("2027-06-10");
  const a=lifeDecade(input,false,date), b=lifeDecade({...input,day:21},false,date);
  assert.notEqual(a.split("## 2028")[0],b.split("## 2028")[0]);
  assert.match(a,/전환점 ·/);
  assert.doesNotMatch(lifeDecade(input,true,date),/태어난 시각의/);
});
