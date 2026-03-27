import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  try {
    const formData = await req.formData();
    const resultRaw = formData.get("result") as string;
    const goalsRaw = formData.get("goals") as string;
    const perspectivesRaw = formData.get("perspectives") as string;
    const createdBy = (formData.get("created_by") as string) || null;
    const file = formData.get("file") as File | null;

    const result = JSON.parse(resultRaw);
    const goals = goalsRaw ? JSON.parse(goalsRaw) : {};
    const perspectives = perspectivesRaw ? JSON.parse(perspectivesRaw) : [];

    let attachmentUrl: string | null = null;

    // 파일 업로드
    if (file && file.size > 0) {
      const ext = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const { error: uploadError } = await supabase.storage
        .from("segment-attachments")
        .upload(fileName, buffer, { contentType: file.type, upsert: false });

      if (uploadError) {
        console.error("Upload error:", uploadError);
        return NextResponse.json({ error: `파일 업로드 실패: ${uploadError.message}` }, { status: 500 });
      }

      const { data: urlData } = supabase.storage
        .from("segment-attachments")
        .getPublicUrl(fileName);
      attachmentUrl = urlData.publicUrl;
    }

    // DB 저장
    const { data, error } = await supabase
      .from("segment_analyses")
      .insert({
        created_by: createdBy,
        problem_context: result.problemContext,
        squad_goal: goals.squadGoal || null,
        company_goal: goals.companyGoal || null,
        summary: result.summary || null,
        top1_segment: result.priorities?.[0]?.segmentName || null,
        top2_segment: result.priorities?.[1]?.segmentName || null,
        top3_segment: result.priorities?.[2]?.segmentName || null,
        perspectives: perspectives,
        full_result: result,
        attachment_url: attachmentUrl,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: `저장 실패: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ id: data.id, attachmentUrl });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
