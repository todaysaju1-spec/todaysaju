"use client";

import { Sparkles, CheckCircle2, Share2 } from "lucide-react";
import ButtonSpinner from "@/components/ButtonSpinner";
import { extractTeaser } from "@/lib/share-teaser";
import ResultReading from "@/components/saju/ResultReading";
import { SavedSky } from "@/components/saju/Cheonundo";
import type { ReadingChart } from "@/lib/reading-chart";
import type { ClientTenantTheme } from "./types";
import { useHanok } from "@/components/Providers";
import { useState } from "react";
import { nextConsultation } from "@/lib/next-consultation";

type UserInfo = {
  name: string;
  birth: string;
  hour: string;
  min: string;
  gender: string;
  calendarType: string;
  isTimeKnown: boolean;
  maritalStatus: string;
  hasChildren: string;
};

type PartnerInfo = {
  name: string;
  birth: string;
  hour: string;
  min: string;
  gender: string;
  calendarType: string;
  isTimeKnown: boolean;
};

type ResultScreenProps = {
  freeConcern?: string;
  onExplore?: (title: string, question: string) => void;
  openArtLibrary?: () => void;
  chart?: ReadingChart | null;
  readingTitle?: string;
  tenantTheme: ClientTenantTheme | null;
  user: unknown;
  userInfo: UserInfo;
  setUserInfo: (info: UserInfo) => void;
  partnerInfo: PartnerInfo;
  setPartnerInfo: (info: PartnerInfo) => void;
  sajuResultText: string;
  resultHistoryId: string | null;
  followUpResult: string;
  isFollowUpLoading: boolean;
  suggestedQuestions: string[];
  selectedQuestion: string;
  isAnyActionLoading: boolean;
  onAskFollowUp: (question: string) => void;
  showResultForm: boolean;
  setShowResultForm: (show: boolean) => void;
  isMyInfoLoading: boolean;
  isPartnerInfoLoading: boolean;
  onFetchMySavedInfo: () => void;
  onFetchPartnerSavedInfo: () => void;
  onSavePartnerInfo: () => void;
  onFinishEditing: () => void;
};

