import { NextRequest, NextResponse } from "next/server";

const NOTION_DB_ID = process.env.NOTION_DB_ID!;
const NOTION_TOKEN = process.env.NOTION_TOKEN;

export async function POST(req: NextRequest) {
  if (!NOTION_TOKEN) {
    return NextResponse.json({ error: "Notion 토큰 미설정" }, { status: 500 });
  }

  try {
    const { result, perspectives } = await req.json();

    const top3 = result.priorities?.slice(0, 3) ?? [];
    const title = `${result.problemContext?.slice(0, 40) ?? "세그먼트 분석"}...`;

    // Notion rich_text 최대 2000자 제한
    const truncate = (s: string, n = 1900) => s?.slice(0, n) ?? "";

    const body = {
      parent: { database_id: NOTION_DB_ID },
      properties: {
        "분석 제목": { title: [{ text: { content: truncate(title, 100) } }] },
        "문제 맥락": { rich_text: [{ text: { content: truncate(result.problemContext) } }] },
        "우선순위 1위": { rich_text: [{ text: { content: truncate(top3[0]?.segmentName ?? "", 200) } }] },
        "우선순위 2위": { rich_text: [{ text: { content: truncate(top3[1]?.segmentName ?? "", 200) } }] },
        "우선순위 3위": { rich_text: [{ text: { content: truncate(top3[2]?.segmentName ?? "", 200) } }] },
        "활용 관점": { multi_select: (perspectives ?? []).map((p: string) => ({ name: p })) },
        "정책 조회": { checkbox: false },
        "데이터 출처": { select: { name: "직접입력" } },
      },
    };

    console.log("[save-notion] DB ID:", NOTION_DB_ID);
    console.log("[save-notion] body:", JSON.stringify(body).slice(0, 300));

    const res = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NOTION_TOKEN}`,
        "Content-Type": "application/json",
        "Notion-Version": "2022-06-28",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      console.error("Notion API error:", JSON.stringify(err));
      return NextResponse.json({ error: `Notion 오류: ${err.message ?? err.code ?? "저장 실패"}` }, { status: 500 });
    }

    const data = await res.json();
    return NextResponse.json({ url: data.url });
  } catch (error) {
    console.error("Save notion error:", error);
    return NextResponse.json({ error: "저장 중 오류 발생" }, { status: 500 });
  }
}
