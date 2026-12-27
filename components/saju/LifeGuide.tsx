"use client";

import { useState } from "react";
import { DECADE_HEADING, lifeOverview, splitSajuResultSections } from "@/lib/saju-result-sections";

import { subjects, terms } from "@/lib/book-terms";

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
