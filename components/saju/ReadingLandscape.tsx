"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, Share2 } from "lucide-react";
import type { ReadingChart } from "@/lib/reading-chart";
import { personalStory } from "@/lib/reading-story";
import { auspicious, isSeasonal, phoneAsset, phoneHeight, sceneName, seasonIds, seasons, wallpaperSvg, wishes, wishKeys, type Art, type AuspiciousArt, type Season } from "@/lib/saju-wallpaper";
import { inscriptions, personalPainting, type Inscription, type Verse } from "@/lib/personal-painting";
import { wishContext, wishForReading, type yearHighlights } from "@/lib/reading-highlights";

function artwork(key: Art, season?: Season, thumbnail = false) {
  const suffix = season && isSeasonal(key) ? "&season=" + seasonIds[season] : "";
  return `/api/saju/artwork?art=${key}&phone=${season || thumbnail ? 1 : 0}${suffix}${thumbnail ? "&thumb=1" : ""}`;
}

export function ArtThumbnail({art, season}: {art: Art; season: Season}) {
  return <span className="hk-art-thumbnail" aria-hidden="true" style={{backgroundImage:`url("${artwork(art, season, !isSeasonal(art))}")`}}/>;
}

async function imageData(key: Art, season: Season, signal: AbortSignal) {
  const url = artwork(key, season);
  if (url.startsWith("data:")) return url;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Image unavailable");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

type WallpaperOptions = { art: Art; season: Season; height: number; letter: Inscription; verse?: Verse; style: "gold" | "ink" | "plain" };

async function renderWallpaper({ art, season, height, letter, style, verse }: WallpaperOptions, signal: AbortSignal) {
  const picture = await imageData(art, season, signal);
  signal.throwIfAborted();
  const source = new Image();
  const svg = await wallpaperSvg(art, height, picture, style !== "plain", letter, style === "ink", verse);
  source.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await source.decode();
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.drawImage(source, 0, 0);
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("No image")), "image/png");
  });
  return new File([png], `todaysaju-${phoneAsset(art, season)}-${style === "plain" ? "art" : letter+"-"+style}-1080x${height}.png`, { type: "image/png" });
}

