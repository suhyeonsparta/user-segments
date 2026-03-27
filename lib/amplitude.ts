const API_KEY = (process.env.AMPLITUDE_API_KEY || "").trim();
const SECRET_KEY = (process.env.AMPLITUDE_SECRET_KEY || "").trim();
const BASE = "https://amplitude.com/api/2";

function authHeader() {
  return "Basic " + Buffer.from(`${API_KEY}:${SECRET_KEY}`).toString("base64");
}

function dateRange(days = 30) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  return { start: fmt(start), end: fmt(end) };
}

async function fetchSegmentation(eventName: string, metric = "totals", days = 30) {
  const { start, end } = dateRange(days);
  const params = new URLSearchParams({
    e: JSON.stringify({ event_type: eventName }),
    start, end, m: metric,
  });
  const res = await fetch(`${BASE}/events/segmentation?${params}`, {
    headers: { Authorization: authHeader() },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.data ?? null;
}

/* ─── 프로덕트별 이벤트 정의 ─────────────────────────── */
export interface ProductConfig {
  id: string;
  name: string;
  description: string;
  funnel: { name: string; eventType: string }[];
  journey: { stage: string; label: string; description: string; eventType: string; color: string }[];
  behavior: { name: string; label: string; eventType: string; category: string }[];
}

export const PRODUCT_CONFIGS: Record<string, ProductConfig> = {
  hh: {
    id: "hh",
    name: "항해99",
    description: "개발 부트캠프 체험 → 결제 퍼널",
    funnel: [
      { name: "체험 랜딩 뷰",   eventType: "hhlite_trial_hiddenlanding_view" },
      { name: "체험 신청 클릭", eventType: "hhlite_trial_sessionapply_click" },
      { name: "결제 페이지 뷰", eventType: "hh_payment_page_view" },
      { name: "결제 버튼 클릭", eventType: "hh_payment_button_click" },
      { name: "결제 완료",      eventType: "hh_payment_purchase_completed" },
    ],
    journey: [
      { stage: "awareness",    label: "인지",    description: "체험 랜딩 유입",  eventType: "hhlite_trial_hiddenlanding_view",   color: "#4361EE" },
      { stage: "interest",     label: "관심",    description: "체험 신청 의향",  eventType: "hhlite_trial_sessionapply_view",    color: "#7209B7" },
      { stage: "trial",        label: "신청",    description: "체험 신청 완료",  eventType: "hhlite_trial_sessionapply_click",   color: "#F77F00" },
      { stage: "consideration",label: "결제 검토",description: "결제 페이지 뷰", eventType: "hh_payment_page_view",              color: "#F75A54" },
      { stage: "intent",       label: "결제 의향",description: "결제 버튼 클릭", eventType: "hh_payment_button_click",           color: "#C01048" },
      { stage: "conversion",   label: "전환",    description: "결제 완료",       eventType: "hh_payment_purchase_completed",     color: "#12B76A" },
      { stage: "retention",    label: "학습",    description: "강의 완료",        eventType: "scc_lecture_completed",             color: "#027A48" },
    ],
    behavior: [
      { name: "강의 시작",  label: "강의 시작",  eventType: "scc_lecture_start",      category: "behavior" },
      { name: "강의 완료",  label: "강의 완료",  eventType: "scc_lecture_completed",  category: "behavior" },
      { name: "숙제 완료",  label: "숙제 완료",  eventType: "scc_homework_completed", category: "behavior" },
      { name: "결제 완료",  label: "결제 완료",  eventType: "hh_payment_purchase_completed", category: "purchase" },
    ],
  },
  kdc: {
    id: "kdc",
    name: "KDC",
    description: "국비지원 코딩 과정 등록 퍼널",
    funnel: [
      { name: "신청 페이지 뷰",  eventType: "kdc_virtualApply_page_view" },
      { name: "결제 선택 완료",  eventType: "kdc_payment_select_completed" },
      { name: "결제 등록 완료",  eventType: "kdc_payment_register_completed" },
      { name: "결제 완료",       eventType: "kdc_payment_purchase_completed" },
    ],
    journey: [
      { stage: "awareness",   label: "인지",   description: "신청 페이지 유입",  eventType: "kdc_virtualApply_page_view",      color: "#4361EE" },
      { stage: "interest",    label: "관심",   description: "결제 옵션 선택",    eventType: "kdc_payment_select_completed",    color: "#7209B7" },
      { stage: "intent",      label: "등록",   description: "결제 정보 입력",    eventType: "kdc_payment_register_completed",  color: "#F77F00" },
      { stage: "conversion",  label: "전환",   description: "결제 완료",          eventType: "kdc_payment_purchase_completed",  color: "#12B76A" },
      { stage: "retention",   label: "학습",   description: "강의 완료",          eventType: "scc_lecture_completed",           color: "#027A48" },
    ],
    behavior: [
      { name: "결제 선택", label: "결제 선택", eventType: "kdc_payment_select_completed",   category: "apply" },
      { name: "결제 등록", label: "결제 등록", eventType: "kdc_payment_register_completed",  category: "apply" },
      { name: "결제 완료", label: "결제 완료", eventType: "kdc_payment_purchase_completed",  category: "purchase" },
      { name: "강의 완료", label: "강의 완료", eventType: "scc_lecture_completed",           category: "behavior" },
    ],
  },
  edt: {
    id: "edt",
    name: "취창업 EDT",
    description: "취창업 과정 신청 퍼널",
    funnel: [
      { name: "상품 상세 뷰",  eventType: "edt_productDetail_page_view" },
      { name: "신청 버튼 클릭",eventType: "edt_productDetail_apply_click" },
      { name: "신청 페이지 뷰",eventType: "edt_apply_page_view" },
      { name: "신청 완료",     eventType: "edt_apply_formSubmit_completed" },
    ],
    journey: [
      { stage: "awareness",  label: "인지",   description: "상품 상세 페이지",  eventType: "edt_productDetail_page_view",    color: "#4361EE" },
      { stage: "interest",   label: "관심",   description: "신청 버튼 클릭",    eventType: "edt_productDetail_apply_click",  color: "#7209B7" },
      { stage: "intent",     label: "신청",   description: "신청 폼 진입",       eventType: "edt_apply_page_view",            color: "#F77F00" },
      { stage: "conversion", label: "완료",   description: "신청 제출 완료",     eventType: "edt_apply_formSubmit_completed", color: "#12B76A" },
    ],
    behavior: [
      { name: "상품 상세",  label: "상품 상세 뷰",  eventType: "edt_productDetail_page_view",   category: "behavior" },
      { name: "신청 클릭",  label: "신청 클릭",     eventType: "edt_productDetail_apply_click",  category: "apply" },
      { name: "신청 완료",  label: "신청 완료",     eventType: "edt_apply_formSubmit_completed", category: "purchase" },
    ],
  },
  scc: {
    id: "scc",
    name: "SCC 코딩클럽",
    description: "스파르타 코딩클럽 학습 행동",
    funnel: [
      { name: "강의 페이지 뷰",  eventType: "scc_lecturePage_view" },
      { name: "강의 시작",       eventType: "scc_lecture_start" },
      { name: "강의 완료",       eventType: "scc_lecture_completed" },
      { name: "숙제 완료",       eventType: "scc_homework_completed" },
    ],
    journey: [
      { stage: "start",      label: "강의 진입", description: "강의 페이지 뷰",  eventType: "scc_lecturePage_view",    color: "#4361EE" },
      { stage: "play",       label: "강의 시작", description: "재생 시작",        eventType: "scc_lecture_start",       color: "#7209B7" },
      { stage: "complete",   label: "강의 완료", description: "영상 완료",        eventType: "scc_lecture_completed",   color: "#2EC4B6" },
      { stage: "homework",   label: "숙제 완료", description: "과제 제출",        eventType: "scc_homework_completed",  color: "#12B76A" },
      { stage: "survey",     label: "설문 완료", description: "수료 피드백",      eventType: "scc_rcmdSurvey_completed",color: "#027A48" },
    ],
    behavior: [
      { name: "강의 시작",  label: "강의 시작",  eventType: "scc_lecture_start",        category: "behavior" },
      { name: "강의 완료",  label: "강의 완료",  eventType: "scc_lecture_completed",    category: "behavior" },
      { name: "숙제 완료",  label: "숙제 완료",  eventType: "scc_homework_completed",   category: "behavior" },
      { name: "설문 완료",  label: "설문 완료",  eventType: "scc_rcmdSurvey_completed", category: "behavior" },
    ],
  },
};

/* ─── 타입 정의 ─────────────────────────────────────────── */
export interface FunnelStep {
  name: string;
  eventType: string;
  users: number;
  conversionRate: number;
}

export interface EventVolume {
  name: string;
  label: string;
  count: number;
  category: string;
}

export interface JourneyStage {
  stage: string;
  label: string;
  description: string;
  eventType: string;
  users: number;
  conversionFromFirst: number;
  dropFromPrev: number;
  color: string;
}

export interface AmplitudeVisualData {
  product: string;
  productName: string;
  funnel: FunnelStep[];
  topEvents: EventVolume[];
  journey: JourneyStage[];
  period: string;
  fetchedAt: string;
}

/* ─── 데이터 수집 ────────────────────────────────────────── */
export async function fetchAmplitudeVisualData(productId = "hh"): Promise<AmplitudeVisualData | null> {
  if (!API_KEY || !SECRET_KEY) return null;

  const config = PRODUCT_CONFIGS[productId] ?? PRODUCT_CONFIGS.hh;

  try {
    // 퍼널 데이터
    const funnelRaw = await Promise.allSettled(
      config.funnel.map(ev => fetchSegmentation(ev.eventType, "totals", 30))
    );
    const funnelCounts = config.funnel.map((ev, i) => {
      const r = funnelRaw[i];
      if (r.status !== "fulfilled" || !r.value) return { ...ev, users: 0 };
      const series = r.value.series?.[0] ?? [];
      const total = Array.isArray(series) ? series.reduce((a: number, b: number) => a + b, 0) : 0;
      return { ...ev, users: total };
    });
    const topCount = funnelCounts[0]?.users || 1;
    const funnel: FunnelStep[] = funnelCounts.map(step => ({
      name: step.name,
      eventType: step.eventType,
      users: step.users,
      conversionRate: topCount > 0 ? Math.round((step.users / topCount) * 100) : 0,
    }));

    // 행동 이벤트
    const behaviorRaw = await Promise.allSettled(
      config.behavior.map(ev => fetchSegmentation(ev.eventType, "totals", 30))
    );
    const topEvents: EventVolume[] = config.behavior.map((ev, i) => {
      const r = behaviorRaw[i];
      if (r.status !== "fulfilled" || !r.value) return { name: ev.name, label: ev.label, count: 0, category: ev.category };
      const series = r.value.series?.[0] ?? [];
      const total = Array.isArray(series) ? series.reduce((a: number, b: number) => a + b, 0) : 0;
      return { name: ev.name, label: ev.label, count: total, category: ev.category };
    }).filter(e => e.count > 0);

    // 저니맵 데이터
    const journeyRaw = await Promise.allSettled(
      config.journey.map(s => fetchSegmentation(s.eventType, "totals", 30))
    );
    const journeyCounts = config.journey.map((s, i) => {
      const r = journeyRaw[i];
      if (r.status !== "fulfilled" || !r.value) return { ...s, users: 0 };
      const series = r.value.series?.[0] ?? [];
      const total = Array.isArray(series) ? series.reduce((a: number, b: number) => a + b, 0) : 0;
      return { ...s, users: total };
    });
    const journeyTop = Math.max(...journeyCounts.map(s => s.users), 1);
    const journey: JourneyStage[] = journeyCounts.map((s, i) => ({
      ...s,
      conversionFromFirst: Math.round((s.users / journeyTop) * 100),
      dropFromPrev: i === 0 ? 0 : Math.max(0, journeyCounts[i - 1].users - s.users),
    }));

    const { start, end } = dateRange(30);
    return {
      product: config.id,
      productName: config.name,
      funnel,
      topEvents,
      journey,
      period: `${start.slice(0,4)}-${start.slice(4,6)}-${start.slice(6,8)} ~ ${end.slice(0,4)}-${end.slice(4,6)}-${end.slice(6,8)}`,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function collectAmplitudeContext(productId = "hh"): Promise<string> {
  if (!API_KEY || !SECRET_KEY) return "Amplitude 키 미설정 — 실데이터 없이 분석합니다.";
  try {
    const visualData = await fetchAmplitudeVisualData(productId);
    if (!visualData) return "Amplitude 데이터 조회 실패";
    const lines: string[] = [`[Amplitude 실데이터 — ${visualData.productName} 최근 30일]`];
    if (visualData.funnel.length > 0) {
      lines.push("## 전환 퍼널");
      visualData.funnel.forEach(s => lines.push(`  ${s.name}: ${s.users.toLocaleString()}명 (${s.conversionRate}%)`));
    }
    if (visualData.topEvents.length > 0) {
      lines.push("## 핵심 행동 이벤트");
      visualData.topEvents.forEach(ev => lines.push(`  ${ev.label}: ${ev.count.toLocaleString()}회`));
    }
    return lines.join("\n");
  } catch {
    return "Amplitude 연결 실패";
  }
}
