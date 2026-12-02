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

export interface OperatingPlan {
  rent: number;
  area: number;
  ticket: number;
  unitCost: number;
  fee: number;
  staff: number;
  wage: number;
  ownerPay: number;
  ownerWorks: boolean;
  days: number;
  orders: number;
  overhead: number;
  property: number;
  equipment: number;
  fitout: number;
  inventory: number;
  transfer: number;
  depositMonths: number;
  prepaidMonths: number;
  runwayMonths: number;
  budget: number | null;
  storeType: string;
}
export interface OperatingResult {
  contribution: number;
  fixed: number;
  staffCost: number;
  breakEvenOrders: number | null;
  breakEvenRevenue: number | null;
  monthlyBalance: number;
  monthlyBalanceRange: [number, number];
  startup: number;
  startupRange: [number, number];
  openingPayment: number;
  workingCash: number;
  budgetGap: number | null;
  runway: number | null;
  maxRent: number;
  warnings: string[];
}

export function calculateOperatingPlan(plan: OperatingPlan): OperatingResult {
  if (!plan || typeof plan !== "object")
    throw new EvaluationError("invalid_input", "经营策略无效");
  const keys = [
    "rent",
    "area",
    "ticket",
    "unitCost",
    "fee",
    "staff",
    "wage",
    "ownerPay",
    "days",
    "orders",
    "overhead",
    "property",
    "equipment",
    "fitout",
    "inventory",
    "transfer",
    "depositMonths",
    "prepaidMonths",
    "runwayMonths",
  ] as const;
  for (const key of keys) {
    if (
      typeof plan[key] !== "number" ||
      !Number.isFinite(plan[key]) ||
      plan[key] < 0 ||
      plan[key] > 1e9
    ) {
      throw new EvaluationError("invalid_input", `${key} 必须是有效的非负数字`);
    }
  }
  if (
    plan.area <= 0 ||
    plan.ticket <= 0 ||
    plan.days < 1 ||
    plan.days > 31 ||
    !Number.isInteger(plan.days) ||
    !Number.isInteger(plan.staff) ||
    !Number.isInteger(plan.orders)
  ) {
    throw new EvaluationError(
      "invalid_input",
      "面积、客单价须大于零；营业天数为1–31；人数与单量须为整数",
    );
  }
  if (
    typeof plan.ownerWorks !== "boolean" ||
    typeof plan.storeType !== "string" ||
    plan.storeType.length > 80
  )
    throw new EvaluationError("invalid_input", "经营策略格式无效");
  if (
    plan.budget !== null &&
    (typeof plan.budget !== "number" ||
      !Number.isFinite(plan.budget) ||
      plan.budget < 0 ||
      plan.budget > 1e9)
  )
    throw new EvaluationError("invalid_input", "可用资金无效");
  const staffCost = plan.staff * plan.wage;
  const nonRent = staffCost + plan.ownerPay + plan.overhead + plan.property;
  const fixed = plan.rent + nonRent;
  const contribution = plan.ticket - plan.unitCost - plan.fee;
  const sales = plan.orders * plan.days;
  const monthlyBalance = sales * contribution - fixed;
  // 押金和预付属于开业付款；预付覆盖的租期不在周转金里重复计费。
  const openingPayment =
    plan.equipment +
    plan.area * plan.fitout +
    plan.inventory +
    plan.transfer +
    plan.rent * (plan.depositMonths + plan.prepaidMonths);
  const workingCash =
    nonRent * plan.runwayMonths +
    plan.rent * Math.max(0, plan.runwayMonths - plan.prepaidMonths);
  const startup = openingPayment + workingCash;
  const available = plan.budget === null ? null : plan.budget - openingPayment;
  const monthlyCashNeed = fixed - sales * contribution;
  const runway =
    available === null
      ? null
      : available < 0
        ? 0
        : monthlyCashNeed <= 0
          ? null
          : Math.max(
              0,
              (available + plan.rent * plan.prepaidMonths) / monthlyCashNeed,
            );
  return {
    contribution,
    fixed,
    staffCost,
    breakEvenOrders:
      contribution > 0 ? Math.ceil(fixed / contribution / plan.days) : null,
    breakEvenRevenue:
      contribution > 0
        ? (fixed / contribution / plan.days) * plan.ticket
        : null,
    monthlyBalance,
    monthlyBalanceRange: [
      sales * (contribution - plan.unitCost * 0.1) -
        fixed -
        plan.overhead * 0.1,
      sales * (contribution + plan.unitCost * 0.1) -
        fixed +
        plan.overhead * 0.1,
    ],
    startup,
    startupRange: [startup * 0.9, startup * 1.1],
    openingPayment,
    workingCash,
    budgetGap: plan.budget === null ? null : plan.budget - startup,
    runway,
    maxRent: sales * contribution - nonRent,
    warnings: [
      ...(contribution <= 0
        ? ["每单收入还盖不住商品和渠道费用，增加订单也不能保本。"]
        : []),
      ...(!plan.ownerWorks && plan.staff === 0
        ? ["目前没有安排看店的人，人员开销可能还没算全。"]
        : []),
    ],
  };
}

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

  constructor(code: "invalid_input" | "unknown_business", message: string) {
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
  const address =
    typeof input.location === "string"
      ? input.location
      : input.location?.address;
  if (!address?.trim())
    throw new EvaluationError("invalid_input", "请提供地址或地图点位。");
  if (!input.businessType?.trim() && !input.businessFamily) {
    throw new EvaluationError(
      "unknown_business",
      "请说明业态，或选择饮品、轻餐、零售、服务之一。",
    );
  }

  for (const key of optionalNumbers) {
    const value = input[key];
    if (
      value !== undefined &&
      (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    ) {
      throw new EvaluationError(
        "invalid_input",
        `${String(key)} 必须是非负数字。`,
      );
    }
  }
  if (input.areaSqm === 0 || input.ticketPrice === 0) {
    throw new EvaluationError("invalid_input", "面积和客单价必须大于 0。");
  }
  if (
    input.grossMargin !== undefined &&
    (input.grossMargin <= 0 || input.grossMargin > 1)
  ) {
    throw new EvaluationError(
      "invalid_input",
      "grossMargin 必须在 0 到 1 之间。",
    );
  }
}

function range(
  min: number,
  max: number,
  unit: NumericRange["unit"],
): NumericRange {
  return {
    min: Math.max(0, Math.round(min)),
    max: Math.max(0, Math.round(max)),
    unit,
  };
}

function locationAddress(input: EvaluationInput): string {
  return typeof input.location === "string"
    ? input.location
    : input.location.address;
}

function nextMissingAction(input: EvaluationInput): string {
  if (input.monthlyRent === undefined)
    return "向房东确认含税月租、物业费和递增条款。";
  if (input.areaSqm === undefined)
    return "核对可营业的套内面积，不要只看建筑面积。";
  if (input.ticketPrice === undefined || input.grossMargin === undefined) {
    return "用真实菜单或进货价复算客单价与毛利率。";
  }
  if (input.expectedDailyUnits === undefined)
    return "在工作日和周末各数一次可转化的进店量。";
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
  const businessFamily =
    input.businessFamily ?? inferBusinessFamily(input.businessType);
  if (!businessFamily) {
    throw new EvaluationError(
      "unknown_business",
      "暂时无法识别该业态，请选择饮品、轻餐、零售或服务。",
    );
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

  const ownerReserve = Math.round(market.monthlySalaryPerStaff * 0.8);
  const calculation = calculateOperatingPlan({
    rent,
    area,
    ticket,
    unitCost: ticket * (1 - margin),
    fee: 0,
    staff,
    wage: market.monthlySalaryPerStaff,
    ownerPay: ownerReserve,
    ownerWorks: true,
    days: business.operatingDays,
    orders: dailyUnits,
    overhead,
    property: 0,
    equipment: business.equipmentCost * market.costFactor,
    fitout: business.fitoutPerSqm * market.costFactor,
    inventory: business.openingInventory * market.costFactor,
    transfer: 0,
    depositMonths: 2,
    prepaidMonths: 1,
    runwayMonths: 3,
    budget: input.totalBudget ?? null,
    storeType: "还没确定",
  });
  const lowContribution = contribution * 0.9;
  const highContribution = contribution * 1.1;
  const breakEvenDailyUnits: NumericRange = {
    min: Math.ceil(
      (calculation.fixed - overhead * 0.1) /
        highContribution /
        business.operatingDays,
    ),
    max: Math.ceil(
      (calculation.fixed + overhead * 0.1) /
        lowContribution /
        business.operatingDays,
    ),
    unit: "orders/day",
  };
  const maxMonthlyRent: NumericRange = {
    min: Math.floor(
      dailyUnits * business.operatingDays * lowContribution -
        salary -
        overhead * 1.1 -
        ownerReserve,
    ),
    max: Math.ceil(
      dailyUnits * business.operatingDays * highContribution -
        salary -
        overhead * 0.9 -
        ownerReserve,
    ),
    unit: "cny/month",
  };
  const minimumStartupCash = range(
    calculation.startupRange[0],
    calculation.startupRange[1],
    "cny",
  );

  let verdict: Verdict = "verify";
  if (input.monthlyRent !== undefined) {
    const clearFailure =
      input.monthlyRent > maxMonthlyRent.max * 1.15 ||
      (input.totalBudget !== undefined &&
        input.totalBudget < minimumStartupCash.min * 0.85) ||
      (input.expectedDailyUnits !== undefined &&
        input.expectedDailyUnits < breakEvenDailyUnits.min * 0.75);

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
    {
      key: "areaSqm",
      label: "面积",
      value: area,
      source: input.areaSqm === undefined ? "model" : "provided",
    },
    {
      key: "monthlyRent",
      label: "月租",
      value: Math.round(rent),
      source: input.monthlyRent === undefined ? "model" : "provided",
    },
    {
      key: "ticketPrice",
      label: "客单价",
      value: ticket,
      source: input.ticketPrice === undefined ? "model" : "provided",
    },
    {
      key: "grossMargin",
      label: "毛利率",
      value: margin,
      source: input.grossMargin === undefined ? "model" : "provided",
    },
    {
      key: "staffCount",
      label: "人员",
      value: staff,
      source: input.staffCount === undefined ? "model" : "provided",
    },
    {
      key: "expectedDailyUnits",
      label: "日单量",
      value: dailyUnits,
      source: input.expectedDailyUnits === undefined ? "model" : "provided",
    },
  ];

  const hasCoordinates =
    typeof input.location !== "string" &&
    input.location.lat !== undefined &&
    input.location.lng !== undefined;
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
