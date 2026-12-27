import {calculateSaju, type SajuResult} from "ssaju";
import {unions, clashes, meaning} from "./life-cycles";
import {NEW_YEAR} from "./new-year-reading";
import {normalizeChoice} from "./topic-options";

const stems="甲乙丙丁戊己庚辛壬癸", branches="子丑寅卯辰巳午未申酉戌亥";
const dominant="癸己甲乙戊丙丁己庚辛戊壬";
const gods=["비견","겁재","식신","상관","편재","정재","편관","정관","편인","정인"];
const phases="목화토금수";
export const lights=[
  {name:"신중",color:"#a02d2d",action:"잠시 멈추고 조건 확인"},
  {name:"주의",color:"#b45512",action:"범위를 줄여 점검"},
  {name:"평",color:"#936908",action:"균형을 살피며 진행"},
  {name:"길",color:"#517328",action:"한 걸음 더 시도"},
  {name:"대길",color:"#07604a",action:"준비한 일에 집중"},
];
export const columns=["종합","재물","일·사업","인연","생활"] as const;
type Area=typeof columns[number];
export type Sky={
  mode:"daily"|"topic"|"annual"|"life"|"guide"|"follow";
  topic:string; focus:string; detail:string; date:string; natal:string[];
  strength:"strong"|"weak"|"neutral"; useful:string; cycles:[number,string][];
  reference?:Period;
};
export type Period={label:string; pair:string; year:number; unit:"대운"|"세운"|"월운"|"일진"; parent?:string};
export type Signal={level:number; reason:string; tip:string; title:string; breakdown?:string};
const marker="@@@천운도1:";
export function stamp(text:string,sky?:Sky) {
  if(!sky)return text;
  return text.split(marker)[0]+(text.includes("@@@")?"":"@@@")+marker+JSON.stringify(sky);
}
const validPair=(p:unknown)=>typeof p==="string" && p.length===2 && stems.includes(p[0]) && branches.includes(p[1]);
export function readSky(text:string):Sky|undefined{
  const i=text.lastIndexOf(marker);
  if(i<0||text.length-i>2500)return;
  try{
    const s=JSON.parse(text.slice(i+marker.length)) as Sky;
    if(!["daily","topic","annual","life","guide","follow"].includes(s.mode)
      ||![s.topic,s.focus,s.detail,s.date,s.useful].every(x=>typeof x==="string"&&x.length<=50)
      || !/^(19|20|21)\d\d-\d\d-\d\d$/.test(s.date) || new Date(s.date).toISOString().slice(0,10)!==s.date || !["strong","weak","neutral"].includes(s.strength)
      || (s.reference!==undefined && (s.mode!=="follow"||!validPair(s.reference.pair)||!Number.isInteger(s.reference.year)
        || typeof s.reference.label!=="string"||s.reference.label.length>30||!["대운","세운","월운","일진"].includes(s.reference.unit)
        || (s.reference.parent!==undefined&&!validPair(s.reference.parent))))
      || !Array.isArray(s.natal)||s.natal.length!==4||!s.natal.every((p,i)=>validPair(p)||(!i&&!p))
      || !Array.isArray(s.cycles)||s.cycles.length>14||!s.cycles.every(c=>Array.isArray(c)&&Number.isInteger(c[0])&&c[0]>=1900&&c[0]<2300&&validPair(c[1])))return;
    return s;
  }catch{return;}
}

export function makeSky(chart:SajuResult,unknown:boolean,mode:Sky["mode"],topic:string,choice?:unknown,now=new Date()):Sky{
  const {focus,detail}=normalizeChoice(topic,choice);
  const {hour,day,month,year}=chart.pillars;
  return {mode,topic,focus,detail,date:new Date(now.getTime()+9*3600000).toISOString().slice(0,10),
    natal:[unknown?"":hour,day,month,year],strength:chart.advanced.dayStrength.strength,
    useful:unknown?"":chart.advanced.yongsin.join(""),cycles:chart.daeun.list.map(c=>[c.startYear,c.ganzhi])};
}

