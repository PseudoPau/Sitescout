import type { Decision, MonthResult, Run, Setup, StoryEvent, Summary } from "../types/simulation";

export const DEFAULT_SETUP: Setup = {
  budget: 150000, rent: 4500, area: 30, ownerHours: 24, dailyDemand: 40,
  profile: "community", fitout: "lean", rentCycle: 3, transferFee: 0,
};
export const DEFAULT_DECISION: Decision = { price: 25, staff: 1, marketing: false, extendedHours: false };
export const MODEL_VERSION = "coffee-v2";
const round = (value: number) => Math.round(value);
export const money = (value: number) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(value);
export const startupCost = (setup: Setup) => (setup.startupInvestment ?? (setup.fitout === "lean" ? 58000 : 88000)) + setup.transferFee;
export const depositCost = (setup: Setup) => setup.rent * (setup.depositMonths ?? 2);
export const openingCash = (setup: Setup) => setup.budget - startupCost(setup) - depositCost(setup);

export function validateSetup(input: Setup): string[] {
  const errors: string[] = [];
  const fields: [keyof Setup, number, number, string][] = [
    ["budget", 30000, 1000000, "预算须在 3 万至 100 万元之间"],
    ["rent", 500, 50000, "月租须在 500 至 50000 元之间"],
    ["area", 10, 100, "面积须在 10 至 100 平方米之间"],
    ["ownerHours", 0, 60, "每周守店时间须在 0 至 60 小时之间"],
    ["dailyDemand", 0, 10000, "假设每日需求须在 0 至 10000 单之间"],
    ["transferFee", 0, 300000, "转让费须在 0 至 30 万元之间"],
  ];
  for (const [key, min, max, label] of fields) {
    const value = input[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) errors.push(label);
  }
  const optionalFields: [keyof Setup, number, number, string][] = [
    ["startupInvestment", 0, 500000, "装修设备投入须在 0 至 50 万元之间"],
    ["unitMaterialCost", 0, 100, "每单材料成本须在 0 至 100 元之间"],
    ["employeeWage", 0, 30000, "每位员工月成本须在 0 至 3 万元之间"],
    ["monthlyOverhead", 0, 50000, "月杂费须在 0 至 5 万元之间"],
    ["depositMonths", 0, 12, "押金月数须在 0 至 12 之间"],
  ];
  for (const [key, min, max, label] of optionalFields) {
    const value = input[key];
    if (value !== undefined && (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)) errors.push(label);
  }
  if (!["community", "office"].includes(input.profile)) errors.push("请选择社区或办公客群情景");
  if (!["lean", "standard"].includes(input.fitout)) errors.push("请选择开店方案");
  if (input.rentCycle !== 1 && input.rentCycle !== 3) errors.push("请选择月付或季付租金");
  if (errors.length === 0 && openingCash(input) < input.rent * input.rentCycle + 10000) errors.push("扣除筹备和押金后，请至少留出首期租金及 1 万元周转金");
  return errors;
}

export function validateDecision(value: Decision): boolean {
  return [18, 25, 32].includes(value.price) && [0, 1, 2].includes(value.staff)
    && typeof value.marketing === "boolean" && typeof value.extendedHours === "boolean";
}

export function eventFor(month: number, profile: Setup["profile"]): StoryEvent {
  const events: Record<number, StoryEvent> = {
    1: { title: "开门第一月", description: "邻居还在认识你。先观察，别急着把开业热闹当作稳定生意。", demandFactor: 0.78, extraCost: 0 },
    3: { title: "客人开始赶时间", description: "模拟高峰月：需求上升。留意队伍，判断需要人手还是更高的每单贡献。", demandFactor: 1.2, extraCost: 0 },
    5: { title: "设备需要检修", description: "虚构事件：本月检修支出 1800 元。周转金要承接这类支出。", demandFactor: 1, extraCost: 1800 },
    7: { title: profile === "office" ? "办公区的安静月份" : "社区的夏日", description: "模拟淡旺季：不同客群的节奏影响需求，不代表该地点真实销量。", demandFactor: profile === "office" ? 0.74 : 1.12, extraCost: 0 },
    9: { title: "同一条街多了个选择", description: "虚构事件：替代选择增加，需求回落。可以观察定价与推广的取舍。", demandFactor: 0.86, extraCost: 0 },
    12: { title: "一年的最后一页", description: "看看这间店留下多少钱，也看看你为它付出了多少时间。", demandFactor: 1.08, extraCost: 0 },
  };
  return events[month] ?? { title: "平常也在发生", description: "本月没有特别事件。日常定价、用工与成本决定这间店的状态。", demandFactor: 1, extraCost: 0 };
}

