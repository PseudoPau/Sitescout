import { apiError, readJson, sameOrigin } from "@/lib/api";
import {
  researchLocation,
  ResearchError,
  validPoint,
} from "@/lib/amap-service";
import { BUSINESS_MODELS, type BusinessFamily } from "../../../../skills/sitescout/scripts/models.ts";
import type { LocationResearch } from "@/types/location";

export const dynamic = "force-dynamic";
const cache = new Map<string, { expires: number; value: LocationResearch }>();
const pending = new Map<string, Promise<LocationResearch>>();
let windowStart = Date.now(),
  requests = 0;
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "请求来源不匹配" }, { status: 403 });
  try {
    const body = await readJson(request, 2048);
    if (!body || typeof body !== "object") throw new Error("INVALID_BODY");
    const value = body as Record<string, unknown>;
    const address =
      typeof value.address === "string" ? value.address.trim() : "";
    const business =
      typeof value.business === "string" ? value.business.trim() : "";
    if (
      address.length > 120 ||
      !business ||
      business.length > 60 ||
      typeof value.family !== "string" ||
      !Object.hasOwn(BUSINESS_MODELS, value.family) ||
      (!address && !validPoint(value.lng, value.lat))
    )
      throw new Error("INVALID_BODY");
    if (!process.env.AMAP_WEB_SERVICE_KEY)
      return Response.json(
        { error: "周边查询未配置，可以先改租金和费用算账。" },
        { status: 503 },
      );
    const input = {
      address: address || undefined,
      lng: address ? undefined : (value.lng as number),
      lat: address ? undefined : (value.lat as number),
      business,
      family: value.family as BusinessFamily,
    };
    const key = JSON.stringify(input),
      saved = cache.get(key);
    if (saved && saved.expires > Date.now()) return Response.json(saved.value);
    if (Date.now() - windowStart > 3600000) {
      windowStart = Date.now();
      requests = 0;
    }
    let work = pending.get(key);
    if (!work) {
      if (requests >= 60)
        return Response.json(
          { error: "本实例本小时周边查询额度已用完，费用仍可修改。" },
          { status: 429 },
        );
      requests++;
      work = researchLocation(input);
      pending.set(key, work);
    }
    let result: LocationResearch;
    try {
      result = await work;
    } finally {
      pending.delete(key);
    }
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 600000, value: result });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ResearchError) {
      if (error.code === "AMBIGUOUS")
        return Response.json(
          { error: "请选具体位置，或补充门牌号。", choices: error.choices },
          { status: 409 },
        );
      if (error.code === "NOT_FOUND")
        return Response.json(
          { error: "没有找到这个地址，请补充城市和门牌号。" },
          { status: 404 },
        );
      return Response.json(
        { error: "周边查询暂时不可用，仍可修改费用算账。" },
        { status: 502 },
      );
    }
    if (
      error instanceof Error &&
      (error.name === "TimeoutError" ||
        error.name === "AbortError" ||
        error.message.includes("fetch"))
    )
      return Response.json(
        { error: "周边查询超时，费用测算仍可使用。" },
        { status: 502 },
      );
    return apiError(error);
  }
}
