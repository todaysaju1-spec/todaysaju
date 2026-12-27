import { calculateSaju } from "ssaju";
import { DECADE_HEADING } from "./saju-result-sections";
import { unions, clashes, compareBranch, cycleFor, cycleNotes, meaning } from "./life-cycles";

const stemNames:Record<string,string> = {
  甲:"갑목·나무",乙:"을목·나무",丙:"병화·불",丁:"정화·불",戊:"무토·흙",己:"기토·흙",庚:"경금·쇠",辛:"신금·쇠",壬:"임수·물",癸:"계수·물",
};
const branchNames:Record<string,string> = {
  子:"자수·물",丑:"축토·흙",寅:"인목·나무",卯:"묘목·나무",辰:"진토·흙",巳:"사화·불",午:"오화·불",未:"미토·흙",申:"신금·쇠",酉:"유금·쇠",戌:"술토·흙",亥:"해수·물",
};

export function lifeCalendar(input: unknown, unknownHour: boolean, now = new Date()) {
  if (!input || typeof input !== "object") throw new Error("Missing birth data");
  const {year,month,day,hour,minute,gender} = input as ReturnType<typeof calculateSaju>["input"];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2100 || date.getUTCFullYear() !== year || date.getUTCMonth()+1 !== month ||
      date.getUTCDate() !== day || (gender !== "남" && gender !== "여") ||
      (!unknownHour && (!Number.isInteger(hour) || !Number.isInteger(minute) || hour! < 0 || hour! > 23 || minute! < 0 || minute! > 59))) {
    throw new Error("Invalid birth data");
  }
  const start = Number(new Intl.DateTimeFormat("en", {year:"numeric",timeZone:"Asia/Seoul"}).format(now));
  // ssaju returns five preceding years and four following the reference year.
  const result = calculateSaju({year,month,day,gender,hour:unknownHour ? undefined : hour,minute:unknownHour ? undefined : minute,
    now:new Date(`${start+5}-06-15T12:00:00+09:00`)});
  const years = result.seyun;
  if (years.length !== 10 || years.some((y,i) => y.year !== start+i)) throw new Error("Incomplete decade");
  const cycles = result.daeun.list;
  const facts = years.map(y=>{
    const c=cycleFor(cycles,y.year);
    return y.year+"년 "+y.ganzhi+" "+y.tenGodStem+" / "+y.tenGodBranch +
      (c?" · "+c.ganzhi+" 대운 "+c.startYear+"~"+(c.startYear+9):"")+
      " · "+compareBranch(result,y.branch,!unknownHour);
  }).join("\n");
  const chart = calculateSaju({year,month,day,gender,hour:unknownHour ? undefined : hour,minute:unknownHour ? undefined : minute,now}).toCompact();
  function compose() {
    const chapters = years.map(y => {
      const a=meaning(y.tenGodStem),b=meaning(y.tenGodBranch);
      const cycle = cycleFor(cycles,y.year);
      const context = cycle ? cycle.ganzhi+" 대운("+cycle.startYear+"~"+(cycle.startYear+9)+") · "+meaning(cycle.stemTenGod)[0] : "";
      // Use February to the following January, the 12 solar-term months of this year.
      const months = calculateSaju({ ...result.input, now:new Date(y.year+"-06-15T12:00:00+09:00") }).wolun;
      const windows = months.flatMap(m=>{
        if(m.branch===y.branch) return [];
        const same = (pair:string)=>pair.includes(y.branch)&&pair.includes(m.branch);
        const join=unions.some(same);
        if(!join && !clashes.some(same)) return [];
        const when=m.month===12?"다음 해 1월":(m.month+1)+"월";
        const cue=join?"육합 · 함께 맞출 일":"충 · 다시 살필 일";
        const advice=join?meaning(m.stemTenGod)[2]:meaning(m.stemTenGod)[4];
        return [when+" "+m.ganzhi+" · "+cue+"\n"+m.stemTenGod+"의 관점에서 "+advice];
      });
      const change = cycle?.startYear===y.year ? "새 대운을 시작하는 해예요. 지난 10년간 지켜 온 방식 중 그대로 가져갈 것과 바꿀 것을 나눠 보세요." : "";
      return ["## "+y.year+"년 "+y.ganzhi+" · "+a[0],
        context,
        "이 해의 초점 · "+(cycle?"‘"+meaning(cycle.stemTenGod)[0]+"’을 살피는 큰 흐름 속에서 ":"")+y.year+"년에는 ‘"+a[0]+"’에 주목해요. "+(a===b?a[3]:b[2]),
        "명리의 근거 · 내 일간 "+result.dayStem+"("+stemNames[result.dayStem]+")과 이 해의 두 글자를 비교해요.",
        "위 글자 "+y.stem+" · "+stemNames[y.stem]+"의 성질을 일간에 비춰 보면 ‘"+y.tenGodStem+"’이에요. "+a[1]+"이에요.",
        "아래 글자 "+y.branch+" · "+branchNames[y.branch]+"의 중심 기운은 ‘"+y.tenGodBranch+"’이에요. "+(a===b?"위 글자와 같은 주제를 한 번 더 강조해요.":b[1]+"을 말해요."),
        "내 명식 · "+compareBranch(result,y.branch,!unknownHour),
        change && "전환점 · "+change,
        "해 볼 일 · "+a[2],
        "한 달 뒤 · "+a[4],
        ...windows,
      ].filter(Boolean).join("\n");
    });
    return [DECADE_HEADING,
      "네 기둥 · "+[unknownHour?"미상":result.pillars.hour,result.pillars.day,result.pillars.month,result.pillars.year].join(" "),
      "태어난 날의 윗글자 "+result.dayStem+"과 각 해의 두 글자를 비교했어요. 위 글자는 주제, 아래 글자는 생활에서 돌아볼 기준으로 읽었어요. 해의 경계는 입춘으로 봅니다. 그해 지지와 육합 또는 충을 이루는 두 달은 양력 15일을 기준으로 골랐습니다. 월주는 절기에 바뀌며 길흉을 예고하지 않아요."+
        (unknownHour?" 출생 시각을 몰라 절기와 대운 경계는 달라질 수 있어요.":""),
      ...chapters,cycleNotes(result,start,!unknownHour)].join("\n\n");
  }
  return {facts, chart, start, compose, result};
}

export function lifeDecade(input: unknown, unknownHour: boolean, now = new Date()) {
  return lifeCalendar(input, unknownHour, now).compose();
}

export function attachDecade(text: string, decade: string) {
  const i = text.indexOf("@@@");
  return (i < 0 ? text : text.slice(0, i)).trimEnd() + "\n\n" + decade + (i < 0 ? "" : "\n" + text.slice(i));
}
