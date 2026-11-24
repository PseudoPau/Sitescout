import { NextResponse } from "next/server";
import { researchLocation } from "@/lib/amap-service";
import type { Research } from "@/types/simulation";

export const dynamic = "force-dynamic";
const cache = new Map<string, { expires: number; value: Research }>();
let windowStart = Date.now();
let requests = 0;

export async function POST(request: Request) {
  try {
    if (!process.env.AMAP_WEB_SERVICE_KEY) return NextResponse.json({ error: "真实地点研究尚未配置。可以先体验虚构街区，或配置服务后重试。" }, { status: 503 });
    if (!request.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "请提交有效的地点信息" }, { status: 415 });
    const reader = request.body?.getReader();
    if (!reader) return NextResponse.json({ error: "地点信息为空" }, { status: 400 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > 2048) { await reader.cancel(); return NextResponse.json({ error: "地点信息过长" }, { status: 413 }); }
      chunks.push(chunk.value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object") return NextResponse.json({ error: "地点信息无效" }, { status: 400 });
    const value = body as Record<string, unknown>;
    const address = typeof value.address === "string" ? value.address.trim() : "";
    const hasPoint = typeof value.lng === "number" && typeof value.lat === "number"
      && Number.isFinite(value.lng) && Number.isFinite(value.lat)
      && value.lng >= 73 && value.lng <= 136 && value.lat >= 3 && value.lat <= 54;
    if ((address && address.length > 120) || (!address && !hasPoint)) return NextResponse.json({ error: "请输入具体地址，或在地图选择有效坐标" }, { status: 400 });
    const input = address ? { address } : { lng: value.lng as number, lat: value.lat as number };
    const key = JSON.stringify(input);
    const saved = cache.get(key);
    if (saved && saved.expires > Date.now()) return NextResponse.json(saved.value, { headers: { "Cache-Control": "no-store" } });
    if (Date.now() - windowStart > 3600000) { requests = 0; windowStart = Date.now(); }
    if (requests >= 60) return NextResponse.json({ error: "本实例本小时研究额度已用完，请稍后重试" }, { status: 429 });
    requests += 1;
    const result = await researchLocation(input);
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 600000, value: result });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (error instanceof SyntaxError) return NextResponse.json({ error: "地点信息格式无效" }, { status: 400 });
    if (message === "NOT_FOUND") return NextResponse.json({ error: "未找到该地址，请补充城市和街道，或直接在地图选点" }, { status: 404 });
    return NextResponse.json({ error: "地点研究暂时失败，可能是网络、服务配置或配额问题。请稍后重试，或明确选择演示街区。" }, { status: 502 });
  }
}
