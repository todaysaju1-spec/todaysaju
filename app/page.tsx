"use client";

import { useState, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { PORTONE_CHANNEL_KEY, PORTONE_KAKAOPAY_CHANNEL_KEY, PORTONE_STORE_ID, orderTitle, paymentHelp } from "@/lib/payment-order";
import { useRouter } from "next/navigation";
import { Star, Gift } from "lucide-react";
import { supabase } from "@/lib/supabase"; // Supabase 연동 클라이언트
import { calculateSaju, type SajuResult } from "ssaju";
import { safeGetItem, safeGetJSON, safeSetJSON, safeSetItem, safeSessionGetItem, safeSessionGetJSON, safeSessionRemoveItem, safeSessionSetItem, safeSessionSetJSON } from "@/lib/safe-storage";
import { getPartnerWebhookFields, hasPartnerBirthInput } from "@/lib/partner-saju-payload";
import { calculateSajuFromUserInfo } from "@/lib/saju-dashboard-utils";
import { readingChart, type ReadingChart } from "@/lib/reading-chart";
import { followSky, readSky, skyPrompt, stamp } from "@/lib/cheonun";
import { SavedSky } from "@/components/saju/Cheonundo";
import { DAILY_TOPIC, normalizeChoice, topicOptions, type TopicChoice } from "@/lib/topic-options";
import { artForReading } from "@/lib/reading-highlights";
import { portraitFor, wantsPortrait } from "@/lib/portrait";
import LifeGuide from "@/components/saju/LifeGuide";
import LifeBook from "@/components/saju/LifeBook";
import { lifeOverview } from "@/lib/saju-result-sections";
import ArtLibrary from "@/components/saju/ArtLibrary";
import { artKey, artSelection, type ArtReceipt } from "@/lib/art-library";
import { normalizeWork, type Work } from "@/lib/reading-story";
import { PREMIUM_MENU_KEY } from "@/lib/saju-dashboard-insights";
import { NEW_YEAR_MENU, NEW_YEAR_TITLE, newYearChart, newYearReference } from "@/lib/new-year-reading";
import { packageForShortage, ticketCost, lifePlans, intentCost, type LifePlan, type TicketPackage } from "@/lib/ticket-packages";
import BokchaeMenu from "@/components/screens/BokchaeMenu";
import { beginVisit, trackEvent, trackStage } from "@/lib/analytics";
import ButtonSpinner from "@/components/ButtonSpinner";
import { useToast } from "@/components/ToastProvider";
import SajuDashboard from "@/components/saju/SajuDashboard";
import LandingHero from "@/components/screens/LandingHero";
import LoginChoiceModal from "@/components/screens/LoginChoiceModal";
import SajuInputForm from "@/components/screens/SajuInputForm";
import AnalyzingScreen from "@/components/screens/AnalyzingScreen";
import HanokLoading from "@/components/screens/HanokLoading";
import ResultScreen from "@/components/screens/ResultScreen";
import FortuneMenuSection from "@/components/screens/FortuneMenuSection";
import SplashScreen from "@/components/screens/SplashScreen";
import MysticalSplash from "@/components/screens/MysticalSplash";
import HanokHouse, { type Scene, type Reading } from "@/components/screens/HanokHouse";
import { useHanok } from "@/components/Providers";
import { parseBirthFromForm } from "@/lib/saju-dashboard-utils";


const FREE_SAJU_TITLE = "오늘의 무료 사주";
const FREE_SAJU_TYPE = "free";
const FREE_SAJU_LIMIT_MESSAGE =
  "오늘의 무료 사주는 하루에 한 번만 제공됩니다. [사주 보관함]에서 오늘 받은 운세를 다시 확인해 보세요! 🍀";

const PARTNER_INFO_STORAGE_KEY = "saved_partner_info";
const SPLASH_DISMISSED_KEY = "todaysaju_splash_dismissed";
const AFTER_OAUTH_KEY = "todaysaju_after_oauth";
const CONSULT_RETURN_KEY = "todaysaju_consult_return";
const GUEST_PROOF_KEY = "todaysaju_free_visit";
const RETURN_TTL = 30*60*1000;
type GuestReading = {
  text:string; chart:ReadingChart|null; questions:string[]; reportId:string|null;
  info: {name:string;birth:string;hour:string;min:string;gender:string;calendarType:string;isTimeKnown:boolean;maritalStatus:string;hasChildren:string};
  day:string;
};
type ConsultationDraft = {
  choice?: TopicChoice;
  work?: Work;
  reading: Reading; topic: number; question: string; savedAt: number;
  guestReading?:GuestReading;
  followUp?:string;
  resumeResult?:boolean;
};
function makeConsultationDraft(draft: Omit<ConsultationDraft, "savedAt">): ConsultationDraft {
  return { ...draft, savedAt: Date.now() };
}
// 이용권이 부족해서 결제 화면으로 이동했다가 (특히 모바일 리디렉션 결제 후) 돌아왔을 때
// 원래 보고 있던 결과 화면과 하려던 질문을 복원하기 위한 스냅샷 키.
const PENDING_RESULT_SNAPSHOT_KEY = "todaysaju_pending_result_snapshot";

type PendingResultSnapshot = {
  free?: boolean;
  chart?: ReadingChart | null;
  consultation?: ConsultationDraft;
  sajuResultText: string;
  suggestedQuestions: string[];
  resultHistoryId: string | null;
  pendingPayment: unknown;
};

type FortuneMenuItem = {
  icon: string;
  title: string;
  desc: string;
  isFree?: boolean;
};

const FORTUNE_MENU_ITEMS: FortuneMenuItem[] = [
  { icon: "☀️", title: "오늘의 운세", desc: "오늘 하루의 기운" },
  { icon: "💭", title: "상대방 속마음", desc: "나를 향한 진짜 태도" },
  { icon: "⚡", title: "월별 풀이", desc: "주의할 날/기간" },
  { icon: "📈", title: "연도별 흐름", desc: "해마다의 기운" },
  { icon: "💼", title: "직업운", desc: "적합한 직업" },
  { icon: "💰", title: "금전/재물", desc: "돈 들어오는 시기" },
  { icon: "✨", title: "삶의 전환점", desc: "운이 바뀌는 시기" },
  { icon: "❤️", title: "연애/가족", desc: "관계의 흐름" },
  { icon: "🌿", title: "건강운", desc: "체력 관리 시기" },
  { icon: "⏳", title: "인생 흐름", desc: "지금 내 운의 위치" },
  { icon: "🏪", title: "사업운", desc: "창업과 동업, 사업 확장 시기" },
];

type StoredPartnerInfo = {
  name: string;
  birth: string;
  hour: string;
  min: string;
  gender: string;
  calendarType: string;
  isTimeKnown: boolean;
};

const savePartnerInfoToStorage = (info: StoredPartnerInfo) => {
  safeSetJSON(PARTNER_INFO_STORAGE_KEY, info);
};

const loadPartnerInfoFromStorage = (): StoredPartnerInfo | null => {
  return safeGetJSON<StoredPartnerInfo | null>(PARTNER_INFO_STORAGE_KEY, null);
};

const normalizeStoredPartnerInfo = (saved: StoredPartnerInfo): StoredPartnerInfo => ({
  name: saved.name || "",
  birth: saved.birth || "",
  hour: saved.hour || "12",
  min: saved.min || "00",
  gender: saved.gender || "여자",
  calendarType: saved.calendarType || "양력",
  isTimeKnown: saved.isTimeKnown ?? false,
});

const getKSTDayBounds = () => {
  const kstDateStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
  return {
    kstDateStr,
    start: `${kstDateStr}T00:00:00+09:00`,
    end: `${kstDateStr}T23:59:59.999+09:00`,
  };
};

const hasTodayFreeSajuInDB = async (userId: string): Promise<boolean> => {
  const { start, end } = getKSTDayBounds();
  const { data, error } = await supabase
    .from("saju_history")
    .select("id, title, type")
    .eq("user_id", userId)
    .gte("created_at", start)
    .lte("created_at", end);

  if (error) {
    console.error("무료 사주 중복 체크 에러:", error);
    return false;
  }

  return (data ?? []).some(
    (row) => row.title === FREE_SAJU_TITLE || row.type === FREE_SAJU_TYPE
  );
};

function localArt(userId: string) {
  const saved = safeGetJSON<ArtReceipt[]>("saju-art-v1:" + userId, []);
  return Array.isArray(saved) ? saved.filter(r => r?.item && typeof r.proof === "string").slice(0,100) : [];
}

async function loadArtLibrary() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("로그인이 필요합니다.");
  const response = await fetch("/api/saju/artwork/library", {
    method:"POST", headers:{Authorization:"Bearer " + session.access_token, "Content-Type":"application/json"},
    body: JSON.stringify({ receipts:localArt(session.user.id) }),
  });
  if (!response.ok) throw new Error("보관함을 불러오지 못했습니다.");
  return response.json();
}

type SajuWebhookResult =
  | { ok: true; data: { result_text: string; historyId?:string; artwork?: boolean; guestProof?:string; standardTicket?: number } }
  | { ok: false; status: number; error: string };

// n8n 웹훅을 브라우저에서 직접 호출하지 않고, 로그인 세션 + 무료/티켓 사용량 검증을 거치는 서버 API를 통해서만 호출합니다.
async function callSajuWebhook(payload: Record<string, unknown>): Promise<SajuWebhookResult> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const accessToken = session?.access_token;

  if (!accessToken) {
    return { ok: false, status: 401, error: "로그인이 필요합니다." };
  }

  const res = await fetch("/api/saju/webhook", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(payload),
  });

  const json = await res.json();

  if (!res.ok) {
    return { ok: false, status: res.status, error: json.error || "요청 처리 중 오류가 발생했습니다." };
  }

  if (json.artwork && json.receipt && session) {
    const receipt: ArtReceipt = json.receipt;
    const previous = localArt(session.user.id).filter(r => artKey(r.item) !== artKey(receipt.item));
    safeSetJSON("saju-art-v1:" + session.user.id, [receipt, ...previous].slice(0,100));
  }
  return { ok: true, data: json };
}

