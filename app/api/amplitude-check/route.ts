import { NextResponse } from "next/server";

export async function GET() {
  const API_KEY = (process.env.AMPLITUDE_API_KEY || "").trim();
  const SECRET_KEY = (process.env.AMPLITUDE_SECRET_KEY || "").trim();
  const auth = "Basic " + Buffer.from(`${API_KEY}:${SECRET_KEY}`).toString("base64");

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

  const endpoints = [
    "https://amplitude.com/api/2",
    "https://analytics.eu.amplitude.com/api/2",
  ];

  const results: Record<string, unknown> = {};

  for (const base of endpoints) {
    // taxonomy 시도
    const r1 = await fetch(`${base}/taxonomy/event`, { headers: { Authorization: auth } });
    const d1 = await r1.json();
    results[base + "/taxonomy"] = { status: r1.status, data: d1 };

    // Any Event segmentation 시도
    const p = new URLSearchParams({
      e: JSON.stringify({ event_type: "Any Event" }),
      start: fmt(start), end: fmt(end), m: "totals",
    });
    const r2 = await fetch(`${base}/events/segmentation?${p}`, { headers: { Authorization: auth } });
    const d2 = await r2.json();
    results[base + "/segmentation"] = { status: r2.status, data: d2 };
  }

  // auth 없이도 시도 (public 여부 확인)
  const r3 = await fetch(`https://amplitude.com/api/2/taxonomy/event`, {
    headers: { Authorization: "Basic " + Buffer.from(`${API_KEY}:`).toString("base64") }
  });
  results["no_secret"] = { status: r3.status };

  try {
    return NextResponse.json({ results, keys: { apiKeyLen: API_KEY.length, secretLen: SECRET_KEY.length }, start: fmt(start), end: fmt(end) });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
