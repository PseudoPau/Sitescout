import { DEMO_RESEARCH } from "./research.ts";
import { isFinished, settleMonth, summarize } from "./simulation.ts";
import type { Decision, Run, Setup, Summary } from "../types/simulation.ts";

export interface ToolScenario {
  key: "cautious" | "base" | "busy";
  label: string;
  note: string;
  demandFactor: number;
  run: Run;
  summary: Summary;
  runwayMonth: number | null;
}

export interface SensitivityItem {
  label: string;
  impact: number;
  note: string;
}

export interface ToolAnalysis {
  scenarios: ToolScenario[];
  base: ToolScenario;
  breakEvenDailyOrders: number | null;
  sensitivity: SensitivityItem[];
}

const scenarioDefinitions = [
  { key: "cautious", label: "保守情景", note: "日需求按填写值的 75%", demandFactor: 0.75 },
  { key: "base", label: "基准情景", note: "按你填写的日需求", demandFactor: 1 },
  { key: "busy", label: "较好情景", note: "日需求按填写值的 125%", demandFactor: 1.25 },
] as const;

function makeRun(name: string, setup: Setup, decision: Decision, suffix: string): Run {
  return {
    id: `tool-${suffix}`,
    seed: 7217,
    setup,
    research: {
      ...DEMO_RESEARCH,
      mode: "manual",
      point: { lng: null, lat: null, name: name.trim() || "候选小店" },
      evidence: [],
      suggestions: ["全部结果都来自你填写的条件与公开计算口径。"],
    },
    decision,
    months: [],
    startedAt: "2026-01-01T00:00:00.000Z",
  };
}

function runYear(run: Run): Run {
  let next = run;
  while (!isFinished(next)) next = settleMonth(next, next.decision);
  return next;
}

export function breakEvenDailyOrders(setup: Setup, decision: Decision): number | null {
  const contribution = decision.price - (setup.unitMaterialCost ?? 8);
  if (contribution <= 0) return null;
  const fixedMonthly = setup.rent + (setup.monthlyOverhead ?? 2000)
    + decision.staff * (setup.employeeWage ?? 5600)
    + (decision.marketing ? 1600 : 0) + (decision.extendedHours ? 400 : 0);
  return Math.ceil(fixedMonthly / contribution / 26);
}

export function analyzeToolScenario(name: string, setup: Setup, decision: Decision): ToolAnalysis {
  const scenarios = scenarioDefinitions.map(definition => {
    const scenarioSetup = { ...setup, dailyDemand: Math.max(0, Math.round(setup.dailyDemand * definition.demandFactor)) };
    const run = runYear(makeRun(name, scenarioSetup, decision, definition.key));
    return {
      ...definition,
      run,
      summary: summarize(run),
      runwayMonth: run.months.find(month => month.cash < 0)?.month ?? null,
    };
  });
  const base = scenarios[1];
  const materialImpact = Math.round(base.summary.served * (setup.unitMaterialCost ?? 8) * 0.2);
  const wageImpact = Math.round(decision.staff * (setup.employeeWage ?? 5600) * base.run.months.length * 0.2);
  const rentImpact = Math.round(setup.rent * base.run.months.length * 0.2);
  const demandImpact = Math.max(0, base.summary.surplus - scenarios[0].summary.surplus);
  const sensitivity = [
    { label: "需求减少 25%", impact: demandImpact, note: "与保守情景的年度经营结余差额" },
    { label: "租金增加 20%", impact: rentImpact, note: "按实际经营月数估算" },
    { label: "材料成本增加 20%", impact: materialImpact, note: "按基准情景完成订单估算" },
    { label: "员工成本增加 20%", impact: wageImpact, note: "按当前用工与经营月数估算" },
  ].sort((a, b) => b.impact - a.impact);

  return { scenarios, base, breakEvenDailyOrders: breakEvenDailyOrders(setup, decision), sensitivity };
}
