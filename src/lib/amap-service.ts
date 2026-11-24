import type { AmapResponse, Research } from "../types/simulation";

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

export async function researchLocation(input: { address?: string; lng?: number; lat?: number }): Promise<Research> {
  let lng = input.lng;
  let lat = input.lat;
  let name = "地图选择的候选位置";
  if (input.address) {
    const geo = await queryAmap("/v3/geocode/geo", { address: input.address });
    const first = geo.geocodes?.[0];
    if (!first) throw new Error("NOT_FOUND");
    const coords = first.location.split(",").map(Number);
    lng = coords[0]; lat = coords[1]; name = first.formatted_address;
  }
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng! < 73 || lng! > 136 || lat! < 3 || lat! > 54) throw new Error("INVALID_LOCATION");
  const data = await queryAmap("/v5/place/around", {
    location: `${lng!.toFixed(6)},${lat!.toFixed(6)}`, radius: "500", types: "050000|120000|150000", page_size: "25", page_num: "1",
  });
  const pois = Array.isArray(data.pois) ? data.pois : [];
  const names = pois.slice(0, 6).map(p=>p.name).filter(n=>typeof n === "string").join("、");
  const offices = pois.filter(p => /写字楼|办公/.test(p.type ?? "")).length;
  const homes = pois.filter(p => /住宅区|小区/.test(p.type ?? "")).length;
  const dining = pois.filter(p => /餐饮/.test(p.type ?? "")).length;
  const suggestedProfile = offices > homes ? "office" as const : "community" as const;
  const sourceUrl = "https://lbs.amap.com/api/webservice/guide/api-advanced/newpoisearch";
  return {
    mode: "live", point: { lng: lng!, lat: lat!, name }, queriedAt: new Date().toISOString(), radius: 500, poiCount: pois.length, suggestedProfile,
    evidence: [
      { title: "候选地点", detail: name + "；坐标为高德 GCJ-02 坐标。", source: "高德地理编码或用户选点", url: "https://lbs.amap.com/api/webservice/guide/api/georegeo", kind: "fact" },
      { title: "500 米内的部分周边地点", detail: names || "本次查询没有返回相关地点；空结果不代表周边没有店铺。", source: "高德周边检索 · 单页最多 25 条，非完整普查", url: sourceUrl, kind: "fact" },
      { title: "客流和销量仍然未知", detail: "周边 POI 不等于门前客流。无法据此推断购买率、实际租金或营业额；需要现场观察与店主信息。", source: "研究缺口", url: "", kind: "gap" },
    ],
    suggestions: [
      offices + homes > 0 ? `本次部分地点样本中，办公相关 ${offices} 处、住宅相关 ${homes} 处。可以先试${suggestedProfile === "office" ? "办公" : "社区"}情景，但请现场确认客群。` : "周边样本不足以判断客群，请自己确认采用社区还是办公情景。",
      dining > 0 ? `本次样本含 ${dining} 处餐饮相关地点，建议现场比较其产品、价格与营业时段；这不是完整竞争门店数量。` : "本次样本没有返回餐饮相关地点，不能据此判断没有竞争。",
      "分工作日、周末与高峰时段观察目标顾客，再调整需求情景。",
      "以下经营使用你确认的参数与模拟需求，不把周边地点数量换算成销量。",
    ],
  };
}