export default function TodaySajuLanding() {
  const router = useRouter();
  const { showToast } = useToast();
  // 화면 전환 스테이트: 로그인전 -> 정보입력 -> 분석중 -> 결과창(무료+꼬리질문)
  const hanok = useHanok();
  const [step, setStep] = useState<Scene>("login");
  const [reading, setReading] = useState<Reading>("daily");
  const [topic, setTopic] = useState(4);
  const [questionsByTopic, setQuestionsByTopic] = useState<Record<string, string>>({});
  const draftKey = reading === "theme" ? String(topic) : reading === "guide" ? "premium" : reading;
  const questionDraft = questionsByTopic[draftKey] ?? "";
  const setQuestionDraft = (value: string, key = draftKey) =>
    setQuestionsByTopic(previous => ({ ...previous, [key]: value }));
  const [showArtLibrary, setShowArtLibrary] = useState(false);
  const [storedWork, setWork] = useState<Work>({});
  const [storedChoice, setChoice] = useState<TopicChoice>();
  const category = reading === "theme" ? FORTUNE_MENU_ITEMS[topic].title : reading === "daily" ? DAILY_TOPIC : "";
  const choice = normalizeChoice(category, storedChoice);
  const work = topicOptions(category) ? {} : storedWork;
  const readingArt = (result: SajuResult, category = "오늘의 사주") => {
    if (!hanok) return;
    const topic = artForReading(category, questionDraft, work, choice);
    const chart = readingChart(result, userInfo.isTimeKnown && userInfo.hour !== "99", false, work, true);
    return artSelection({ ...chart, ...topic, portrait: category === choice.category ? portraitFor(chart, choice) : undefined }, topic.wish);
  };
  const consultation = { reading, topic, work, choice, question: questionDraft };
  function restoreConsultation(draft?: ConsultationDraft | null) {
    if (!draft || Date.now() - draft.savedAt > 30 * 60 * 1000) return;
    if (["daily", "theme", "premium", "guide", "newYear"].includes(draft.reading)) setReading(draft.reading);
    if (Number.isInteger(draft.topic) && FORTUNE_MENU_ITEMS[draft.topic]) setTopic(draft.topic);
    if (typeof draft.question === "string") {
      const key = draft.reading === "theme" ? String(draft.topic) : draft.reading === "guide" ? "premium" : draft.reading;
      setQuestionsByTopic({[key]: draft.question.slice(0, 200)});
    }
    setWork(normalizeWork(draft.work));
    setChoice(draft.choice);
  }
  const navigateHouse = (next: Scene) => {
    if (next === "consult" && reading === "chart") setReading("daily");
    if (next === "login") {
      setQuestionsByTopic({});
      setWork({});
      setChoice(undefined);
      setReading("daily");
    }
    setStep(next);
  };
  
  // 유저 상태 (결혼/자녀/시간모름 옵션 추가)
  const [userInfo, setUserInfo] = useState({
    name: "",
    birth: "",
    hour: "12",
    min: "00",
    gender: "남자",
    calendarType: "양력", // 양력, 음력
    isTimeKnown: false,   // 시간 입력 여부
    maritalStatus: "싱글",  // 기혼, 연애, 싱글
    hasChildren: "없음",   // 있음, 없음
  });
  const [user, setUser] = useState<any>(null);
  const [standardTicket, setStandardTicket] = useState(0);
  const [hasUsedDailyFree, setHasUsedDailyFree] = useState(false);
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [loadingText, setLoadingText] = useState("명식(命式)을 세우고 타고난 기운의 흐름을 짚어보고 있습니다.\n(예상 소요 시간: 1~2분)");
  const [sajuResultText, setSajuResultText] = useState("");
  const [resultChart, setResultChart] = useState<ReadingChart | null>(null);
  const [freeResult,setFreeResult] = useState(false);
  const continuedReading=useRef<{member:string;report:GuestReading}|null>(null);
  const currentAccount=useRef<string|null>(null);
  // 결과 공유 시 실제 풀이 내용이 보이는 /report/[id] 링크를 만들기 위해, 방금 저장한 saju_history 행의 id를 들고 있는다.
  const [resultHistoryId, setResultHistoryId] = useState<string | null>(null);
  // 꼬리질문이 이전 꼬리질문의 답변을 전혀 모른 채(메인 결과만 보고) 생성되던 문제를 줄이기 위해,
  // 같은 결과 화면에서 오간 질문/답변을 순서대로 쌓아두고 다음 꼬리질문 요청에 함께 실어 보낸다.
  // (n8n 워크플로우가 이 필드를 실제로 활용하도록 반영하는 건 이 저장소 밖의 작업이 필요할 수 있다.)
  const [followUpHistory, setFollowUpHistory] = useState<{ question: string; answer: string }[]>([]);
  // 💡 [추가] 랜덤 별자리 데이터를 담을 state
const [stars, setStars] = useState<any[]>([]);

// 첫 진입 시 풀스크린 스플래시 노출 여부 (테마별로 다른 스플래시를 보여준다).
// 서버 렌더링 시점엔 항상 null로 시작해서(하이드레이션 불일치 방지),
// 클라이언트에서 마운트되자마자(paint 직전) app/layout.tsx가 SSR로 심어둔
// <html data-theme>를 읽어 필요할 때만 켠다 — /api/theme fetch를 기다리지 않아 깜빡임이 없다.
const [splashMode, setSplashMode] = useState<"dark" | "light" | "character" | null>(null);
const [initialHeroImageUrl, setInitialHeroImageUrl] = useState("");
const [showLandingHeroVisual, setShowLandingHeroVisual] = useState(true);

useLayoutEffect(() => {
  if (hanok) return;
  const mode = document.documentElement.getAttribute("data-theme");
  if (mode === "dark" || mode === "light" || mode === "character") {
    setInitialHeroImageUrl(document.documentElement.getAttribute("data-hero-image") || "");
    if (safeGetItem(SPLASH_DISMISSED_KEY) === "1") {
      setSplashMode(null);
      setShowLandingHeroVisual(true);
      return;
    }
    setSplashMode(mode);
    setShowLandingHeroVisual(false);
  }
}, [hanok]);

  const dismissSplash = () => {
    safeSetItem(SPLASH_DISMISSED_KEY, "1");
    setSplashMode(null);
  };

  const scrollToInputForm = () => {
    window.requestAnimationFrame(() => {
      document.getElementById("saju-input-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

// 테넌트 테마(다크/라이트/캐릭터) — 캐릭터 모드일 때 이미지 URL을 표시하기 위해 조회
const [tenantTheme, setTenantTheme] = useState<{
  mode: "dark" | "light" | "character";
  characterHeroImageUrl: string | null;
  characterLoadingImageUrl: string | null;
  characterResultImageUrl: string | null;
} | null>(null);
// 꼬리질문 상태 (새로 추가)
const [selectedQuestion, setSelectedQuestion] = useState("");
const [followUpResult, setFollowUpResult] = useState("");
const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);
const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
const displayReading = (text: string, result?: SajuResult, options?: { yearly?: boolean; artwork?: boolean; category?: string;free?:boolean; lifePlan?: LifePlan }) => {
  setFreeResult(options?.free===true);
  const chart = result && readingChart(result, userInfo.isTimeKnown && userInfo.hour !== "99", options?.yearly, work, options?.artwork === true);
  setResultChart(chart ? {
    ...chart,
    lifePlan: options?.lifePlan,
    ...(options?.artwork && artForReading(options.category ?? "오늘의 사주", questionDraft, work, choice)),
    portrait: options?.category === choice.category ? portraitFor(chart, choice) : undefined,
  } : null);
  const [main, next = ""] = text.split("@@@");
  setSajuResultText(stamp(main.trim(),readSky(text)));
  setSuggestedQuestions(next.split("||").map(q => q.trim()).filter(Boolean).slice(0, 5));
};
const [showPartner, setShowPartner] = useState(false);
const [partnerInfo, setPartnerInfo] = useState({ 
  name: "", 
  birth: "", 
  hour: "12", 
  min: "00", 
  gender: "남자", 
  calendarType: "양력",
  isTimeKnown: false
});
// 어떤 메뉴를 얼마에 결제할지 담아두는 '장바구니' 역할입니다.
const [pendingPayment, setPendingPayment] = useState<any>(null);
// 이용권이 부족해서 구매창으로 넘어갈 때, 원래 하려던 작업(pendingPayment)을 잃어버리지 않도록
// 별도로 들고 있는다. 결제가 끝나면(성공/취소/실패 모두) 이 값으로 pendingPayment를 복원한다.
const [chargeModalIntent, setChargeModalIntent] = useState<any>(null);
const [showGuestModal, setShowGuestModal] = useState(false);
// 🎟️ 오늘의 무료 사주 중복 사용 시 티켓 차감 모달
const [isAlreadyUsedModalOpen, setIsAlreadyUsedModalOpen] = useState(false);
const [isTicketProcessing, setIsTicketProcessing] = useState(false);
const [showEmailLoginModal, setShowEmailLoginModal] = useState(false);
// 🚪 랜딩 히어로의 "지금 운세 보기" 버튼을 누르면 뜨는 로그인 방법 선택 모달
const [showLoginChoiceModal, setShowLoginChoiceModal] = useState(false);
const [emailInput, setEmailInput] = useState("");
const [passwordInput, setPasswordInput] = useState("");
// 🗂️ 보관함 전용 상태 모음
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<any>(null); // 리스트에서 클릭한 상세 내역
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  type LoadingAction =
    | "google"
    | "kakao"
    | "email"
    | "history"
    | "myInfo"
    | "partnerInfo"
    | "analyze"
    | "portone"
    | "portone-kakao"
    | "pending"
    | "menu"
    | "premium"
    | "guestSession";

  const [loadingAction, setLoadingAction] = useState<LoadingAction | null>(null);
  const isLoading = (action: LoadingAction) => loadingAction === action;
  const isAnyActionLoading = loadingAction !== null;
  // 익명 게스트 세션이 아니라 실제(카카오/구글/이메일) 계정으로 로그인된 경우에만 true.
  // 마이페이지/보관함/꼬리질문/프리미엄 등 "회원가입이 필요한" 기능은 이 값으로 게이트한다.
  const isRealUser = !!user && !user.is_anonymous;
  const visitStarted = useRef(false);
  useEffect(() => {
    if (!hanok || visitStarted.current) return;
    visitStarted.current = true;
    const adminReturn = Number(safeSessionGetItem("saju_admin_google_return"));
    if (adminReturn && Date.now() - adminReturn < RETURN_TTL) return;
    beginVisit(!!(safeSessionGetItem(AFTER_OAUTH_KEY) || safeSessionGetItem(PENDING_RESULT_SNAPSHOT_KEY)));
  }, [hanok]);
  useEffect(() => {
    if (!hanok) return;
    if (step === "consult") trackStage("consult");
    if (step === "input" && reading === "daily" && !hasUsedDailyFree) trackStage("free_input");
  }, [hanok, step, reading, hasUsedDailyFree]);
  useEffect(() => {
    if (hanok && (showLoginChoiceModal || showGuestModal)) trackStage("login_prompt");
  }, [hanok, showLoginChoiceModal, showGuestModal]);

  const renderLoadingContent = (action: LoadingAction, label: ReactNode) =>
    isLoading(action) ? (
      <span className="inline-flex items-center justify-center gap-2">
        <ButtonSpinner />
        처리 중...
      </span>
    ) : (
      label
    );
 // 복채 충전용 상태 추가
  const [selectedPackage, setSelectedPackage] = useState<TicketPackage | null>(null);
  const [showSajuDashboard, setShowSajuDashboard] = useState(false);
  const [dashboardSajuResult, setDashboardSajuResult] = useState<SajuResult | null>(null);

  const pendingCost = intentCost(pendingPayment?.type, pendingPayment?.payload?.title === NEW_YEAR_TITLE);
  const pendingBalance = standardTicket;
  const chargeCost = intentCost(chargeModalIntent?.type, chargeModalIntent?.payload?.title === NEW_YEAR_TITLE);
  const shortage = chargeModalIntent ? Math.max(0, chargeCost.amount - standardTicket) : 0;
  // (기존 코드) 꼬리질문 상태 아래나 편한 곳에 추가해 주세요!
  const [showResultForm, setShowResultForm] = useState(false); // 👈 결과창 접이식 폼 스위치
  const [isAgreed, setIsAgreed] = useState(false);
  const profileBootstrappedRef = useRef(false);

  const applySavedProfile = async (
    userId: string,
    options?: { silent?: boolean },
  ): Promise<{ loaded: boolean; info?: typeof userInfo }> => {
    try {
      const { data } = await supabase.from("user_profiles").select("*").eq("id", userId).single();

      if (data && data.birth_date) {
        const nextInfo = {
          name: data.display_name || "",
          birth: data.birth_date || "",
          hour: data.birth_hour || "12",
          min: data.birth_min || "00",
          gender: data.gender || "남자",
          calendarType: data.calendar_type || "양력",
          maritalStatus: data.marital_status || "싱글",
          hasChildren: data.has_children || "없음",
          isTimeKnown: data.birth_hour !== "99",
        };
        setUserInfo(nextInfo);
        if (!options?.silent) {
          showToast("✨ 저장된 사주 명식을 불러왔습니다.", "success");
        }
        return { loaded: true, info: nextInfo };
      }

      if (!options?.silent) {
        showToast(
          "아직 저장된 사주 정보가 없습니다.\n최초 1회 사주를 분석하시면 정보가 자동 저장됩니다!",
          "info",
        );
      }
      return { loaded: false };
    } catch (err) {
      console.error("내 정보 불러오기 실패:", err);
      if (!options?.silent) {
        showToast("정보를 불러오는 중 오류가 발생했습니다.", "error");
      }
      return { loaded: false };
    }
  };

  // 🪄 내 사주 명식 자동 불러오기
  const fetchMySavedInfo = async () => {
    if (!user) {
      showToast("로그인 후 이용 가능합니다!", "warning");
      return;
    }
    if (isAnyActionLoading) return;

    setLoadingAction("myInfo");
    try {
      await applySavedProfile(user.id);
    } finally {
      setLoadingAction(null);
    }
  };

  // 🪄 파트너 사주 명식 자동 불러오기
  const fetchPartnerSavedInfo = async () => {
    if (!user) {
      showToast("로그인 후 이용 가능합니다!", "warning");
      return;
    }
    if (isAnyActionLoading) return;

    setLoadingAction("partnerInfo");
    try {
      const { data } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();

      if (data && data.partner_birth) {
        const loadedPartner = normalizeStoredPartnerInfo({
          name: data.partner_name || "",
          birth: data.partner_birth || "",
          hour: data.partner_hour || "12",
          min: data.partner_min || "00",
          gender: data.partner_gender || "여자",
          calendarType: data.partner_calendar_type || "양력",
          isTimeKnown: data.partner_is_time_known || false,
        });
        setPartnerInfo(loadedPartner);
        savePartnerInfoToStorage(loadedPartner);
        setShowPartner(true);
        showToast("✨ 저장된 파트너 정보를 불러왔습니다.", "success");
      } else {
        showToast("아직 저장된 파트너 정보가 없습니다.\n분석 시 파트너 정보를 입력하시면 자동 저장됩니다!", "info");
      }
    } catch (err) {
      console.error("파트너 정보 불러오기 실패:", err);
      showToast("정보를 불러오는 중 오류가 발생했습니다.", "error");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSavePartnerInfo = () => {
    if (!partnerInfo.name?.trim() && !partnerInfo.birth?.trim()) {
      showToast("저장할 파트너 정보를 입력해 주세요.", "warning");
      return;
    }
    savePartnerInfoToStorage(partnerInfo);
    showToast("💾 파트너 정보가 저장되었습니다.", "success");
  };

  const fetchMyTickets = async (userId: string) => {
    const { data } = await supabase
      .from("user_profiles")
      .select("standard_ticket")
      .eq("id", userId)
      .single();

    if (data && userId===currentAccount.current) {
      setStandardTicket(data.standard_ticket ?? 0);
    }
  };

  const syncDailyFreeStatus = async (userId: string) => {
    const used = await hasTodayFreeSajuInDB(userId);
    if (userId!==currentAccount.current) return;
    setHasUsedDailyFree(used || (continuedReading.current?.member===userId && continuedReading.current.report.day===getKSTDayBounds().kstDateStr));
    if (used) {
      safeSetItem(`free_saju_${userId}`, getKSTDayBounds().kstDateStr);
    }
  };

  // Re-reading today's existing report never calls the AI or starts a purchase.
  function restoreFree(report:GuestReading,question?:string) {
    setSajuResultText(report.text);
    setResultChart(report.chart);
    setResultHistoryId(report.reportId);
    setSuggestedQuestions(report.questions);
    setFollowUpHistory([]);
    setSelectedQuestion(question??"");
    setFollowUpResult("");
    setShowResultForm(false);
    setFreeResult(true);
    setReading("daily");
    setStep("result");
    if(question)setPendingPayment({type:"followup",title:"추가 질문",payload:question});
  }
  const reopenToday = async () => {
    if (isAnyActionLoading || !user?.id) return;
    const prior=continuedReading.current;
    if(prior && prior.member===user.id && prior.report.day===getKSTDayBounds().kstDateStr){
      setUserInfo(prior.report.info);
      restoreFree(prior.report);
      return;
    }
    const { start, end } = getKSTDayBounds();
    setLoadingAction("history");
    try {
      const history = supabase.from("saju_history")
        .select("id, title, type, content")
        .eq("user_id", user.id)
        .or(`type.eq.${FREE_SAJU_TYPE},title.eq.${FREE_SAJU_TITLE}`);
      const query = history.gte("created_at", start).lte("created_at", end);
      const { data, error } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      if (!data?.content) {
        setHasUsedDailyFree(false);
        showToast("저장된 풀이를 찾지 못했어요. 상담을 다시 선택해 주세요.", "info");
        return;
      }
      displayReading(data.content,undefined,{free:true});
      setResultHistoryId(data.id);
      setFollowUpHistory([]);
      setFollowUpResult("");
      setSelectedQuestion("");
      setShowResultForm(false);
      setReading("daily");
      setStep("result");
    } catch {
      showToast("저장된 풀이를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setLoadingAction(null);
    }
  };

  const syncUserEmail = async (authUser: {
    id: string;
    email?: string | null;
    user_metadata?: { email?: string };
  }) => {
    const authEmail = authUser.email || authUser.user_metadata?.email;
    if (!authEmail) return;

    const { data: profile, error: fetchError } = await supabase
      .from("user_profiles")
      .select("email")
      .eq("id", authUser.id)
      .maybeSingle();

    if (fetchError) {
      console.error("이메일 동기화 조회 에러:", fetchError);
      return;
    }

    if (profile?.email) return;

    if (!profile) {
      const { error } = await supabase.from("user_profiles").upsert({
        id: authUser.id,
        email: authEmail,
      });
      if (error) console.error("이메일 동기화 upsert 에러:", error);
      return;
    }

    const { error } = await supabase
      .from("user_profiles")
      .update({ email: authEmail })
      .eq("id", authUser.id);

    if (error) console.error("이메일 동기화 update 에러:", error);
  };

// 💡 [추가] 브라우저에 화면이 뜬(마운트 된) 직후에만 랜덤 값을 계산합니다.
useEffect(() => {
  if (hanok) return;
  const generatedStars = [...Array(35)].map(() => ({
    width: Math.random() * 3 + 1 + 'px',
    height: Math.random() * 3 + 1 + 'px',
    top: Math.random() * 100 + '%',
    left: Math.random() * 100 + '%',
    '--duration': Math.random() * 3 + 2 + 's',
    '--delay': Math.random() * 2 + 's',
  }));
  setStars(generatedStars);
}, [hanok]);

useEffect(() => {
  if (hanok) return;
  fetch("/api/theme")
    .then((res) => res.json())
    .then((json) => {
      if (json?.data) {
        setTenantTheme({
          mode: json.data.mode,
          characterHeroImageUrl: json.data.characterHeroImageUrl,
          characterLoadingImageUrl: json.data.characterLoadingImageUrl,
          characterResultImageUrl: json.data.characterResultImageUrl,
        });
      }
    })
    .catch(() => {});
}, [hanok]);

useEffect(() => {
  const savedPartner = loadPartnerInfoFromStorage();
  if (!savedPartner) return;

  const normalized = normalizeStoredPartnerInfo(savedPartner);
  setPartnerInfo(normalized);
  if (normalized.name || normalized.birth) {
    setShowPartner(true);
  }
}, []);

useEffect(() => {
  if (!partnerInfo.name?.trim() && !partnerInfo.birth?.trim()) return;
  savePartnerInfoToStorage(partnerInfo);
}, [partnerInfo]);

useEffect(() => {
  // Supabase sends INITIAL_SESSION after it finishes processing an OAuth redirect.
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
    const id=session?.user.id ?? null;
    if(currentAccount.current!==id) {
      currentAccount.current=id;
      setStandardTicket(0);
      setHasUsedDailyFree(false);
      continuedReading.current=null;
    }
    setUser(session?.user || null);
    if (session?.user) {
      // Keep auth operations out of the session callback's lock.
      setTimeout(()=>{
        if(currentAccount.current!==session.user.id)return;
        void fetchMyTickets(session.user.id);
        void syncDailyFreeStatus(session.user.id);
        void syncUserEmail(session.user);
      },0);
    }
    if(event==="INITIAL_SESSION" && hanok && (!session?.user || session.user.is_anonymous)
      && safeSessionGetItem(AFTER_OAUTH_KEY)==="input"){
      const draft = safeSessionGetJSON<ConsultationDraft|null>(CONSULT_RETURN_KEY,null);
      safeSessionRemoveItem(AFTER_OAUTH_KEY);
      safeSessionRemoveItem(CONSULT_RETURN_KEY);
      if(draft && Date.now()-draft.savedAt<RETURN_TTL){
        restoreConsultation(draft);
        if(draft.guestReading) setUserInfo(draft.guestReading.info);
        if(draft.resumeResult && draft.guestReading){
          restoreFree(draft.guestReading);
          setSelectedQuestion(draft.followUp??"");
          setShowGuestModal(true);
        }else setStep("consult");
        showToast("로그인이 완료되지 않았어요. 이어서 다시 로그인해 주세요.","warning");
      }
    }
  });

  return () => subscription.unsubscribe();
}, [hanok,showToast]);

useEffect(() => {
  if (!user?.id || user.is_anonymous) {
    profileBootstrappedRef.current = false;
    return;
  }
  if (profileBootstrappedRef.current) return;
  profileBootstrappedRef.current = true;
  const adminLogin = Number(safeSessionGetItem("saju_admin_google_return"));
  safeSessionRemoveItem("saju_admin_google_return");
  if(adminLogin && Date.now()-adminLogin<RETURN_TTL){
    router.replace("/admin");
    return;
  }

  const afterOauth = safeSessionGetItem(AFTER_OAUTH_KEY) === "input";
  if (afterOauth) {
    if (hanok) trackStage("login_done");
    safeSessionRemoveItem(AFTER_OAUTH_KEY);
    setSplashMode(null);
    setShowLoginChoiceModal(false);
    setShowGuestModal(false);
    if (hanok) {
      const draft = safeSessionGetJSON<ConsultationDraft | null>(CONSULT_RETURN_KEY, null);
      safeSessionRemoveItem(CONSULT_RETURN_KEY);
      const proof=safeSessionGetItem(GUEST_PROOF_KEY);
      safeSessionRemoveItem(GUEST_PROOF_KEY);
      if(proof)void trackEvent("guest_returned",{proof});
      if(draft && Date.now()-draft.savedAt<=RETURN_TTL){
        restoreConsultation(draft);
        const report=draft.guestReading;
        if(report?.text){
          continuedReading.current={member:user.id,report};
          if(report.day===getKSTDayBounds().kstDateStr)setHasUsedDailyFree(true);
          setUserInfo(report.info);
          if(draft.resumeResult)restoreFree(report,draft.followUp);
          else setStep("consult");
          return;
        }
      }
    }
    setStep(hanok ? "consult" : "input");
  }

  void (async () => {
    const { loaded } = await applySavedProfile(user.id, { silent: true });
    if (loaded) {
      setSplashMode(null);
      if (!hanok) setStep("input");
      setIsAgreed(true);
    } else if (afterOauth && !hanok) {
      setStep("input");
    }
  })();
}, [user, hanok,router]);

useEffect(() => {
  if (step === "analyzing" || step === "result") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}, [step]);


// 이용권 부족 → 구매 화면 → (모바일은 결제사 페이지로 리디렉션되었다가) 복귀 흐름에서
// 원래 보고 있던 결과와 하려던 질문을 잃지 않도록, 마운트 시 저장된 스냅샷이 있으면 복원한다.
// 결제 성공/취소/실패 모두 이 스냅샷을 지우지 않고 "/"로 돌아오므로, 여기서 한 번에 처리된다.
useEffect(() => {
  const snapshot = safeSessionGetJSON<PendingResultSnapshot | null>(PENDING_RESULT_SNAPSHOT_KEY, null);
  if (!snapshot) return;

  safeSessionRemoveItem(PENDING_RESULT_SNAPSHOT_KEY);
  if (hanok && snapshot.consultation) {
    // The visitor must review the birth details again after a full-page payment redirect.
    restoreConsultation(snapshot.consultation);
    setStep("input");
    return;
  }
  setSajuResultText(snapshot.sajuResultText);
  setFreeResult(snapshot.free===true);
  setResultChart(snapshot.chart ?? null);
  setSuggestedQuestions(snapshot.suggestedQuestions);
  setResultHistoryId(snapshot.resultHistoryId);
  setStep(hanok && !snapshot.sajuResultText ? "input" : "result");
  if (snapshot.pendingPayment) {
    // 구매가 성공했든 취소/실패했든, 다시 "이용권 사용하시겠습니까?" 확인창을 띄운다.
    // (요청사항: 결제 성공 후 확인 없이 자동으로 차감하지 않는다.)
    setPendingPayment(snapshot.pendingPayment);
  }
}, [hanok]);

// 로그아웃 함수
const handleLogout = async () => {
  safeSessionRemoveItem(CONSULT_RETURN_KEY);
  safeSessionRemoveItem(GUEST_PROOF_KEY);
  safeSessionRemoveItem(AFTER_OAUTH_KEY);
  safeSessionRemoveItem(PENDING_RESULT_SNAPSHOT_KEY);
  continuedReading.current=null;
  setFreeResult(false);
  await supabase.auth.signOut();
  setUser(null);
  setShowHistoryModal(false);
  setSelectedHistory(null);
  navigateHouse("login");
  setUserInfo(prev => ({ ...prev, name: "", birth: "", hour: "12", min: "00", isTimeKnown: false }));
  setIsAgreed(false);
  setSajuResultText("");
  setResultChart(null);
  setFollowUpResult("");
  alert("로그아웃 되었습니다.");
};

const WITHDRAW_CONFIRM_MESSAGE =
  "⚠️ 정말 회원 탈퇴하시겠습니까?\n\n• 보유 중인 복채가 모두 소멸됩니다.\n• 저장된 사주 보관함 내역이 초기화됩니다.\n• 탈퇴 후 재가입하셔도 기존 티켓은 복구되지 않습니다.\n\n정말 탈퇴를 진행하시려면 [확인]을 눌러주세요.";

const handleWithdraw = async () => {
  if (!isRealUser) return;
  if (!window.confirm(WITHDRAW_CONFIRM_MESSAGE)) return;

  setIsWithdrawing(true);
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      alert("세션이 만료되었습니다. 다시 로그인해 주세요.");
      return;
    }

    const res = await fetch("/api/withdraw", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ userId: user.id }),
    });

    const result = await res.json();
    if (!res.ok) {
      alert(result.error || "탈퇴 처리 중 오류가 발생했습니다.");
      return;
    }

    await supabase.auth.signOut();
    setUser(null);
    setShowHistoryModal(false);
    setSelectedHistory(null);
    setHistoryList([]);
    setStandardTicket(0);
    setStep("login");
    router.replace("/");
  } catch (err) {
    console.error("회원 탈퇴 에러:", err);
    alert("탈퇴 처리 중 오류가 발생했습니다.");
  } finally {
    setIsWithdrawing(false);
  }
};

