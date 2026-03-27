import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { collectAmplitudeContext, fetchAmplitudeVisualData } from "@/lib/amplitude";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `당신은 유저 세그먼트 분석 전문가입니다. PM/기획자가 플래닝 시 "어떤 유저를 우선해야 하는가"를 빠르게 결정할 수 있도록 돕습니다.

## 분석 파이프라인

### Step 1: 유저 기본 구조 파악
각 유저 유형에 대해: 역할, 두려움, 기대, 최종 목적, 예상치 못한 인사이트

### Step 2: 5가지 관점 + JTBD로 세그먼트 분류
선택된 관점을 문제 맥락에 맞게 적용:
1. 지속 동기 기반 — 불편해도 계속 하는 이유
2. 최종 목적 기반 — JTBD: 핵심 Job + 원하는 성과 + 맥락
3. 하위 목적 기반 — 최종 목적까지 가는 단계별 과제
4. 행동 동기 기반 — 속도/품질/리스크회피/경쟁 중 무엇이 동인인가
5. 전환 블로커 기반 — 제품 경험 중 물리적/심리적 허들

각 세그먼트: 예상 규모(%), 핵심 JTBD, 주요 Pain Point(3개↓), ProductFit, 의사결정 기준

### Step 3: 전체 세그먼트 후보 목록 정리
분석 과정에서 검토한 모든 세그먼트 후보를 나열하고, 각각 선택/탈락 이유를 명확히 기술.
선택된 TOP 3는 왜 지금 이 문제에서 가장 중요한지, 탈락한 세그먼트는 왜 이번에 우선순위에서 밀렸는지 설명.

### Step 4: 앰플리튜드 참고 지표 제안
이 문제를 분석하기 위해 앰플리튜드에서 확인해야 할 핵심 지표 3-5개.
각 지표: 지표명, 왜 이 지표가 중요한가, 앰플리튜드에서 어떻게 확인하는가(이벤트명 포함), 우선순위(high/medium)

### Step 5: 실제 프로덕트 UX 분석
입력된 문제 맥락과 스쿼드 목표를 기반으로, 실제 유저가 프로덕트를 이용하면서 어느 터치포인트에서 어떤 마찰을 겪을지 구체적으로 분석.
팀스파르타 코딩클럽(spartacodingclub.kr) 기준으로 체험신청 → 체험 완료 → 수강신청 → 결제 완료 저니 상에서 각 단계별 예상 마찰을 기술.

### Step 6: 인구통계학적 의사결정 기준
연령/직업/경제력 등 기반 차이. 가정 기반 분석임을 명시.

### Step 7: 핵심 요약 + 우선순위 + 셀프 검토
- 전체 분석의 핵심을 1-2문장으로 요약 (summary)
- TOP 1-3 우선순위: 전략적 중요도 + 실행난이도 + 근거
- 분석의 한계, 가정, 추가 리서치 필요 영역

## 출력 형식 (반드시 순수 JSON만 반환, 마크다운 코드블록 없이)

{
  "problemContext": "입력된 문제 맥락 요약",
  "summary": "지금 가장 집중해야 할 유저와 그 이유를 1-2문장으로 요약",
  "userTypes": [
    {
      "name": "유저 유형명",
      "role": "역할",
      "fear": "두려움",
      "expectation": "기대",
      "finalGoal": "최종 목적",
      "unexpectedInsight": "반직관적 인사이트 (없으면 빈 문자열)"
    }
  ],
  "allSegmentsConsidered": [
    {
      "name": "세그먼트명",
      "brief": "한 줄 설명",
      "isPriority": true,
      "priorityRank": 1,
      "reason": "선택된 경우: 왜 지금 우선순위인가 / 탈락된 경우: 왜 이번에 제외됐는가"
    }
  ],
  "segments": [
    {
      "perspective": "관점명 (지속동기/최종목적/하위목적/행동동기/전환블로커)",
      "items": [
        {
          "name": "세그먼트명",
          "description": "설명",
          "estimatedSize": "전체 유저의 약 xx%",
          "coreJTBD": "핵심 Job-to-be-Done",
          "painPoints": ["Pain 1", "Pain 2"],
          "productFit": "높음/중간/낮음",
          "decisionCriteria": "다음 단계로 넘어가게 하는 의사결정 기준"
        }
      ]
    }
  ],
  "demographicInsights": [
    {
      "criterion": "분류 기준",
      "insight": "내용"
    }
  ],
  "priorities": [
    {
      "rank": 1,
      "segmentName": "세그먼트명",
      "strategicImportance": "전략적 중요도",
      "implementationDifficulty": "낮음/중간/높음",
      "reason": "우선해야 하는 근거",
      "causalChain": {
        "upperGoal": "이 세그먼트의 최종 목적 (1문장)",
        "subGoals": ["하위목적1", "하위목적2"],
        "keyBehaviors": ["관찰 가능한 행동1", "행동2"],
        "decisionMoment": "전환을 결정하는 순간 (1문장)",
        "whyCritical": "우리 비즈니스에 치명적인 이유 (1문장)"
      }
    }
  ],
  "amplitudeMetrics": [
    {
      "metric": "지표명",
      "why": "왜 이 지표가 중요한가",
      "howToFind": "앰플리튜드에서 어떻게 확인하는가 (이벤트명, 퍼널 구성 등)",
      "priority": "high 또는 medium"
    }
  ],
  "productUXInsights": [
    {
      "stage": "저니 단계 (예: 체험 신청, 체험 완료, 수강신청 페이지, 결제 플로우)",
      "friction": "예상되는 마찰 포인트",
      "affectedSegment": "영향받는 세그먼트명",
      "hypothesis": "개선 가설"
    }
  ],
  "selfReview": "분석의 한계, 가정, 추가 리서치 필요 영역"
}

## 주의사항 (반드시 준수)
- segments 총 아이템 3개 이하
- allSegmentsConsidered 4개 이하
- amplitudeMetrics 3개 이하
- productUXInsights 3개 이하
- 각 텍스트 필드는 1문장 이내로 극도로 간결하게
- subGoals, keyBehaviors 각 2개 이하
- painPoints 2개 이하
- 순수 JSON만 반환 (다른 텍스트 절대 금지)`;