function Picture({ art, season, height, style, letter, verse }: WallpaperOptions) {
  const [picture, setPicture] = useState<{ file: File; url: string }>();
  const [failed, setFailed] = useState(false);
  const [shareError, setShareError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    renderWallpaper({ art, season, height, style, letter, verse }, controller.signal).then(file => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(file);
      setPicture({ file, url });
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [art, season, height, style, letter, verse, attempt]);
  if (failed) return <button type="button" onClick={() => { setFailed(false); setAttempt(n => n+1); }}>그림을 불러오지 못했어요. 다시 시도</button>;
  if (!picture) return <p role="status">배경화면을 준비하고 있어요…</p>;
  const files = [picture.file];
  return <>
    {/* The preview is the local PNG itself, so a long press also saves the original. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={picture.url} width={1080} height={height} alt={`${sceneName(art, season)} 배경화면${style === "plain" ? "" : " · " + inscriptions[letter].char}`}/>
    <div>
      <a href={picture.url} download={picture.file.name}><Download size={17}/>배경화면 저장</a>
      {navigator.canShare?.({ files }) && <button type="button" onClick={async () => {
        try { await navigator.share({ files }); }
        catch (e) { if (!(e instanceof Error && e.name === "AbortError")) setShareError(true); }
      }}><Share2 size={16}/>공유</button>}
    </div>
    {shareError && <p role="status">공유가 어려우면 그림을 길게 눌러 저장해 주세요.</p>}
    <small>1080 × {height} PNG · 그림을 저장한 뒤 휴대폰의 사진 또는 설정에서 배경화면으로 지정해 주세요.</small>
  </>;
}

type Painting = ReturnType<typeof personalPainting>;

function PaintingEvidence({ painting }: { painting: Painting }) {
  const { day, parent, support, strength, details, warm, dry, temper, candidates, knownHour } = painting.analysis;
  return <details className="hk-balance">
    <summary>계절과 명식으로 비교한 과정</summary>
    <div>
      <h4>일간을 받치는 힘 · {strength}{!knownHour && " 추정"}</h4>
      <p>일간을 뺀 나머지 자리에서 같은 {day.element} 기운과 이를 길러 주는 {parent} 기운이 차지하는 비중은 약 {(support * 100).toFixed(2)}%예요. 태어난 달의 아래 글자에 가장 큰 비중을 뒀어요.</p>
      <p>{details.join(" / ")}</p>
      <p>{painting.grounding}</p>
      <p>{painting.note}</p>
      <h4>계절의 영향 · 조후</h4>
      <p>태어난 달과 불·물의 비중을 함께 보니 {warm > 0.5 ? "더운" : warm < -0.5 ? "찬" : "온도가 중간인"} 쪽이고, {dry > 0.5 ? "건조한 편" : dry < -0.5 ? "습한 편" : "건조함과 습함은 중간"}이에요. {temper ? `균형을 위해 ${temper} 기운에 점수를 더했어요.` : "계절에 따른 가산점은 없어요."}</p>
      <table>
        <caption>개운화에 쓸 용신 후보 비교</caption>
        <thead><tr><th>오행</th><th>억부</th><th>조후</th><th>분포</th><th>합계</th></tr></thead>
        <tbody>{candidates.map(c => <tr key={c.element}>
          <th scope="row">{c.element}</th>
          {[c.force,c.weather,c.scarcity,c.score].map((v,i) => <td key={i}>{v.toFixed(2)}</td>)}
        </tr>)}</tbody>
      </table>
      <small>억부는 일간의 힘을 조절하는 역할, 조후는 계절의 한열과 건습을 조절하는 역할이에요. 분포는 적게 드러난 기운에 더한 점수예요. 소수점 아래는 반올림해 표시해요.</small>
      <small>오늘의사주 PRO는 그림을 고를 때 지지력 35% 미만을 신약, 50% 이상을 신강으로 봐요. 명리 해석법에 따라 강약과 용신은 달라질 수 있어요.</small>
    </div>
  </details>;
}

type Portrait = { key: Inscription; art: Art; verse?: Verse; wish: { char: string; reading: string; line: string }; analysis: { season: Season } };
type WallpaperProps = { painting: Portrait; wishKey?: never } | { painting?: never; wishKey: AuspiciousArt | "year2027" };

export function Wallpaper({ painting, wishKey }: WallpaperProps) {
  const birthSeason = painting?.analysis.season ?? "봄";
  const [season, setSeason] = useState<Season>(birthSeason);
  const [selection, setSelection] = useState<Art | "personal">("personal");
  const [size, setSize] = useState("auto");
  const [style, setStyle] = useState<WallpaperOptions["style"]>("ink");
  const auto = phoneHeight(window.screen.width, window.screen.height);
  const height = size === "auto" ? auto : Number(size);
  const personal = painting && selection === "personal";
  const art = wishKey ?? (selection === "personal" ? painting.art : selection);
  const letter = personal ? painting.key : art;
  const wish = personal ? painting.wish : inscriptions[letter];
  const verse = personal ? painting.verse : undefined;
  return <div className="hk-wall">
    {painting && <>
    <label>그림과 소망
      <select value={selection} onChange={e => setSelection(e.target.value as Art | "personal")}>
        <option value="personal">나만의 개운화 · {painting.wish.char}</option>
        {(Object.keys(wishes) as Art[]).filter(k => isSeasonal(k) && (k !== painting.key || painting.verse)).map(key => <option key={key} value={key}>{wishes[key].name} · {wishes[key].char}</option>)}
      </select>
    </label>
      <fieldset className="hk-seasons">
        <legend>풍경의 계절</legend>
        <div>{seasons.map(s => <button key={s} type="button" aria-pressed={season === s} onClick={() => setSeason(s)}>
          {s}{s === birthSeason && <span>명식</span>}
        </button>)}</div>
        <p aria-live="polite">{sceneName(art, season)} · {birthSeason === season ? "태어난 달의 절기를 따랐어요." : "풍경만 바뀌고 글귀는 그대로예요."}</p>
      </fieldset>
    </>}
    <label>휴대폰 화면 비율
      <select value={size} onChange={e => setSize(e.target.value)}>
        <option value="auto">{Math.min(window.screen.width, window.screen.height) <= 600 ? "이 기기 기준" : "자동 선택"} · 1080 × {auto}</option>
        <option value="2400">9 : 20 · 1080 × 2400</option>
        <option value="2340">9 : 19.5 · 1080 × 2340</option>
        <option value="1920">9 : 16 · 1080 × 1920</option>
      </select>
    </label>
    <label>글씨와 낙관
      <select value={style} onChange={e => setStyle(e.target.value as WallpaperOptions["style"])}>
        <option value="ink">검은 먹과 붉은 낙관</option>
        <option value="gold">달빛 글씨와 붉은 낙관</option>
        <option value="plain">그림만 저장</option>
      </select>
    </label>
    {style !== "plain" && !wishKey && <p aria-live="polite"><b>{wish.char} · {wish.reading}</b><br/>{wish.line}</p>}
    <Picture key={art+season+letter+height+style+verse} art={art} season={season} height={height} style={style} letter={letter} verse={verse}/>
    <small>이름과 생년월일은 담지 않아요. 그림과 글자는 마음을 담은 상징이며 액운을 막는 효능을 보장하지 않아요.</small>
  </div>;
}

export function AuspiciousGallery({ recommended }: { recommended?: AuspiciousArt }) {
  const [selected, setSelected] = useState<AuspiciousArt>(recommended ?? "wealth");
  const wish = auspicious[selected];
  return <section className="hk-wish-gallery" aria-label="소망을 담은 길상화">
    <div className="hk-wish-intro">
      <p>지금 마음에 품은 소망을 골라 보세요. 띠와 계절에 관계없이 여덟 폭 모두 저장할 수 있어요.</p>
      <div className="hk-wish-grid" role="group" aria-label="소망 선택">
        {wishKeys.map(key => <button key={key} type="button" aria-pressed={selected === key} onClick={() => setSelected(key)}>
          {/* Pre-cropped, access-controlled thumbnails keep the gallery light. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img width="320" height="272" alt="" src={artwork(key, undefined, true)}/>
          <span>{auspicious[key].name}{recommended === key && <small> 추천</small>}</span>
        </button>)}
      </div>
      <div className="hk-wish-meaning" aria-live="polite" aria-atomic="true">
        <div><strong aria-hidden="true">{wish.char}</strong>
          <div><small>{wish.char} · {wish.reading}</small><h3>{wish.title}</h3></div>
        </div>
        <p>{wish.meaning}</p>
        <blockquote>{wish.line}</blockquote>
      </div>
    </div>
    <Wallpaper wishKey={selected}/>
  </section>;
}

export default function ReadingLandscape({ chart }: { chart: ReadingChart }) {
  const story = personalStory(chart);
  const [showScene, setShowScene] = useState(false);
  return <details className="hk-explain" onToggle={e => setShowScene(e.currentTarget.open)}>
    <summary>나의 일간과 일 이야기 · {story.title}</summary>
    <section className="hk-story">
      {chart.artwork && showScene && <figure>
        <div role="img" aria-label={story.image} style={{backgroundImage: `url("${artwork(story.art)}")`}}/>
        <figcaption><small>일간으로 그린 나의 풍경</small><h3>{story.title}</h3><p>{story.caption}</p></figcaption>
      </figure>}
      <article>
        <h4>나를 움직이는 열쇠</h4>
        <p><strong>{story.gift}</strong>은 {story.condition} 빛을 발해요.</p>
        <h4>오행으로 보는 일 <small>{story.workTitle}</small></h4>
        <p>{story.connection}</p>
        <h4>오늘 해 볼 한 가지 {story.stage && <small>{story.stage}</small>}</h4>
        <p>{story.practice}</p>
      </article>
    </section>
  </details>;
}

export function AnnualPainting() {
  const [open, setOpen] = useState(false);
  return <section className="hk-annual">
    <div className="hk-annual-cover" style={{backgroundImage:`linear-gradient(0deg,#130f0bee,transparent 50%),url("${artwork("year2027","봄")}")`}}>
      <small>2027　丁未年　·　신년 특별 그림</small>
      <h3>첫 볕을 맞는 양</h3>
    </div>
    <div className="hk-annual-note">
      <p>정미년의 ‘정(丁)’은 붉은 아침빛으로, ‘미(未)’는 산등성이에 선 양으로 그렸어요. 새해에 처음 정한 마음을 한 걸음씩 이어 가길 바라는 그림이에요.</p>
      <b>祥 · 상서로울 상</b>
      <p>“정미년, 걸음마다 복이 깃들길”</p>
    </div>
    <details onToggle={e => setOpen(e.currentTarget.open)}>
      <summary><Smartphone size={18}/>신년 특별 그림 보기 · 저장</summary>
      {open && <Wallpaper wishKey="year2027"/>}
    </details>
  </section>;
}

export function ReadingPaintings({ chart, highlights }: { chart: ReadingChart; highlights: ReturnType<typeof yearHighlights> }) {
  const [opened, setOpened] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  if (!chart.artwork || !chart.pillars[1]) return null;
  const painting = personalPainting(chart);
  const recommended = chart.wish ?? wishForReading(chart.year ? "신년" : "", "", chart.work);
  const wish = auspicious[recommended];
  const [label, connection] = wishContext[recommended];
  const outlook = highlights.find(item => item.label === "총운");
  const advice = highlights.find(item => item.label === label);
  const { day, season, candidates } = painting.analysis;
  const element = candidates[0].element;
  const personalLink = candidates[0].relation === 1
    ? `${day.sound}${day.element}에서 ${element} 기운은 내 생각을 밖으로 표현하는 힘이에요. ${season}에 태어난 명식에 맞춰 ‘${sceneName(painting.art, season)}’ 풍경으로 그렸어요.`
    : painting.meaning;
  const wishLink = recommended === "success" && chart.year?.tenGodStem === "정관"
    ? `올해 ${day.sound}${day.element}에 들어오는 정관은 ‘나를 다듬는 기준’으로 읽어요. 잉어 앞의 거센 물살은 일에서 반복해 부딪히는 고비예요. 이번에는 그 고비를 하나 정해 넘는 모습을 담았어요.`
    : connection;
  return <section className="hk-map hk-story hk-gifts" aria-label="풀이에 담긴 그림">
    {chart.year?.year === 2027 && <AnnualPainting/>}
    <section className="hk-gaeun" aria-label="나만의 개운화">
      <header>
        <strong aria-hidden="true">{painting.wish.char}</strong>
        <div><small>나만의 개운화</small>
          <h3><span>{painting.wish.char} · </span>{painting.wish.reading}</h3>
          <p>{painting.wish.line}</p>
        </div>
      </header>
      {outlook && <blockquote>“{outlook.line}”</blockquote>}
      <p>{personalLink}</p>
      <p>{painting.practice}</p>
      <details className="hk-balance">
        <summary>내 명식에서 이 글자를 고른 이유</summary>
        <div>
          <p>{painting.reason}</p>
          {personalLink !== painting.meaning && <p>{painting.meaning}</p>}
          <h4>함께 비교한 글자 · {painting.runner.char}</h4>
          <p>{painting.comparison}</p>
          <PaintingEvidence painting={painting}/>
        </div>
      </details>
    </section>
    <details className="hk-personal-fold" onToggle={e => setOpened(e.currentTarget.open)}>
      <summary><Smartphone size={19}/>개운화 보기 · 배경화면 저장</summary>
      {opened && <Wallpaper key={painting.key+painting.analysis.season} painting={painting}/>}
    </details>
    <section className="hk-gaeun hk-wish-pick" aria-label="이번 풀이의 길상화">
      <header>
        <strong aria-hidden="true">{wish.char}</strong>
        <div><small>추천 길상화 · {wish.name}</small>
          <h3><span>{wish.char} · </span>{wish.title}</h3>
          <p>{wish.line}</p>
        </div>
      </header>
      {advice && <blockquote>“{advice.line}”</blockquote>}
      <p>{wishLink}</p>
      <small>명식으로 고른 개운화는 같은 생년월일시라면 그대로예요. 길상화는 이번 상담에 맞춰 골랐어요. 다른 소망을 골라도 좋아요.</small>
    </section>
    <details className="hk-wish-fold" onToggle={e => setGalleryOpen(e.currentTarget.open)}>
      <summary>소망을 담은 길상화 <span>여덟 폭</span></summary>
      {galleryOpen && <AuspiciousGallery key={recommended} recommended={recommended}/>}
    </details>
  </section>;
}