// 🎬 [씬 4] 오늘의 무료 사주 결과 + 꼬리질문 + 명식 확인/수정 아코디언
export default function ResultScreen({
  freeConcern,
  onExplore,
  openArtLibrary,
  chart,
  readingTitle,
  tenantTheme,
  user,
  userInfo,
  setUserInfo,
  partnerInfo,
  setPartnerInfo,
  sajuResultText,
  resultHistoryId,
  followUpResult,
  isFollowUpLoading,
  suggestedQuestions,
  selectedQuestion,
  isAnyActionLoading,
  onAskFollowUp,
  showResultForm,
  setShowResultForm,
  isMyInfoLoading,
  isPartnerInfoLoading,
  onFetchMySavedInfo,
  onFetchPartnerSavedInfo,
  onSavePartnerInfo,
  onFinishEditing,
}: ResultScreenProps) {
  const hanok = useHanok();
  const [draft, setDraft] = useState(followUpResult ? "" : selectedQuestion);
  const handleShare = async () => {
    if (!sajuResultText) return;
    const teaser = extractTeaser(sajuResultText, userInfo.name);
    const shareText = `🔮 오늘의사주 결과\n${teaser}\n\n나도 무료로 오늘의 사주 보러가기 👉`;
    const origin = typeof window !== "undefined" ? window.location.origin : "https://todaysajupro.com";
    // 결과가 DB에 저장되어 있으면(=resultHistoryId 존재) 실제 풀이 내용이 보이는 개인 리포트 페이지를 공유하고,
    // 저장되지 않았을 경우(비로그인 등)에만 사이트 첫 화면으로 폴백한다.
    const shareUrl = resultHistoryId ? `${origin}/report/${resultHistoryId}` : origin;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "오늘의사주", text: shareText, url: shareUrl });
      } catch {
        // 사용자가 공유를 취소한 경우 등 — 별도 처리 없이 무시
      }
      return;
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        alert("공유 문구가 복사되었습니다!\n카카오톡이나 SNS에 붙여넣어 보세요 ✨");
        return;
      } catch {
        // 클립보드 접근 실패 시 아래 alert로 폴백
      }
    }
    alert(`${shareText}\n${shareUrl}`);
  };

  const next = hanok && onExplore && !followUpResult ? nextConsultation(sajuResultText.split("@@@")[0], freeConcern) : null;
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">

      {/* 1. 오늘의 무료 종합 사주 리포트 (미끼 투척) */}
      <div className={hanok ? "hk-paper" : "bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-base)] p-6 rounded-3xl border-2 border-[var(--brand-primary)]/50 shadow-[0_0_30px_rgba(212,175,55,0.15)] relative overflow-hidden"}>
        {hanok ? <h2>{userInfo.name ? userInfo.name + "님의 " : ""}{readingTitle || "사주 풀이"}</h2> : <>
        <div className="absolute top-0 right-0 bg-[var(--brand-primary)] text-[var(--text-on-brand)] text-[10px] font-extrabold px-3 py-1 rounded-bl-xl uppercase tracking-wider">
          당신의 운세
        </div>

        <div className="flex items-center gap-2 mb-3">
          {tenantTheme?.mode === "character" && tenantTheme.characterResultImageUrl ? (
            <img
              src={tenantTheme.characterResultImageUrl}
              alt="사주를 풀이해주는 명리사 캐릭터"
              className="w-8 h-8 rounded-full object-cover border border-[var(--brand-primary)]/50 shrink-0"
            />
          ) : (
            <Sparkles className="text-[var(--brand-primary)]" size={18} />
          )}
          <h3 className="text-base font-bold text-[var(--text-body)]">
            {userInfo.name}님의 <span className="text-[var(--brand-primary)]">오늘</span> 운세
          </h3>
          <span className="text-[10px] font-bold text-[var(--text-muted)] bg-[var(--bg-base)] border border-[var(--border-default)] px-2 py-0.5 rounded-full">
            무료 · 하루 1회
          </span>
        </div>

        </>}
        <ResultReading text={sajuResultText} chart={hanok ? chart : null} />
        {hanok && chart?.artwork && openArtLibrary && <button type="button" className="hk-library-link" onClick={openArtLibrary}>나의 그림 보관함 <span>다시 보기 ›</span></button>}

        {next && onExplore && <aside className="hk-next">
          <small><Sparkles size={16}/>오늘의 풀이에서 이어지는 이야기</small>
          <blockquote>“{next.quote}”</blockquote>
          <h3>{next.question}</h3>
          <p>{next.note}</p>
          <button type="button" disabled={isAnyActionLoading || isFollowUpLoading}
            onClick={()=>onExplore(next.title,next.question)}>{next.title} 상담 이어가기 · 복채 한 냥 ›</button>
          <p className="hk-next-note">질문을 바꿀 수 있어요. 복채는 사용을 확인한 뒤에만 차감돼요.</p>
        </aside>}
        {/* 📤 결과 공유하기 */}
        <button
          onClick={handleShare}
          className="w-full flex items-center justify-center gap-2 bg-[var(--bg-elevated)] hover:bg-[var(--bg-elevated-alt)] border border-[var(--brand-primary)]/40 text-[var(--brand-primary)] text-sm font-bold py-3 rounded-xl transition-all mb-2"
        >
          <Share2 size={16} />
          내 운세 공유하기
        </button>

        {/* --- 꼬리질문 UI 시작 --- */}
        <div className="mt-8 pt-6 border-t border-[var(--border-default)]/50 animate-in fade-in slide-in-from-bottom-4 duration-700 mb-6">

          {hanok && !isFollowUpLoading && (
            <form className="mb-6" onSubmit={e => { e.preventDefault(); if (draft.trim() && !isAnyActionLoading) onAskFollowUp(draft.trim()); }}>
              <label className="block font-bold">더 물어보고 싶은 이야기
                <textarea className="mt-3 block w-full rounded-lg border border-[var(--border-default)] p-3 font-normal" rows={3}
                  value={draft} onChange={e => setDraft(e.target.value)} maxLength={200} placeholder="궁금한 점을 직접 적어 주세요."/>
              </label>
              <p className="mt-2 text-sm leading-relaxed">{chart?.artwork ? "추가 질문은 처음 고른 두 그림과 함께 이어가요." : "추가 질문에는 그림이 포함되지 않아요."}</p>
              <button className="mt-2 w-full rounded-lg bg-[var(--brand-primary)] px-2 py-3 text-sm text-[var(--text-on-brand)] disabled:opacity-50"
                disabled={!draft.trim() || isAnyActionLoading}>추가 질문하기 · 복채 한 냥</button>
            </form>
          )}
          {/* 1. 최초 상태 (결과가 없을 때 상단에 표시) */}
          {suggestedQuestions.length > 0 && !followUpResult && !isFollowUpLoading && (
            <>
              <h4 className="text-[var(--brand-primary-soft)] text-sm font-bold mb-4 flex items-center gap-2">
                ✨ 더 궁금한 내용이 있나요?
              </h4>
              <div className="flex flex-wrap gap-3 mb-4">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (isAnyActionLoading || isFollowUpLoading) return;
                      onAskFollowUp(q);
                    }}
                    disabled={isAnyActionLoading || isFollowUpLoading}
                    className="relative bg-[var(--bg-muted)] border border-[var(--border-strong)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/10 text-[var(--text-muted)] hover:text-[var(--brand-primary-soft)] text-sm md:text-base font-medium pl-4 pr-16 py-3.5 rounded-2xl transition-all text-left leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {q}
                    <span className="absolute top-2 right-2 text-[10px] font-bold text-[var(--brand-primary)] bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 px-2 py-0.5 rounded-md shadow-sm">
                      복채 한 냥
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* 2. 로딩 애니메이션 */}
          {isFollowUpLoading && (
            <div className="text-center py-6 bg-[var(--bg-base)]/50 rounded-xl border border-[var(--border-default)]/30">
              <div className="animate-spin w-6 h-6 border-2 border-[var(--brand-primary)] border-t-transparent rounded-full mx-auto mb-3"></div>
              <p className="text-xs text-[var(--text-muted)]">명리학자가 {userInfo.name}님의 질문을 분석하고 있습니다...</p>
            </div>
          )}

          {/* 3. 추가 질문 결과 창 & 새로운 꼬리질문 버튼 */}
          {followUpResult && !isFollowUpLoading && (
            <div className="bg-[var(--bg-base)] border border-[var(--brand-primary)]/40 rounded-xl p-5 shadow-[0_0_15px_rgba(212,175,55,0.1)] animate-in fade-in zoom-in-95">
              <p className="text-xs font-bold text-[var(--brand-primary)] mb-3 pb-2 border-b border-[var(--brand-primary)]/20">💡 {selectedQuestion}</p>
              <SavedSky text={followUpResult}/>
              <div className="text-[var(--text-muted)] text-base md:text-lg leading-relaxed tracking-wide whitespace-pre-wrap">
                {followUpResult.split("@@@")[0]}
              </div>

              {hanok && chart?.artwork && <button type="button" className="hk-library-link"
                onClick={() => document.getElementById("reading-pair")?.focus()}>
                이번 상담의 두 그림 다시 보기 <span aria-hidden="true">↑</span>
              </button>}

              {/* 👇 새로 생성된 버튼들이 결과창 맨 밑에 뜹니다! 👇 */}
              {suggestedQuestions.length > 0 && <div className="mt-6 pt-4 border-t border-[var(--brand-primary)]/20">
                <p className="text-[var(--brand-primary-soft)] text-sm font-bold mb-3 flex items-center gap-2">
                  ✨ 다음은 무엇이 궁금하신가요?
                </p>
                <div className="flex flex-wrap gap-3">
                  {suggestedQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        if (isAnyActionLoading || isFollowUpLoading) return;
                        onAskFollowUp(q);
                      }}
                      disabled={isAnyActionLoading || isFollowUpLoading}
                      className="relative bg-[var(--bg-muted)] border border-[var(--border-strong)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/10 text-[var(--text-muted)] hover:text-[var(--brand-primary-soft)] text-sm md:text-base font-medium pl-4 pr-16 py-3.5 rounded-2xl transition-all text-left leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {q}
                      <span className="absolute top-2 right-2 text-[10px] font-bold text-[var(--brand-primary)] bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 px-2 py-0.5 rounded-md shadow-sm">
                        복채 한 냥
                      </span>
                    </button>
                  ))}
                </div>
              </div>}
            </div>
          )}
        </div>
        {/* --- 꼬리질문 UI 끝 --- */}

        {!hanok && <div className="bg-[var(--bg-base)]/80 rounded-xl p-3 border border-[var(--border-default)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          {/* 실제 정책: 매일 00:00(KST) 기준으로 초기화됨(getKSTDayBounds). "내일 밤 12시"는 실제보다
              최대 하루 더 기다려야 하는 것처럼 보이는 잘못된 문구였어서, 실제 정책 그대로 표기한다. */}
          <span>✨ 매일 자정(00:00) 무료 사주 1회 갱신</span>
          <span className="text-[var(--brand-primary)] font-bold flex items-center gap-1"><CheckCircle2 size={12} /> 출석 완료</span>
        </div>}
      </div>
      {/* 📝 명식 확인/수정 아코디언 (접이식) */}
      <div className="bg-[var(--bg-surface)]/80 border border-[var(--border-default)] rounded-2xl overflow-hidden shadow-lg mt-4">
        {/* 토글 버튼 */}
        <button
          onClick={() => setShowResultForm(!showResultForm)}
          className="w-full flex justify-between items-center p-4 hover:bg-[var(--bg-hover)] transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="text-base">📝</span>
            <span className="text-sm font-bold text-[var(--text-muted)]">내 사주 명식 확인 및 수정</span>
          </div>
          <span className="text-[var(--brand-primary)] text-xs font-bold bg-[var(--brand-primary)]/10 border border-[var(--brand-primary)]/30 px-3 py-1.5 rounded-full transition-all">
            {showResultForm ? "접어두기 ▲" : "열어보기 ▼"}
          </span>
        </button>

        {/* 열렸을 때 보이는 입력 폼 (메인 입력창과 동일하게 구성) */}
        {showResultForm && (
          <div className="p-6 border-t border-[var(--border-default)] bg-[var(--bg-surface)]/90 space-y-6 animate-in slide-in-from-top-2">

            {/* ✨ 내 명식 자동 입력 버튼 */}
            {!!user && (
              <button
                type="button"
                onClick={onFetchMySavedInfo}
                disabled={isMyInfoLoading}
                className="w-full flex items-center justify-center gap-2 bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/60 text-[var(--brand-primary)] px-4 py-3 rounded-xl text-sm font-bold hover:bg-[var(--brand-primary)]/20 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isMyInfoLoading ? (
                  <span className="inline-flex items-center gap-2"><ButtonSpinner /> 처리 중...</span>
                ) : (
                  "✨ 내 사주 명식 자동 입력하기"
                )}
              </button>
            )}

            {/* 성함 */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">성함</label>
              <input type="text" value={userInfo.name} onChange={(e) => setUserInfo({ ...userInfo, name: e.target.value })} className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm focus:border-[var(--brand-primary)] outline-none" />
            </div>

            {/* 성별 & 양음력 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">성별</label>
                <div className="flex bg-[var(--bg-base)] p-1 rounded-xl border border-[var(--border-default)]">
                  {["남자", "여자"].map(g => (
                    <button key={g} onClick={() => setUserInfo({ ...userInfo, gender: g })} className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${userInfo.gender === g ? "bg-[var(--brand-primary)] text-[var(--text-on-brand)]" : "text-[var(--text-muted)]"}`}>{g}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">양력/음력</label>
                <div className="flex bg-[var(--bg-base)] p-1 rounded-xl border border-[var(--border-default)]">
                  {["양력", "음력"].map(c => (
                    <button key={c} onClick={() => setUserInfo({ ...userInfo, calendarType: c })} className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${userInfo.calendarType === c ? "bg-[var(--brand-primary)] text-[var(--text-on-brand)]" : "text-[var(--text-muted)]"}`}>{c}</button>
                  ))}
                </div>
              </div>
            </div>

            {/* 생년월일 */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">생년월일(6자리)</label>
              <input type="number" value={userInfo.birth} onChange={(e) => setUserInfo({ ...userInfo, birth: e.target.value })} className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm focus:border-[var(--brand-primary)] outline-none" />
            </div>

            {/* 태어난 시간 */}
            <div>
              <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">태어난 시간</label>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <button onClick={() => setUserInfo({ ...userInfo, isTimeKnown: false })} className={`py-3 rounded-xl text-sm font-bold border transition-all ${!userInfo.isTimeKnown ? "bg-[var(--brand-primary)]/20 border-[var(--brand-primary)] text-[var(--brand-primary-soft)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>? 시간 모름</button>
                <button onClick={() => setUserInfo({ ...userInfo, isTimeKnown: true })} className={`py-3 rounded-xl text-sm font-bold border transition-all ${userInfo.isTimeKnown ? "bg-[var(--brand-primary)]/20 border-[var(--brand-primary)] text-[var(--brand-primary-soft)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>🕒 시간 입력</button>
              </div>
              {userInfo.isTimeKnown && (
                <div className="grid grid-cols-2 gap-3">
                  <select value={userInfo.hour} onChange={(e) => setUserInfo({ ...userInfo, hour: e.target.value })} className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm outline-none">{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{i}시</option>)}</select>
                  <select value={userInfo.min} onChange={(e) => setUserInfo({ ...userInfo, min: e.target.value })} className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm outline-none">{Array.from({ length: 60 }, (_, i) => <option key={i} value={i}>{i}분</option>)}</select>
                </div>
              )}
            </div>
            {/* 결혼/자녀 유무 (수정 폼 추가) */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[var(--border-default)]/50">
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">결혼 유무</label>
                <div className="grid grid-cols-3 gap-1">
                  {["기혼", "연애", "싱글"].map((s) => (
                    <button key={s} type="button" onClick={() => setUserInfo({ ...userInfo, maritalStatus: s })}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all ${userInfo.maritalStatus === s ? "bg-[var(--brand-primary)] text-[var(--text-on-brand)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">자녀 유무</label>
                <div className="grid grid-cols-2 gap-1">
                  {["있음", "없음"].map((k) => (
                    <button key={k} type="button" onClick={() => setUserInfo({ ...userInfo, hasChildren: k })}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all ${userInfo.hasChildren === k ? "bg-[var(--brand-primary)] text-[var(--text-on-brand)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {/* 💖 접이식 폼 내부 파트너 정보 */}
            <div className="mt-6 pt-6 border-t border-[var(--border-default)]">
              <label className="block text-sm font-medium text-[var(--text-muted)] mb-4">❤️ 파트너/배우자 정보 (선택 · 짝사랑, 썸, 재회 모두 가능)</label>

              <div className="flex flex-wrap gap-2 mb-4">
                <button
                  type="button"
                  onClick={onFetchPartnerSavedInfo}
                  disabled={isPartnerInfoLoading}
                  className="text-xs bg-[var(--bg-elevated)] border border-[var(--text-muted)]/50 text-[var(--text-muted)] px-3 py-1.5 rounded-lg hover:bg-[var(--bg-elevated-alt)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPartnerInfoLoading ? (
                    <span className="inline-flex items-center gap-2"><ButtonSpinner /> 처리 중...</span>
                  ) : (
                    "✨ 자동 불러오기"
                  )}
                </button>
                <button
                  type="button"
                  onClick={onSavePartnerInfo}
                  className="text-xs bg-[var(--brand-primary)]/10 border border-[var(--brand-primary)]/50 text-[var(--brand-primary)] px-3 py-1.5 rounded-lg hover:bg-[var(--brand-primary)]/20"
                >
                  💾 파트너 정보 저장
                </button>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="파트너 성함"
                  value={partnerInfo.name}
                  onChange={(e) => setPartnerInfo({ ...partnerInfo, name: e.target.value })}
                  className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm"
                />

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex bg-[var(--bg-base)] p-1 rounded-xl border border-[var(--border-default)]">
                    {["남자", "여자"].map(g => (
                      <button key={g} onClick={() => setPartnerInfo({ ...partnerInfo, gender: g })} className={`flex-1 py-2.5 rounded-lg text-sm font-bold ${partnerInfo.gender === g ? "bg-[var(--brand-primary)] text-[var(--text-on-brand)]" : "text-[var(--text-muted)]"}`}>{g}</button>
                    ))}
                  </div>
                  <input
                    type="number"
                    placeholder="생년월일(6자리)"
                    value={partnerInfo.birth}
                    onChange={(e) => setPartnerInfo({ ...partnerInfo, birth: e.target.value })}
                    className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setPartnerInfo({ ...partnerInfo, isTimeKnown: false })} className={`py-3 rounded-xl text-sm font-bold border ${!partnerInfo.isTimeKnown ? "bg-[var(--brand-primary)]/20 border-[var(--brand-primary)] text-[var(--brand-primary-soft)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>? 시간 모름</button>
                  <button onClick={() => setPartnerInfo({ ...partnerInfo, isTimeKnown: true })} className={`py-3 rounded-xl text-sm font-bold border ${partnerInfo.isTimeKnown ? "bg-[var(--brand-primary)]/20 border-[var(--brand-primary)] text-[var(--brand-primary-soft)]" : "bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-muted)]"}`}>🕒 시간 입력</button>
                </div>

                {partnerInfo.isTimeKnown && (
                  <div className="grid grid-cols-2 gap-3">
                    <select value={partnerInfo.hour} onChange={(e) => setPartnerInfo({ ...partnerInfo, hour: e.target.value })} className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm">{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{i}시</option>)}</select>
                    <select value={partnerInfo.min} onChange={(e) => setPartnerInfo({ ...partnerInfo, min: e.target.value })} className="bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-[var(--text-body)] text-sm">{Array.from({ length: 60 }, (_, i) => <option key={i} value={i}>{i}분</option>)}</select>
                  </div>
                )}
              </div>
            </div>
            {/* 수정 완료 버튼 */}
            <button
              onClick={onFinishEditing}
              className="w-full mt-4 py-4 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-[var(--text-on-brand)] rounded-xl text-sm font-bold hover:shadow-[0_0_15px_rgba(212,175,55,0.3)] transition-all"
            >
              수정 완료 및 접기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
