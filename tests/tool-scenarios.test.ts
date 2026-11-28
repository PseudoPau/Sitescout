import test from "node:test";
import assert from "node:assert/strict";
import { analyzeToolScenario, breakEvenDailyOrders } from "../src/lib/tool-scenarios.ts";
import { DEFAULT_DECISION, DEFAULT_SETUP } from "../src/lib/simulation.ts";

const setup = {
  ...DEFAULT_SETUP,
  startupInvestment: 58000,
  unitMaterialCost: 8,
  employeeWage: 5600,
  monthlyOverhead: 2000,
  depositMonths: 2,
};

test("serious tool produces ordered demand scenarios with a complete base year", () => {
  const result = analyzeToolScenario("测试小店", setup, DEFAULT_DECISION);
  assert.deepEqual(result.scenarios.map(item => item.run.setup.dailyDemand), [30, 40, 50]);
  assert.equal(result.base.run.months.length, 12);
  assert.equal(result.base.run.research.point.name, "测试小店");
  assert.ok(result.scenarios[0].summary.surplus <= result.base.summary.surplus);
  assert.ok(result.sensitivity[0].impact >= result.sensitivity[1].impact);
});

test("break-even orders use contribution margin and recurring fixed costs", () => {
  assert.equal(breakEvenDailyOrders(setup, DEFAULT_DECISION), 28);
  assert.equal(breakEvenDailyOrders({ ...setup, unitMaterialCost: 25 }, DEFAULT_DECISION), null);
});
