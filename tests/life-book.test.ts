import {test} from "node:test";
import {strict as assert} from "node:assert";
import {readFile} from "node:fs/promises";
import {PDFDocument} from "pdf-lib";
import {lifeDecade,attachDecade} from "../lib/life-decade";
import {OUTLOOK_HEADING} from "../lib/saju-result-sections";
import {unpackBook,yearCue,archivedChart} from "../lib/life-book";
import {makeBookPdf} from "../lib/book-pdf";
import {makeSky} from "../lib/cheonun";
import {calculateSaju} from "ssaju";

const sample={year:1993,month:3,day:18,hour:14,minute:11,gender:"남"} as const;
function make(unknown:boolean){
  const d=lifeDecade(sample,unknown,new Date("2027-01-03"));
  return unpackBook(attachDecade("## 기질\n짧은 글@@@보이지 않을 질문",d+"\n"+OUTLOOK_HEADING+"\n## 긴 흐름\n해설"));
}
test("calendar, archive and PDF share the original pillars and month labels",()=>{
  for(const unknown of [true,false]){
    const b=make(unknown);
    assert.equal(b.years.length,10);
    assert.equal(b.counts.reduce((sum,n)=>sum+n,0),unknown?6:8);
    assert.equal(archivedChart(b)?.pillars[0]===null,unknown);
    assert.equal(b.outlook[0].body,"해설");
    for(const e of b.years){
      const cue=yearCue(e);
      assert.match(cue.join,/\d월/);
      assert.match(cue.adjust,/\d월/);
      assert.notEqual(cue.join,cue.adjust);
    }
  }
  assert.equal(archivedChart(unpackBook("## 기질\n기존 기록")),null);
});
test("PDFs open for new and legacy books without a new consultation",async()=>{
  for(const b of [make(true),unpackBook("## 01. 타고난 기질과 성향\n나의 기질입니다.\n@@@질문")]){
    const pdf=await PDFDocument.load(await makeBookPdf(b,n=>readFile("public/book/"+n)));
    assert.equal(pdf.getTitle(),"인생 종합 대사전");
    assert.ok(pdf.getPageCount()>=b.years.length+4);
    if(b.years.length){
      const sky=makeSky(calculateSaju(sample),true,"guide","",undefined,new Date("2027-01-03"));
      const updated=await PDFDocument.load(await makeBookPdf({...b,sky},n=>readFile("public/book/"+n)));
      assert.equal(updated.getPageCount(),pdf.getPageCount()+3);
    }
  }
});
