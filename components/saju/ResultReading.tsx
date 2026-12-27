"use client";

import { useMemo, useState } from "react";
import { Crown } from "lucide-react";
import { getPremiumCta, lifeOverview, splitSajuResultSections } from "@/lib/saju-result-sections";
import type { ReadingChart } from "@/lib/reading-chart";
import { yearHighlights } from "@/lib/reading-highlights";
import ReadingOverview from "@/components/saju/ReadingOverview";
import { ReadingPaintings } from "@/components/saju/ReadingLandscape";
import FuturePortrait from "./FuturePortrait";
import LifeGuide from "./LifeGuide";
import LifeBook, { Paragraphs } from "./LifeBook";
import { SavedSky, SkyBadge } from "./Cheonundo";
import { readSky, monthly, annual } from "@/lib/cheonun";
import { NEW_YEAR } from "@/lib/new-year-reading";
import { OUTLOOK_HEADING } from "@/lib/saju-result-sections";

type ResultReadingProps = {
  text: string;
  chart?: ReadingChart | null;
};

function MonthList({ body,text }: { body: string;text:string }) {
  const sky=readSky(text);
  const rows = body.trim().split(/\n+/).map(line => line.trim().match(/^(\d{1,2})월\s*[·:：-]\s*(.+)$/));
  if (rows.length !== 12 || rows.some((row, i) => !row || Number(row[1]) !== i + 1)) return body;
  return <ol className="hk-months">
    {rows.map(row => row && <li key={row[1]}><b>{row[1]}월</b><span><SkyBadge sky={sky} title="" period={monthly(NEW_YEAR,Number(row[1]))}/> {row[2]}</span></li>)}
  </ol>;
}

// 본문 속에 섞여 나오던 "프리미엄에서 확인하세요" 문장을 별도 배너로 분리해서 보여준다.
function PremiumCtaBanner({ cta }: { cta: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 px-4 py-3">
      <Crown size={16} className="text-[var(--brand-primary)] shrink-0 mt-0.5" />
      <p className="text-[var(--brand-primary-soft)] text-sm leading-relaxed">{cta}</p>
    </div>
  );
}

export default function ResultReading({ text, chart }: ResultReadingProps) {
  if (chart?.lifePlan==="guide" && text.includes(OUTLOOK_HEADING)) {
    return <><LifeBook text={text} chart={chart}/>{chart.artwork && <ReadingPaintings chart={chart} highlights={[]}/>}</>;
  }
  return <ReadingSections key={text} text={text} chart={chart} />;
}

function ReadingSections({ text, chart }: ResultReadingProps) {
  const sky=useMemo(()=>readSky(text),[text]);
  const sections = useMemo(() => {
    const parts = splitSajuResultSections(chart?.lifePlan === "guide" ? lifeOverview(text) : text);
    return chart?.year ? parts.sort((a, b) => Number(a.title.includes("월별")) - Number(b.title.includes("월별"))) : parts;
  }, [text, chart?.year, chart?.lifePlan]);
  const highlights = chart?.year ? yearHighlights(sections) : [];
  const premiumCta = useMemo(() => getPremiumCta(text), [text]);
  // 총운/금전운/연애운처럼 여러 항목이 나오는 결과(특히 프리미엄)는 한 번에 하나만 펼쳐지면
  // 서로 비교해서 읽기 어렵다는 지적이 있어, 여러 섹션을 동시에 펼쳐둘 수 있게 Set으로 관리한다.
  const first = sections.find(section => section.title !== "여는 글") ?? sections[0];
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(first ? [first.id] : []));

  const toggleSection = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (sections.length === 0) return null;

  function openSection(id: string) {
    setOpenIds(prev => new Set(prev).add(id));
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }

  return <>
    <SavedSky text={text}/>
    {highlights.length > 0 && <section className="hk-glance">
      <h3>올해의 운세 한눈에 보기</h3>
      {highlights.map(({label, line, id}) => <button key={label} type="button" onClick={() => openSection(id)} aria-controls={id}>
        <b>{label}</b><span>{line}</span><i aria-hidden="true">›</i>
      </button>)}
    </section>}
    {chart?.artwork && chart.portrait && <FuturePortrait portrait={chart.portrait}/>}
    {chart?.artwork && chart.lifePlan === "guide" && <LifeGuide text={text} expanded/>}
    {chart && <ReadingOverview chart={chart}/>}
    {sections.length === 1 ? (
      <div className="mb-6 space-y-3">
        <div id={sections[0].id}
          className="text-[var(--text-body)] text-lg md:text-xl leading-loose tracking-wide whitespace-pre-wrap"
          style={{ fontFamily: "var(--font-body)" }}
        >
          {sections[0].title !== "한눈에 보는 흐름" && <h3 className="font-bold">{sections[0].title}</h3>}
          {sections[0].body}
        </div>
        {premiumCta && <PremiumCtaBanner cta={premiumCta} />}
      </div>
    ) : (
    <div className="mb-6 space-y-3">
      <div className="flex items-center justify-between gap-2 -mx-1 px-1">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => openSection(section.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                openIds.has(section.id)
                  ? "bg-[var(--brand-primary)]/20 border-[var(--brand-primary)] text-[var(--brand-primary)]"
                  : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"
              }`}
            >
              {section.title}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpenIds(new Set(sections.map((s) => s.id)))}
          className="shrink-0 text-[11px] font-bold text-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)] underline underline-offset-2"
        >
          전체 펼쳐보기
        </button>
      </div>

      {sections.map((section) => {
        const isOpen = openIds.has(section.id);
        return (
          <section
            key={section.id}
            id={section.id}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-base)]/60 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => toggleSection(section.id)}
              aria-expanded={isOpen}
              className="hk-reading-title w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="text-sm font-bold text-[var(--text-body)]">{section.title} <SkyBadge sky={sky} title={section.title} period={/^\d{4}년/.test(section.title)?annual(Number(section.title.slice(0,4))):undefined}/></span>
              <span className="text-xs font-bold text-[var(--brand-primary)]">{isOpen ? "접기 ▲" : "펼치기 ▼"}</span>
            </button>
            {isOpen && (
              <div
                className="px-4 pb-4 text-[var(--text-body)] text-base md:text-lg leading-loose tracking-wide whitespace-pre-wrap border-t border-[var(--border-default)]/60 pt-3"
                style={{ fontFamily: "var(--font-body)" }}
              >
                {chart?.year && section.title.includes("월별") ? <MonthList body={section.body} text={text}/> : chart?.lifePlan ? <Paragraphs body={section.body}/> : section.body}
              </div>
            )}
          </section>
        );
      })}

      {premiumCta && <PremiumCtaBanner cta={premiumCta} />}
    </div>
    )}
    {chart?.artwork && <ReadingPaintings chart={chart} highlights={highlights}/>}
  </>;
}
