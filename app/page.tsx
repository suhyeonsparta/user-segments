"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { vars } from "@teamsparta/stack-tokens";

type Mode = "macro" | "micro";
type ProductId = "hh" | "kdc" | "edt" | "scc";
type Step = 0 | 1 | 2 | 3; // 0=분석목적, 1=프로덕트, 2=목표설정, 3=문제맥락

const MODES = [
  {
    id: "macro" as Mode,
    title: "문제 발굴",
    subtitle: "지속동기 · 최종목적",
    guide: "제품이 해결할 핵심 사용자가 누구인지 정의합니다. 지속동기와 최종목적 기반으로 세그먼트를 구축합니다.",
    useCases: ["제품 전략 방향 설정", "신규 문제 발굴", "OKR 기반 우선순위"],
    defaultPerspectives: ["지속동기", "최종목적"],
  },
  {
    id: "micro" as Mode,
    title: "빠른 판단",
    subtitle: "하위목적 · 행동동기 · 전환블로커",
    guide: "지금 프로젝트에서 누구를 먼저 잡을지 빠르게 판단합니다. 솔루션 임팩트 기준으로 분류합니다.",
    useCases: ["기획 시 유저 케이스 정리", "솔루션 우선순위 결정", "디자인 의사결정 근거"],
    defaultPerspectives: ["하위목적", "행동동기", "전환블로커"],
  },
];

const PRODUCTS: { id: ProductId; name: string; desc: string }[] = [
  { id: "hh",  name: "항해99",      desc: "부트캠프 체험 → 결제" },
  { id: "kdc", name: "KDC",         desc: "국비지원 코딩 과정"  },
  { id: "edt", name: "취창업 EDT",   desc: "취창업 과정 신청"   },
  { id: "scc", name: "SCC 코딩클럽", desc: "스파르타 학습 행동" },
];

const PERSPECTIVES = [
  { id: "지속동기", label: "지속 동기", desc: "불편해도 계속 하는 이유" },
  { id: "최종목적", label: "최종 목적", desc: "제품으로 얻고 싶은 결과물" },
  { id: "하위목적", label: "하위 목적", desc: "최종 목적까지 단계별 과제" },
  { id: "행동동기", label: "행동 동기", desc: "이 행동을 선택한 이유" },
  { id: "전환블로커", label: "전환 블로커", desc: "제품 경험 중 물리적 허들" },
];

const LOADING_COPIES = [
  "그로스 스쿼드의 중요한 엉덩이를 찾고 있습니다...",
  "누구의 엉덩이가 가장 중요한가?",
  "유저 세그먼트를 분류하는 중...",
  "JTBD 프레임워크를 적용하는 중...",
  "앰플리튜드 지표를 매핑하는 중...",
  "거의 다 찾았습니다! 🍑",
];

const STORAGE_KEY = "segment_inputs";

const STEP_LABELS = ["분석 목적", "프로덕트", "목표 설정", "문제 맥락"];