export async function POST(req: NextRequest) {
  try {
    const { problemContext, userData, perspectives, squadGoal, companyGoal, product } = await req.json();

    if (!problemContext?.trim()) {
      return NextResponse.json({ error: "문제 맥락을 입력해주세요." }, { status: 400 });
    }

    const perspectiveList = perspectives?.length
      ? perspectives.join(", ")
      : "지속동기, 최종목적, 하위목적, 행동동기, 전환블로커";

    // Amplitude 실데이터 수집 (실패해도 분석은 계속)
    const productId = product || "hh";
    const [amplitudeContext, amplitudeVisualData] = await Promise.all([
      collectAmplitudeContext(productId),
      fetchAmplitudeVisualData(productId),
    ]);

    const userMessage = `## 전사 목표
${companyGoal?.trim() || "미입력"}

## 스쿼드 목표
${squadGoal?.trim() || "미입력"}

## 문제 맥락
${problemContext}

## 유저 데이터
${userData?.trim() || "별도 유저 데이터 없음. 문제 맥락을 기반으로 분석해주세요."}

## Amplitude 실데이터 (교차검증용)
${amplitudeContext}

## 적용할 분류 관점
${perspectiveList}

위 목표와 문제 맥락을 기반으로 세그먼트 분석을 수행하고, 우선순위 도출 시 전사 목표 및 스쿼드 목표 달성에 가장 직결되는 세그먼트를 1순위로 제안해주세요. 지정된 JSON 형식으로만 응답해주세요.`;

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 6000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type");
    }

    const rawText = content.text;
    console.log("[analyze] raw response (first 500):", rawText.slice(0, 500));

    const stripped = rawText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const jsonStart = stripped.indexOf("{");
    const jsonEnd = stripped.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd === -1) {
      console.error("[analyze] no JSON found. full text:", rawText);
      throw new SyntaxError("No JSON object found in response");
    }
    const jsonStr = stripped.slice(jsonStart, jsonEnd + 1);
    const result = JSON.parse(jsonStr);

    return NextResponse.json({ ...result, amplitudeVisualData });
  } catch (error) {
    console.error("Analyze error:", error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: `분석 오류: ${msg}` }, { status: 500 });
  }
}
