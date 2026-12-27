import { test } from "node:test";
import { strict as assert } from "node:assert";
import { artForReading, topicVerses } from "../lib/reading-highlights";
import { DAILY_TOPIC, normalizeChoice, topicExample, topicOptions } from "../lib/topic-options";
import { withReadingGuidance } from "../lib/reading-guidance";
import { portraitFor, validPortrait } from "../lib/portrait";
import { intentCost, packageForShortage, ticketCost } from "../lib/ticket-packages";
import { attachDecade, lifeDecade } from "../lib/life-decade";
import { lifeOverview, splitSajuResultSections } from "../lib/saju-result-sections";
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
    const [, ...years] = splitSajuResultSections(decade);
    assert.equal(years.length,10);
    years.forEach(({title,body}, i) => {
      assert.ok(title.startsWith((2027+i)+"년"));
      assert.match(body,/해 볼 일/);
    });
    const report = attachDecade("## 총운\n기질@@@질문",decade);
    assert.equal(lifeOverview(report),"## 총운\n기질");
    assert.ok(report.endsWith("@@@질문"));
  }
  assert.throws(()=>lifeDecade({...birth,month:2,day:31},false,start));
});
