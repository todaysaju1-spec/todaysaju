"use client";

import { useState } from "react";
import { DECADE_HEADING, lifeOverview, splitSajuResultSections } from "@/lib/saju-result-sections";

export const subjects = [
  ["기질", /기질|성격|일간|본성|타고난/, "나답게 행동할 수 있었던 장면을 하나 적어 보세요. 혼자였는지, 누군가 함께했는지도요."],
  ["전환기", /전환|대운|세운|황금기|시기|년부터/, "기다리고 있는 변화와 그 전에 직접 준비할 수 있는 일을 한 줄씩 나눠 보세요."],
  ["일", /직업|사업|직장|커리어|직무|이직/, "최근 시간 가는 줄 몰랐던 일을 떠올리고, 다음 일주일에 그 일을 할 시간을 정해 보세요."],
  ["재물", /재물|금전|수입|돈|지출|저축/, "지난달 반복해서 나간 돈을 모아 다음 달에도 꼭 필요한 항목에만 표시해 보세요."],
  ["인연", /연애|가족|인연|궁합|관계|배우자/, "가까운 사람에게 요즘 가장 마음 쓰이는 게 무엇인지 묻고 조언보다 먼저 끝까지 들어 보세요."],
  ["건강", /건강|휴식|수면|생활 습관/, "일주일 동안 잠든 시간과 아침의 피로감을 간단히 적어 내 생활 리듬을 돌아보세요."],
] as const;

export const terms = [
  ["육합", "두 지지가 짝을 이루는 관계예요. 협력하거나 서로 조율할 점을 살필 때 참고해요."],
  ["충", "서로 마주 보는 두 지지의 관계예요. 다른 방향의 요구를 어떻게 조정할지 살펴요. 나쁜 일을 뜻하지 않아요."],
  ["명식", "생년월일시를 해·달·날·시 네 기둥으로 옮겨 적은 표예요."],
  ["일간", "태어난 날의 윗글자예요. 다른 글자와의 관계를 읽을 때 나를 나타내는 기준으로 삼아요."],
  ["일지", "태어난 날의 아랫글자예요. 가까운 관계나 일상의 모습을 해석할 때 살펴요."],
  ["오행", "나무·불·흙·쇠·물의 성질로 변화와 관계를 설명하는 다섯 가지 상징이에요."],
  ["대운", "명리에서 긴 흐름을 살필 때 쓰는 약 10년 단위의 구간이에요."],
  ["세운", "한 해의 두 글자를 내 명식과 나란히 놓고 해석하는 연간 흐름이에요."],
  ["십성", "다른 글자가 일간과 어떤 관계인지 음양과 오행을 기준으로 나눈 열 가지 이름이에요."],
  ["비견·겁재", "나와 같은 오행이에요. 동료와 힘을 합치거나 경쟁하는 상황에 빗대요."],
  ["식신·상관", "내가 생하는 오행이에요. 생각을 말이나 작업으로 풀어내는 모습으로 읽어요."],
  ["정재·편재", "내가 다루는 오행이에요. 자원이나 결실을 얻고 관리하는 방식에 빗대요."],
  ["정관·편관", "나를 제어하는 오행이에요. 약속과 규칙을 지키거나 부담을 다루는 모습으로 읽어요."],
  ["정인·편인", "나를 생하는 오행이에요. 배움과 돌봄을 통해 힘을 얻는 모습에 빗대요."],
  ["용신", "명식의 균형을 살필 때 중요하게 보는 기운이에요. 해석 방식에 따라 달라질 수 있어요."],
];

export default function LifeGuide({ text, expanded = false }: { text: string; expanded?: boolean }) {
  const [search, setSearch] = useState("");
  const sections = splitSajuResultSections(lifeOverview(text));
  const chapterStart = text.indexOf(DECADE_HEADING);
  const [intro, ...years] = chapterStart < 0 ? [] : splitSajuResultSections(text.slice(chapterStart));
  const entries = subjects.flatMap(([label, pattern, practice]) => {
    const found = sections.filter(section => pattern.test(section.title));
    const lines = (found.length ? found : sections).flatMap(section =>
      section.body.split(/\n+|(?<=[.!?。])\s+/).filter(line => line.trim() && pattern.test(line)));
    const excerpt = lines.slice(0, 2).join(" ") || found[0]?.body.split("\n")[0];
    return excerpt ? [{ label, excerpt, practice }] : [];
  });
  const query = search.trim();
  const matches = query ? [...sections,...years].flatMap(section => section.body.split(/\n+/)
    .filter(line => line && (line.includes(query) || section.title.includes(query)))
    .map(line => ({ title: section.title, line }))) : [];
  const definitions = terms.filter(([name, line]) => !query || name.includes(query) || line.includes(query));
  return <details className="hk-dictionary" open={expanded}>
    <summary>{expanded ? "대사전 펼쳐보기" : "인생 종합 대사전"} <span>내 풀이에서 찾기</span></summary>
    <div>
      <input type="search" aria-label="내 풀이와 명리 용어 검색" placeholder="예) 이직, 가족, 정관" value={search} onChange={e => setSearch(e.target.value)}/>
      {query ? <>
        <p role="status">내 풀이 {matches.length}곳 · 용어 {definitions.length}개</p>
        {matches.map(({title,line}, i) => <p key={i}><b>{title}</b>　{line}</p>)}
      </> : <>
        {intro && <details className="hk-decade" open>
          <summary>나의 10년 흐름</summary>
          <p>{intro.body}</p>
          {years.map(({id,title,body}, index) => <details key={id} open={index === 0}>
            <summary>{title}</summary>
            {body.split("\n").map(line => <p key={line}>{line}</p>)}
          </details>)}
        </details>}
        <p>주제별로 내 풀이의 한 대목과 일상에서 해 볼 일을 함께 읽어 보세요.</p>
        {entries.map(({label, excerpt, practice}) => <details key={label}>
          <summary>{label}</summary><p>{excerpt}</p><p><b>해 볼 일</b>　{practice}</p>
        </details>)}
      </>}
      {!!definitions.length && <details key={query} open={!!query}>
        <summary>명리 용어 풀이</summary>
        {definitions.map(([name, line]) => <p key={name}><b>{name}</b>　{line}</p>)}
      </details>}
    </div>
  </details>;
}
