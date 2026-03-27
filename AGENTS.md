# Segment Compass — Agent Rules

## 프로젝트
유저 세그먼트 우선순위 결정 도구. Next.js 16 App Router + TypeScript + Tailwind + TeamSparta Stack Design System.

## 코드 작성 규칙
- `app/` 하위에 페이지 작성 (App Router)
- Server Component 기본, 인터랙션 필요 시 `"use client"` 추가
- Stack 컴포넌트 우선 사용 (`@teamsparta/stack-*`)
- API route는 `app/api/` 하위

## 에이전트
- `.claude/agents/segment-analyzer.md`: 세그먼트 분석 전문 에이전트
