import {
  BUSINESS_MODELS,
  MARKET_MODELS,
  inferBusinessFamily,
  inferMarketProfile,
  type BusinessFamily,
  type MarketProfile,
} from "./models.ts";

export type Verdict = "continue" | "verify" | "stop";
export type Confidence = "low" | "medium" | "high";

export interface EvaluationInput {
  location: string | { address: string; lat?: number; lng?: number };
  businessType: string;
  businessFamily?: BusinessFamily;
  marketProfile?: MarketProfile;
  monthlyRent?: number;
  areaSqm?: number;
  totalBudget?: number;
  ticketPrice?: number;
  grossMargin?: number;
  staffCount?: number;
  expectedDailyUnits?: number;
}

export interface NumericRange {
  min: number;
  max: number;
  unit: "orders/day" | "cny/month" | "cny";
}

export interface Assumption {
  key: string;
  label: string;
  value: number | string;
  source: "provided" | "model" | "derived";
}

export interface Evidence {
  label: string;
  value: string;
  source: "user" | "model" | "map";
}

export interface EvaluationResult {
  verdict: Verdict;
  verdictLabel: string;
  breakEvenDailyUnits: NumericRange;
  maxMonthlyRent: NumericRange;
  minimumStartupCash: NumericRange;
  confidence: Confidence;
  locationConfidence: Confidence;
  assumptions: Assumption[];
  evidence: Evidence[];
  nextAction: string;
  businessFamily: BusinessFamily;
  marketProfile: MarketProfile;
}

export class EvaluationError extends Error {
  readonly code: "invalid_input" | "unknown_business";

  constructor(
    code: "invalid_input" | "unknown_business",
    message: string,
  ) {
    super(message);
    this.name = "EvaluationError";
    this.code = code;
  }
}

type OptionalNumberKey =
  | "monthlyRent"
  | "areaSqm"
  | "totalBudget"
  | "ticketPrice"
  | "grossMargin"
  | "staffCount"
  | "expectedDailyUnits";

const optionalNumbers: OptionalNumberKey[] = [
  "monthlyRent",
  "areaSqm",
  "totalBudget",
  "ticketPrice",
  "grossMargin",
  "staffCount",
  "expectedDailyUnits",
];