const ele=(s:string)=>Math.floor(stems.indexOf(s)/2);
const god=(self:string,s:string)=>gods[((ele(s)-ele(self)+5)%5)*2+((stems.indexOf(self)+stems.indexOf(s))%2)];
const has=(a:string,b:string,patterns:string[])=>a!==b && patterns.some(p=>p.includes(a)&&p.includes(b));
export function annual(year:number):Period{
  return {year,label:year+"년",unit:"세운",pair:stems[(year-4)%10]+branches[(year-4)%12]};
}
// Mid-month solar-term pillars. January belongs to the previous stem year.
export function monthly(year:number,month:number):Period{
  const y=month===1?year-1:year;
  return {year:y,label:year+"년 "+month+"월",unit:"월운",parent:annual(y).pair,
    pair:stems[((y-4)%5*2+(month===1?13:month))%10]+branches[month%12]};
}
export function longPeriods(s:Sky):Period[]{
  const start=Number(s.date.slice(0,4));
  return s.cycles.filter(([y],i)=>i<8||y<=start+19).map(([year,pair])=>({year,pair,unit:"대운",label:year+"~"+(year+9)+"년"}));
}
export function periods(s:Sky):Period[]{
  const [year,m,d]=s.date.split("-").map(Number);
  if(s.mode==="daily"){
    const p=calculateSaju({year,month:m,day:d,hour:12,minute:0,gender:"남"}).pillars;
    return [{year:year-(p.year===annual(year).pair?0:1),label:m+"월 "+d+"일",unit:"일진",pair:p.day,parent:p.month}];
  }
  if(s.mode==="annual")return Array.from({length:12},(_,i)=>monthly(NEW_YEAR,i+1));
  if(s.mode==="life")return longPeriods(s);
  if(s.topic==="월별 풀이"){
    const count=s.focus==="앞으로 석 달"?3:s.focus==="올해 남은 달"?13-m:1;
    return Array.from({length:count},(_,i)=>{
      const idx=m-1+i+Number(s.focus==="다음 달");
      return monthly(year+Math.floor(idx/12),idx%12+1);
    });
  }
  const n=s.mode==="guide"?10:s.focus==="앞으로 5년"?5:s.focus==="앞으로 3년"?3:1;
  return Array.from({length:n},(_,i)=>annual(year+i+Number(s.focus==="내년")));
}
export function mainPeriod(s:Sky):Period{
  const y=Number(s.date.slice(0,4));
  if(s.mode==="annual")return annual(NEW_YEAR);
  if(s.mode==="life"||s.mode==="guide")return longPeriods(s).find(p=>p.year<=y&&p.year+10>y)??annual(y);
  if(s.mode==="follow" && s.reference)return s.reference;
  return periods(s)[0]??annual(y);
}

export function areaFor(title:string):Area{
  if(/재물|소비|금전|수입|지출|돈|비용|자산|정산/.test(title))return "재물";
  if(/연애|관계|인연|가족|속마음|궁합|사랑|대화|결혼|동업|연락|부부|애정|연인/.test(title))return "인연";
  if(/생활|건강|휴식|리듬|회복|여유|잠|수면|습관/.test(title))return "생활";
  if(/직업|직장|진로|일과|사업|이직|취업|학업|계약|창업|일·|일의|성과|승진|고객|공부|확장/.test(title))return "일·사업";
  return "종합";
}
export function combinesWorkAndMoney(title:string){
  return areaFor(title)==="재물"&&/직업|사업|일과|일·/.test(title);
}
export function followSky(parent:Sky|undefined,question:string):Sky|undefined{
  if(!parent)return;
  const area=areaFor(question);
  const year=Number(question.match(/((?:19|20|21)\d{2})년/)?.[1]);
  const month=Number(question.match(/(?:^|\D)(1[0-2]|0?[1-9])월/)?.[1]);
  const base=mainPeriod(parent);
  const reference=month?monthly(year||Number(base.label.match(/^\d{4}년/)?.[0].slice(0,4)??parent.date.slice(0,4)),month):year?annual(year):base;
  return {...parent,mode:"follow",topic:area==="종합"?areaOf(parent):area,focus:"",detail:"",reference};
}

