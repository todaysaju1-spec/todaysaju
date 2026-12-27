import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFPage, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } from "pdf-lib";
import { type Book, paintings, colors, elements, elementIndex, yearCue } from "./life-book";
import { terms, subjects } from "./book-terms";
import { sentences } from "./life-editor";
import { annual, areaFor, columns, combinesWorkAndMoney, lights, longPeriods, mainPeriod, monthly, periods, signal, type Period } from "./cheonun";
import { lanternPaths } from "./lantern";

const W=460,H=682, M=35, right=W-M, bodyW=right-M, bottom=628;
const ink="#32261f", russet="#893b23", ochre="#885929", green="#336355", faded="#775e47",
  rule="#d5ba94", paper="#fffaf0", gold="#f1cb88", night="#101c2c";
const paint=(v:string)=>rgb(...[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255) as [number,number,number]);
const load=async(path:string)=>{
  const res=await fetch("/book/"+path);
  if(!res.ok)throw new Error("Book asset unavailable");
  return new Uint8Array(await res.arrayBuffer());
};
const num=(n:number)=>String(n).padStart(2,"0");

export async function makeBookPdf(book:Book,asset=load) {
  const {chapters,cycles,years,outlook,pillars,counts}=book;
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle("인생 종합 대사전");
  doc.setAuthor("오늘의사주 PRO");
  doc.setLanguage("ko-KR");
  const compressed=new Uint8Array(await asset("serif.bin"));
  const decoded=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  const font=await doc.embedFont(await new Response(decoded).arrayBuffer(),{subset:true});
  const letters=new Set(font.getCharacterSet());
  const clean=(s:string)=>Array.from(s.normalize("NFC").replace(/\s+/g," ")).filter(c=>letters.has(c.codePointAt(0)!)).join("");
  const widths=new Map<string,number>();
  const width=(s:string,size:number)=>{
    let n=0;
    for(const c of s){
      if(!widths.has(c))widths.set(c,font.widthOfTextAtSize(c,1));
      n+=widths.get(c)!;
    }
    return n*size;
  };
  const range=years.length?years[0].title.slice(0,4)+" — "+years[years.length-1].title.slice(0,4):"";
  const pictures=await Promise.all(["garden",...paintings.map(p=>p[0])].map(async key=>doc.embedJpg(await asset(key+".jpg"))));
  let page:PDFPage,y=0,section="";
  const txt=(str:string,x:number,base:number,size=13,color=ink,align:"left"|"center"|"right"="left",max=W)=>{
    const s=clean(str);
    if(!s)return;
    const pt=Math.min(size,max/width(s,1));
    page.drawText(s,{font,size:pt,x:x-width(s,pt)*(align==="center"?.5:align==="right"?1:0),y:H-base,color:paint(color)});
  };
  const box=(x:number,t:number,w:number,h:number,c:string,opacity=1)=>page.drawRectangle({x,y:H-t-h,width:w,height:h,color:paint(c),opacity});
  const line=(t:number,x=M,to=right,c=rule)=>box(x,t,to-x,.65,c);
  const art=(index:number,x:number,t:number,w:number,h:number,position=.5,offset=.5)=>{
    const im=pictures[index],scale=Math.max(w/im.width,h/im.height);
    page.pushOperators(pushGraphicsState(),rectangle(x,H-t-h,w,h),clip(),endPath());
    page.drawImage(im,{x:x+(w-im.width*scale)*offset,y:H-t-h+(h-im.height*scale)*(1-position),width:im.width*scale,height:im.height*scale});
    page.pushOperators(popGraphicsState());
  };
  const start=(label:string)=>{
    section=label;
    page=doc.addPage([W,H]);
    box(0,0,W,H,paper);
    txt("오늘의사주  PRO",M,31,10,russet);
    txt(label,right,31,10,faded,"right",250);
    line(42);line(642);
    txt("인생 종합 대사전",M,661,10,faded);
    txt(num(doc.getPageCount()),right,661,11,russet,"right");
    y=65;
  };
  const wrap=(raw:string,size:number,w:number)=>{
    const lines:string[]=[];
    let s="";
    for(const word of clean(raw).trim().split(" ")){
      if(s && width(s+" "+word,size)>w){lines.push(s);s="";}
      for(const c of (s?" ":"")+word){
        if(s && width(s+c,size)>w){lines.push(s);s="";}
        s+=c;
      }
    }
    if(s)lines.push(s);
    return lines;
  };
  const need=(space:number)=>{if(y+space>bottom) start(section);};
  const prose=(raw:string,size=13.4,color=ink,gap=9,x=M,w=bodyW)=>{
    const rows=wrap(raw,size,w),lh=size*1.68;
    need(Math.min(2,rows.length)*lh);
    for(const row of rows){need(lh);txt(row,x,y+size,size,color);y+=lh;}
    y+=gap;
  };
  const heading=(s:string)=>{txt(s,M,y+20,23,ink,"left",bodyW);y+=41;};
  const label=(s:string)=>{need(65);txt(s,M,y+15,15.8,russet,"left",bodyW);y+=26;};
  const field=(key:string,body:string,size=12.5,padding=12)=>{
    const rows=wrap(body,size,bodyW-94),lh=size*1.49;
    if(rows.length>19){label(key);prose(body,size);return;}
    const height=rows.length*lh+padding;
    need(height);
    line(y);
    const warm=/해 볼 일|한 달 뒤|전환점|준비할 일|돌아볼 질문/.test(key);
    if(warm)box(M,y+1,bodyW,height-1,"#f6e9d1");
    const firstLine=y+size+padding/2-1;
    txt(key,M+5,firstLine,11.7,warm?russet:green,"left",78);
    rows.forEach((s,i)=>txt(s,M+90,firstLine+lh*i,size,ink));
    y+=height;
  };
  const rowsOf=(s:string)=>s.replace(/((?:육합 · 함께 맞출 일|충 · 다시 살필 일))\n/g,"$1. ").split(/\n/).filter(Boolean);
  const noteHeight=(s:string,size:number,padding=12)=>rowsOf(s).reduce((height,row)=>{
    const [key,...value]=row.split(" · ");
    if(value.length && key.length<=15)return height+wrap(value.join(" · "),size,bodyW-94).length*size*1.49+padding;
    return height+wrap(row,size,bodyW).length*size*1.68+9;
  },0);
  const notes=(s:string,size=12.5,padding=12)=>{
    for(const row of rowsOf(s)){
      const [key,...value]=row.split(" · ");
      if(value.length && key.length<=15)field(key,value.join(" · "),size,padding);
      else prose(row,size,faded);
    }
  };
  const toc:Array<[string,number]>=[];
  const chapter=(s:string)=>{toc.push([s,doc.getPageCount()+1]);start(s);};
  const sky=book.sky;
  const lamp=(item:{level:number},x:number,base:number,size=11)=>{
    const l=lights[item.level];
    const scale=size*.017;
    for(const [color,d] of lanternPaths(item.level)){
      page.drawSvgPath(d,{x,y:H-base+size*1.19,scale,color:paint(color)});
    }
    txt(l.name,x+size*1.34,base,size,ink);
  };
  const lanternTable=(rows:Period[],headingText:string)=>{
    if(!sky)return;
    chapter(headingText);heading(headingText);
    prose("종합은 네 분야의 등급을 같은 비중으로 평균 내요. 두 단계의 정중앙은 평에 가깝게 읽어요. 등불은 행동의 속도를 정할 때 참고하세요.",12,faded);
    box(M,y,bodyW,28,night);
    txt(rows[0].unit==="대운"?"대운":"세운",M+8,y+19,11,paper);
    columns.forEach((h,i)=>txt(h,M+115+i*55,y+19,11,paper,"center"));
    y+=28;
    for(const p of rows){
      if(p.unit==="대운"?main?.unit==="대운"&&main.year===p.year:sky.cycles.some(c=>c[0]===p.year))box(M,y,bodyW,27,"#f3debf");
      line(y);
      txt(p.unit==="대운"?p.label:p.label+" "+p.pair,M+7,y+18,11.3,ink,"left",80);
      columns.forEach((a,i)=>lamp(signal(sky,p,a),M+96+i*55,y+18));
      y+=27;
    }
    y+=16;
    for(let i=4;i>=0;i--){
      lamp({level:i},M+6,y+12);
      txt(lights[i].action,M+63,y+12,11.4,ink); y+=19;
    }
  };
  const main=sky?mainPeriod(sky):undefined;

  page=doc.addPage([W,H]);
  box(0,0,W,H,night);
  art(0,0,0,W,H,.5,.69);
  box(0,0,W,H,"#071323",.13);
  for(let i=0;i<80;i++)box(0,282+i*5,W,5,night,Math.min(.96,i/57));
  page.drawRectangle({x:18,y:18,width:W-36,height:H-36,borderWidth:.7,borderColor:paint(gold)});
  txt("오 늘 의 사 주   P R O",M,54,11,gold);
  box(M,396,32,32,"#9c3824");txt("命",M+16,420,22,paper,"center");
  txt("인생 종합 대사전",M,488,40,paper,"left",bodyW);
  txt(cycles.length?"타고난 기질과 삶의 전환점, 그리고 앞으로의 십 년":"타고난 기질과 삶의 흐름을 담은 한 권",M,527,15,gold);
  line(564,M,right,"#9f8764");
  txt(range || "나의 사주",M,603,19,paper);
  txt("개인 소장본",right,603,12,gold,"right");
  start("차례");
  const contents=page;
  if(sky&&main&&years.length===10){
    lanternTable(periods(sky),"천운도 · 십 년의 등불");
    prose("강조한 띠는 새 대운이 시작되는 해입니다. 연도별 풀이에서 종합 등불의 근거를 읽어 보세요.",11,faded);
    const spans=longPeriods(sky);
    if(spans.length){
      lanternTable(spans.slice(0,10),"천운도 · 생애의 등불");
      prose("태어난 날을 기준으로 대운의 두 글자와 분야별 십성, 합·충·형·파·해를 비교해요. "+(sky.natal[0]?"일간의 강약과 용신 후보, 오행 분포도 참고해요.":"출생 시각 미상으로 시주와 강약·용신은 제외했어요."),11,faded);
    }
    chapter("천운도 · 월별 등불");heading("열두 달의 흐름");
    prose("각 해의 종합 등불을 월별로 나눠 봅니다. 양력 각 달 15일 기준으로 월주와 그때의 세운·대운을 살펴요. 1월은 입춘 전이므로 직전 해의 세운을 적용합니다.",12,faded);
    for(const startMonth of [1,7]){
      box(M,y,bodyW,25,night);
      txt("연도",M+7,y+17,10.5,paper);
      for(let j=0;j<6;j++)txt(startMonth+j+"월",M+69+j*54,y+17,10.5,paper,"center");
      y+=25;
      for(const p of periods(sky)){
        line(y);txt(String(p.year),M+7,y+15,10.6,ink);
        for(let j=0;j<6;j++)lamp(signal(sky,monthly(p.year,startMonth+j)),M+52+j*54,y+13,10);
        y+=18.5;
      }
      y+=13;
    }
  }
  if(pillars.length){
    chapter("나의 명식");
    heading("네 기둥으로 읽는 나");
    ["시주","일주","월주","연주"].forEach((title,i)=>{
      const x=M+i*99;
      txt(title,x+46,134,13,faded,"center");
      const pair=pillars[i];
      if(pair==="미상"){txt("미상",x+46,216,16,faded,"center");return;}
      [...pair].forEach((c,j)=>{
        const top=148+j*71;
        box(x,top,92,66,colors[elementIndex(c)],.12);
        txt(c,x+46,top+45,33,colors[elementIndex(c)],"center");
      });
    });
    y=313;label("오행 분포");
    const sum=counts.reduce((a,b)=>a+b,0);
    elements.forEach((e,i)=>{
      const top=y+i*33;
      txt(e+"  "+["나무","불","흙","쇠","물"][i],M,top+12,13,colors[i]);
      box(M+76,top+3,265,8,"#ede3d2");
      if(counts[i])box(M+76,top+3,265*counts[i]/sum,8,colors[i]);
      txt(counts[i]+"개",right,top+12,13,ink,"right");
    });
    y+=182;
    prose("일주의 위 글자 "+pillars[1][0]+"을 나를 나타내는 기준으로 삼아요. 표에 보이는 "+sum+"글자를 세어 나무·불·흙·쇠·물로 나누었습니다.",13.5);
    prose("글자 수는 오행의 강약이나 운의 좋고 나쁨을 나타내지 않아요. 계절과 글자 사이의 관계도 함께 살펴보세요.",12,faded);
  }

  if(cycles.length){
    chapter("생애 연표");
    heading("내 삶의 전환점");
    prose(book.lifeNote?.body??"",12.3,faded);
    y+=12;
    for(const c of cycles){
      const current=c.body.startsWith("지금 ·");
      const [span,theme]=c.title.split(" · ");
      const col=current?russet:green;
      need(41);
      if(current)box(M,y,bodyW,41,"#f2dfbc");
      box(M+13,y,1,41,rule);
      page.drawCircle({x:M+13.5,y:H-y-20,size:current?6:3.5,color:paint(col)});
      txt(span,M+30,y+25,13.4,col);txt(theme??"",M+158,y+25,14,ink);
      txt(current?"상담 당시":c.body.split(" · ")[1]?.split("\n")[0]??"",right-7,y+25,11,col,"right",79);
      y+=41;
    }
  }
  if(years.length){
    chapter("십 년의 길잡이");
    heading(range+"   한눈에 보기");
    prose("함께 조율할 달은 육합, 다시 점검할 달은 충을 기준으로 골랐어요. 붉은 띠는 대운의 전환점을 보여 줍니다.",12.6,faded);
    const x=[M+8,M+90,M+232,M+316];
    box(M,y,bodyW,30,night);
    ["해","주제","함께 조율","다시 점검"].forEach((s,i)=>txt(s,x[i],y+20,11.7,paper));
    y+=30;
    years.forEach(e=>{
      const c=yearCue(e);
      if(c.change)box(M,y,bodyW,33,"#f3d9bb");
      line(y);
      [c.date,c.theme??"",c.join,c.adjust].forEach((s,i)=>txt(s,x[i],y+23,12.4,[ink,ink,green,russet][i],"left",[77,132,78,67][i]));
      y+=33;
    });
    y+=12;prose((book.yearNote?.body??"").replace(/^네 기둥 · .+\n?/,""),10.8,faded);
  }

  if(outlook.length){
    chapter("십 년의 갈림길");heading("십 년의 갈림길");
    for(const e of outlook){
      label(e.title.replace("인생 종합 대사전 · ",""));
      const lines=sentences(e.body);
      for(let i=0;i<lines.length;i+=2)prose(lines.slice(i,i+2).join(" "),13);
    }
  }
  if(cycles.length){
    chapter("시기별 대운 해설");
    for(const e of cycles){
      need(27+noteHeight(e.body,12));label(e.title);notes(e.body,12);y+=16;
    }
  }
  if(years.length){
    for(const [i,e] of years.entries()){
      if(!i)chapter("연도별 풀이와 실천법");else start("연도별 풀이와 실천법");
      heading(e.title);
      const cue=yearCue(e);
      if(sky){
        const v=signal(sky,annual(Number(e.title.slice(0,4))));
        const size=11.2,lines=[...wrap(v.breakdown??"",size,bodyW-63),...wrap(v.reason,size,bodyW-63)];
        const h=lines.length*16+15;
        box(M,y,bodyW,h,"#f4e7ce");lamp(v,M+9,y+19);
        lines.forEach((l,i)=>txt(l,M+56,y+18+i*16,size));
        y+=h+8;
      }else if(cue.theme && cue.join!=="—"){
        box(M,y,bodyW,34,night);
        txt("함께 조율   "+cue.join,M+14,y+22,12,gold);
        txt("다시 점검   "+cue.adjust,right-14,y+22,12,paper,"right");
        y+=46;
      }
      let size=12.5,padding=12;
      while(padding>6 && noteHeight(e.body,11,padding)>bottom-y)padding--;
      while(size>10.4 && noteHeight(e.body,size,padding)>bottom-y)size-=.2;
      notes(e.body,size,padding);
    }
  }
  for(const [i,e] of chapters.entries()){
    chapter(e.title);
    if(sky&&main){
      const both=combinesWorkAndMoney(e.title);
      txt(e.title,M,y+20,21,ink,"left",bodyW-(both?147:58));
      if(both){
        txt("재물",right-138,y+17,11,faded);
        lamp(signal(sky,main,"재물"),right-112,y+17);
        txt("일",right-58,y+17,11,faded);
        lamp(signal(sky,main,"일·사업"),right-42,y+17);
      }else lamp(signal(sky,main,areaFor(e.title)),right-45,y+17,12);
      y+=41;
    }else heading(e.title);
    const picture=paintings[i];
    const parts=sentences(e.body);
    const paragraphs=parts.length?[parts[0]]:[];
    for(let j=1;j<parts.length;j+=2)paragraphs.push(parts.slice(j,j+2).join(" "));
    let size=13.7;
    const length=()=>paragraphs.reduce((n,p)=>n+wrap(p,size,bodyW).length*size*1.68+7,0);
    while(size>11.2 && length()>bottom-y-130)size-=.2;
    if(picture){
      const h=Math.floor(Math.min(180,Math.max(95,bottom-y-length()-35)));
      art(i+1,M,y,bodyW,h,picture[2]/100);
      txt(picture[1],right,y+h+15,10.2,faded,"right");
      y+=h+31;
    }
    paragraphs.forEach((p,j)=>prose(p,size,j===0?russet:ink,7));
  }
  chapter("나를 위한 실천 수첩");heading("이번 주에 해 볼 일");
  for(const [title,,practice] of subjects){
    field(title,practice,13);y+=9;
  }
  need(90);
  label("한 달 뒤, 달라진 점을 적어 보세요");
  for(let i=0;i<3 && y+30<bottom;i++){y+=30;line(y);}
  chapter("명리 용어 풀이");heading("명리 용어 풀이");
  for(const [key,value] of terms)field(key,value,12.1);

  page=contents;y=67;heading("이 책을 읽는 순서");
  let rows=toc;
  if(rows.length>16)rows=rows.filter(([title])=>!chapters.slice(1).some(e=>e.title===title));
  rows.slice(0,16).forEach(([title,number],i)=>{
    line(y);txt(num(i+1),M,y+21,11,ochre);
    txt(title.replace(/^0\d\. /,""),M+40,y+21,13.2,ink,"left",290);
    txt(num(number),right,y+21,13,russet,"right");y+=rows.length>15?28:30;
  });
  y+=12;
  prose("전통 명리의 상징을 바탕으로 쓴 개인용 풀이입니다. 중요한 선택은 현재 상황과 함께 살펴보세요.",11.5,faded);
  return doc.save();
}