function validate(input: EvaluationInput): void {
  const address = typeof input.location === "string" ? input.location : input.location?.address;
  if (!address?.trim()) throw new EvaluationError("invalid_input", "请提供地址或地图点位。");
  if (!input.businessType?.trim() && !input.businessFamily) {
    throw new EvaluationError("unknown_business", "请说明业态，或选择饮品、轻餐、零售、服务之一。");
  }

  for (const key of optionalNumbers) {
    const value = input[key];
    if (value !== undefined && (typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
      throw new EvaluationError("invalid_input", `${String(key)} 必须是非负数字。`);
    }
  }
  if (input.areaSqm === 0 || input.ticketPrice === 0 || input.staffCount === 0 || input.expectedDailyUnits === 0) {
    throw new EvaluationError("invalid_input", "面积、客单价、人员和预期单量必须大于 0。");
  }
  if (input.grossMargin !== undefined && (input.grossMargin <= 0 || input.grossMargin > 1)) {
    throw new EvaluationError("invalid_input", "grossMargin 必须在 0 到 1 之间。");
  }
}

function range(min: number, max: number, unit: NumericRange["unit"]): NumericRange {
  return { min: Math.max(0, Math.round(min)), max: Math.max(0, Math.round(max)), unit };
}

function locationAddress(input: EvaluationInput): string {
  return typeof input.location === "string" ? input.location : input.location.address;
}

function nextMissingAction(input: EvaluationInput): string {
  if (input.monthlyRent === undefined) return "向房东确认含税月租、物业费和递增条款。";
  if (input.areaSqm === undefined) return "核对可营业的套内面积，不要只看建筑面积。";
  if (input.ticketPrice === undefined || input.grossMargin === undefined) {
    return "用真实菜单或进货价复算客单价与毛利率。";
  }
  if (input.expectedDailyUnits === undefined) return "在工作日和周末各数一次可转化的进店量。";
  return "把租期、押付方式和转让费写入合同草案后再复算。";
}

function confidenceFor(input: EvaluationInput): Confidence {
  const known = [
    input.monthlyRent,
    input.areaSqm,
    input.ticketPrice,
    input.grossMargin,
    input.expectedDailyUnits,
    input.totalBudget,
  ].filter((value) => value !== undefined).length;
  return known >= 6 ? "high" : known >= 3 ? "medium" : "low";
}

export function evaluateSite(input: EvaluationInput): EvaluationResult {
  validate(input);

  const address = locationAddress(input);
  const businessFamily = input.businessFamily ?? inferBusinessFamily(input.businessType);
  if (!businessFamily) {
    throw new EvaluationError("unknown_business", "暂时无法识别该业态，请选择饮品、轻餐、零售或服务。");
  }
  const marketProfile = input.marketProfile ?? inferMarketProfile(address);
  const business = BUSINESS_MODELS[businessFamily];
  const market = MARKET_MODELS[marketProfile];

  const area = input.areaSqm ?? business.area;
  const rent = input.monthlyRent ?? area * market.monthlyRentPerSqm;
  const ticket = input.ticketPrice ?? business.ticketPrice;
  const margin = input.grossMargin ?? business.grossMargin;
  const staff = input.staffCount ?? business.staffCount;
  const dailyUnits = input.expectedDailyUnits ?? business.referenceDailyUnits;
  const salary = market.monthlySalaryPerStaff * staff;
  const overhead = business.monthlyOverhead * market.costFactor;
  const contribution = ticket * margin;

  const fixedLow = rent * 0.95 + salary * 0.95 + overhead * 0.9;
  const fixedHigh = rent * 1.08 + salary * 1.08 + overhead * 1.15;
  const breakEvenDailyUnits = range(
    fixedLow / (contribution * 1.05) / business.operatingDays,
    fixedHigh / (contribution * 0.93) / business.operatingDays,
    "orders/day",
  );

  const salesContributionLow = dailyUnits * business.operatingDays * contribution * 0.9;
  const salesContributionHigh = dailyUnits * business.operatingDays * contribution * 1.05;
  const ownerReserve = Math.max(4500, market.monthlySalaryPerStaff * 0.8);
  const maxMonthlyRent = range(
    salesContributionLow - salary * 1.08 - overhead * 1.1 - ownerReserve,
    salesContributionHigh - salary * 0.95 - overhead * 0.9 - ownerReserve,
    "cny/month",
  );

  const fitout = area * business.fitoutPerSqm * market.costFactor;
  const equipment = business.equipmentCost * market.costFactor;
  const inventory = business.openingInventory * market.costFactor;
  const depositAndAdvance = rent * 4;
  const threeMonthRunway = (rent + salary + overhead) * 3;
  const baseStartup = fitout + equipment + inventory + depositAndAdvance + threeMonthRunway;
  const minimumStartupCash = range(baseStartup * 0.88, baseStartup * 1.15, "cny");

  let verdict: Verdict = "verify";
  if (input.monthlyRent !== undefined) {
    const clearFailure =
      input.monthlyRent > maxMonthlyRent.max * 1.15 ||
      (input.totalBudget !== undefined && input.totalBudget < minimumStartupCash.min * 0.85) ||
      (input.expectedDailyUnits !== undefined && input.expectedDailyUnits < breakEvenDailyUnits.min * 0.75);

    const enoughConfirmedFacts =
      input.areaSqm !== undefined &&
      input.ticketPrice !== undefined &&
      input.grossMargin !== undefined &&
      input.expectedDailyUnits !== undefined &&
      input.totalBudget !== undefined;
    const conservativePass =
      enoughConfirmedFacts &&
      input.monthlyRent <= maxMonthlyRent.min &&
      input.expectedDailyUnits! >= breakEvenDailyUnits.max * 1.15 &&
      input.totalBudget! >= minimumStartupCash.max * 1.1;

    if (clearFailure) verdict = "stop";
    else if (conservativePass) verdict = "continue";
  }

  const verdictLabel = {
    continue: "值得继续谈",
    verify: "先核实",
    stop: "不建议继续",
  }[verdict];

  const assumptions: Assumption[] = [
    { key: "areaSqm", label: "面积", value: area, source: input.areaSqm === undefined ? "model" : "provided" },
    { key: "monthlyRent", label: "月租", value: Math.round(rent), source: input.monthlyRent === undefined ? "model" : "provided" },
    { key: "ticketPrice", label: "客单价", value: ticket, source: input.ticketPrice === undefined ? "model" : "provided" },
    { key: "grossMargin", label: "毛利率", value: margin, source: input.grossMargin === undefined ? "model" : "provided" },
    { key: "staffCount", label: "人员", value: staff, source: input.staffCount === undefined ? "model" : "provided" },
    { key: "expectedDailyUnits", label: "日单量", value: dailyUnits, source: input.expectedDailyUnits === undefined ? "model" : "provided" },
  ];

  const hasCoordinates = typeof input.location !== "string" && input.location.lat !== undefined && input.location.lng !== undefined;
  return {
    verdict,
    verdictLabel,
    breakEvenDailyUnits,
    maxMonthlyRent,
    minimumStartupCash,
    confidence: confidenceFor(input),
    locationConfidence: hasCoordinates ? "medium" : "low",
    assumptions,
    evidence: [
      { label: "候选位置", value: address, source: "user" },
      { label: "业态模型", value: business.label, source: "model" },
      { label: "地区档位", value: market.label, source: "model" },
    ],
    nextAction: nextMissingAction(input),
    businessFamily,
    marketProfile,
  };
}
