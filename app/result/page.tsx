"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { vars } from "@teamsparta/stack-tokens";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer,
} from "recharts";

/* ─── Types ─────────────────────────────────────────────── */
interface UserType { name:string; role:string; fear:string; expectation:string; finalGoal:string; unexpectedInsight?:string; }
interface SegmentItem { name:string; description:string; estimatedSize:string; coreJTBD:string; painPoints:string[]; productFit:string; decisionCriteria:string; }
interface SegmentGroup { perspective:string; items:SegmentItem[]; }
interface CausalChain { upperGoal:string; subGoals:string[]; keyBehaviors:string[]; decisionMoment:string; whyCritical:string; }
interface Priority { rank:number; segmentName:string; strategicImportance:string; implementationDifficulty:string; reason:string; causalChain?:CausalChain; }
interface AllSegment { name:string; brief:string; isPriority:boolean; priorityRank?:number|null; reason:string; }
interface AmplitudeMetric { metric:string; why:string; howToFind:string; priority:string; }
interface ProductUXInsight { stage:string; friction:string; affectedSegment:string; hypothesis:string; }
interface Result {
  problemContext:string; summary:string;
  userTypes:UserType[]; segments:SegmentGroup[];
  demographicInsights:{criterion:string;insight:string}[];
  priorities:Priority[]; allSegmentsConsidered:AllSegment[];
  amplitudeMetrics:AmplitudeMetric[]; productUXInsights:ProductUXInsight[];
  selfReview:string;
  amplitudeVisualData?: AmplitudeVisualData;
}
interface Goals { squadGoal:string; companyGoal:string; }
interface FunnelStep { name:string; eventType:string; users:number; conversionRate:number; }
interface EventVolume { name:string; label:string; count:number; category:string; }
interface JourneyStage { stage:string; label:string; description:string; eventType:string; users:number; conversionFromFirst:number; dropFromPrev:number; color:string; }
interface AmplitudeVisualData { funnel:FunnelStep[]; topEvents:EventVolume[]; journey:JourneyStage[]; period:string; fetchedAt:string; }


const RANK_ICON = ["🥇","🥈","🥉"];
const RANK_COLOR = [vars.deepRed[50], vars.status.warning.default, vars.status.success.default];
const RANK_BG = [vars.deepRed[5], vars.status.warning.subtlest, vars.status.success.subtlest];
const DIFF_COLOR:Record<string,string> = { 낮음:vars.status.success.default, 중간:vars.status.warning.default, 높음:vars.status.error.default };
const DIFF_BG:Record<string,string> = { 낮음:vars.status.success.subtlest, 중간:vars.status.warning.subtlest, 높음:vars.status.error.subtlest };

function Badge({ children, bg=vars.fill.subtle, color=vars.text.secondary }:{ children:React.ReactNode; bg?:string; color?:string }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold" style={{background:bg,color}}>
      {children}
    </span>
  );
}

function Card({ children, className="", style={} }:{children:React.ReactNode;className?:string;style?:React.CSSProperties}) {
  return (
    <div className={`rounded-2xl ${className}`} style={{background:vars.neutral[0],boxShadow:vars.shadow.elevation1,...style}}>
      {children}
    </div>
  );
}