// 💾 [사주 기록] 분석 결과를 saju_history에 새 행으로 INSERT (계정 프로필과 무관)
// 성공 시 삽입된 행의 id를 반환한다 — 결과 공유 링크(/report/[id])를 만드는 데 사용.
const saveSajuHistory = async (type: string, title: string, content: string, userId = user?.id): Promise<string | null> => {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('saju_history')
    .insert({
      user_id: userId,
      type: type,
      title: title,
      content: content
    })
    .select('id')
    .single();
  if (error) {
    console.error("사주 내역 저장 실패:", error);
    return null;
  }
  return data?.id ?? null;
};

// 👤 [회원 정보] 내 계정 프로필(user_profiles) 저장
// 지인 사주를 볼 때 입력한 이름/생년월일이 내 프로필을 덮어쓰지 않도록,
// 저장된 프로필이 없거나(최초 1회) 저장된 이름과 동일할 때(=본인 명식)만 반영합니다.
const saveMyProfile = async (userId: string) => {
  const { data: existingProfile } = await supabase
    .from('user_profiles')
    .select('display_name, birth_date')
    .eq('id', userId)
    .maybeSingle();

  const isFirstTime = !existingProfile?.birth_date;
  const isOwnerInfo = existingProfile?.display_name === userInfo.name;

  // 이미 내 명식이 저장되어 있는데 다른 사람 이름이 입력된 경우 → 프로필 그대로 유지
  if (!isFirstTime && !isOwnerInfo) return;

  const { error } = await supabase.from('user_profiles').upsert({
    id: userId,
    display_name: userInfo.name,
    birth_date: userInfo.birth,
    birth_hour: userInfo.hour,
    birth_min: userInfo.min,
    gender: userInfo.gender,
    marital_status: userInfo.maritalStatus,
    has_children: userInfo.hasChildren,
    partner_name: hasPartnerBirthInput(partnerInfo) ? partnerInfo.name : null,
    partner_birth: hasPartnerBirthInput(partnerInfo) ? partnerInfo.birth : null,
    partner_gender: hasPartnerBirthInput(partnerInfo) ? partnerInfo.gender : null,
    partner_hour: hasPartnerBirthInput(partnerInfo) ? partnerInfo.hour : null,
    partner_min: hasPartnerBirthInput(partnerInfo) ? partnerInfo.min : null,
    partner_calendar_type: hasPartnerBirthInput(partnerInfo) ? partnerInfo.calendarType : null,
    partner_is_time_known: hasPartnerBirthInput(partnerInfo) ? partnerInfo.isTimeKnown : false
  });

  if (error) {
    console.error("프로필 저장 에러 상세 내역:", error);
  }
};

