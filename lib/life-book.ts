import type { ReadingChart } from "./reading-chart";
import { bookChapters } from "./life-editor";
import { readSky } from "./cheonun";
import { DECADE_HEADING, CYCLE_HEADING, OUTLOOK_HEADING, splitSajuResultSections, type ResultSection } from "./saju-result-sections";

export const paintings = [
  ["wood", "소나무와 달", 29], ["dawn", "해를 향해 나는 학", 33],
  ["wealth", "모란과 비단잉어", 45], ["love", "나란히 헤엄치는 원앙", 47],
  ["water", "달빛 아래 잠시 멈춘 배", 61],
] as const;

export const elements = ["목","화","토","금","수"];
export const colors = ["#346450","#ad4130","#956019","#556073","#255374"];
export function elementIndex(letter:string) {
  return ["甲乙寅卯","丙丁巳午","戊己辰戌丑未","庚辛申酉","壬癸子亥"].findIndex(s=>s.includes(letter));
}

export function unpackBook(text:string,chart?:ReadingChart|null) {
  const [front,rest=""]=text.split("@@@")[0].split(DECADE_HEADING);
  const [calendar,extra=""]=rest.split(CYCLE_HEADING);
  const [life,view=""]=extra.split(OUTLOOK_HEADING);
  const [yearNote,...years]=splitSajuResultSections(DECADE_HEADING+calendar);
  const [lifeNote,...cycles]=splitSajuResultSections(CYCLE_HEADING+life);
  const chapters=bookChapters(front,chart,calendar);
  const outlook=splitSajuResultSections(view);
  const sky=readSky(text);
  const saved=calendar.match(/^네 기둥 · (.+)$/m)?.[1]?.split(" ")??sky?.natal.map(p=>p||"미상");
  const raw=chart?.pillars.map(p=>p?.map(c=>c.hanja).join("")??"미상")??saved;
  const pillars=raw?.length===4 && raw.every((p,i)=>(i===0 && p==="미상")||/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(p))?raw:[];
  const counts=elements.map((_,i)=>[...pillars.join("")].filter(x=>elementIndex(x)===i).length);
  return {years,yearNote,lifeNote,cycles,chapters,outlook,pillars,counts,sky};
}
export type Book = ReturnType<typeof unpackBook>;

export function archivedChart(book:Book):ReadingChart | null {
  if(!book.pillars.length)return null;
  const symbols="甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥";
  const names="갑을병정무기경신임계자축인묘진사오미신유술해";
  const pillars=book.pillars.map(pair=>pair==="미상"?null:[...pair].map(hanja=>({
    hanja,sound:names[symbols.indexOf(hanja)],element:elements[elementIndex(hanja)] as keyof ReadingChart["counts"],
  })));
  const [목,화,토,금,수]=book.counts;
  return {pillars,counts:{목,화,토,금,수},artwork:false,termBoundary:false,year:undefined,work:undefined};
}

export function yearCue(entry:ResultSection){
  const [date,theme]=entry.title.split(" · ");
  const months=Array.from(entry.body.matchAll(/^(다음 해 )?(\d+)월 .. · (육합|충)/gm));
  const month=(key:string)=>{
    const hit=months.find(m=>m[3]===key);
    return hit ? (hit[1]?"이듬해 ":"")+hit[2]+"월" : "—";
  };
  return {date,theme,change:entry.body.includes("전환점 ·"),join:month("육합"),adjust:month("충")};
}
