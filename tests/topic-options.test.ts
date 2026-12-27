import { test } from "node:test";
import { strict as assert } from "node:assert";
import { artForReading, topicVerses } from "../lib/reading-highlights";
import { normalizeChoice, topicOptions } from "../lib/topic-options";
import { withReadingGuidance } from "../lib/reading-guidance";
import { portraitFor, validPortrait } from "../lib/portrait";
import { ticketCost } from "../lib/ticket-packages";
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
});
