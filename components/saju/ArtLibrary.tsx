"use client";

import { useEffect, useRef, useState } from "react";
import { AnnualPainting, ArtThumbnail, Wallpaper } from "@/components/saju/ReadingLandscape";
import { inscriptions, paintingLines } from "@/lib/personal-painting";
import { auspicious, sceneName } from "@/lib/saju-wallpaper";
import type { ArtRecord } from "@/lib/art-library";
import FuturePortrait from "./FuturePortrait";

type Library = { records: ArtRecord[]; synced: boolean };
type Props = { close: () => void; load: () => Promise<Library> };

export default function ArtLibrary({ close, load }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<Library | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setState(value); }, () => { if (active) setState("error"); });
    return () => { active = false; };
  }, [load, attempt]);
  return <dialog ref={dialog} className="hk-library hk-paper" onCancel={close} aria-label="나의 그림 보관함">
    <header><h2>나의 그림 보관함</h2><button type="button" aria-label="보관함 닫기" onClick={close}>×</button></header>
    {!state ? <p role="status">그림을 불러오고 있어요.</p> : state === "error" ?
      <p>보관함을 열지 못했어요. 로그인 상태를 확인해 주세요. <button type="button" onClick={() => {setState(null); setAttempt(n=>n+1);}}>다시 시도</button></p> :
      <Collection {...state}/>}
  </dialog>;
}

function Collection({ records, synced }: Library) {
  const [selected, select] = useState("");
  const portraits = new Set<string>();
  const wishes = new Set<string>();
  const items = records.flatMap(entry => {
    const key = [entry.art, entry.season, entry.letter, entry.verse].join("-");
    const first = !portraits.has(key);
    const newWish = !wishes.has(entry.wish);
    portraits.add(key);
    wishes.add(entry.wish);
    const date = new Date(entry.date).toLocaleDateString("ko-KR", {timeZone:"Asia/Seoul"});
    const wish = inscriptions[entry.letter];
    const line = entry.verse ? paintingLines[entry.verse] : wish.line;
    return [
      ...(first ? [{ id: key, label: "개운화", date, character: wish.char, title: sceneName(entry.art,entry.season), line, art:entry.art, season:entry.season,
        render: () => <Wallpaper painting={{art:entry.art, key:entry.letter, verse:entry.verse, wish:{...wish,line}, analysis:{season:entry.season}}}/> }] : []),
      ...(newWish ? [{ id: entry.wish, label: "길상화", date, character: auspicious[entry.wish].char, title: auspicious[entry.wish].title, line: auspicious[entry.wish].line, art:entry.wish, season:entry.season,
        render: () => <><p className="hk-saved-note">{auspicious[entry.wish].meaning}</p><Wallpaper wishKey={entry.wish}/></> }] : []),
    ];
  });
  return <div className="hk-map hk-story">
    {!synced && <p role="status">계정 동기화가 되지 않아 이 브라우저에 보관한 그림만 보여드려요.</p>}
    {!records.length ? <p>아직 보관한 그림이 없어요. 복채로 새 풀이를 받으면 개운화와 길상화가 한 점씩 여기에 모여요.</p> :
      <p>같은 그림은 한 번만 모았어요. 다시 저장할 때는 복채가 들지 않아요.</p>}
    {records.some(r=>r.annual) && <AnnualPainting/>}
    {[...new Set(records.map(r => r.portrait))].map(portrait => portrait &&
      <details key={portrait} className="hk-saved">
        <summary>미래의 인연 얼굴 · {portrait.startsWith("f") ? "여성" : "남성"} 초상</summary>
        <FuturePortrait portrait={portrait}/>
      </details>)}
    {items.map(item => <div className="hk-saved" key={item.id}>
      <button type="button" onClick={()=>select(selected === item.id ? "" : item.id)} aria-expanded={selected === item.id}>
        <ArtThumbnail art={item.art} season={item.season}/>
        <span><small>{item.label} · {item.date}</small><b>{item.character}　{item.title}</b>{item.line}</span>
        <i aria-hidden="true">{selected === item.id ? "−" : "＋"}</i>
      </button>
      {selected === item.id && item.render()}
    </div>)}
  </div>;
}