// 🗂️ [수정] DB에서 내 사주 기록을 가져오는 함수 (안전성 강화 버전)
const fetchMyHistory = async () => {
  if (!isRealUser) {
    setShowGuestModal(true);
    return;
  }
  if (isAnyActionLoading) return;

  setLoadingAction("history");
  try {
    await fetchMyTickets(user.id);

    const history=()=>supabase.from("saju_history")
      .select("id,title,type,content,created_at").eq("user_id",user.id)
      .order("created_at",{ascending:false}).order("id");
    const recent=await history();
    if(recent.error)throw recent.error;
    const all=new Map(recent.data.map(row=>[row.id,row]));
    // Older books can fall outside the first PostgREST page of routine readings.
    if(recent.data.length>=1000){
      for(let i=0; ;i+=100){
        const batch=await history().eq("type","premium").eq("title",lifePlans.guide.title).range(i,i+99);
        if(batch.error)throw batch.error;
        batch.data.forEach(row=>all.set(row.id,row));
        if(batch.data.length<100)break;
      }
    }
    setHistoryList([...all.values()].sort((a,b)=>Number(b.title===lifePlans.guide.title)-Number(a.title===lifePlans.guide.title)));
    setShowHistoryModal(true);
  } catch (err) {
    console.error("보관함 실행 중 예외 발생:", err);
    alert("보관함을 불러오는 중 오류가 발생했습니다.");
  } finally {
    setLoadingAction(null);
  }
};

  // OAuth may select an existing account with a different user id. Resume only the
  // current free reading in this tab. Never load another user's records by id.
  const saveLoginDestination = () => {
    if (hanok) trackStage("login_start");
    safeSessionRemoveItem("saju_admin_google_return");
    if(!safeSessionSetItem(AFTER_OAUTH_KEY, "input")){
      showToast("상담을 이어가려면 브라우저 저장 기능을 허용해 주세요.","warning");
      return false;
    }
    if (hanok) {
      const draft = makeConsultationDraft(consultation);
      if(user?.is_anonymous && freeResult && sajuResultText){
        draft.guestReading={text:sajuResultText,questions:suggestedQuestions,chart:resultChart,
          reportId:resultHistoryId,info:userInfo,day:getKSTDayBounds().kstDateStr};
        draft.resumeResult=step==="result";
        if(step==="result" && selectedQuestion && showGuestModal)draft.followUp=selectedQuestion;
      }
      if(!safeSessionSetJSON(CONSULT_RETURN_KEY, draft)){
        safeSessionRemoveItem(AFTER_OAUTH_KEY);
        safeSessionRemoveItem(CONSULT_RETURN_KEY);
        showToast("이 브라우저에서 상담을 임시 저장할 수 없어요. 브라우저 저장 기능을 허용해 주세요.","warning");
        return false;
      }
    }
    return true;
  };

  const handleGoogleLogin = async () => {
    if (isAnyActionLoading) return;
    setLoadingAction("google");
    try {
      if(!saveLoginDestination())return;
      const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = !hanok && user?.is_anonymous
        ? await supabase.auth.linkIdentity({ provider: "google", options: { redirectTo } })
        : await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });

      if (error) {
        console.error("로그인 에러:", error.message);
        safeSessionRemoveItem(AFTER_OAUTH_KEY);
        safeSessionRemoveItem(CONSULT_RETURN_KEY);
        showToast("구글 로그인에 실패했어요. 다시 시도해 주세요.", "error");
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleKakaoLogin = async () => {
    if (isAnyActionLoading) return;
    setLoadingAction("kakao");
    try {
      if(!saveLoginDestination())return;
      const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error } = !hanok && user?.is_anonymous
        ? await supabase.auth.linkIdentity({ provider: "kakao", options: { redirectTo } })
        : await supabase.auth.signInWithOAuth({ provider: "kakao", options: { redirectTo } });
      if (error) {
        console.error("카카오 로그인 에러:", error.message);
        safeSessionRemoveItem(AFTER_OAUTH_KEY);
        safeSessionRemoveItem(CONSULT_RETURN_KEY);
        alert("카카오 로그인 연동 중 문제가 발생했습니다.");
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCloseEmailLoginModal = () => {
    setShowEmailLoginModal(false);
    setEmailInput("");
    setPasswordInput("");
  };

  const handleEmailLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!emailInput.trim() || !passwordInput) {
      alert("이메일과 비밀번호를 입력해 주세요.");
      return;
    }
    if (isAnyActionLoading) return;

    setLoadingAction("email");
    try {
      if(hanok && !saveLoginDestination())return;
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput.trim(),
        password: passwordInput,
      });

      if (error || !data.session) {
        safeSessionRemoveItem(AFTER_OAUTH_KEY);
        safeSessionRemoveItem(CONSULT_RETURN_KEY);
        alert("이메일 또는 비밀번호가 일치하지 않습니다.");
        return;
      }

      handleCloseEmailLoginModal();
      if(!hanok)setStep("input");
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePortOnePayment = async (payMethod: "CARD" | "EASY_PAY" = "CARD") => {
    if (!selectedPackage) {
      alert("결제할 상품을 먼저 선택해 주세요.");
      return;
    }
    if (isAnyActionLoading) return;

    if (!isRealUser || !user?.id) { setShowGuestModal(true); return; }
    const orderName = orderTitle(selectedPackage);
    const channelKey = payMethod === "EASY_PAY" ? PORTONE_KAKAOPAY_CHANNEL_KEY : PORTONE_CHANNEL_KEY;

    // 결제창을 열기 전에, 되돌아왔을 때(특히 모바일은 결제사 페이지로 리디렉션되었다가 복귀) 원래
    // 하려던 작업과 결과 화면을 복원할 수 있도록 스냅샷을 세션에 남겨둔다. 성공/취소/실패 모두 이걸로 복원한다.
    if (chargeModalIntent) {
      const snapshot: PendingResultSnapshot = {
        free: freeResult,
        consultation: hanok && step === "input" && reading !== "chart" ? makeConsultationDraft(consultation) : undefined,
        sajuResultText,
        chart: resultChart,
        suggestedQuestions,
        resultHistoryId,
        pendingPayment: chargeModalIntent,
      };
      safeSessionSetJSON(PENDING_RESULT_SNAPSHOT_KEY, snapshot);
    }

    // 좁은 브라우저 창(리사이즈된 데스크톱 창 등)에서는 PortOne의 PC용 IFRAME 결제창이
    // 고정 폭이라 오른쪽이 잘리고 가로 스크롤이 생기는 문제가 있었다. 모바일처럼 이미
    // 문제없이 동작하는 REDIRECTION 방식(결제사 페이지로 이동 후 복귀)을 좁은 화면에서도 쓴다.
    // (PortOne SDK가 공식 지원하는 windowType 값이며, 결제사/KCP 내부 페이지는 건드리지 않는다.)
    const isNarrowViewport = typeof window !== "undefined" && window.innerWidth < 768;

    // 결제창을 열기 전(=아직 페이지 이동이 없었던) 상태에서 실패/취소로 끝났을 때,
    // 세션 스냅샷을 지우고 원래 확인창으로 즉시 되돌린다. (리디렉션으로 실제 페이지 이동이
    // 일어난 뒤의 실패/취소는 "/"의 마운트 복원 useEffect가 스냅샷으로 처리한다.)
    const restoreIntentInline = () => {
      if (!chargeModalIntent) return;
      safeSessionRemoveItem(PENDING_RESULT_SNAPSHOT_KEY);
      setPendingPayment(chargeModalIntent);
      setChargeModalIntent(null);
      setShowChargeModal(false);
    };

    setLoadingAction(payMethod === "EASY_PAY" ? "portone-kakao" : "portone");
    const paymentId = "SAJU-" + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2,"0")).join("");
    try {
      const PortOne = await import("@portone/browser-sdk/v2");
      const redirectUrl =
        typeof window !== "undefined" ? `${window.location.origin}/payment/redirect` : undefined;

      safeSessionSetJSON("pending_payment_package", selectedPackage);

      if (hanok) trackStage("pay", paymentId);
      const response = await PortOne.requestPayment({
        storeId: PORTONE_STORE_ID,
        channelKey,
        paymentId,
        orderName,
        customData: { service: "todaysaju", owner: user.id, packageId: selectedPackage.id },
        totalAmount: selectedPackage.price,
        currency: "CURRENCY_KRW",
        payMethod,
        windowType: {
          pc: isNarrowViewport ? "REDIRECTION" : "IFRAME",
          mobile: "REDIRECTION",
        },
        redirectUrl,
      });

      if (!response) {
        alert(paymentHelp(paymentId));
        restoreIntentInline();
        return;
      }

      if (response.code !== undefined) {
        const message = response.message || "";
        const isCancelled =
          response.code === "FAILURE_TYPE_USER_CANCEL" ||
          message.includes("취소") ||
          message.toLowerCase().includes("cancel");

        if (isCancelled) {
          alert("결제가 취소되었습니다.");
          trackEvent("payment_cancelled", { category: selectedPackage.category });
        } else {
          alert(`결제 실패: ${message || response.code}`);
          trackEvent("payment_failed", { category: selectedPackage.category });
        }
        // IFRAME/POPUP 방식은 페이지 이동 없이 바로 여기로 돌아오므로, 세션에 남겨둔 스냅샷을
        // 쓸 필요 없이 그 자리에서 바로 원래 확인창으로 복원한다.
        restoreIntentInline();
        return;
      }

      if (!isRealUser) {
        alert(paymentHelp(paymentId));
        restoreIntentInline();
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        alert(paymentHelp(paymentId));
        restoreIntentInline();
        return;
      }

      const confirmRes = await fetch("/api/payment/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          paymentId: response.paymentId || paymentId,
          packageId: selectedPackage.id,
          payMethod,
        }),
      });

      const confirmJson = await confirmRes.json();

      if (!confirmRes.ok) {
        console.error("결제 검증 실패:", confirmJson.error);
        alert(paymentHelp(paymentId));
        // 결제 자체는 됐을 수 있어 자동으로 티켓을 다시 쓰게 하지 않고, 확인창만 복원해 사용자가 직접 재시도하게 한다.
        restoreIntentInline();
        return;
      }

      setStandardTicket(confirmJson.standardTicket);

      alert(`${selectedPackage.label} · ${selectedPackage.tickets}냥 충전이 완료되었습니다.`);
      trackEvent("payment_succeeded", { category: selectedPackage.category, tickets: selectedPackage.tickets });
      setShowChargeModal(false);
      setSelectedPackage(null);
      // 이용권 부족 때문에 여기까지 온 경우, 원래 하려던 질문/분석으로 되돌아간다.
      // (요청사항: 결제 성공만으로 자동 차감하지 않고, 다시 확인창을 띄운다.)
      safeSessionRemoveItem(PENDING_RESULT_SNAPSHOT_KEY);
      if (chargeModalIntent) {
        setPendingPayment(chargeModalIntent);
        setChargeModalIntent(null);
      }
    } catch (err) {
      console.error("PortOne 결제 에러:", err);
      alert(paymentHelp(paymentId));
    } finally {
      setLoadingAction(null);
    }
  };

  // ── 사주 분석 시작 ──

// 🎟️ 오늘의 무료 사주를 이미 사용한 경우, 복채 한 냥을 차감하고 다시 분석
// 이용권이 부족해서 구매 화면으로 보낼 때 공통으로 쓰는 헬퍼.
// 원래 하려던 작업(intent)을 chargeModalIntent에 남겨두어, 결제 성공/취소/실패 후
// 다시 "이용권 사용하시겠습니까?" 확인창으로 자연스럽게 이어지게 한다.
const openChargeModalFor = (intent: { type: string; title?: string; payload?: unknown } | null) => {
  if (hanok) trackStage("charge");
  trackEvent("charge_modal_opened", { intent: intent?.type ?? "generic" });
  const cost = intentCost(intent?.type, intent?.title === NEW_YEAR_TITLE);
  const needed = Math.max(1, cost.amount - standardTicket);
  setSelectedPackage(packageForShortage(needed));
  setChargeModalIntent(intent);
  setPendingPayment(null);
  setShowChargeModal(true);
};