/* ─── 인과 체인 ──────────────────────────────────────────── */
function CausalChainFlow({ chain, segColor }: { chain: CausalChain; segColor: string }) {
  const steps = [
    { icon:"🎯", label:"상위목적", content: chain.upperGoal, isList: false, color:"#4361EE" },
    { icon:"📋", label:"하위목적", content: chain.subGoals, isList: true, color:"#7209B7" },
    { icon:"🔄", label:"핵심 행동", content: chain.keyBehaviors, isList: true, color:"#F77F00" },
    { icon:"⚖️", label:"의사결정 기준", content: chain.decisionMoment, isList: false, color:"#2EC4B6" },
    { icon:"🔴", label:"우리에게 치명적인 이유", content: chain.whyCritical, isList: false, color: segColor },
  ];

  return (
    <div>
      {steps.map((step, i) => (
        <div key={i}>
          <div className="flex gap-3 items-start p-4 rounded-2xl" style={{background:vars.background.default,border:`1px solid ${vars.line.nonClickable}`}}>
            <span style={{fontSize:18,lineHeight:1,marginTop:2}}>{step.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold mb-1.5" style={{color:step.color}}>{step.label}</p>
              {step.isList && Array.isArray(step.content) ? (
                <div className="flex flex-wrap gap-1.5">
                  {(step.content as string[]).map((item, j) => (
                    <span key={j} className="text-xs px-2.5 py-1 rounded-xl font-medium" style={{background:"#fff",border:"1px solid #E5E8EB",color:"#4E5968"}}>{item}</span>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-relaxed" style={{color:vars.text.primary}}>{step.content as string}</p>
              )}
            </div>
          </div>
          {i < steps.length - 1 && (
            <div className="flex justify-center py-1.5">
              <span style={{color:"#D1D5DB",fontSize:18}}>↓</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── 섹션 네비 ──────────────────────────────────────────── */
type SectionKey = "summary" | "segment" | "amplitude" | "journey" | "compare" | "detail";

const SECTIONS: { key: SectionKey; icon: string; label: string }[] = [
  { key: "summary",   icon: "🍑", label: "핵심 요약"     },
  { key: "segment",   icon: "🎯", label: "세그먼트"      },
  { key: "amplitude", icon: "📊", label: "Amplitude"    },
  { key: "journey",   icon: "🗺", label: "저니맵"        },
  { key: "compare",   icon: "⚖️", label: "전체 비교"     },
  { key: "detail",    icon: "🔍", label: "상세 분석"     },
];

/* ─── Main ───────────────────────────────────────────────── */
export default function ResultPage() {
  const router = useRouter();
  const [result, setResult] = useState<Result|null>(null);
  const [goals, setGoals] = useState<Goals>({squadGoal:"",companyGoal:""});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [createdBy, setCreatedBy] = useState("");
  const [attachFile, setAttachFile] = useState<File|null>(null);
  const [supabaseSaving, setSupabaseSaving] = useState(false);
  const [supabaseMsg, setSupabaseMsg] = useState("");
  const [selectedSeg, setSelectedSeg] = useState(0);
  const [activeSection, setActiveSection] = useState<SectionKey>("summary");

  useEffect(() => {
    const raw = localStorage.getItem("segment_result");
    if (!raw) { router.push("/"); return; }
    setResult(JSON.parse(raw));
    const g = localStorage.getItem("segment_goals");
    if (g) setGoals(JSON.parse(g));
  }, [router]);

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      `🍑 중요한 엉덩이 찾기 — 분석 결과`,``,
      `📌 핵심 요약`,result.summary,``,
      `🎯 TOP 3 우선 세그먼트`,
      ...result.priorities.map(p => `${RANK_ICON[p.rank-1]} ${p.segmentName}: ${p.reason}`),
      ``,`🔍 셀프 검토`,result.selfReview,
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSupabase = async () => {
    if (!result) return;
    setSupabaseSaving(true); setSupabaseMsg("");
    try {
      const fd = new FormData();
      fd.append("result", JSON.stringify(result));
      fd.append("goals", JSON.stringify(goals));
      const rawP = localStorage.getItem("segment_perspectives");
      fd.append("perspectives", rawP || "[]");
      fd.append("created_by", createdBy);
      if (attachFile) fd.append("file", attachFile);
      const res = await fetch("/api/save-supabase", { method:"POST", body:fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSupabaseMsg("✅ Supabase에 저장됐어요!");
      setShowSaveModal(false);
    } catch(e) {
      setSupabaseMsg(e instanceof Error ? `❌ ${e.message}` : "❌ 저장 실패");
    } finally { setSupabaseSaving(false); }
  };

  const handleSaveNotion = async () => {
    if (!result) return;
    setSaving(true); setSaveMsg("");
    try {
      const res = await fetch("/api/save-notion", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ result }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSaveMsg("✅ Notion에 저장됐어요!");
    } catch { setSaveMsg("❌ 저장 실패"); }
    finally { setSaving(false); }
  };

  if (!result) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-4 border-t-transparent animate-spin" style={{borderColor:"#F75A54",borderTopColor:"transparent"}} />
    </div>
  );

  const currentPriority = result.priorities[selectedSeg];
  const segColor = RANK_COLOR[selectedSeg] ?? "#F75A54";
  const segBg = RANK_BG[selectedSeg] ?? "#FFF5F4";

  const nav = SECTIONS;

  return (
    <main style={{background:"#F9FAFB",height:"100vh",display:"flex",flexDirection:"column",overflow:"hidden"}}>

      {/* 저장 모달 */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:vars.dimm.default}}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-extrabold text-base mb-4" style={{color:vars.text.primary}}>📦 Supabase에 저장</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:vars.text.secondary}}>저장한 사람 (선택)</label>
                <input
                  className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                  style={{borderColor:"#E5E8EB",color:"#191F28"}}
                  onFocus={e=>e.target.style.borderColor="#F75A54"}
                  onBlur={e=>e.target.style.borderColor="#E5E8EB"}
                  placeholder="예) 김수현"
                  value={createdBy}
                  onChange={e=>setCreatedBy(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{color:vars.text.secondary}}>파일 첨부 (선택)</label>
                <label className="flex items-center gap-2 cursor-pointer rounded-xl border px-3 py-2.5 text-sm" style={{borderColor:"#E5E8EB",color:"#8B95A1"}}>
                  <span>📎</span>
                  <span>{attachFile ? attachFile.name : "파일 선택 (이미지, PDF 등)"}</span>
                  <input type="file" className="hidden" accept="image/*,.pdf,.xlsx,.csv"
                    onChange={e=>setAttachFile(e.target.files?.[0]||null)} />
                </label>
              </div>
            </div>
            {supabaseMsg && <p className="text-xs mt-3" style={{color:supabaseMsg.startsWith("✅")?vars.status.success.default:vars.status.error.default}}>{supabaseMsg}</p>}
            <div className="flex gap-2 mt-5">
              <button onClick={()=>{setShowSaveModal(false);setSupabaseMsg("");}}
                className="flex-1 py-2.5 rounded-xl border text-sm font-semibold"
                style={{borderColor:"#E5E8EB",color:"#4E5968"}}>취소</button>
              <button onClick={handleSaveSupabase} disabled={supabaseSaving}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{background:supabaseSaving?vars.deepRed[30]:vars.deepRed[50]}}>
                {supabaseSaving?"저장 중...":"저장"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 헤더 */}
      <header className="bg-white px-5 py-3.5 sticky top-0 z-10" style={{borderBottom:`1px solid ${vars.line.nonClickable}`}}>
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl shrink-0">🍑</span>
            <div className="min-w-0">
              <p className="font-extrabold text-sm" style={{color:vars.text.primary}}>중요한 엉덩이 찾기</p>
              <p className="text-xs truncate max-w-xs" style={{color:vars.text.tertiary}}>{result.problemContext.slice(0,45)}...</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={handleCopy}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border"
              style={{borderColor:"#E5E8EB",color:copied?"#12B76A":"#4E5968",background:"#fff"}}>
              {copied?"✓ 복사됨":"결과 복사"}
            </button>
            <button onClick={()=>setShowSaveModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
              style={{background:"#F75A54"}}>저장</button>
            <button onClick={handleSaveNotion} disabled={saving}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
              style={{background:saving?vars.neutral[50]:vars.neutral[90]}}>
              {saving?"저장 중...":"Notion"}
            </button>
            <button onClick={()=>router.push("/")}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border"
              style={{borderColor:"#E5E8EB",color:"#4E5968",background:"#fff"}}>
              다시 찾기
            </button>
          </div>
        </div>
        {saveMsg && <p className="text-xs text-center mt-1" style={{color:saveMsg.startsWith("✅")?vars.status.success.default:vars.status.error.default}}>{saveMsg}</p>}
        {supabaseMsg && !showSaveModal && <p className="text-xs text-center mt-1" style={{color:supabaseMsg.startsWith("✅")?vars.status.success.default:vars.status.error.default}}>{supabaseMsg}</p>}
      </header>

      {/* Body */}
      <div style={{display:"flex",flex:1,overflow:"hidden"}}>

        {/* 좌측 섹션 네비 */}
        <nav style={{width:164,background:"#fff",borderRight:"1px solid #E5E8EB",display:"flex",flexDirection:"column",padding:"12px 8px",gap:2,overflowY:"auto",flexShrink:0}}>
          {(goals.companyGoal||goals.squadGoal) && (
            <div className="mb-3 px-2 py-2 rounded-xl" style={{background:"#FFF5F4"}}>
              {goals.squadGoal && <p className="text-xs font-semibold truncate" style={{color:"#F75A54"}}>{goals.squadGoal}</p>}
              {goals.companyGoal && <p className="text-xs truncate" style={{color:"#C01048"}}>{goals.companyGoal}</p>}
            </div>
          )}
          {nav.map(s=>(
            <button key={s.key} onClick={()=>setActiveSection(s.key)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left w-full transition-all"
              style={{
                background:activeSection===s.key?"#FFF5F4":"transparent",
                color:activeSection===s.key?"#F75A54":"#4E5968",
                fontWeight:activeSection===s.key?700:500,
                fontSize:13,
              }}>
              <span style={{fontSize:15}}>{s.icon}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </nav>

        {/* 우측 패널 */}
        <div style={{flex:1,overflowY:"auto",padding:"28px 32px"}}>

          {/* ── 핵심 요약 ── */}
          {activeSection==="summary" && (
            <div className="space-y-5 max-w-3xl">
              {result.summary && (
                <div className="rounded-2xl px-5 py-4" style={{background:vars.neutral[90]}}>
                  <p className="text-xs font-bold tracking-widest uppercase mb-1.5" style={{color:vars.deepRed[50]}}>AI 핵심 요약</p>
                  <p className="font-bold leading-relaxed text-white" style={{fontSize:16}}>{result.summary}</p>
                </div>
              )}
              <div className="space-y-3">
                {result.priorities.map((p,i)=>(
                  <Card key={p.rank} style={{padding:0,overflow:"hidden"}}>
                    <div className="flex items-start gap-4 p-4">
                      <span style={{fontSize:28,lineHeight:1,marginTop:2}}>{RANK_ICON[i]}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-extrabold" style={{fontSize:16,color:"#191F28"}}>{p.segmentName}</p>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                            style={{background:DIFF_BG[p.implementationDifficulty]??DIFF_BG["중간"],color:DIFF_COLOR[p.implementationDifficulty]??DIFF_COLOR["중간"]}}>
                            실행 {p.implementationDifficulty}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed" style={{color:vars.text.secondary}}>{p.reason}</p>
                        <p className="text-xs mt-1.5" style={{color:vars.text.tertiary}}>{p.strategicImportance}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              <div className="rounded-2xl px-4 py-3" style={{background:vars.status.warning.subtlest,border:`1px solid ${vars.status.warning.subtle}`}}>
                <p className="text-xs font-semibold mb-1" style={{color:vars.status.warning.default}}>⚠️ 분석의 한계</p>
                <p className="text-xs leading-relaxed" style={{color:vars.status.warning.default}}>{result.selfReview}</p>
              </div>
            </div>
          )}

          {/* ── 세그먼트 분석 ── */}
          {activeSection==="segment" && (
            <div className="grid gap-4 max-w-4xl" style={{gridTemplateColumns:"minmax(0,1fr) minmax(0,2fr)"}}>
              <div className="space-y-2">
                <p className="text-xs font-bold tracking-widest uppercase px-1 mb-3" style={{color:vars.text.tertiary}}>지금 집중할 세그먼트</p>
                {result.priorities.map((p,i)=>(
                  <button key={p.rank} onClick={()=>setSelectedSeg(i)} className="w-full text-left rounded-2xl p-4 transition-all"
                    style={{background:selectedSeg===i?RANK_BG[i]:"#fff",border:`2px solid ${selectedSeg===i?RANK_COLOR[i]:"#E5E8EB"}`,boxShadow:selectedSeg===i?`0 0 0 3px ${RANK_COLOR[i]}22`:"0 1px 4px rgba(0,0,0,0.06)"}}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span style={{fontSize:20}}>{RANK_ICON[i]}</span>
                      <span className="font-bold text-sm" style={{color:vars.text.primary}}>{p.segmentName}</span>
                    </div>
                    <p className="text-xs leading-relaxed line-clamp-2" style={{color:vars.text.tertiary}}>{p.reason}</p>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full mt-2 inline-block"
                      style={{background:DIFF_BG[p.implementationDifficulty]??DIFF_BG["중간"],color:DIFF_COLOR[p.implementationDifficulty]??DIFF_COLOR["중간"]}}>
                      실행 {p.implementationDifficulty}
                    </span>
                  </button>
                ))}
                {currentPriority && (
                  <div className="rounded-2xl p-4" style={{background:"#F9FAFB",border:"1px solid #E5E8EB"}}>
                    <p className="text-xs font-bold mb-1" style={{color:vars.text.tertiary}}>전략적 중요도</p>
                    <p className="text-xs leading-relaxed" style={{color:vars.text.secondary}}>{currentPriority.strategicImportance}</p>
                  </div>
                )}
              </div>
              <div>
                {currentPriority && (
                  <Card style={{padding:0,overflow:"hidden"}}>
                    <div className="px-5 py-4" style={{background:segBg,borderBottom:`2px solid ${segColor}22`}}>
                      <div className="flex items-center gap-2 mb-1">
                        <span style={{fontSize:22}}>{RANK_ICON[selectedSeg]}</span>
                        <p className="font-extrabold" style={{fontSize:18,color:"#191F28"}}>{currentPriority.segmentName}</p>
                      </div>
                      <p className="text-sm leading-relaxed" style={{color:vars.text.secondary}}>{currentPriority.reason}</p>
                    </div>
                    <div className="px-5 py-4">
                      {currentPriority.causalChain ? (
                        <>
                          <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{color:vars.text.tertiary}}>왜 이 세그먼트인가</p>
                          <CausalChainFlow chain={currentPriority.causalChain} segColor={segColor}/>
                        </>
                      ) : (
                        <p className="text-sm" style={{color:vars.text.secondary}}>{currentPriority.reason}</p>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            </div>
          )}

          {/* ── Amplitude 실데이터 ── */}
          {activeSection==="amplitude" && (
            <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:20,alignItems:"start"}}>
              {/* 좌측: 실데이터 차트 */}
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-widest uppercase" style={{color:vars.text.tertiary}}>실데이터 (Amplitude)</p>
                {result.amplitudeVisualData ? (
                  <>
                    <Card className="p-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold" style={{color:vars.text.secondary}}>전환 퍼널</p>
                        <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{background:"#ECFDF3",color:"#027A48"}}>● 실시간</span>
                      </div>
                      <p className="text-xs mb-4" style={{color:vars.text.tertiary}}>기간: {result.amplitudeVisualData.period}</p>
                      {result.amplitudeVisualData.funnel.filter(s=>s.users>0).length>0 ? (
                        <div className="space-y-2">
                          {result.amplitudeVisualData.funnel.map((step,i)=>{
                            const pct=step.conversionRate;
                            const dropPct=i>0?result.amplitudeVisualData!.funnel[i-1].conversionRate-pct:0;
                            return (
                              <div key={i}>
                                {i>0&&dropPct>20&&(
                                  <div className="flex items-center gap-2 py-1 px-2">
                                    <span className="text-xs font-bold" style={{color:"#F75A54"}}>▼ {dropPct}% 이탈</span>
                                    <div className="flex-1 h-px" style={{background:"#FFD6D4"}}/>
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                                    style={{background:i===0?"#F75A54":"#8B95A1",fontSize:10}}>{i+1}</div>
                                  <div className="flex-1">
                                    <div className="flex justify-between mb-1">
                                      <span className="text-xs font-semibold" style={{color:vars.text.primary}}>{step.name}</span>
                                      <span className="text-xs" style={{color:vars.text.tertiary}}>{step.users.toLocaleString()}명 ({pct}%)</span>
                                    </div>
                                    <div className="h-2 rounded-full overflow-hidden" style={{background:"#F2F4F7"}}>
                                      <div className="h-full rounded-full" style={{width:`${pct}%`,background:pct>60?"#12B76A":pct>30?"#F79009":"#F75A54"}}/>
                                    </div>
                                    <p className="text-xs mt-0.5 font-mono" style={{color:"#C0C7D0",fontSize:10}}>{step.eventType}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          {(()=>{
                            const f=result.amplitudeVisualData!.funnel;
                            const bigDrop=f.reduce((worst,step,i)=>{
                              if(i===0)return worst;
                              const drop=f[i-1].conversionRate-step.conversionRate;
                              return drop>worst.drop?{drop,step:step.name,prev:f[i-1].name}:worst;
                            },{drop:0,step:"",prev:""});
                            return bigDrop.drop>10?(
                              <div className="mt-3 rounded-xl px-3 py-2.5" style={{background:"#FFF5F4",border:"1px solid #FFD6D4"}}>
                                <p className="text-xs font-bold mb-0.5" style={{color:"#F75A54"}}>🔍 핵심 이탈 구간</p>
                                <p className="text-xs" style={{color:"#4E5968"}}><strong>{bigDrop.prev}</strong> → <strong>{bigDrop.step}</strong>에서 {bigDrop.drop}% 이탈</p>
                              </div>
                            ):null;
                          })()}
                        </div>
                      ):(
                        <p className="text-xs" style={{color:vars.text.tertiary}}>퍼널 데이터 없음</p>
                      )}
                    </Card>
                    {result.amplitudeVisualData.topEvents.length>0&&(
                      <Card className="p-4">
                        <p className="text-xs font-semibold mb-3" style={{color:vars.text.secondary}}>핵심 행동 이벤트 볼륨 (30일)</p>
                        <ResponsiveContainer width="100%" height={result.amplitudeVisualData.topEvents.length*44+20}>
                          <BarChart data={result.amplitudeVisualData.topEvents} layout="vertical" margin={{top:0,right:60,bottom:0,left:8}}>
                            <XAxis type="number" tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}k`:String(v)} tick={{fontSize:11,fill:"#8B95A1"}} axisLine={false} tickLine={false}/>
                            <YAxis type="category" dataKey="label" width={80} tick={{fontSize:12,fill:"#191F28",fontWeight:600}} axisLine={false} tickLine={false}/>
                            <Tooltip formatter={(v)=>[Number(v).toLocaleString()+"회",""]} contentStyle={{borderRadius:12,border:"1px solid #E5E8EB",fontSize:12}}/>
                            <Bar dataKey="count" radius={[0,6,6,0]} barSize={22}>
                              {result.amplitudeVisualData.topEvents.map((ev,i)=>(
                                <Cell key={i} fill={ev.category==="purchase"?"#F75A54":ev.category==="apply"?"#7209B7":"#4361EE"} fillOpacity={0.8}/>
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                        <div className="flex gap-3 mt-2 flex-wrap">
                          {[["구매","#F75A54"],["신청","#7209B7"],["행동","#4361EE"]].map(([l,c])=>(
                            <div key={l} className="flex items-center gap-1"><div className="w-2.5 h-2.5 rounded-full" style={{background:c}}/><span className="text-xs" style={{color:"#8B95A1"}}>{l}</span></div>
                          ))}
                        </div>
                      </Card>
                    )}
                  </>
                ):(
                  <div className="rounded-2xl p-8 text-center" style={{background:"#F9FAFB",border:"1px solid #E5E8EB"}}>
                    <p className="text-sm" style={{color:vars.text.tertiary}}>Amplitude 키 설정 후 재분석하면 실데이터가 표시됩니다.</p>
                  </div>
                )}
              </div>

              {/* 우측: AI 분석 결과 */}
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-widest uppercase" style={{color:vars.text.tertiary}}>AI 분석 결과</p>
                {result.amplitudeVisualData&&(
                  <div className="rounded-2xl p-4" style={{background:"#F9FAFB",border:"1px solid #E5E8EB"}}>
                    <p className="text-xs font-bold mb-2" style={{color:vars.text.secondary}}>📊 데이터 → 세그먼트 결론 연결</p>
                    <div className="space-y-2">
                      {result.priorities.map((p,i)=>(
                        <div key={i} className="rounded-xl p-3" style={{background:"#fff",border:"1px solid #E5E8EB"}}>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span>{RANK_ICON[i]}</span>
                            <span className="text-xs font-bold" style={{color:RANK_COLOR[i]}}>{p.segmentName}</span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{color:"#4E5968"}}>{p.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {result.amplitudeMetrics?.length>0&&(
                  <div>
                    <p className="text-xs font-semibold mb-2" style={{color:vars.text.secondary}}>AI 추천 확인 지표</p>
                    <div className="space-y-3">
                      {result.amplitudeMetrics.map((m,i)=>(
                        <Card key={i} className="p-4">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <p className="font-bold text-sm" style={{color:vars.text.primary}}>{m.metric}</p>
                            <Badge bg={m.priority==="high"?"#FFF5F4":"#F2F4F7"} color={m.priority==="high"?"#F75A54":"#8B95A1"}>{m.priority==="high"?"중요":"참고"}</Badge>
                          </div>
                          <p className="text-xs mb-2.5" style={{color:vars.text.secondary}}>{m.why}</p>
                          <div className="rounded-xl px-3 py-2.5" style={{background:vars.fill.subtle}}>
                            <p className="text-xs font-medium mb-1" style={{color:vars.text.secondary}}>확인 방법</p>
                            <p className="text-xs leading-relaxed" style={{color:vars.text.primary}}>{m.howToFind}</p>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 유저 저니맵 ── */}
          {activeSection==="journey" && (
            <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:20,alignItems:"start"}}>
              {/* 좌측: 실데이터 저니 */}
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-widest uppercase" style={{color:vars.text.tertiary}}>저니맵 (Amplitude 실데이터)</p>
                {result.amplitudeVisualData?.journey ? (
                  <Card className="p-4">
                    <div className="overflow-x-auto pb-2">
                      <div className="flex gap-0" style={{minWidth:"max-content"}}>
                        {result.amplitudeVisualData.journey.map((stage,i)=>{
                          const hasData=stage.users>0;
                          const isBottleneck=i>0&&stage.dropFromPrev>0&&(stage.dropFromPrev/(result.amplitudeVisualData!.journey[i-1].users||1))>0.5;
                          return (
                            <div key={i} className="flex items-center">
                              <div className="flex flex-col items-center" style={{minWidth:90}}>
                                <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white mb-1.5 relative"
                                  style={{background:hasData?stage.color:"#D1D5DB"}}>
                                  {i+1}
                                  {isBottleneck&&<span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white font-bold" style={{background:"#F75A54",fontSize:9}}>!</span>}
                                </div>
                                <p className="text-xs font-bold text-center mb-0.5" style={{color:hasData?"#191F28":"#8B95A1",fontSize:11}}>{stage.label}</p>
                                <p className="text-center" style={{color:"#8B95A1",fontSize:10}}>{stage.description}</p>
                                {hasData ? (
                                  <div className="text-center mt-1">
                                    <p className="font-bold" style={{color:stage.color,fontSize:13}}>{stage.users.toLocaleString()}</p>
                                    <p style={{color:"#8B95A1",fontSize:10}}>{stage.conversionFromFirst}%</p>
                                  </div>
                                ):(
                                  <p style={{color:"#D1D5DB",fontSize:10}}>없음</p>
                                )}
                              </div>
                              {i<result.amplitudeVisualData!.journey.length-1&&(
                                <div className="flex flex-col items-center mx-0.5" style={{minWidth:24}}>
                                  <span style={{color:isBottleneck?"#F75A54":"#D1D5DB",fontSize:16}}>→</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {result.amplitudeVisualData.journey.filter(s=>s.users>0).length>1&&(
                      <div className="mt-4">
                        <p className="text-xs font-semibold mb-2" style={{color:vars.text.secondary}}>단계별 잔존율 (%)</p>
                        <ResponsiveContainer width="100%" height={180}>
                          <BarChart data={result.amplitudeVisualData.journey.filter(s=>s.users>0)} margin={{top:0,right:16,bottom:16,left:0}}>
                            <XAxis dataKey="label" tick={{fontSize:10,fill:"#8B95A1"}} axisLine={false} tickLine={false}/>
                            <YAxis domain={[0,100]} tickFormatter={v=>`${v}%`} tick={{fontSize:10,fill:"#8B95A1"}} axisLine={false} tickLine={false}/>
                            <Tooltip formatter={(v)=>[`${v}%`,"잔존율"]} contentStyle={{borderRadius:12,border:"1px solid #E5E8EB",fontSize:12}}/>
                            <Bar dataKey="conversionFromFirst" radius={[6,6,0,0]} barSize={28}>
                              {result.amplitudeVisualData.journey.filter(s=>s.users>0).map((s,i)=>(
                                <Cell key={i} fill={s.color} fillOpacity={0.85}/>
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </Card>
                ):(
                  <div className="rounded-2xl p-8 text-center" style={{background:"#F9FAFB",border:"1px solid #E5E8EB"}}>
                    <p className="text-sm" style={{color:vars.text.tertiary}}>저니맵 데이터가 없습니다.</p>
                  </div>
                )}
              </div>

              {/* 우측: AI 마찰 포인트 분석 */}
              <div className="space-y-4">
                <p className="text-xs font-bold tracking-widest uppercase" style={{color:vars.text.tertiary}}>AI 분석 — 저니별 마찰 포인트</p>
                {result.productUXInsights?.length>0 ? (
                  <div className="space-y-3">
                    {result.productUXInsights.map((ins,i)=>{
                      const severity=ins.friction.length>60?"high":ins.friction.length>30?"medium":"low";
                      const sevColor=severity==="high"?"#F75A54":severity==="medium"?"#F79009":"#12B76A";
                      const sevBg=severity==="high"?"#FFF1F3":severity==="medium"?"#FFFAEB":"#ECFDF3";
                      return (
                        <div key={i} className="rounded-2xl p-4" style={{background:sevBg,border:`1.5px solid ${sevColor}33`}}>
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <div className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0" style={{background:sevColor}}>{i+1}</div>
                            <p className="font-bold text-sm" style={{color:"#191F28"}}>{ins.stage}</p>
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{background:sevColor+"22",color:sevColor}}>{severity==="high"?"마찰 강":severity==="medium"?"마찰 중":"마찰 약"}</span>
                            <span className="text-xs px-2 py-0.5 rounded-full" style={{background:"#F2F4F7",color:"#4E5968"}}>{ins.affectedSegment}</span>
                          </div>
                          <p className="text-sm leading-relaxed mb-2.5" style={{color:"#4E5968"}}>{ins.friction}</p>
                          <div className="rounded-xl px-3 py-2 text-xs" style={{background:"#fff"}}>
                            <span className="font-semibold" style={{color:"#7209B7"}}>💡 가설: </span>
                            <span style={{color:"#4E5968"}}>{ins.hypothesis}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ):(
                  <div className="rounded-2xl p-6 text-center" style={{background:"#F9FAFB",border:"1px solid #E5E8EB"}}>
                    <p className="text-sm" style={{color:vars.text.tertiary}}>UX 마찰 분석 없음</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 전체 세그먼트 비교 ── */}
          {activeSection==="compare" && (
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs mb-3" style={{color:vars.text.tertiary}}>검토한 모든 세그먼트 — 선택/탈락 이유</p>
              {result.allSegmentsConsidered?.map((s,i)=>(
                <Card key={i} className="px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 text-base shrink-0">{s.isPriority?"✅":"○"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-sm" style={{color:vars.text.primary}}>{s.name}</p>
                        {s.isPriority&&s.priorityRank
                          ?<Badge bg={RANK_BG[s.priorityRank-1]} color={RANK_COLOR[s.priorityRank-1]}>TOP {s.priorityRank}</Badge>
                          :<Badge bg="#F2F4F7" color="#8B95A1">이번엔 패스</Badge>}
                      </div>
                      <p className="text-xs mb-2" style={{color:vars.text.tertiary}}>{s.brief}</p>
                      <p className="text-xs px-3 py-2 rounded-xl" style={{color:s.isPriority?"#027A48":"#4E5968",background:s.isPriority?"#ECFDF3":"#F9FAFB"}}>{s.reason}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* ── 상세 분석 ── */}
          {activeSection==="detail" && (
            <div className="space-y-5 max-w-4xl">
              {result.segments?.length>0&&(
                <div>
                  <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{color:vars.text.tertiary}}>관점별 전체 세그먼트</p>
                  <div className="space-y-4">
                    {result.segments.map(group=>(
                      <div key={group.perspective}>
                        <p className="text-xs font-semibold mb-2 px-1" style={{color:vars.deepRed[50]}}>#{group.perspective}</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {group.items.map(seg=>{
                            const fitBg=seg.productFit==="높음"?"#ECFDF3":seg.productFit==="낮음"?"#FFF1F3":"#FFFAEB";
                            const fitColor=seg.productFit==="높음"?"#027A48":seg.productFit==="낮음"?"#C01048":"#B54708";
                            return(
                              <Card key={seg.name} className="p-4">
                                <div className="flex items-start justify-between mb-2">
                                  <p className="font-bold text-sm" style={{color:vars.text.primary}}>{seg.name}</p>
                                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full ml-2 shrink-0" style={{background:fitBg,color:fitColor}}>Fit {seg.productFit}</span>
                                </div>
                                <p className="text-xs mb-3 leading-relaxed" style={{color:vars.text.tertiary}}>{seg.description}</p>
                                <div className="space-y-2 text-xs">
                                  <div className="flex gap-2"><span className="shrink-0 w-12" style={{color:vars.text.tertiary}}>규모</span><span style={{color:vars.text.secondary}}>{seg.estimatedSize}</span></div>
                                  <div className="flex gap-2"><span className="shrink-0 w-12" style={{color:vars.text.tertiary}}>JTBD</span><span style={{color:"#4E5968",lineHeight:1.5}}>{seg.coreJTBD}</span></div>
                                  {seg.painPoints?.length>0&&(<div><span style={{color:vars.text.tertiary}}>Pain</span><ul className="mt-1 space-y-0.5 pl-1">{seg.painPoints.map((p,i)=><li key={i} style={{color:vars.text.secondary}}>· {p}</li>)}</ul></div>)}
                                  <div className="pt-2 flex gap-2" style={{borderTop:"1px solid #F2F4F7"}}><span className="shrink-0 w-12" style={{color:vars.text.tertiary}}>기준</span><span style={{color:"#4E5968",lineHeight:1.5}}>{seg.decisionCriteria}</span></div>
                                </div>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {result.userTypes?.length>0&&(
                <div>
                  <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{color:vars.text.tertiary}}>유저 유형</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {result.userTypes.map(u=>(
                      <Card key={u.name} className="p-4">
                        <p className="font-bold mb-3" style={{fontSize:15,color:"#191F28"}}>{u.name}</p>
                        <dl className="space-y-2">
                          {([["역할",u.role],["두려움",u.fear],["기대",u.expectation],["최종 목적",u.finalGoal]] as [string,string][]).map(([k,v])=>(
                            <div key={k} className="flex gap-2"><dt className="shrink-0 text-xs font-medium w-16 mt-0.5" style={{color:vars.text.tertiary}}>{k}</dt><dd className="text-xs leading-relaxed" style={{color:vars.text.secondary}}>{v}</dd></div>
                          ))}
                        </dl>
                        {u.unexpectedInsight&&(<div className="mt-3 rounded-xl px-3 py-2.5" style={{background:vars.status.warning.subtlest,border:`1px solid ${vars.status.warning.subtle}`}}><p className="text-xs font-semibold mb-0.5" style={{color:vars.status.warning.default}}>💡 반직관적 인사이트</p><p className="text-xs leading-relaxed" style={{color:vars.status.warning.default}}>{u.unexpectedInsight}</p></div>)}
                      </Card>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {result.demographicInsights?.length>0&&(
                  <div>
                    <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{color:vars.text.tertiary}}>인구통계</p>
                    <Card className="p-4">
                      <div className="space-y-3">
                        {result.demographicInsights.map((d,i)=>(
                          <div key={i} className={i>0?"pt-3":""} style={i>0?{borderTop:"1px solid #F2F4F7"}:{}}>
                            <p className="text-xs font-bold mb-0.5" style={{color:vars.text.primary}}>{d.criterion}</p>
                            <p className="text-xs leading-relaxed" style={{color:vars.text.secondary}}>{d.insight}</p>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>{/* end right panel */}
      </div>{/* end body */}
    </main>
  );
}