type Angle=[string,Area,string,string];
const themes:Record<string,Angle[]>={
  "사업운":[["신규 사업","일·사업","식신|상관","고객 한 사람에게 가장 불편한 점을 물어보세요."],["사업 확장","일·사업","편재|정재","늘어날 일과 줄일 일을 나란히 적어 보세요."],["동업","인연","비견|겁재","각자의 책임과 역할을 서로 말해 보세요."],["자금 관리","재물","정재|정인","고정비가 빠지는 날짜를 달력에 표시하세요."],["계약","일·사업","정관|정인","서로 이해한 기한이 같은지 확인하세요."]],
  "직업운":[["역량","일·사업","인","최근 익힌 기술로 작은 결과물을 만들어 보세요."],["협업","인연","비견|겁재","동료와 결정할 범위를 미리 정하세요."],["진로","일·사업","관","다음에 맡고 싶은 역할을 한 줄로 적어 보세요."]],
  "금전/재물":[["수입","재물","재","수입을 정기와 비정기로 나눠 보세요."],["지출","재물","관|인","최근 구독료를 하나씩 살펴보세요."],["정산","재물","비견|겁재","함께 쓴 돈의 분담 기준을 먼저 확인하세요."]],
  "연애/가족":[["마음 표현","인연","식신|상관","고마웠던 장면을 구체적으로 전하세요."],["서로의 거리","인연","인","혼자 쉬고 싶은 시간을 물어보세요."],["약속","인연","관","둘 다 편안한 일정을 고르세요."]],
  "건강운":[["휴식","생활","인","오늘 일정 사이에 여백을 남겨 두세요."],["활동","생활","식신|상관","좋아하는 취미에 쓸 시간을 정해 보세요."],["생활 습관","생활","정관|정재","매일 지키기 쉬운 일 한 가지를 정하세요."]],
  "삶의 전환점":[["선택","종합","관","두 선택에서 꼭 지킬 조건을 정하세요."],["준비","종합","인","먼저 알아볼 일부터 적어 보세요."],["적응","인연","비견|겁재","도움을 구할 사람을 떠올려 보세요."]],
};
const accents:Record<Area,string>={"종합":"","재물":"재","일·사업":"관|식신|상관","인연":"비견|겁재|식신","생활":"인"};
const habits:Record<Area,string>={
  "종합":"오늘 정한 약속 한 가지를 끝까지 지켜 보세요.","재물":"매달 되풀이되는 지출부터 확인해 보세요.",
  "일·사업":"끝냈다고 판단할 기준을 먼저 정하세요.","인연":"결론을 내기 전에 상대가 바라는 것을 물어보세요.","생활":"바쁜 날에도 짧게 쉴 시간을 남겨 보세요.",
};
export function areaOf(s:Sky):Area{
  if(s.mode==="daily")return areaFor(s.focus);
  return areaFor(s.topic==="월별 풀이"||s.topic==="연도별 흐름"||s.topic==="인생 흐름"?s.detail:s.topic);
}
export function angles(s:Sky):Angle[]{
  if(s.mode!=="topic" || /월별 풀이|연도별 흐름/.test(s.topic))return [];
  const key=s.topic==="상대방 속마음"?"연애/가족":s.topic==="인생 흐름"?"삶의 전환점":s.topic;
  return Object.hasOwn(themes,key)?themes[key]:[];
}