export default function HomePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [mode, setMode] = useState<Mode>("macro");
  const [product, setProduct] = useState<ProductId>("hh");
  const [problemContext, setProblemContext] = useState("");
  const [userData, setUserData] = useState("");
  const [squadGoal, setSquadGoal] = useState("");
  const [companyGoal, setCompanyGoal] = useState("");
  const [selected, setSelected] = useState<string[]>(MODES[0].defaultPerspectives);
  const [loading, setLoading] = useState(false);
  const [loadingCopyIdx, setLoadingCopyIdx] = useState(0);
  const [error, setError] = useState("");

  const currentMode = MODES.find((m) => m.id === mode)!;

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
      const { problemContext: pc, userData: ud, squadGoal: sq, companyGoal: cg, selected: sel, mode: md, product: pr } = JSON.parse(saved);
      if (pc) setProblemContext(pc);
      if (ud) setUserData(ud);
      if (sq) setSquadGoal(sq);
      if (cg) setCompanyGoal(cg);
      if (sel?.length) setSelected(sel);
      if (md) setMode(md as Mode);
      if (pr) setProduct(pr as ProductId);
    } catch {}
  }, []);

  const handleModeChange = (newMode: Mode) => {
    setMode(newMode);
    setSelected(MODES.find((m) => m.id === newMode)!.defaultPerspectives);
  };

  const togglePerspective = useCallback((id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }, []);

  const canAdvance = () => {
    if (step === 3 && !problemContext.trim()) return false;
    if (step === 3 && selected.length === 0) return false;
    return true;
  };

  const handleSubmit = async () => {
    if (!problemContext.trim()) { setError("문제 맥락을 입력해주세요."); return; }
    if (selected.length === 0) { setError("분류 관점을 1개 이상 선택해주세요."); return; }

    localStorage.setItem(STORAGE_KEY, JSON.stringify({ problemContext, userData, squadGoal, companyGoal, selected, mode, product }));
    setError("");
    setLoading(true);
    setLoadingCopyIdx(0);

    const interval = setInterval(() => {
      setLoadingCopyIdx((i) => (i + 1) % LOADING_COPIES.length);
    }, 2500);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemContext, userData, perspectives: selected, squadGoal, companyGoal, product }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "분석 실패");
      localStorage.setItem("segment_result", JSON.stringify(data));
      localStorage.setItem("segment_goals", JSON.stringify({ squadGoal, companyGoal }));
      router.push("/result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        body { margin: 0; }
        .sidebar-glass {
          background: linear-gradient(160deg, rgba(28,30,32,0.97) 0%, rgba(20,22,23,0.99) 100%);
          backdrop-filter: blur(24px) saturate(180%);
          -webkit-backdrop-filter: blur(24px) saturate(180%);
          border-right: 1px solid rgba(255,255,255,0.07);
        }
        .choice-btn { transition: background 0.12s, border-color 0.12s; }
        .input-field { transition: border-color .12s; }
        .input-field:focus { outline: none; border-color: #191F28 !important; }
        .persp-row:hover { background: #f7f8f9 !important; }
        .cta-btn:hover:not(:disabled) { opacity: 0.88; }
        @keyframes pulse-dot { 0%,100%{opacity:.3;transform:scale(.8)} 50%{opacity:1;transform:scale(1)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        .fade-up { animation: fadeUp 0.3s ease both; }
      `}</style>

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center"
          style={{ background: "rgba(255,255,255,0.96)", backdropFilter: "blur(8px)" }}>
          <span style={{ fontSize: 40, marginBottom: 20 }}>🍑</span>
          <p className="font-semibold" style={{ fontSize: 15, color: vars.text.primary, marginBottom: 6 }}>
            중요한 엉덩이 찾는 중
          </p>
          <p style={{ fontSize: 13, color: vars.text.tertiary }}>{LOADING_COPIES[loadingCopyIdx]}</p>
          <div className="flex" style={{ gap: 6, marginTop: 20 }}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="rounded-full" style={{
                width: 6, height: 6, background: vars.text.primary, display: "block",
                animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
          <p style={{ fontSize: 11, color: vars.text.quaternary, marginTop: 16 }}>약 20~40초 소요됩니다</p>
        </div>
      )}

      <div className="flex h-screen overflow-hidden">

        {/* ══════════ SIDEBAR ══════════ */}
        <aside
          className="sidebar-glass flex flex-col flex-shrink-0"
          style={{ width: 220, padding: "28px 18px" }}
        >
          {/* Logo */}
          <div style={{ marginBottom: 32 }}>
            <div className="flex items-center" style={{ gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 22 }}>🍑</span>
              <p className="font-bold" style={{ fontSize: 13, color: "rgba(255,255,255,0.92)", letterSpacing: "-0.01em" }}>
                중요한 엉덩이 찾기
              </p>
            </div>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", paddingLeft: 30 }}>
              그로스 스쿼드 · 세그먼트 우선순위
            </p>
          </div>

          {/* Step Progress */}
          <div className="flex flex-col" style={{ gap: 4 }}>
            {STEP_LABELS.map((label, i) => {
              const isDone = i < step;
              const isActive = i === step;
              return (
                <button
                  key={i}
                  onClick={() => { if (i <= step) setStep(i as Step); }}
                  className="flex items-center text-left"
                  style={{ gap: 10, padding: "8px 4px", cursor: i <= step ? "pointer" : "default" }}
                >
                  <div style={{
                    width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 700,
                    background: isDone ? "#12B76A" : isActive ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.08)",
                    color: isDone ? "#fff" : isActive ? "#191F28" : "rgba(255,255,255,0.25)",
                    border: isActive ? "none" : "none",
                  }}>
                    {isDone ? "✓" : i + 1}
                  </div>
                  <span style={{
                    fontSize: 12,
                    fontWeight: isActive ? 700 : 400,
                    color: isActive ? "rgba(255,255,255,0.92)" : isDone ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.22)",
                  }}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Summary of selections */}
          {step > 0 && (
            <div style={{ marginTop: 24, borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 16 }}>
              {step > 0 && (
                <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginBottom: 4 }}>
                  {currentMode.title} · {currentMode.subtitle}
                </p>
              )}
              {step > 1 && (
                <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginBottom: 4 }}>
                  {PRODUCTS.find(p => p.id === product)?.name}
                </p>
              )}
              {step > 2 && (squadGoal || companyGoal) && (
                <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginBottom: 4 }}>
                  {squadGoal || companyGoal}
                </p>
              )}
            </div>
          )}
        </aside>

        {/* ══════════ MAIN ══════════ */}
        <main className="flex-1 overflow-y-auto" style={{ background: vars.background.default }}>
          <div style={{ maxWidth: 600, margin: "0 auto", padding: "64px 32px 32px" }}>

            {/* ── Step 0: 분석 목적 ── */}
            {step === 0 && (
              <div className="fade-up">
                <p style={{ fontSize: 12, color: vars.text.quaternary, marginBottom: 8 }}>Step 1 · 분석 목적</p>
                <h2 className="font-bold" style={{ fontSize: 22, color: vars.text.primary, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  어떤 목적으로 분석하나요?
                </h2>
                <p style={{ fontSize: 14, color: vars.text.tertiary, marginBottom: 32 }}>
                  목적에 따라 분류 관점이 달라집니다.
                </p>
                <div className="flex flex-col" style={{ gap: 12 }}>
                  {MODES.map((m) => {
                    const isActive = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleModeChange(m.id)}
                        className="choice-btn text-left rounded-2xl"
                        style={{
                          padding: "20px 22px",
                          border: `2px solid ${isActive ? vars.text.primary : vars.line.nonClickable}`,
                          background: isActive ? vars.text.primary : vars.background.default,
                        }}
                      >
                        <p className="font-bold" style={{ fontSize: 15, color: isActive ? vars.text.inverse : vars.text.primary, marginBottom: 4 }}>
                          {m.title}
                        </p>
                        <p style={{ fontSize: 12, color: isActive ? "rgba(255,255,255,0.6)" : vars.text.tertiary, marginBottom: 10 }}>
                          {m.subtitle}
                        </p>
                        <p style={{ fontSize: 12, color: isActive ? "rgba(255,255,255,0.7)" : vars.text.secondary, lineHeight: 1.6 }}>
                          {m.guide}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {/* 분류 관점 */}
                <div style={{ marginTop: 28 }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: vars.text.secondary, marginBottom: 10 }}>
                    분류 관점 조정 <span style={{ fontWeight: 400, color: vars.text.quaternary }}>(모드에 따라 자동 선택)</span>
                  </p>
                  <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${vars.line.nonClickable}` }}>
                    {PERSPECTIVES.map((p, i) => {
                      const on = selected.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePerspective(p.id)}
                          className="persp-row w-full text-left flex items-center gap-3 transition-colors"
                          style={{
                            padding: "11px 14px",
                            background: on ? vars.fill.subtle : vars.background.default,
                            borderTop: i > 0 ? `1px solid ${vars.line.nonClickable}` : "none",
                          }}
                        >
                          <span className="flex-shrink-0 rounded" style={{
                            width: 15, height: 15,
                            border: `1.5px solid ${on ? vars.text.primary : vars.line.clickable}`,
                            background: on ? vars.text.primary : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {on && (
                              <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                                <path d="M1 3L3 5.5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </span>
                          <div>
                            <span className="block" style={{ fontSize: 13, fontWeight: on ? 600 : 400, color: vars.text.primary }}>{p.label}</span>
                            <span style={{ fontSize: 11, color: vars.text.tertiary }}>{p.desc}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="cta-btn w-full rounded-xl font-semibold mt-8"
                  style={{ padding: "13px", fontSize: 14, background: vars.text.primary, color: vars.text.inverse }}
                >
                  다음 →
                </button>
              </div>
            )}

            {/* ── Step 1: 프로덕트 선택 ── */}
            {step === 1 && (
              <div className="fade-up">
                <p style={{ fontSize: 12, color: vars.text.quaternary, marginBottom: 8 }}>Step 2 · 프로덕트</p>
                <h2 className="font-bold" style={{ fontSize: 22, color: vars.text.primary, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  어떤 프로덕트를 분석하나요?
                </h2>
                <p style={{ fontSize: 14, color: vars.text.tertiary, marginBottom: 32 }}>
                  선택한 프로덕트의 Amplitude 실데이터가 분석에 반영됩니다.
                </p>
                <div className="grid grid-cols-2" style={{ gap: 12 }}>
                  {PRODUCTS.map((p) => {
                    const isActive = product === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setProduct(p.id)}
                        className="choice-btn text-left rounded-2xl"
                        style={{
                          padding: "20px 22px",
                          border: `2px solid ${isActive ? vars.text.primary : vars.line.nonClickable}`,
                          background: isActive ? vars.text.primary : vars.background.default,
                        }}
                      >
                        <p className="font-bold" style={{ fontSize: 15, color: isActive ? vars.text.inverse : vars.text.primary, marginBottom: 4 }}>
                          {p.name}
                        </p>
                        <p style={{ fontSize: 12, color: isActive ? "rgba(255,255,255,0.6)" : vars.text.tertiary }}>
                          {p.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-3 mt-8">
                  <button onClick={() => setStep(0)} className="rounded-xl font-semibold border"
                    style={{ padding: "13px 24px", fontSize: 14, borderColor: vars.line.nonClickable, color: vars.text.secondary, background: vars.background.default }}>
                    ← 이전
                  </button>
                  <button onClick={() => setStep(2)} className="cta-btn flex-1 rounded-xl font-semibold"
                    style={{ padding: "13px", fontSize: 14, background: vars.text.primary, color: vars.text.inverse }}>
                    다음 →
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 2: 목표 설정 ── */}
            {step === 2 && (
              <div className="fade-up">
                <p style={{ fontSize: 12, color: vars.text.quaternary, marginBottom: 8 }}>Step 3 · 목표 설정</p>
                <h2 className="font-bold" style={{ fontSize: 22, color: vars.text.primary, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  지금 무엇을 달성하려 하나요?
                </h2>
                <p style={{ fontSize: 14, color: vars.text.tertiary, marginBottom: 32 }}>
                  목표가 명확할수록 세그먼트 우선순위가 정확해집니다. 없으면 건너뛰어도 됩니다.
                </p>
                <div className="flex flex-col" style={{ gap: 18 }}>
                  {[
                    { label: "전사 목표", value: companyGoal, setter: setCompanyGoal, placeholder: "예) MAU 50만 달성" },
                    { label: "스쿼드 목표", value: squadGoal, setter: setSquadGoal, placeholder: "예) 체험 → 수강 전환율 30%→35%" },
                  ].map(({ label, value, setter, placeholder }) => (
                    <div key={label}>
                      <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: vars.text.primary, marginBottom: 6 }}>
                        {label} <span style={{ fontWeight: 400, color: vars.text.quaternary, fontSize: 12 }}>선택</span>
                      </label>
                      <input
                        className="w-full rounded-xl border input-field"
                        style={{ padding: "11px 13px", fontSize: 13, borderColor: vars.line.nonClickable, color: vars.text.primary, background: vars.background.default }}
                        placeholder={placeholder}
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3 mt-8">
                  <button onClick={() => setStep(1)} className="rounded-xl font-semibold border"
                    style={{ padding: "13px 24px", fontSize: 14, borderColor: vars.line.nonClickable, color: vars.text.secondary, background: vars.background.default }}>
                    ← 이전
                  </button>
                  <button onClick={() => setStep(3)} className="cta-btn flex-1 rounded-xl font-semibold"
                    style={{ padding: "13px", fontSize: 14, background: vars.text.primary, color: vars.text.inverse }}>
                    다음 →
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 3: 문제 맥락 ── */}
            {step === 3 && (
              <div className="fade-up">
                <p style={{ fontSize: 12, color: vars.text.quaternary, marginBottom: 8 }}>Step 4 · 문제 맥락</p>
                <h2 className="font-bold" style={{ fontSize: 22, color: vars.text.primary, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  어떤 문제를 풀려고 하나요? 🍑
                </h2>
                <p style={{ fontSize: 14, color: vars.text.tertiary, marginBottom: 32 }}>
                  상황, 이슈, 결정이 필요한 내용을 자유롭게 입력하세요.
                </p>
                <div className="flex flex-col" style={{ gap: 16 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: vars.text.primary, marginBottom: 6 }}>
                      문제 맥락 <span style={{ color: vars.status.error.default, fontSize: 12 }}>필수</span>
                    </label>
                    <textarea
                      className="w-full rounded-xl border resize-none input-field"
                      style={{ padding: "11px 13px", fontSize: 13, borderColor: vars.line.nonClickable, color: vars.text.primary, background: vars.background.default, minHeight: 160, lineHeight: 1.7 }}
                      placeholder="예) 수강신청 전환율이 낮아지고 있어. 특히 체험 → 결제 단계에서 이탈이 많은데, 어떤 유저를 중심으로 솔루션을 설계해야 할지 결정이 어려워."
                      value={problemContext}
                      onChange={(e) => setProblemContext(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: vars.text.primary, marginBottom: 6 }}>
                      유저 데이터 <span style={{ fontWeight: 400, color: vars.text.quaternary, fontSize: 12 }}>선택 — 인터뷰·CS·Amplitude·시트 등</span>
                    </label>
                    <textarea
                      className="w-full rounded-xl border resize-none input-field"
                      style={{ padding: "11px 13px", fontSize: 13, borderColor: vars.line.nonClickable, color: vars.text.primary, background: vars.background.default, minHeight: 90, lineHeight: 1.7 }}
                      placeholder="데이터를 여기에 붙여넣어주세요."
                      value={userData}
                      onChange={(e) => setUserData(e.target.value)}
                    />
                  </div>
                </div>
                {error && (
                  <p style={{ fontSize: 12, color: vars.status.error.default, marginTop: 10 }}>{error}</p>
                )}
                <div className="flex gap-3 mt-8">
                  <button onClick={() => setStep(2)} className="rounded-xl font-semibold border"
                    style={{ padding: "13px 24px", fontSize: 14, borderColor: vars.line.nonClickable, color: vars.text.secondary, background: vars.background.default }}>
                    ← 이전
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={loading || !canAdvance()}
                    className="cta-btn flex-1 rounded-xl font-semibold"
                    style={{
                      padding: "13px",
                      fontSize: 14,
                      background: !canAdvance() ? vars.fill.default : vars.text.primary,
                      color: !canAdvance() ? vars.text.tertiary : vars.text.inverse,
                      cursor: !canAdvance() ? "not-allowed" : "pointer",
                    }}
                  >
                    {loading ? "분석 중..." : "🍑 엉덩이 찾기 시작"}
                  </button>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </>
  );
}
