import { Droplets, Flame, Gem, Mountain, Trees } from "lucide-react";
import type { ReadingChart } from "@/lib/reading-chart";
import ReadingLandscape from "@/components/saju/ReadingLandscape";

const elements = [
  ["목", "나무", Trees], ["화", "불", Flame], ["토", "흙", Mountain],
  ["금", "쇠", Gem], ["수", "물", Droplets],
] as const;

// How 丁 and the principal stem of 未 (己) relate to each day element.
const relations = {
  목: ["나무가 불을 피우듯 내 힘을 밖으로 표현하는 관계", "나무가 뿌리로 흙을 붙들듯 내가 관리하는 관계"],
  화: ["같은 불끼리 나란히 서는 관계", "불이 타고 재가 남듯 내 힘을 써서 결과를 만드는 관계"],
  토: ["불이 타고 재가 남듯 불이 흙을 보태는 관계", "같은 흙끼리 나란히 서는 관계"],
  금: ["불로 쇠를 달궈 모양을 잡듯 나를 다듬는 관계", "흙 속에서 쇠를 얻듯 내게 밑바탕을 주는 관계"],
  수: ["물로 불을 조절하듯 내가 관리하는 관계", "둑이 물길을 잡아 주듯 내게 기준을 주는 관계"],
};

// The names come from ssaju's comparison with the day stem, not the year alone.
const readings: Record<string, [string, string]> = {
  정관: ["나를 다듬는 기준", "새 일을 맡을 때 “어디까지 하면 완료인가요?”라고 먼저 물어보세요."],
  편관: ["갑작스러운 부담", "급한 부탁을 받으면 하던 일 중 무엇을 미뤄도 될지 먼저 정하세요."],
  정인: ["배움을 돕는 자료와 사람", "처음 하는 일이라면 경험자에게 완성된 예시 한 건을 받아 보세요."],
  편인: ["다른 방식으로 배우는 힘", "같은 곳에서 두 번 막혔다면 다른 사람의 작업 순서를 한 번 따라 해 보세요."],
  정재: ["꾸준히 쌓이는 몫", "지난달과 이번 달의 반복 지출을 나란히 적어 차이가 큰 항목을 찾아보세요."],
  편재: ["밖에서 만나는 기회", "새 제안을 받았다면 본격적으로 시작하기 전에 작은 일 하나를 함께 해 보세요."],
  식신: ["꾸준히 만들어 내는 힘", "매주 같은 시간에 손에 남길 수 있는 결과물 하나를 정해 보세요."],
  상관: ["기존 방식을 바꾸는 말", "불편한 점을 말할 때 다음번에 시도할 대안 한 가지를 덧붙여 보세요."],
  비견: ["스스로 결정하는 힘", "여럿이 의견을 모으기 전에 내 선택 기준 한 가지를 먼저 적어 보세요."],
  겁재: ["함께 일할 때의 경쟁", "동료와 역할이 겹친다면 각자 책임질 부분과 성과를 나누는 기준을 먼저 정하세요."],
};

function YearGuide({ chart }: { chart: ReadingChart }) {
  const { year, pillars } = chart;
  const day = pillars[1]?.[0];
  if (!year || !day || year.ganzhi !== "丁未") return null;
  const entries = [
    ["丁", "정화", "불", "화", year.tenGodStem],
    ["未", "미토", "흙", "토", year.tenGodBranch],
  ];
  const self = day.sound + day.element;
  return (
    <div className="hk-year">
      <h3>{year.year}년의 불과 흙은 어디서 올까요?</h3>
      <p>태어날 때의 글자는 그대로예요. {year.year}년을 옛 달력의 두 글자로 쓰면 <strong>정미(丁未)</strong>예요. ‘기운이 들어온다’는 말은 내 일간인 <strong>{self}({day.hanja})</strong>에 비추어 그해의 두 글자를 읽는다는 뜻이에요.</p>
      {entries.map(([hanja, name, word, element, god], index) => {
        const meaning = readings[god];
        if (!meaning) return null;
        return (
          <div className="hk-year-line" key={hanja}>
            <span data-woodcut={element} aria-hidden="true">{hanja}</span>
            <div>
              <h4>{name} · {word} <small>{god}</small></h4>
              <p>{relations[day.element][index]}예요. 그래서 ‘<strong>{meaning[0]}</strong>’으로 읽어요.</p>
              {!chart.work?.stage && <p className="hk-practice">{meaning[1]}</p>}
            </div>
          </div>
        );
      })}
      <details>
        <summary>{year.tenGodStem}·{year.tenGodBranch}, 이름은 어떻게 정할까요?</summary>
        <p>명리에서는 나와 다른 글자의 관계를 열 가지로 나눠 ‘십성’이라고 해요. 오행의 관계를 먼저 보고, 음양이 같은지 다른지로 이름을 더 나눠요.</p>
        <p>정화는 음의 불이고, 미토를 대표하는 글자 기토(己)는 음의 흙이에요. 내 일간 {self}의 분류는 {"甲丙戊庚壬".includes(day.hanja) ? "양이라 두 글자와 음양이 달라요" : "음이라 두 글자와 음양이 같아요"}. 두 조건을 함께 본 결과가 위에 표시한 두 이름이에요.</p>
      </details>
    </div>
  );
}

export default function ReadingOverview({ chart }: { chart: ReadingChart }) {
  const { pillars, counts } = chart;
  const day = pillars[1]?.[0];
  const size = pillars[0] ? 8 : 6;
  if (!day) return null;
  return (
    <section className="hk-map" aria-label="내 사주와 오행">
      <div className="hk-map-grid">
        <div>
          <h3>나의 {size === 8 ? "여덟" : "여섯"} 글자</h3>
          <div className="hk-pillars">
            {pillars.map((pillar, index) => (
              <div key={index}>
                <b>{["시주", "일주", "월주", "년주"][index]}</b>
                {pillar ? pillar.map(({ hanja, sound, element }, row) => (
                  <div key={row} data-woodcut={element} className={index === 1 && !row ? "hk-self" : ""}>
                    <strong>{hanja}</strong><span>{sound}{element}</span>
                  </div>
                )) : <span className="hk-unknown">시간<br/>미상</span>}
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3>오행의 분포</h3>
          <ul>
            {elements.map(([key, word, Icon]) => (
              <li key={key} data-woodcut={key}>
                <Icon size={17} aria-hidden="true" />
                <b>{key}</b><span>{word}</span>
                <div aria-hidden="true"><i style={{ width: `${counts[key] / size * 100}%` }}/></div>
                <strong>{counts[key]}개</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="hk-map-note">일주 맨 위에 표시한 <b>{day.hanja}({day.sound}{day.element})</b> 글자가 나를 나타내는 ‘일간’이에요. {size === 6 && "태어난 시간을 몰라 시주는 뺐어요. "}그래프는 겉에 보이는 글자만 세요. 0개여도 그 기운이 전혀 없다는 뜻은 아니에요.</p>
      {chart.year && <details className="hk-explain">
        <summary>올해의 불과 흙은 내 사주와 어떻게 만날까요?</summary>
        <YearGuide chart={chart} />
      </details>}
      <ReadingLandscape chart={chart}/>
    </section>
  );
}