const handleUseTicketAndRetry = async () => {
  if (!isRealUser) return;
  if (standardTicket < 1) {
    alert("복채가 부족해요. 충전할 수량을 확인해 주세요.");
    setIsAlreadyUsedModalOpen(false);
    openChargeModalFor({ type: "other_saju", title: "오늘의 운세 (복채 사용)" });
    return;
  }
  try {
    setIsTicketProcessing(true);
    setIsAlreadyUsedModalOpen(false);
    // 티켓 차감은 서버(/api/saju/webhook)가 분석 성공 후 처리합니다.
    await handleAnalyze({ skipFreeLimitCheck: true, saveAsTicketRetry: true });
  } catch (error) {
    console.error("티켓 사용 에러:", error);
    alert("티켓 차감 중 오류가 발생했습니다.");
  } finally {
    setIsTicketProcessing(false);
  }
};

 // 랜딩 히어로의 "무료로 오늘의 운세보기" 버튼 핸들러.
 // 회원가입 없이 바로 명식 입력 화면으로 보내되, 뒤에서 익명(게스트) 세션을 만들어
 // 하루 1회 무료 제한 등 기존 서버 로직(user.id 기반)이 그대로 동작하게 한다.
 const handleStartFreeGuest = async () => {
   if (isAnyActionLoading) return;
   if (!user) {
     setLoadingAction("guestSession");
     try {
       const { error } = await supabase.auth.signInAnonymously();
       if (error) {
         console.error("게스트 세션 생성 실패:", error.message);
         showToast("일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.", "error");
         return;
       }
     } finally {
       setLoadingAction(null);
     }
   }
   setStep("input");
 };

 // --- 사주 분석 시작 (B2B 화이트라벨 DB 연동 + ssaju + n8n) ---
 // 입력 폼의 "오늘의 사주 무료보기" 버튼 클릭 핸들러 (동의 체크 후 handleAnalyze 실행)
 const handleFreeAnalyzeClick = async () => {
   if (hasUsedDailyFree) {
     if (!isRealUser) {
       setShowGuestModal(true);
       return;
     }
     setIsAlreadyUsedModalOpen(true);
     return;
   }
   if (!isAgreed) {
     alert("서비스 이용을 위해 개인정보 수집 및 이용에 동의해 주세요.");
     return;
   }
   if (hanok) trackStage("free_submit");
   if (!user) {
     // 세션이 만료되었거나 어떤 이유로 게스트 세션이 없는 경우를 대비한 안전망
     const { error } = await supabase.auth.signInAnonymously();
     if (error) {
       showToast("세션 생성에 실패했습니다. 새로고침 후 다시 시도해주세요.", "error");
       return;
     }
   }

   if (partnerInfo.name?.trim() || partnerInfo.birth?.trim()) {
     savePartnerInfoToStorage(partnerInfo);
   }

   await handleAnalyze();
 };

 // 결과 화면의 꼬리질문 버튼 클릭 핸들러 (게스트/익명은 회원가입 유도)
 const handleAskFollowUp = (question: string) => {
   if (!isRealUser) {
     setSelectedQuestion(question);
     setShowGuestModal(true);
     return;
   }
   trackEvent("followup_clicked");
   setPendingPayment({ type: "followup", title: "심층 꼬리질문", payload: question });
 };

 // 결과 화면의 명식 수정 아코디언 "수정 완료 및 접기" 버튼 핸들러
 const handleFinishEditingResultForm = () => {
   setShowResultForm(false);
   showToast("✅ 명식 정보가 수정되었습니다.\n원하시는 운세를 다시 선택하시면 수정된 정보로 분석됩니다!", "success");
 };

 const handleAnalyze = async (options?: { skipFreeLimitCheck?: boolean; saveAsTicketRetry?: boolean }) => {
  if (!userInfo.name || !userInfo.birth) {
    alert("이름과 생년월일을 정확히 입력해주세요!");
    return;
  }
  if (isAnyActionLoading && !isLoading("analyze")) return;

  setLoadingAction("analyze");
  try {
    if (!options?.skipFreeLimitCheck && user) {
      const alreadyUsed = await hasTodayFreeSajuInDB(user.id);
      if (alreadyUsed) {
        setHasUsedDailyFree(true);
        safeSetItem(`free_saju_${user.id}`, getKSTDayBounds().kstDateStr);
        if (isRealUser) {
          setIsAlreadyUsedModalOpen(true);
        } else {
          setShowGuestModal(true);
        }
        return;
      }
    }

    setStep("analyzing");
    setLoadingText(hanok ? DAILY_TOPIC : "오늘의 기운과 지금 해 볼 수 있는 일을 살펴보고 있어요.");
    // 1. 회원 정보(user_profiles)는 본인 명식일 때만 저장 — 지인 사주 입력값으로 덮어쓰지 않음
    const { data: { session } } = await supabase.auth.getSession();

    if (session?.user) {
      await syncUserEmail(session.user);
      await saveMyProfile(session.user.id);
    }

    // 2. ssaju를 이용해 프론트엔드에서 즉시 만세력 계산
    const yearPrefix = parseInt(userInfo.birth.slice(0, 2)) > 30 ? 1900 : 2000;
    const birthYear = yearPrefix + parseInt(userInfo.birth.slice(0, 2));
    const birthMonth = parseInt(userInfo.birth.slice(2, 4));
    const birthDay = parseInt(userInfo.birth.slice(4, 6));

    const sajuResult = calculateSaju({
      year: birthYear,
      month: birthMonth,
      day: birthDay,
      hour: userInfo.hour === "99" ? undefined : parseInt(userInfo.hour),
      minute: userInfo.hour === "99" ? undefined : parseInt(userInfo.min),
      gender: userInfo.gender === "남자" ? "남" : "여",
    });
    
    const llmFriendlyData = sajuResult.toCompact();

    // 3. 계산된 만세력 데이터를 서버 API로 전송 (서버가 n8n 호출 + 무료/티켓 사용량을 검증)
    const webhookResult = await callSajuWebhook({
      action: "analyze_saju",
      skyInput: sajuResult.input,
      topicChoice: hanok ? choice : undefined,
      artSelection: options?.skipFreeLimitCheck ? readingArt(sajuResult) : undefined,
      work: hanok ? work : undefined,
      unknownHour: !userInfo.isTimeKnown || userInfo.hour === "99",
      question: hanok ? questionDraft.trim() || undefined : undefined,
      useTicket: options?.skipFreeLimitCheck ? true : undefined,
      name: userInfo.name,
      sajuData: llmFriendlyData,
      maritalStatus: userInfo.maritalStatus,
      hasChildren: userInfo.hasChildren,
      partnerFields: getPartnerWebhookFields(partnerInfo),
    });

    if (webhookResult.ok) {
      const data = webhookResult.data;
      displayReading(data.result_text, sajuResult, { artwork: data.artwork,free:!options?.skipFreeLimitCheck });
      if(data.guestProof)safeSessionSetItem(GUEST_PROOF_KEY,data.guestProof);

      setStep("result");
      setHasUsedDailyFree(true);

      if (typeof data.standardTicket === "number") {
        setStandardTicket(data.standardTicket);
      }

      const { kstDateStr } = getKSTDayBounds();
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        safeSetItem(`free_saju_${session.user.id}`, kstDateStr);
      }

      trackEvent("free_result_reached", { viaTicket: Boolean(options?.skipFreeLimitCheck) });
      if (hanok && !options?.skipFreeLimitCheck) trackStage("free_result");
      setResultHistoryId(null);
      setFollowUpHistory([]);
      setFollowUpResult("");
      setSelectedQuestion("");
      setShowResultForm(false);
      const historyPromise = !options?.skipFreeLimitCheck
        ? saveSajuHistory(FREE_SAJU_TYPE, FREE_SAJU_TITLE, data.result_text, session?.user.id)
        : options.saveAsTicketRetry
        ? saveSajuHistory("standard", "오늘의 운세 (복채 사용)", data.result_text)
        : saveSajuHistory("standard", `[${userInfo.name}]님의 일일 운세`, data.result_text);
      historyPromise.then((id) => setResultHistoryId(id));

      if (hasPartnerBirthInput(partnerInfo)) {
        savePartnerInfoToStorage(partnerInfo);
      }
    } else {
      alert(webhookResult.error || "운세 서버 통신이 지연되고 있습니다. 다시 시도해주세요.");
      setStep("input");
    }
  } catch (error) {
    console.error("처리 중 에러 발생:", error);
    alert("서버 통신 중 에러가 발생했습니다.");
    setStep("input");
  } finally {
    setLoadingAction(null);
  }
};

// 꼬리질문 분석 함수
// 꼬리질문 분석 함수
const handleFollowUp = async (question: string) => {
  if (isFollowUpLoading) return;

  setSelectedQuestion(question);
  setIsFollowUpLoading(true);
  setFollowUpResult("");

  try {
    const follow=followSky(readSky(sajuResultText),question);
    const webhookResult = await callSajuWebhook({
      action: "follow_up",
      name: userInfo.name,
      sajuData: sajuResultText.split("@@@")[0]+(follow?skyPrompt(follow):""),
      question: question,
      maritalStatus: userInfo.maritalStatus,
      // 같은 결과 화면에서 이미 오간 꼬리질문/답변들 — n8n이 활용하면 "방금 답한 내용"을
      // 참고해 앞뒤가 안 맞는 새 사실을 지어내는 걸 줄일 수 있다. (n8n 쪽 반영 필요)
      previousFollowUps: followUpHistory.slice(-4),
    });

    if (webhookResult.ok) {
      const data = webhookResult.data;
      const rawText = data.result_text;
      let cleanText = rawText; // DB 저장용 텍스트

      // 💡 핵심: AI가 던져준 '||' 기호를 기준으로 답변과 질문을 가위질합니다!
      if (rawText.includes("||")) {
        const parts = rawText.split("||");
        cleanText = parts[0].trim(); // 기호 앞부분(순수 답변)만 빼냅니다.

        // 나머지 조각들(추천 질문)은 칩 버튼으로 싹 갈아끼우기
        const newQuestions = parts.slice(1).map((q: string) => q.trim()).filter((q: string) => q !== "");
        setSuggestedQuestions(newQuestions);
      } else {
        setSuggestedQuestions([]);
      }

      if (typeof data.standardTicket === "number") {
        setStandardTicket(data.standardTicket);
      }

      setFollowUpHistory((prev) => [...prev, { question, answer: cleanText }]);
      trackEvent("followup_answered");

      // 👇 꼬리질문 내용도 DB에 저장!
      const answer=stamp(cleanText,follow);
      setFollowUpResult(answer);
      saveSajuHistory("followup", question, answer);

    } else {
      setFollowUpResult(webhookResult.error || "서버 통신이 지연되고 있습니다. 다시 시도해주세요.");
      trackEvent("followup_failed");
    }
  } catch (error) {
    console.error("Error:", error);
    setFollowUpResult("답변을 불러오는 중 문제가 발생했습니다.");
    trackEvent("followup_failed");
  } finally {
    setIsFollowUpLoading(false);
  }
};

  // 📋 [핵심] 메뉴 클릭 시 회원 여부에 따라 '풀이' 혹은 '로그인 유도' 실행
  const handleMenuClick = async (title: string) => {
    if (isAnyActionLoading) return;

    setLoadingAction("menu");
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        setShowGuestModal(true);
        return;
      }

      await syncUserEmail(session.user);

      if (!userInfo.name || !userInfo.birth) {
        alert("사주 정보가 초기화되었습니다. 메인 화면에서 다시 입력해주세요.");
        setStep("input");
        return;
      }

      setStep("analyzing");
      const newYear = title === NEW_YEAR_TITLE;
      setLoadingText(hanok ? (wantsPortrait(choice) ? "미래의 인연 얼굴" : title) : newYear
        ? `${NEW_YEAR_TITLE}를 펼치고 있어요.\n정미년의 세운과 열두 달의 흐름을 살펴보고 있습니다.`
        : `선택하신 [${title}]의 흐름을 명리학적으로 깊이 짚어보고 있습니다.\n(예상 소요 시간: 1~2분)`);
      // 4. 만세력 데이터 상세 계산 (n8n 전송용)
      const yearPrefix = parseInt(userInfo.birth.slice(0, 2)) > 30 ? 1900 : 2000;
      const birthYear = yearPrefix + parseInt(userInfo.birth.slice(0, 2));
      const birthMonth = parseInt(userInfo.birth.slice(2, 4));
      const birthDay = parseInt(userInfo.birth.slice(4, 6));

      const sajuResult = calculateSaju({
        year: birthYear,
        month: birthMonth,
        day: birthDay,
        hour: userInfo.hour === "99" ? undefined : parseInt(userInfo.hour),
        minute: userInfo.hour === "99" ? undefined : parseInt(userInfo.min),
        gender: userInfo.gender === "남자" ? "남" : "여",
        now: newYear ? newYearReference() : undefined,
      });

      // 5. 서버 API로 전송 (action: menu_click) — 서버가 티켓 차감 + n8n 호출을 함께 처리
      const webhookResult = await callSajuWebhook({
        action: "menu_click",
        skyInput: sajuResult.input,
        confirmedCost: ticketCost(false, newYear).amount,
        artSelection: readingArt(sajuResult, title),
        topicChoice: hanok && topicOptions(title) ? choice : undefined,
        work: hanok ? work : undefined,
        unknownHour: !userInfo.isTimeKnown || userInfo.hour === "99",
        question: hanok ? questionDraft.trim() || undefined : undefined,
        name: userInfo.name,
        sajuData: newYear ? newYearChart(sajuResult) : sajuResult.toCompact(),
        category: title,
        maritalStatus: userInfo.maritalStatus,
        hasChildren: userInfo.hasChildren,
        partnerFields: newYear || wantsPortrait(choice) ? undefined : getPartnerWebhookFields(partnerInfo),
      });

      if (webhookResult.ok) {
        const data = webhookResult.data;
        displayReading(data.result_text, sajuResult, { yearly: newYear, artwork: data.artwork, category: title });
        setStep("result");
        window.scrollTo({ top: 0, behavior: 'smooth' }); // 화면 맨 위로 부드럽게 스크롤
        if (typeof data.standardTicket === "number") {
          setStandardTicket(data.standardTicket);
        }
        setResultHistoryId(null);
        setFollowUpHistory([]);
        setFollowUpResult("");
        setSelectedQuestion("");
        setShowResultForm(false);
        saveSajuHistory("menu", wantsPortrait(choice) && title === choice.category ? "미래의 인연 얼굴 · 연애 풀이" : title, data.result_text).then((id) => setResultHistoryId(id));
      } else {
        alert(webhookResult.error || "서버 통신이 지연되고 있습니다. 다시 시도해주세요.");
        setStep(hanok ? "input" : "result");
      }
    } catch (error) {
      console.error("처리 중 에러 발생:", error);
      alert("서버 에러가 발생했습니다.");
      setStep(hanok ? "input" : "result");
    } finally {
      setLoadingAction(null);
    }
  };

