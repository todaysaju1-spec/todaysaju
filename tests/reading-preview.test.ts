import {test} from "node:test";
import {strict as assert} from "node:assert";
import {readFileSync} from "node:fs";
import {calculateSaju} from "ssaju";
import {PDFDocument} from "pdf-lib";
import {makeSky, periods, signal} from "../lib/cheonun";
import {NEW_YEAR} from "../lib/new-year-reading";
import sample from "../lib/reading-preview.json";

test("the fictional preview follows the published 2027 monthly lanterns", () => {
  assert.equal(NEW_YEAR, 2027, "Refresh the preview for the new season");
  const now = new Date("2026-12-28T00:00:00Z");
  const chart = calculateSaju({year:1994,month:5,day:12,hour:13,minute:25,gender:"여",now});
  const sky = makeSky(chart, false, "annual", "", undefined, now);
  assert.deepEqual(sample.months.map(m => m.month), Array.from({length:12}, (_,i) => i+1));
  assert.deepEqual(sample.months.map(m => m.level), periods(sky).map(period => signal(sky,period).level));
  for (const text of [sample.focus, sample.action, sample.nature, ...sample.months.map(m=>m.body)]) {
    assert.ok(text.length > 20);
    assert.doesNotMatch(text, /https?:|@@@|@\w|SAJU-/);
  }
});

test("the public guide contains only five sample sheets, each with a thumbnail", async () => {
  const pdf = await PDFDocument.load(readFileSync("public/samples/guide.pdf"));
  assert.equal(pdf.getPageCount(), 5);
  for (let i = 1; i <= pdf.getPageCount(); i++) {
    const page = readFileSync(`public/samples/page-${i}.webp`);
    assert.equal(page.toString("ascii",8,12), "WEBP");
  }
});
