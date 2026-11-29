import type { AmapResponse, LocationResearch } from "@/types/location";

export async function queryAmap(path: string, params: Record<string, string>): Promise<AmapResponse> {
  const key = process.env.AMAP_WEB_SERVICE_KEY;
  if (!key) throw new Error("NOT_CONFIGURED");

  const url = new URL(path, "https://restapi.amap.com");
  Object.entries({ ...params, key }).forEach(([name, value]) => url.searchParams.set(name, value));
  const response = await fetch(url, { signal: AbortSignal.timeout(7000), cache: "no-store" });
  if (!response.ok) throw new Error("PROVIDER_ERROR");
  const result: AmapResponse = await response.json();
  if (result.status !== "1") throw new Error("PROVIDER_ERROR");
  return result;
}

export async function researchLocation(input: { address?: string; lng?: number; lat?: number }): Promise<LocationResearch> {
  let lng = input.lng;
  let lat = input.lat;
  let name = "地图选择的候选位置";

  if (input.address) {
    const geo = await queryAmap("/v3/geocode/geo", { address: input.address });
    const first = geo.geocodes?.[0];
    if (!first) throw new Error("NOT_FOUND");
    [lng, lat] = first.location.split(",").map(Number);
    name = first.formatted_address;
  }

  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng! < 73 || lng! > 136 || lat! < 3 || lat! > 54) {
    throw new Error("INVALID_LOCATION");
  }

  const data = await queryAmap("/v5/place/around", {
    location: `${lng!.toFixed(6)},${lat!.toFixed(6)}`,
    radius: "500",
    types: "050000|120000|150000",
    page_size: "25",
    page_num: "1",
  });
  const pois = Array.isArray(data.pois) ? data.pois : [];
  const names = pois.slice(0, 6).map((poi) => poi.name).filter((value): value is string => Boolean(value)).join("、");

  return {
    point: { lng: lng!, lat: lat!, name },
    queriedAt: new Date().toISOString(),
    radius: 500,
    poiCount: pois.length,
    evidence: [
      {
        title: "候选地点",
        detail: `${name}；坐标为高德 GCJ-02 坐标。`,
        source: "高德地理编码或用户选点",
        url: "https://lbs.amap.com/api/webservice/guide/api/georegeo",
        kind: "fact",
      },
      {
        title: "500 米内的部分地点",
        detail: names || "本次查询没有返回相关地点；空结果不代表周边没有店铺。",
        source: "高德周边检索 · 单页最多 25 条，非完整普查",
        url: "https://lbs.amap.com/api/webservice/guide/api-advanced/newpoisearch",
        kind: "fact",
      },
      {
        title: "客流和销量未知",
        detail: "周边 POI 不等于门前客流，不能据此推断购买率、实际租金或营业额。",
        source: "研究缺口",
        kind: "gap",
      },
    ],
  };
}
