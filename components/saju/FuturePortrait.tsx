"use client";

import { useState } from "react";
import { expressions, type PortraitKey } from "@/lib/portrait";

export default function FuturePortrait({ portrait }: { portrait: PortraitKey }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [title, meaning, advice] = expressions[portrait.slice(2) as keyof typeof expressions];
  const src = "/api/saju/artwork?portrait=" + portrait;
  return <section className="hk-portrait" aria-label="미래의 인연 얼굴">
    <small>미래의 인연 얼굴 · 연필 상상화</small>
    <h3>{title}</h3>
    {failed ? <button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>
      그림 다시 불러오기 · 계속 안 보이면 그림 보관함을 열어 주세요
    </button> : <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src + "&v=" + attempt} alt={title + "을 담은 흑연 초상화"} width={502} height={507} onError={() => setFailed(true)}/>
      <a download="오늘의사주-인연의-상상화.webp" href={src}>초상화 저장</a>
    </>}
    <p>태어난 날의 아래 글자, 일지에서 영감을 받았어요. {meaning}</p>
    <p>{advice}</p>
    <small>명식에 맞춰 고른 AI 상상화예요. 실제 인연의 외모나 성격을 예측하지 않아요.</small>
  </section>;
}
