import { NextResponse } from "next/server";
import { researchLocation } from "@/lib/amap-service";
import type { LocationResearch } from "@/types/location";

export const dynamic = "force-dynamic";

const cache = new Map<string, { expires: number; value: LocationResearch }>();
let windowStart = Date.now();
let requests = 0;

async function readSmallJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("UNSUPPORTED_MEDIA");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("EMPTY_BODY");
  const chunks: Uint8Array[] = [];
  let size = 0;

  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.length;
    if (size > 2048) {
      await reader.cancel();
      throw new Error("PAYLOAD_TOO_LARGE");
    }
    chunks.push(chunk.value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function POST(request: Request) {
  try {
    if (!process.env.AMAP_WEB_SERVICE_KEY) {
      return NextResponse.json({ error: "地图研究未配置；可直接用手动地址完成评估。" }, { status: 503 });
    }

    const body = await readSmallJson(request);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "地点信息无效" }, { status: 400 });
    const value = body as Record<string, unknown>;
    const address = typeof value.address === "string" ? value.address.trim() : "";
    const hasPoint =
      typeof value.lng === "number" &&
      typeof value.lat === "number" &&
      Number.isFinite(value.lng) &&
      Number.isFinite(value.lat) &&
      value.lng >= 73 && value.lng <= 136 && value.lat >= 3 && value.lat <= 54;

    if ((address && address.length > 120) || (!address && !hasPoint)) {
      return NextResponse.json({ error: "请输入具体地址，或在地图选择有效坐标" }, { status: 400 });
    }

    const input = address ? { address } : { lng: value.lng as number, lat: value.lat as number };
    const key = JSON.stringify(input);
    const saved = cache.get(key);
    if (saved && saved.expires > Date.now()) return NextResponse.json(saved.value, { headers: { "Cache-Control": "no-store" } });

    if (Date.now() - windowStart > 3_600_000) {
      requests = 0;
      windowStart = Date.now();
    }
    if (requests >= 60) return NextResponse.json({ error: "本实例本小时研究额度已用完" }, { status: 429 });
    requests += 1;

    const result = await researchLocation(input);
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 600_000, value: result });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNSUPPORTED_MEDIA") return NextResponse.json({ error: "请提交 JSON 地点信息" }, { status: 415 });
    if (message === "EMPTY_BODY" || error instanceof SyntaxError) return NextResponse.json({ error: "地点信息格式无效" }, { status: 400 });
    if (message === "PAYLOAD_TOO_LARGE") return NextResponse.json({ error: "地点信息过长" }, { status: 413 });
    if (message === "NOT_FOUND") return NextResponse.json({ error: "未找到该地址，请补充城市和街道，或直接在地图选点" }, { status: 404 });
    return NextResponse.json({ error: "地图研究暂时失败；仍可用手动地址完成评估。" }, { status: 502 });
  }
}