export function calculateMonth(run: Run, decision: Decision = run.decision): MonthResult {
  if (validateSetup(run.setup).length || !validateDecision(decision)) throw new Error("经营参数无效");
  if (isFinished(run)) throw new Error("本局已经结束");
  const month = run.months.length + 1;
  const s = run.setup;
  const event = eventFor(month, s.profile);
  // 固定情景序列让相同条件可复算，不用随机输赢代替经营关系。
  const noise = 0.94 + (((run.seed * 17 + month * 13) % 13) / 100);
  const season = s.profile === "office"
    ? [1, 0.78, 1.1, 1.06, 1, 1.08, 0.9, 0.92, 1.1, 0.9, 1.06, 1.02][month - 1]
    : [0.96, 0.9, 1, 1.05, 1.08, 1.1, 1.14, 1.1, 1.02, 1.04, 0.94, 0.96][month - 1];
  const demand = round(s.dailyDemand * 26 * season * event.demandFactor * noise
    * Math.pow(25 / decision.price, 1.9) * (decision.marketing ? 1.17 : 1)
    * (decision.extendedHours ? 1.13 : 1));
  const ownerHours = round(s.ownerHours * 4.33 + (decision.extendedHours ? 26 : 0));
  const units = decision.staff + ownerHours / (48 * 4.33);
  const spaceLimit = Math.min(180, s.area * 3.2);
  const dailyCapacity = Math.min(spaceLimit, units * (s.fitout === "standard" ? 49 : 40));
  const served = Math.min(demand, round(dailyCapacity * 26));
  const revenue = served * decision.price;
  const materials = round(served * (s.unitMaterialCost ?? 8));
  const wages = round(decision.staff * (s.employeeWage ?? 5600));
  const overhead = round((s.monthlyOverhead ?? 2000) + (decision.extendedHours ? 400 : 0));
  const marketing = decision.marketing ? 1600 : 0;
  const rentPaid = (month - 1) % s.rentCycle === 0 ? s.rent * s.rentCycle : 0;
  const operatingSurplus = revenue - materials - wages - overhead - marketing - s.rent - event.extraCost;
  const cashChange = operatingSurplus + s.rent - rentPaid;
  const previousCash = run.months.at(-1)?.cash ?? openingCash(s);
  return {
    month, demand, served, lost: demand - served, revenue, materials, wages, overhead,
    marketing, rentExpense: s.rent, rentPaid, eventCost: event.extraCost,
    operatingSurplus, cashChange, cash: previousCash + cashChange, ownerHours,
    decision: { ...decision }, event,
  };
}

export function isFinished(run: Run): boolean {
  return run.months.length >= 12 || (run.months.at(-1)?.cash ?? openingCash(run.setup)) < 0;
}

export function settleMonth(run: Run, decision: Decision): Run {
  const result = calculateMonth(run, decision);
  return { ...run, decision: { ...decision }, months: [...run.months, result] };
}

export function summarize(run: Run): Summary {
  const last = run.months.at(-1);
  const sum = (field: "operatingSurplus" | "ownerHours" | "served" | "lost" | "rentPaid") => run.months.reduce((total, month) => total + month[field], 0);
  const surplus = sum("operatingSurplus");
  return {
    cash: last?.cash ?? openingCash(run.setup), surplus, startup: startupCost(run.setup),
    deposit: depositCost(run.setup), prepaidRent: sum("rentPaid") - run.months.length * run.setup.rent,
    recovered: surplus - startupCost(run.setup), ownerHours: sum("ownerHours"),
    served: sum("served"), lost: sum("lost"),
  };
}

export function reviewLessons(run: Run): string[] {
  const result = summarize(run);
  const lessons: string[] = [];
  if (run.months.some(m => m.operatingSurplus > 0 && m.cashChange < 0)) lessons.push("有结余也会缺现金：季付租金在付款月一次流出，经营费用仍按月计。");
  if (result.lost > result.served * 0.15) lessons.push("一些模拟需求没能成交：服务能力有限，先判断增加的人手能否带来足够贡献。");
  if (result.ownerHours > 600) lessons.push("老板也是人力成本：你的守店时间没有扣成工资，但不能当作免费、无限的资源。");
  if (result.recovered < 0) lessons.push("日常有结余，不等于启动投入已经回收。押金仍被占用，不能拿来付下一张账单。");
  if (!lessons.length) lessons.push("这次情景下，资金和人手能承接需求。换一个需求假设再试，检验结果依赖哪些条件。");
  return lessons;
}

export function exportReport(run: Run): string {
  return JSON.stringify({ modelVersion: MODEL_VERSION, warning: "教学模拟，不是收益预测；需求与未来事件为假设。", research: run.research, conditions: run.conditions ?? null, setup: run.setup, months: run.months, summary: summarize(run) }, null, 2);
}