const handlePremiumClick = async (plan: LifePlan) => {
  if (isAnyActionLoading) return;

  setLoadingAction("premium");
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      alert("🎁 회원가입 후 이용 가능합니다!");
      handleGoogleLogin();
      return;
    }

    await syncUserEmail(session.user);

    setStep("analyzing");
    setLoadingText(hanok ? lifePlans[plan].title : "인생 사주를 풀고 있어요.\n타고난 기질과 인생의 흐름을 살펴봅니다.");
    // 3. 만세력 데이터 계산 (기존 로직 그대로 재사용)
    const yearPrefix = parseInt(userInfo.birth.slice(0, 2)) > 30 ? 1900 : 2000;
    const birthYear = yearPrefix + parseInt(userInfo.birth.slice(0, 2));
    const birthMonth = parseInt(userInfo.birth.slice(2, 4));
    const birthDay = parseInt(userInfo.birth.slice(4, 6));

    const sajuResult = calculateSaju({
      year: birthYear,
      month: birthMonth,
      day: birthDay,
      hour: userInfo.hour === "99" ? undefined : parseInt(userInfo.hour),
      minute: userInfo.hour === "99" ? undefined : parseInt(userInfo.min),
      gender: userInfo.gender === "남자" ? "남" : "여",
    });
    const llmFriendlyData = sajuResult.toCompact();
    const partnerFields = getPartnerWebhookFields(partnerInfo);

    // 4. 서버 API로 프리미엄 노드 호출 — 서버가 복채 차감 + n8n 호출을 함께 처리
    const webhookResult = await callSajuWebhook({
      action: plan === "guide" ? "life_guide" : "premium_saju",
      guideInput: plan === "guide" ? sajuResult.input : undefined,
      skyInput: plan === "premium" ? sajuResult.input : undefined,
      confirmedCost: ticketCost(plan, false).amount,
      artSelection: readingArt(sajuResult, "인생 사주"),
      work: hanok ? work : undefined,
      unknownHour: !userInfo.isTimeKnown || userInfo.hour === "99",
      question: hanok ? questionDraft.trim() || undefined : undefined,
      name: userInfo.name,
      sajuData: llmFriendlyData,
      maritalStatus: userInfo.maritalStatus,
      hasChildren: userInfo.hasChildren,
      partnerFields,
    });

    if (webhookResult.ok) {
      const data = webhookResult.data;
      displayReading(data.result_text, sajuResult, { artwork: data.artwork, category: "인생 사주", lifePlan: plan });
      setStep("result");
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof data.standardTicket === "number") setStandardTicket(data.standardTicket);
      setResultHistoryId(null);
      setFollowUpHistory([]);
      setFollowUpResult("");
      setSelectedQuestion("");
      setShowResultForm(false);
      const title = plan === "guide" ? lifePlans.guide.title : "인생 사주 · 5냥";
      if (plan === "guide") setResultHistoryId(data.historyId ?? null);
      else saveSajuHistory("premium", title, data.result_text).then((id) => setResultHistoryId(id));
    } else {
      alert(webhookResult.error || "서버 통신이 지연되고 있습니다. 다시 시도해주세요.");
      setStep(hanok ? "input" : "result");
    }
  } catch (error) {
    console.error(error);
    alert("인생 사주 분석 중 오류가 발생했습니다.");
    setStep(hanok ? "input" : "result");
  } finally {
    setLoadingAction(null);
  }
};

  const handlePendingPaymentConfirm = async () => {
    if (!pendingPayment || !isRealUser) return;
    if (isAnyActionLoading) return;

    setLoadingAction("pending");
    try {
      // 실제 티켓 차감은 서버(/api/saju/webhook)가 각 분석 요청 처리 성공 후에 수행합니다.
      // 여기서는 명백히 잔여 티켓이 없는 경우에만 미리 안내해 불필요한 요청을 막습니다.
      if (pendingBalance < pendingCost.amount) {
        openChargeModalFor(pendingPayment);
        return;
      }

      const action = pendingPayment;
      trackEvent("ticket_deduction_confirmed", { type: String(action.type) });
      setPendingPayment(null);
      setLoadingAction(null);

      setShowSajuDashboard(false);
      setDashboardSajuResult(null);

      if (action.type === "premium" || action.type === "guide") {
        await handlePremiumClick(action.type);
      } else if (action.type === "menu") {
        await handleMenuClick(action.payload.title);
      } else if (action.type === "followup") {
        await handleFollowUp(action.payload);
      } else if (action.type === "other_saju") {
        await handleAnalyze({ skipFreeLimitCheck: true });
      }
    } catch (err) {
      console.error("이용권 차감 후 분석 시작 실패:", err);
      alert("처리 중 오류가 발생했습니다.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOpenFreeManseryeok = async () => {
    if (isAnyActionLoading) return;

    let effectiveInfo = userInfo;

    if (!effectiveInfo.name?.trim() || !effectiveInfo.birth?.trim()) {
      setStep("input");
      scrollToInputForm();

      if (isRealUser && user) {
        const { loaded, info } = await applySavedProfile(user.id, { silent: true });
        if (loaded && info) {
          effectiveInfo = { ...userInfo, ...info };
          setIsAgreed(true);
        } else {
          showToast("이름과 생년월일을 입력하면 무료 명식표를 바로 볼 수 있어요.", "info");
          return;
        }
      } else {
        showToast("이름과 생년월일을 입력하면 무료 명식표를 바로 볼 수 있어요.", "info");
        return;
      }
    }

    const result = calculateSajuFromUserInfo(effectiveInfo);
    if (!result) {
      showToast("생년월일 형식을 확인해 주세요. (6자리, 예: 900515)", "warning");
      return;
    }

    setDashboardSajuResult(result);
    setShowSajuDashboard(true);
  };

  const ensureBirthInfoForMenu = async (): Promise<boolean> => {
    if (userInfo.name?.trim() && userInfo.birth?.trim()) {
      return true;
    }

    setStep("input");
    scrollToInputForm();

    if (isRealUser && user) {
      const { loaded } = await applySavedProfile(user.id, { silent: true });
      if (loaded) {
        setIsAgreed(true);
        return true;
      }
    }

    showToast("이름과 생년월일을 입력해 주세요.", "info");
    return false;
  };

  // 프리미엄 사주 버튼 클릭 핸들러 (명식 입력 여부 확인 후 비회원/회원 분기)
  const handlePremiumMenuClick = async () => {
    if (isAnyActionLoading) return;
    if (!(await ensureBirthInfoForMenu())) return;

    if (!isRealUser) {
      setShowGuestModal(true);
    } else {
      const plan = hanok && reading === "guide" ? "guide" : "premium";
      setPendingPayment({ type: plan, title: lifePlans[plan].title, payload: null });
    }
  };

  const handleFortuneMenuClick = (item: FortuneMenuItem) => {
    if (isAnyActionLoading) return;

    if (item.isFree) {
      handleOpenFreeManseryeok();
      return;
    }

    if (!isRealUser) {
      setShowGuestModal(true);
      return;
    }

    setPendingPayment({ type: "menu", title: wantsPortrait(choice) && item.title === choice.category ? "미래의 인연 얼굴 · 연애 풀이" : item.title, payload: item });
  };

  const handleDashboardMenuSelect = (menuTitle: string) => {
    if (hanok) {
      const index = FORTUNE_MENU_ITEMS.findIndex(item => item.title === menuTitle);
      if (menuTitle !== PREMIUM_MENU_KEY && index < 0) return;
      setShowSajuDashboard(false);
      setDashboardSajuResult(null);
      setReading(menuTitle === PREMIUM_MENU_KEY ? "premium" : index === 0 ? "daily" : "theme");
      if (index > 0) setTopic(index);
      setStep("consult");
      return;
    }
    if (!isRealUser) {
      setShowGuestModal(true);
      return;
    }

    if (menuTitle === PREMIUM_MENU_KEY) {
      setPendingPayment({ type: "premium", title: "인생 사주", payload: null });
      return;
    }

    const item = FORTUNE_MENU_ITEMS.find((m) => m.title === menuTitle);
    if (item && !item.isFree) {
      setPendingPayment({ type: "menu", title: wantsPortrait(choice) && item.title === choice.category ? "미래의 인연 얼굴 · 연애 풀이" : item.title, payload: item });
    }
  };

  const modalOverlayZ = showSajuDashboard ? "z-[120]" : "z-[100]";

  if (splashMode === "character") {
    const heroImageUrl = tenantTheme?.characterHeroImageUrl || initialHeroImageUrl;
    if (heroImageUrl) {
      return <SplashScreen heroImageUrl={heroImageUrl} onEnter={dismissSplash} />;
    }
  } else if (splashMode === "dark" || splashMode === "light") {
    return <MysticalSplash variant={splashMode} onEnter={dismissSplash} />;
  }

  const startReading = async () => {
    if (isAnyActionLoading) return;
    if (userInfo.calendarType === "음력") {
      showToast("생년월일 아래에서 변환된 양력 날짜를 확인하고 적용해 주세요.", "info");
      return;
    }
    if (reading !== "chart" && reading !== "newYear" && !wantsPortrait(choice) && partnerInfo.birth && partnerInfo.calendarType === "음력") {
      setShowPartner(true);
      showToast("선택 정보에서 상대방의 음력 생일을 양력으로 변환해 주세요.", "info");
      return;
    }
    const birth = parseBirthFromForm(userInfo.birth);
    if (!userInfo.name.trim() || !birth || birth.month < 1 || birth.month > 12 ||
        birth.day < 1 || birth.day > new Date(birth.year, birth.month, 0).getDate()) {
      showToast("성함과 생년월일 6자리를 확인해 주세요.", "warning");
      return;
    }
    if (!isAgreed) {
      showToast("개인정보 수집 및 이용에 동의해 주세요.", "warning");
      return;
    }
    switch (reading) {
      case "chart": return handleOpenFreeManseryeok();
      case "newYear": return handleFortuneMenuClick(NEW_YEAR_MENU);
      case "theme": return handleFortuneMenuClick(FORTUNE_MENU_ITEMS[topic]);
      case "guide":
      case "premium": return handlePremiumMenuClick();
      case "daily": return handleFreeAnalyzeClick();
    }
  };

  const actionLabels = {
    newYear: `${NEW_YEAR_TITLE} · 복채 세 냥`,
    daily: hasUsedDailyFree ? "오늘의 사주 새로 풀이 · 복채 한 냥" : "오늘의 사주 무료로 보기",
    theme: wantsPortrait(choice) ? "인연 얼굴과 연애 풀이 · 복채 한 냥" : FORTUNE_MENU_ITEMS[topic].title + " · 복채 한 냥",
    premium: lifePlans.premium.title + " · " + ticketCost("premium", false).label,
    guide: lifePlans.guide.title + " · " + ticketCost("guide", false).label,
    chart: "무료 명식표 펼치기",
  };
  const screen = (
    <>
      {/* 📋 [씬 2] 디테일한 사주 정보 입력 폼 (숨김 해제 및 즉시 표시) */}
      {step === "input" && (
        <SajuInputForm
          user={hanok && !isRealUser ? null : user}
          userInfo={userInfo}
          setUserInfo={setUserInfo}
          partnerInfo={partnerInfo}
          setPartnerInfo={setPartnerInfo}
          showPartner={showPartner}
          setShowPartner={setShowPartner}
          isAgreed={isAgreed}
          setIsAgreed={setIsAgreed}
          hasUsedDailyFree={hasUsedDailyFree}
          isMyInfoLoading={isLoading("myInfo")}
          isPartnerInfoLoading={isLoading("partnerInfo")}
          isAnalyzeLoading={isAnyActionLoading}
          onFetchMySavedInfo={fetchMySavedInfo}
          onFetchPartnerSavedInfo={fetchPartnerSavedInfo}
          onSavePartnerInfo={handleSavePartnerInfo}
          onAnalyze={hanok ? startReading : handleFreeAnalyzeClick}
          chartOnly={hanok && reading === "chart"}
          hidePartner={hanok && (reading === "newYear" || wantsPortrait(choice))}
          actionLabel={hanok ? actionLabels[reading] : undefined}
        />
      )}

        {/* 🎬 [씬 3] 로딩 애니메이션 */}
        {step === "analyzing" && (hanok ? <HanokLoading title={loadingText} detailed={reading === "premium" || reading === "guide" || reading === "newYear"}/> :
          <AnalyzingScreen
            tenantTheme={tenantTheme}
            loadingText={loadingText}
          />
        )}

        {/* 🎬 [씬 4] 오늘의 무료 사주 & 관심분야 꼬리질문 (핵심 도파민 루프) */}
        {step === "result" && (
          <ResultScreen
            freeConcern={questionDraft}
            onExplore={freeResult ? (title,question)=>{
              const index=FORTUNE_MENU_ITEMS.findIndex(item=>item.title===title);
              if(index<1)return;
              setTopic(index);
              setChoice(undefined);
              setQuestionDraft(question, String(index));
              setReading("theme");
              setSelectedQuestion("");
              navigateHouse("consult");
              window.scrollTo({top:0});
            } : undefined}
            openArtLibrary={() => setShowArtLibrary(true)}
            chart={resultChart}
            readingTitle={resultChart?.lifePlan ? lifePlans[resultChart.lifePlan].title : hanok && reading === "newYear" ? NEW_YEAR_TITLE : undefined}
            tenantTheme={tenantTheme}
            user={hanok && !isRealUser ? null : user}
            userInfo={userInfo}
            setUserInfo={setUserInfo}
            partnerInfo={partnerInfo}
            setPartnerInfo={setPartnerInfo}
            sajuResultText={sajuResultText}
            resultHistoryId={resultHistoryId}
            followUpResult={followUpResult}
            isFollowUpLoading={isFollowUpLoading}
            suggestedQuestions={suggestedQuestions}
            selectedQuestion={selectedQuestion}
            isAnyActionLoading={isAnyActionLoading}
            onAskFollowUp={handleAskFollowUp}
            showResultForm={showResultForm}
            setShowResultForm={setShowResultForm}
            isMyInfoLoading={isLoading("myInfo")}
            isPartnerInfoLoading={isLoading("partnerInfo")}
            onFetchMySavedInfo={fetchMySavedInfo}
            onFetchPartnerSavedInfo={fetchPartnerSavedInfo}
            onSavePartnerInfo={handleSavePartnerInfo}
            onFinishEditing={handleFinishEditingResultForm}
          />
        )}
    </>
  );

  return (
    <main className={hanok ? "hk-home" : "min-h-screen relative overflow-hidden bg-[var(--bg-base)] text-[var(--text-body)] font-sans selection:bg-[var(--brand-primary)]/30"}>
      {hanok ? (
        <HanokHouse
          scene={step}
          navigate={navigateHouse}
          reading={reading}
          choose={setReading}
          themes={FORTUNE_MENU_ITEMS}
          topic={topic}
          selectTopic={index => {
            if (index !== topic) setChoice(undefined);
            setTopic(index);
          }}
          choice={choice}
          setChoice={setChoice}
          question={questionDraft}
          write={setQuestionDraft}
          work={work}
          setWork={setWork}
          member={isRealUser}
          used={hasUsedDailyFree}
          reopenToday={() => void reopenToday()}
          standard={standardTicket}
          busy={isAnyActionLoading || isFollowUpLoading}
          login={() => setShowLoginChoiceModal(true)}
          history={fetchMyHistory}
          tickets={() => openChargeModalFor(null)}
        >
          {screen}
        </HanokHouse>
      ) : (
      <>
      {/* 🌠 별빛 & 우주 CSS 효과 */}
      <style>{`
        .cosmic-bg { background: radial-gradient(circle at 50% 0%, #2a0b4c 0%, var(--bg-base) 60%, #000000 100%); }
        @keyframes twinkle {
          0%, 100% { opacity: 0.2; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); box-shadow: 0 0 10px var(--brand-primary); }
        }
        .star { position: absolute; background-color: var(--brand-primary); border-radius: 50%; animation: twinkle var(--duration) infinite ease-in-out var(--delay); }
        @keyframes orbit { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .animate-orbit { animation: orbit 20s linear infinite; }
      `}</style>

      {/* 배경 레이어 */}
      <div className="absolute inset-0 cosmic-bg z-0 pointer-events-none"></div>
      <div className="absolute inset-0 z-0 pointer-events-none opacity-60">
        {stars.map((starStyle, i) => (
          <div key={i} className="star" style={starStyle as React.CSSProperties} />
        ))}
      </div>

      {/* ── 상단 헤더 ── */}
      <header className="fixed top-0 w-full flex justify-between items-center p-4 md:p-5 bg-[var(--bg-base)]/80 backdrop-blur-md z-50 border-b border-[#30155c]/50 max-w-xl mx-auto left-0 right-0">
        <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => setStep("login")}>
          <Star className="text-[var(--brand-primary)] w-5 h-5 fill-[var(--brand-primary)] shrink-0" />
          <span className="text-[var(--brand-primary)] font-bold tracking-widest text-base md:text-lg whitespace-nowrap">오늘의사주</span>
          <span className="text-[10px] bg-[var(--brand-primary)]/20 text-[var(--brand-primary)] px-1.5 py-0.5 rounded border border-[var(--brand-primary)]/40 shrink-0">PRO</span>
        </div>
        
        {isRealUser && (
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 shrink-0">
            {/* 유저 이름 표시 */}
            <div className="text-xs text-[var(--text-muted)] hidden sm:block whitespace-nowrap">
              <span className="font-bold text-[var(--text-body)]">{user.user_metadata?.name || "고객"}</span>님
            </div>
            
            <button 
              onClick={fetchMyHistory}
              disabled={isLoading("history")}
              className="flex items-center justify-center gap-1.5 bg-[var(--bg-elevated)] border border-[var(--text-muted)]/50 px-2 py-1.5 sm:px-3 rounded-full hover:bg-[var(--brand-primary)]/20 hover:border-[var(--brand-primary)] transition-all shadow-[0_0_10px_rgba(212,175,55,0.1)] group shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-sm">🗂️</span>
              <span className="hidden sm:inline-block text-xs md:text-sm font-bold text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] transition-colors whitespace-nowrap">
                {isLoading("history") ? "불러오는 중..." : "마이페이지"}
              </span>
            </button>

            {/* 🌟 이용권 잔액 및 구매 버튼 */}
            <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-full p-1 pl-2 sm:pl-3 shadow-[0_0_10px_rgba(212,175,55,0.15)] shrink-0">
              <span className="text-xs sm:text-sm font-bold mr-1.5 sm:mr-2 flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">
                <span className="text-[var(--text-body)]">🎟️</span>
                <span className="text-[var(--brand-primary)]">{standardTicket}</span>
                <span>냥</span>
              </span>
              <button
                onClick={() => openChargeModalFor(null)}
                className="bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-[var(--text-on-brand)] text-xs font-extrabold px-2 sm:px-3 py-1.5 rounded-full hover:scale-105 transition-transform whitespace-nowrap shrink-0"
              >
                <span className="sm:hidden">구매</span>
                <span className="hidden sm:inline">복채 충전</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <div
        className={`max-w-md mx-auto pb-20 px-5 flex flex-col min-h-screen relative z-10 ${
          step === "login" ? "pt-24 justify-center" : "pt-28 md:pt-32 justify-start"
        }`}
      >
        
        {/* 📋 [씬 1] 랜딩페이지 대문 */}
        {step === "login" && (
          <LandingHero
            isRealUser={isRealUser}
            userName={user?.user_metadata?.name || null}
            tenantTheme={tenantTheme}
            showHeroVisual={showLandingHeroVisual}
            onStartFree={handleStartFreeGuest}
            onLogin={() => setShowLoginChoiceModal(true)}
            onContinueAsUser={() => setStep("input")}
            onLogout={handleLogout}
          />
        )}
        {screen}
        {/* ---------------------------------------------------- */}
        {/* 👇 2. 로딩 중만 아니면 무조건 보여주는 새로운 조건 시작 (쇼윈도 전략) */}
        {step !== "analyzing" && (
          <FortuneMenuSection
            fortuneMenuItems={FORTUNE_MENU_ITEMS}
            isAnyActionLoading={isAnyActionLoading}
            onOpenFreeManseryeok={handleOpenFreeManseryeok}
            onPremiumClick={handlePremiumMenuClick}
            onFortuneMenuClick={handleFortuneMenuClick}
          />
        )}

      </div>
      </>
      )}
        {showLoginChoiceModal && (
          <LoginChoiceModal
            onClose={() => setShowLoginChoiceModal(false)}
            onKakao={handleKakaoLogin}
            onGoogle={handleGoogleLogin}
            onEmail={() => {
              setShowLoginChoiceModal(false);
              setShowEmailLoginModal(true);
            }}
            isKakaoLoading={isLoading("kakao")}
            isGoogleLoading={isLoading("google")}
            isAnyActionLoading={isAnyActionLoading}
          />
        )}

      {/* 💳 [모달] 복채 충전 (카드 / 카카오페이) */}
      {showChargeModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-label="복채 충전" className="bg-[#241d1a] border border-[#987349] w-full max-w-lg rounded-2xl p-4 md:p-5 shadow-2xl relative max-h-[90dvh] overflow-y-auto">
            <BokchaeMenu balance={standardTicket} shortage={shortage} title={chargeModalIntent?.title}
              selected={selectedPackage} onSelect={setSelectedPackage} busy={isAnyActionLoading}
              close={() => { setShowChargeModal(false); setSelectedPackage(null); setChargeModalIntent(null); }}/>
            {/* 포트원 결제: 카드 / 카카오페이 — 선택한 상품과 총액을 버튼에 표시 */}
            <button
              type="button"
              onClick={() => handlePortOnePayment("CARD")}
              disabled={isAnyActionLoading || !selectedPackage}
              className="w-full py-3.5 mb-2 bg-gradient-to-r from-[var(--border-strong)] to-[var(--bg-muted)] border-2 border-[var(--brand-primary)] text-[var(--brand-primary)] rounded-xl text-sm font-extrabold hover:border-[var(--brand-primary-soft)] hover:shadow-[0_0_15px_rgba(212,175,55,0.25)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {renderLoadingContent(
                "portone",
                selectedPackage ? `💳 [${selectedPackage.label}] ${selectedPackage.price.toLocaleString()}원 카드 결제` : "💳 카드 결제하기"
              )}
            </button>
            <button
              type="button"
              onClick={() => handlePortOnePayment("EASY_PAY")}
              disabled={isAnyActionLoading || !selectedPackage}
              className="w-full py-3.5 mb-2 bg-[#FEE500] hover:bg-[#F4DC00] text-[#000000] rounded-xl text-sm font-extrabold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {renderLoadingContent(
                "portone-kakao",
                selectedPackage ? `💛 [${selectedPackage.label}] ${selectedPackage.price.toLocaleString()}원 카카오페이 결제` : "💛 카카오페이로 결제하기"
              )}
            </button>

            {/* 하단 버튼 */}
            <div className="flex gap-2 mt-4">
              <button
                disabled={isAnyActionLoading} onClick={() => { setShowChargeModal(false); setSelectedPackage(null); setChargeModalIntent(null); }}
                className="flex-1 py-3 bg-[var(--bg-elevated)] text-[var(--text-muted)] rounded-xl text-xs font-bold hover:bg-[var(--bg-elevated-alt)] transition-colors"
              >
                닫기
              </button>
            </div>

            {/* 법적 고지사항 및 배송 안내 */}
            <div className="mt-5 pt-5 border-t border-[var(--border-default)]/50">
              <div className="bg-[var(--bg-base)] rounded-xl p-4 text-[11px] text-[var(--text-muted)] leading-relaxed text-left space-y-2.5 border border-[var(--border-default)]/40">
                <p>
                  <strong className="text-[var(--text-muted)] font-bold">📦 배송(제공) 안내 : </strong>
                  복채는 사주 풀이에 사용하는 이용권입니다. 본 상품은 실물 배송이 없는 무형의 디지털 콘텐츠로, 결제 완료 즉시 이용권이 자동 지급되어 서비스 이용이 가능합니다.
                </p>
                <p>
                  <strong className="text-[var(--text-muted)] font-bold">🔄 유효기간 및 환불 : </strong>
                  본 이용권의 유효기간은 구매일로부터 90일입니다. 구매 후 7일 이내 미사용 시 전액 환불 가능하며, 부분 환불 시 사용한 수량과 구매 당시 한 냥 가격을 기준으로 사용분이 공제되고 결제 금액의 10%가 위약금으로 발생합니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* ---------------------------------------------------- */}
      {/* ✉️ [모달] 이메일 로그인 */}
      {showEmailLoginModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[100] flex items-center justify-center p-5 animate-in fade-in">
          <div className="bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-soft)] text-center mb-1">
              ✉️ 이메일 로그인
            </h3>
            <p className="text-xs text-[var(--text-muted)] text-center mb-6">등록된 이메일과 비밀번호를 입력해 주세요.</p>

            <form onSubmit={handleEmailLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-[var(--text-muted)] mb-1.5 ml-1">이메일</label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="example@email.com"
                  className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-sm text-[var(--text-body)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-primary)] transition-colors"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-[var(--text-muted)] mb-1.5 ml-1">비밀번호</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-4 py-3 text-sm text-[var(--text-body)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-primary)] transition-colors"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCloseEmailLoginModal}
                  className="flex-1 py-3 bg-[var(--bg-elevated)] text-[var(--text-muted)] rounded-xl text-sm font-bold hover:bg-[var(--bg-elevated-alt)] transition-colors"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={isLoading("email")}
                  className="flex-[2] py-3 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-[var(--text-on-brand)] rounded-xl text-sm font-extrabold hover:shadow-[0_0_15px_rgba(212,175,55,0.4)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {renderLoadingContent("email", "로그인")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🎁 [모달] 비회원 로그인 유도 (1회권 삭제, 무조건 가입 유도) */}
      {showGuestModal && (
        <div className={`fixed inset-0 bg-black/85 backdrop-blur-sm ${modalOverlayZ} flex items-center justify-center p-5 animate-in fade-in`}>
          <div className="bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative">
            <div className="text-center mb-6">
              <div className="inline-block bg-[var(--brand-primary)]/20 p-3 rounded-full mb-3">
                <Gift size={32} className="text-[var(--brand-primary)]" />
              </div>
              <h3 className="text-xl font-bold text-[var(--text-body)] mb-2">로그인하고 상담 이어가기</h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {step === "result" && selectedQuestion ? <>“{selectedQuestion}”<br/>추가 질문에는 복채 한 냥을 사용해요.<br/></> : null}
                로그인만으로는 복채가 차감되지 않아요.
              </p>
            </div>
            
            <div className="space-y-3">
              {/* 1번 버튼: 카카오 로그인 연동 */}
              <button 
                onClick={() => {
                  setShowGuestModal(false); 
                  handleKakaoLogin();      
                }}
                disabled={isAnyActionLoading}
                className="w-full flex items-center justify-center gap-3 bg-[#FEE500] hover:bg-[#F4DC00] text-[#000000] text-sm font-bold py-4 rounded-xl transition-all shadow-[0_0_15px_rgba(254,229,0,0.15)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading("kakao") ? (
                  <span className="inline-flex items-center gap-2"><ButtonSpinner /> 처리 중...</span>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 3C6.477 3 2 6.425 2 10.648c0 2.706 1.706 5.07 4.3 6.355-.26.965-1.01 3.76-1.04 3.882-.04.144.05.155.12.11 1.05-.67 4.12-2.82 4.12-2.82.82.16 1.66.25 2.5.25 5.523 0 10-3.425 10-7.648C22 6.425 17.523 3 12 3z" fill="#000000"/>
                    </svg>
                    카카오로 1초 만에 시작하기
                  </>
                )}
              </button>

              <button 
                onClick={() => {
                  setShowGuestModal(false); 
                  handleGoogleLogin();      
                }}
                disabled={isAnyActionLoading}
                className="w-full py-4 bg-white text-gray-800 rounded-xl font-extrabold text-sm flex items-center justify-center gap-3 shadow-[0_0_15px_rgba(255,255,255,0.2)] transition-all hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading("google") ? (
                  <span className="inline-flex items-center gap-2"><ButtonSpinner /> 처리 중...</span>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    구글로 1초 만에 시작하기
                  </>
                )}
              </button>
            </div>

            <button 
              onClick={() => setShowGuestModal(false)}
              className="w-full mt-5 py-2 text-xs text-[var(--text-muted)] underline hover:text-[var(--text-body)] transition-colors"
            >
              다음에 할게요 (닫기)
            </button>
          </div>
        </div>
      )}
      {/* 👇👇👇 [여기에 복사해서 붙여넣으세요!] 통합 결제 모달창 👇👇👇 */}
      {/* 💳 [통합 모달] 이용권 차감 및 분석 시작 */}
      {pendingPayment && (
        <div className={`fixed inset-0 bg-black/85 backdrop-blur-sm ${modalOverlayZ} flex items-center justify-center p-5 animate-in fade-in`}>
          <div className="bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="text-center space-y-4">
              <div className="text-4xl">
                {pendingPayment.type === "guide" ? "📖" : pendingPayment.type === 'premium' ? '👑' : pendingPayment.type === 'menu' ? '🔮' : '💡'}
              </div>
              <div>
                <h3 className="text-xl font-bold text-[var(--text-body)]">{pendingPayment.title}</h3>
                {pendingPayment.type === "followup" && typeof pendingPayment.payload === "string" && (
                  <p className="text-sm text-[var(--text-body)] bg-[var(--bg-base)] border border-[var(--border-default)] rounded-xl px-3 py-2 mt-2 text-left">
                    &ldquo;{pendingPayment.payload}&rdquo;
                  </p>
                )}
                <p className="text-sm text-[var(--text-muted)] mt-2">
                  {hanok && pendingPayment.type === "followup" && <>추가 질문에는 새 그림이 포함되지 않아요.<br/></>}
                  {pendingBalance < pendingCost.amount
                    ? `복채가 ${pendingCost.amount-pendingBalance}냥 부족해요. 충전 후 다시 확인해 주세요.`
                    : "풀이가 완료되면 아래 수량만큼 차감됩니다."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 my-4">
                <div className="bg-[var(--bg-base)] p-4 rounded-2xl border border-[var(--border-default)]">
                  <p className="text-xs text-[var(--text-muted)]">사용할 이용권</p>
                  <p className="text-xl font-bold text-[var(--brand-primary)] mt-1">
                    {pendingCost.label}
                  </p>
                </div>
                <div className="bg-[var(--bg-base)] p-4 rounded-2xl border border-[var(--border-default)]">
                  <p className="text-xs text-[var(--text-muted)]">현재 보유 잔액</p>
                  <p className="text-xl font-bold text-[var(--text-body)] mt-1">
                    {pendingBalance}냥
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button 
                onClick={() => setPendingPayment(null)}
                disabled={isLoading("pending")}
                className="flex-1 py-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] rounded-xl font-bold text-sm hover:bg-[var(--bg-elevated-alt)] transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={handlePendingPaymentConfirm}
                disabled={isLoading("pending")}
                className="flex-[2] py-3 bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-[var(--text-on-brand)] rounded-xl font-bold text-sm shadow-[0_0_15px_rgba(212,175,55,0.3)] hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {renderLoadingContent("pending", pendingBalance < pendingCost.amount ? "복채 충전하기" : pendingCost.label + " 사용하기")}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 👤 [모달] 마이페이지 · 사주 보관함 */}
      {showArtLibrary && isRealUser && <ArtLibrary key={user.id} load={loadArtLibrary} close={() => setShowArtLibrary(false)}/>}
      {showHistoryModal && selectedHistory?.type === "premium" && selectedHistory.title===lifePlans.guide.title ? (
        <div className="fixed inset-0 z-[100] flex bg-black/85 backdrop-blur-sm">
          <div className="lb-archive hk-paper" role="dialog" aria-modal="true" aria-label="사주 보관함 · 인생 종합 대사전">
            <header>
              <button type="button" onClick={()=>setSelectedHistory(null)}>← 보관함</button>
              <strong>인생 종합 대사전</strong>
              <button type="button" onClick={()=>{setShowHistoryModal(false);setSelectedHistory(null);}}>닫기</button>
            </header>
            <div><LifeBook key={selectedHistory.id} text={selectedHistory.content}/></div>
          </div>
        </div>
      ) : showHistoryModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[100] flex flex-col items-center justify-center p-5 animate-in fade-in">
          <div className="hk-history bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 w-full max-w-md max-h-[85vh] rounded-3xl flex flex-col shadow-2xl relative overflow-hidden">
            
            {/* 마이페이지 상단 */}
            <div className="p-5 border-b border-[var(--border-default)] bg-[var(--bg-base)]">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-body)] flex items-center gap-2">
                    👤 마이페이지
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {user?.user_metadata?.name || user?.email || "고객"}님
                  </p>
                </div>
                <button 
                  onClick={() => { setShowHistoryModal(false); setSelectedHistory(null); }} 
                  className="text-[var(--text-muted)] hover:text-[var(--text-body)] text-3xl font-light leading-none"
                >
                  ×
                </button>
              </div>

              <div className="bg-[var(--bg-muted)] border border-[var(--border-default)] rounded-2xl p-4 mb-4">
                <p className="text-[10px] text-[var(--text-muted)] font-bold mb-2 tracking-wide">보유 이용권</p>
                <div className="flex items-center justify-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-[var(--text-muted)] mb-1">복채</p>
                    <p className="text-2xl font-black text-[var(--brand-primary)]">{standardTicket}<span className="text-sm font-bold ml-0.5">냥</span></p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-muted)]/60 text-[var(--text-muted)] text-sm font-bold hover:text-[var(--text-body)] hover:border-[var(--border-default)] hover:bg-[var(--bg-muted)] transition-all"
              >
                로그아웃
              </button>
            </div>

            {hanok && <button className="hk-library-link" type="button" onClick={() => setShowArtLibrary(true)}>나의 그림 보관함 <span>그림 열기 ›</span></button>}
            {/* 사주 보관함 헤더 */}
            <div className="px-5 py-3 border-b border-[var(--border-default)]/50 bg-[var(--bg-base)]/80">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-[var(--text-body)]">🗂️ 사주 보관함</h4>
                <span className="text-[10px] text-red-400 bg-red-400/10 px-2 py-0.5 rounded-md border border-red-400/20">
                  대사전 장기 보관
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 break-keep">
                인생 종합 대사전은 탈퇴 전까지 다시 읽고 PDF로 저장할 수 있어요. 다른 풀이와 공유 링크는 60일간 유지돼요.
              </p>
            </div>

            {/* 본문 영역 (스크롤 가능) */}
            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {selectedHistory ? (
                // 📝 상세 보기 화면 (리스트 중 하나를 클릭했을 때)
                <div className="animate-in slide-in-from-right-4 duration-300">
                  <button 
                    onClick={() => setSelectedHistory(null)} 
                    className="text-[var(--brand-primary)] text-sm font-bold mb-5 flex items-center gap-1 hover:text-[var(--brand-primary-soft)]"
                  >
                    ← 목록으로 돌아가기
                  </button>
                  <h4 className="text-xl font-bold text-[var(--text-body)] mb-2">{selectedHistory.title}</h4>
                  <p className="text-xs text-[var(--text-muted)] mb-5">
                    {new Date(selectedHistory.created_at).toLocaleString('ko-KR', { year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </p>
                  <SavedSky text={selectedHistory.content}/>
                  {hanok && selectedHistory.type === "premium" && selectedHistory.title !== "인생 사주 · 5냥" &&
                    <LifeGuide text={selectedHistory.content} expanded={selectedHistory.title === lifePlans.guide.title}/>}
                  {hanok && selectedHistory.title === "미래의 인연 얼굴 · 연애 풀이" &&
                    <button className="hk-library-link" onClick={() => setShowArtLibrary(true)}>그림 보관함에서 초상화 보기</button>}
                  <div className="hk-archive text-base md:text-lg text-[var(--text-muted)] leading-relaxed tracking-wide whitespace-pre-wrap bg-[var(--bg-base)] p-5 md:p-6 rounded-2xl border border-[var(--border-default)]">
                    {lifeOverview(selectedHistory.content?.split("@@@")[0] ?? "").replaceAll("**", "")}
                  </div>
                </div>
              ) : (
                // 📋 리스트 화면 (처음 켰을 때)
                historyList.length === 0 ? (
                  <div className="text-center py-12 text-[var(--text-muted)] text-sm">
                    보관된 운세가 없습니다.<br/>사주를 분석하고 결과를 저장해보세요!
                  </div>
                ) : (
                  historyList.map((item, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => setSelectedHistory(item)}
                      className="bg-[var(--bg-muted)] border border-[var(--border-default)] p-4 rounded-2xl cursor-pointer hover:border-[var(--brand-primary)] hover:bg-[var(--bg-elevated-alt)] transition-all group shadow-md"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[var(--brand-primary)] font-bold text-sm group-hover:text-[var(--brand-primary-soft)]">{item.title}</span>
                        <span className="text-[10px] text-[var(--text-muted)] bg-black/50 px-2 py-1 rounded-md">
                          {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                        {item.type==="premium" && item.title===lifePlans.guide.title ? "장기 보관 · 대사전 펼치기 및 PDF 저장 ›" : item.content?.split("@@@")[0]}
                      </p>
                    </div>
                  ))
                )
              )}
            </div>

            {/* Footer — 회원 탈퇴 */}
            <div className="shrink-0 px-5 py-4 border-t border-[var(--border-default)]/40 bg-[var(--bg-base)]/90 text-center">
              <button
                type="button"
                onClick={handleWithdraw}
                disabled={isWithdrawing}
                className={`text-xs transition-colors ${
                  isWithdrawing
                    ? "text-[var(--text-muted)] cursor-not-allowed"
                    : "text-[var(--text-muted)] hover:text-[var(--text-muted)] underline underline-offset-2 decoration-gray-600 hover:decoration-gray-400"
                }`}
              >
                {isWithdrawing ? "탈퇴 처리 중..." : "회원 탈퇴"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🎟️ [모달] 오늘의 무료 사주 중복 사용 → 티켓 차감 안내 */}
      {isAlreadyUsedModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[100] flex items-center justify-center p-5 animate-in fade-in">
          <div className="bg-[var(--bg-elevated)] border border-[var(--brand-primary)]/50 w-full max-w-sm rounded-3xl p-6 shadow-[0_0_30px_rgba(212,175,55,0.15)] relative">
            <div className="text-center space-y-3">
              <div className="text-4xl">🔮</div>
              <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-soft)]">
                오늘의 운세를 새로 풀이할까요?
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                오늘의 무료 운세는 이미 발급되었습니다.<br />
                복채 한 냥을 사용하면 입력한 정보로 새 풀이를 받아요.
              </p>

              <div className="bg-[var(--bg-base)]/80 border border-[var(--brand-primary)]/20 rounded-2xl px-4 py-3 mt-4">
                <p className="text-xs text-[var(--text-muted)]">보유 복채</p>
                <p className="text-lg font-bold text-[var(--brand-primary)]">복채 {standardTicket}냥</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-6">
              <button
                type="button"
                onClick={handleUseTicketAndRetry}
                disabled={isTicketProcessing}
                className={`w-full py-3.5 rounded-xl text-sm font-extrabold transition-all ${
                  isTicketProcessing
                    ? "bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed"
                    : "bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-hover)] text-[var(--text-on-brand)] hover:shadow-[0_0_18px_rgba(212,175,55,0.4)] hover:scale-[1.02] active:scale-[0.98]"
                }`}
              >
                {isTicketProcessing ? "처리 중..." : "복채 한 냥 사용"}
              </button>
              <button
                type="button"
                onClick={() => setIsAlreadyUsedModalOpen(false)}
                disabled={isTicketProcessing}
                className="w-full py-3 rounded-xl border border-[var(--border-default)] text-[var(--text-muted)] text-sm font-bold hover:text-[var(--text-body)] hover:border-[var(--border-strong)] transition-all disabled:opacity-50"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 📊 [모달] 무료 전문가용 만세력 대시보드 */}
      {showSajuDashboard && dashboardSajuResult && (
        <SajuDashboard
          name={userInfo.name}
          sajuResult={dashboardSajuResult}
          onClose={() => {
            setShowSajuDashboard(false);
            setDashboardSajuResult(null);
          }}
          onMenuSelect={handleDashboardMenuSelect}
        />
      )}
    </main>
  );

}
