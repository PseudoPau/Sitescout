// 共用已测试的确定性内核；原型不保留另一套公式或参数。
export { calculateOperatingPlan as evaluatePlan } from "../../../../skills/sitescout/scripts/engine.ts";
export {
  BUSINESS_MODELS as INDUSTRY_PRESETS,
  MARKET_MODELS as MARKET_PRESETS,
  inferBusinessFamily as inferIndustryFamily,
} from "../../../../skills/sitescout/scripts/models.ts";
export const formatCurrency = (value: number): string =>
  value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
export const formatWan = (value: number): string =>
  `${(value / 10000).toFixed(1)}万`;