// Equal weight for the displayed areas. Exact half steps stay closer to 평.
export function overallLevel(levels:readonly number[]){
  const delta=levels.reduce((sum,n)=>sum+n-2,0)/levels.length;
  return 2+Math.sign(delta)*Math.ceil(Math.abs(delta)-.5);
}
const fields=columns.slice(1);
const names=["나무","불","흙","쇠","물"];
const branchContext=["오래 준비한 계획","가까운 관계","일상과 일","가족이나 주변 사람과의 약속"];
const links:Array<[string[],string,number]>=[
  [clashes,"충",-2],[unions,"육합",2],[["子卯","寅巳申","丑戌未"],"형",-1],
  [["子酉","丑辰","寅亥","卯午","巳申","未戌"],"파",-1],[["子未","丑午","寅巳","卯辰","申亥","酉戌"],"해",-1],
];
// Match the priority used in the written cycle notes. Do not count a single
// pair repeatedly under different names, e.g. a clash that also forms a 형.
function branchLink(s:Sky,branch:string,order:number[]){
  for(const [pairs,name,weight] of links){
    const index=order.find(i=>s.natal[i]&&has(s.natal[i][1],branch,pairs));
    if(index===undefined)continue;
    const pair=pairs.find(pair=>pair.length===2&&pair.includes(branch)&&pair.includes(s.natal[index][1]));
    const label=pair?[...pair].map(c=>"자축인묘진사오미신유술해"[branches.indexOf(c)]).join("")+name+"("+pair+")":s.natal[index][1]+"·"+branch+" "+name;
    const note=weight<0?label+"은 "+branchContext[index]+"에서 조율할 점을 뜻해요":label+"은 "+branchContext[index]+"에서 손발을 맞출 기회예요";
    return {index,weight,note};
  }
}
export function signal(s:Sky,p:Period,area:Area="종합",angle?:Angle):Signal{
  const self=s.natal[1][0],stem=p.pair[0],branch=p.pair[1];
  const main=dominant[branches.indexOf(branch)],a=god(self,stem),b=god(self,main);
  if(area==="종합"&&!angle){
    const parts=fields.map(field=>signal(s,p,field));
    const level=overallLevel(parts.map(v=>v.level));
    const breakdown=parts.map(v=>v.title+" "+lights[v.level].name).join(" · ");
    const link=branchLink(s,branch,[1,2,0,3]);
    const useful=s.natal[0]&&s.useful.includes(stem);
    const top=stem+"("+names[ele(stem)]+"·"+a+")";
    const lower=branch+"("+names[ele(main)]+"·"+b+")";
    const note=useful?top+"은 균형을 돕는 용신 후보로, ‘"+meaning(a)[0]+"’에 힘을 보태요.":top+"의 주제는 ‘"+meaning(a)[0]+"’이에요.";
    const reason=note+" "+lower+"의 주제는 ‘"+meaning(b)[0]+"’이에요."+(link?" "+link.note+".":"");
    return {level,breakdown,title:area,reason,tip:meaning(a)[2]};
  }
  const target=area==="인연"?1:area==="생활"?0:area==="재물"?3:2;
  const ordered=[...new Set([target,1,2,0,3])].filter(i=>s.natal[i]);
  const cycle=p.unit!=="대운"?s.cycles.find(([y])=>p.year>=y && p.year<y+10)?.[1]:undefined;
  let points=0;
  const reasons:string[]=[];
  const vote=(weight:number,note:string)=>{points+=weight;reasons.push(note);};
  const relation=(ele(stem)-ele(self)+5)%5;
  const support=relation===0||relation===4;
  const count=[...s.natal.join("")].filter(c=>ele(stems.includes(c)?c:dominant[branches.indexOf(c)])===ele(stem)).length;
  if(s.natal[0]){
    if(s.useful.includes(stem))vote(1,"용신 후보에 "+stem+" 글자가 있어요");
    else if(s.strength!=="neutral"){
      const fits=s.strength==="weak"?support:!support;
      vote(fits?1:-1,(s.strength==="weak"?"신약":"신강")+"으로 본 일간에 "+stem+"의 "+phases[ele(stem)]+" 기운이 "+(fits?"균형을 보태요":"한쪽으로 쏠려요"));
    }else if(!count)vote(1,"겉글자에 없던 "+phases[ele(stem)]+" 기운이 더해져요");
    else if(count>=4)vote(-1,"이미 많은 "+phases[ele(stem)]+" 기운이 겹쳐요");
  }
  const match=angle?.[2]??accents[area];
  const linked=match?[a,b].filter(name=>new RegExp(match).test(name)):[];
  if(linked.length)vote(1,linked[0]+"의 주제인 ‘"+meaning(linked[0])[0]+"’과 맞닿아요");
  const link=branchLink(s,branch,ordered);
  if(link)vote(link.index===target?link.weight:Math.sign(link.weight),link.note);
  const personal=s.natal[target]?.[0]??self;
  if(has(personal,stem,["甲己","乙庚","丙辛","丁壬","戊癸"]))vote(1,personal+"·"+stem+" 천간합은 협력의 단서예요");
  else if(has(personal,stem,["甲庚","乙辛","丙壬","丁癸"]))vote(-1,personal+"·"+stem+" 천간충은 다른 의견을 살필 때예요");
  for(const [label,pair] of [["대운",cycle],[p.unit==="일진"?"월운":"세운",p.parent]] as const){
    if(!pair)continue;
    if(has(pair[1],branch,unions))vote(1,label+" "+pair+"와 육합이 있어요");
    else if(has(pair[1],branch,clashes))vote(-1,label+" "+pair+"와 충이 있어요");
  }
  const level=points>=3?4:points>0?3:points===0?2:points<=-3?0:1;
  const tip=angle?.[3]??(area==="종합"?meaning(a)[2]:habits[area]);
  return {level,title:angle?.[0]??area,reason:p.pair+" · "+a+"/"+b+". "+(reasons.join(". ")||"서로 보완하거나 부딪치는 단서가 두드러지지 않아요")+".",tip};
}
export function skyPrompt(s:Sky){
  const p=mainPeriod(s),v=signal(s,p,areaOf(s));
  const list=s.mode==="annual"||s.mode==="guide"||s.mode==="life"||s.topic==="월별 풀이"||s.topic==="연도별 흐름"?periods(s).map(t=>{
    const entry=signal(s,t,areaOf(s));
    return t.label+" "+lights[entry.level].name+(t.unit==="세운"?" "+(entry.breakdown??"")+" "+entry.reason:"");
  }).join("\n"):"";
  const detail=angles(s).map(a=>a[0]+" "+lights[signal(s,p,a[1],a).level].name).join(", ");
  return "\n[천운도 해석 기준] "+p.label+" "+p.unit+" "+v.title+" "+lights[v.level].name+". "+(v.breakdown??"")+" "+v.reason+"\n"+list+detail+
    "\n종합은 네 분야의 등급을 같은 비중으로 요약한다. 한 글자의 이점이나 충 하나로 전체 시기를 좋거나 나쁘다고 단정하지 않는다. 기회와 조율할 점이 함께 있으면 둘 다 짚고 각 분야와 시기의 차이를 행동으로 설명한다. 등불을 새로 판정하거나 출력하지 않는다. 길흉은 행동의 속도를 살피는 비유이며 질병, 손실, 수익, 타인의 감정이나 사건을 예측하지 않는다.";
}
