"use client";

import { useEffect, useState } from "react";
import { Compass } from "lucide-react";
import type { ClientTenantTheme } from "./types";

type AnalyzingScreenProps = {
  tenantTheme: ClientTenantTheme | null;
  loadingText: string;
};

const CHARACTER_LOADING_FRAMES = [
  "/character/loading-20.webp",
  "/character/loading-40.webp",
  "/character/loading-60.webp",
  "/character/loading-80.webp",
  "/character/loading-100.webp",
];
const FRAME_INTERVAL_MS = 18000;
// 서버(n8n)가 진행률을 알려주지 않기 때문에, 정밀한 %를 지어내는 대신
// "지금 몇 단계째인지"만 안내한다. 각 단계 문구는 실제 분석 순서를 설명하는 용도이며
// 진행 속도를 보장하지 않는다.
const LOADING_STEPS = [
  "생년월일과 시간을 만세력과 대조하고 있어요",
  "오행과 십성의 균형을 살피고 있어요",
  "세운과 대운의 흐름을 맞추고 있어요",
];
const STEP_INTERVAL_MS = 6000;

function useLoadingStep(totalSteps: number) {
  // 마지막 단계에서 멈춰, "다 됐는데 안 끝났다"는 인상을 주지 않도록 totalSteps-1에서 고정한다.
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
    }, STEP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [totalSteps]);

  return stepIndex;
}

function ProgressBlock({ stepIndex, loadingText }: { stepIndex: number; loadingText: string }) {
  const totalSteps = LOADING_STEPS.length;
  return (
    <div className="w-full max-w-xs space-y-3">
      <div className="flex items-center gap-1.5">
        {Array.from({ length: totalSteps }, (_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              i <= stepIndex ? "bg-[var(--brand-primary)]" : "bg-[var(--bg-muted)]"
            }`}
          />
        ))}
      </div>
      <p className="text-[var(--brand-primary)] text-xs font-bold">
        {stepIndex + 1}/{totalSteps} 단계 진행 중
      </p>
      <p className="text-[var(--text-muted)] text-xs leading-relaxed">{LOADING_STEPS[stepIndex]}</p>
      <p className="text-[var(--brand-primary)] text-sm tracking-wide px-1 leading-relaxed font-light whitespace-pre-wrap">
        {loadingText}
      </p>
      <p className="text-[10px] text-[var(--text-muted)]">분석이 끝나면 결과가 자동으로 열립니다. 창을 닫지 말아 주세요.</p>
    </div>
  );
}

export default function AnalyzingScreen({ tenantTheme, loadingText }: AnalyzingScreenProps) {
  const isCharacterTheme = tenantTheme?.mode === "character";
  const [frameIndex, setFrameIndex] = useState(0);
  // 캐릭터 테마의 로딩 이미지 5장(20/40/60/80/100%로 그려진 그림)과 아래 단계 안내가
  // 서로 다른 숫자를 보여주던 문제를 없애기 위해, 이미지 프레임 전환과 단계 안내를
  // 같은 인덱스(stepIndex)로 통일한다. 이미지 프레임 수(5)에 맞춰 안내 문구도 5단계로 맞춘다.
  const stepIndex = useLoadingStep(isCharacterTheme ? CHARACTER_LOADING_FRAMES.length : LOADING_STEPS.length);

  useEffect(() => {
    if (!isCharacterTheme) return;
    setFrameIndex(stepIndex);
  }, [isCharacterTheme, stepIndex]);

  if (isCharacterTheme) {
    return (
      <div className="flex flex-col items-center justify-center space-y-6 animate-in fade-in duration-500 text-center">
        <div className="relative w-full max-w-xs aspect-[111/226] rounded-3xl overflow-hidden shadow-[0_0_30px_rgba(44,65,89,0.2)] border border-[var(--border-default)]">
          <img
            key={frameIndex}
            src={CHARACTER_LOADING_FRAMES[frameIndex]}
            alt="사주를 분석 중인 명리사 캐릭터"
            className="absolute inset-0 w-full h-full object-cover animate-in fade-in duration-500"
          />
        </div>
        <div className="w-full max-w-xs space-y-3">
          <p className="text-[var(--brand-primary)] text-xs font-bold">
            {frameIndex + 1}/{CHARACTER_LOADING_FRAMES.length} 단계 진행 중
          </p>
          <p className="text-[var(--text-muted)] text-xs leading-relaxed">
            {LOADING_STEPS[Math.min(frameIndex, LOADING_STEPS.length - 1)]}
          </p>
          <p className="text-[var(--brand-primary)] text-sm tracking-wide px-1 leading-relaxed font-light whitespace-pre-wrap">
            {loadingText}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">분석이 끝나면 결과가 자동으로 열립니다. 창을 닫지 말아 주세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-8 min-h-[50vh] animate-in fade-in duration-500 text-center">
      <div className="relative w-28 h-28 flex items-center justify-center">
        <div className="absolute inset-0 border border-[var(--brand-primary)]/30 rounded-full animate-orbit">
          <div className="absolute -top-1 left-1/2 w-2.5 h-2.5 bg-[var(--brand-primary)] rounded-full shadow-[0_0_10px_var(--brand-primary)]"></div>
        </div>
        <div className="absolute inset-3 border border-[#6b3eb0]/40 rounded-full animate-orbit" style={{ animationDirection: "reverse", animationDuration: "15s" }}></div>
        <Compass size={36} className="text-[var(--brand-primary)] animate-pulse" />
      </div>
      <ProgressBlock stepIndex={stepIndex} loadingText={loadingText} />
    </div>
  );
}
