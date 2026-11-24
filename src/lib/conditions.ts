import type { ConfirmationState, Research, SiteConditions } from "../types/simulation";

export const DEFAULT_CONDITIONS: SiteConditions = {
  addressStatus: "assumed", rentStatus: "assumed", costStatus: "assumed", trafficStatus: "unknown",
  demandMethod: "orders", dailyFootfall: null, conversionRate: 2, trafficNote: "",
};
export const STATUS_LABELS: Record<ConfirmationState, string> = {
  confirmed: "用户已确认", assumed: "暂用假设", unknown: "尚未取得",
};
export const CONDITION_FIELDS = [
  ["addressStatus", "铺位地址"], ["rentStatus", "租金与付款"], ["costStatus", "开店与经营成本"], ["trafficStatus", "人流依据"],
] as const;

export function demandFromTraffic(footfall: number, conversion: number): number {
  if (!Number.isFinite(footfall) || footfall < 0 || footfall > 50000
    || !Number.isFinite(conversion) || conversion < 0 || conversion > 20) throw new Error("人流或转化假设超出范围");
  return Math.round(footfall * conversion / 100);
}

export function validateConditions(value: SiteConditions, research: Research): string[] {
  const errors: string[] = [];
  const states = ["confirmed", "assumed", "unknown"];
  if (CONDITION_FIELDS.some(([key])=>!states.includes(value[key]))) errors.push("请检查各项信息的确认状态");
  if (research.mode !== "demo" && (research.point.name.trim().length < 2 || value.addressStatus !== "confirmed")) errors.push("请先确认实际候选铺位地址");
  if (!["orders", "traffic"].includes(value.demandMethod)) errors.push("请选择需求假设方式");
  if (typeof value.trafficNote !== "string" || value.trafficNote.length > 500) errors.push("人流记录不能超过 500 字");
  if (!Number.isFinite(value.conversionRate) || value.conversionRate < 0 || value.conversionRate > 20) errors.push("购买转化假设须在 0% 至 20% 之间");
  if (value.dailyFootfall !== null && (!Number.isFinite(value.dailyFootfall) || value.dailyFootfall < 0 || value.dailyFootfall > 50000)) errors.push("日均经过人数须在 0 至 50000 人之间");
  if (value.demandMethod === "traffic" && value.dailyFootfall === null) errors.push("请填写日均经过人数，或改用订单假设");
  if (value.trafficStatus === "confirmed" && (value.dailyFootfall === null || value.trafficNote.trim().length < 2)) errors.push("确认人流时，请填写人数与观察时段或资料来源");
  if (value.demandMethod === "traffic" && value.trafficStatus === "unknown") errors.push("使用人流推演时，请标明人流为已确认或暂用假设");
  return errors;
}

export function createManualResearch(address: string): Research {
  const name = address.trim();
  if (name.length < 2 || name.length > 120) throw new Error("请填写 2 至 120 字的候选铺位地址");
  return {
    mode: "manual", point: { name, lng: null, lat: null }, queriedAt: new Date().toISOString(), radius: 0, poiCount: 0,
    evidence: [
      { title: "用户提供的候选地址", detail: name + "。尚未联网定位或核验，坐标未知。", source: "用户填写", url: "", kind: "user" },
      { title: "周边与门前人流待确认", detail: "需要另外查询周边、实地观察人流，并核对租金与经营条件。", source: "待补充", url: "", kind: "gap" },
    ],
    suggestions: ["用房东报价与现场记录替换默认假设，再比较经营结果。"],
  };
}
