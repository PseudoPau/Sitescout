import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DECISION, DEFAULT_SETUP, calculateMonth, depositCost, isFinished, openingCash, settleMonth, startupCost, summarize, validateSetup } from "../src/lib/simulation.ts";
import { DEMO_RESEARCH } from "../src/lib/research.ts";
import { parseSave } from "../src/lib/storage.ts";
import type { Decision, Run, Setup } from "../src/types/simulation.ts";

function fresh(setup: Partial<Setup> = {}): Run {
  return { id: "test", seed: 7217, setup: { ...DEFAULT_SETUP, ...setup }, research: DEMO_RESEARCH, decision: { ...DEFAULT_DECISION }, months: [], startedAt: "2026-11-24T00:00:00.000Z" };
}
function year(run: Run, decision = DEFAULT_DECISION): Run {
  let current = run;
  for (let i = 0; i < 12 && !isFinished(current); i++) current = settleMonth(current, decision);
  return current;
}
test("启动资金分别扣筹备与押金，不把押金当经营费用", () => {
  const run = fresh();
  assert.equal(startupCost(run.setup), 58000);
  assert.equal(depositCost(run.setup), 9000);
  assert.equal(openingCash(run.setup), 83000);
  const month = calculateMonth(run);
  assert.equal(month.operatingSurplus, month.revenue-month.materials-month.wages-month.overhead-month.marketing-month.rentExpense-month.eventCost);
  assert.equal(month.cash, openingCash(run.setup)+month.cashChange);
});
test("季付与月付的经营结余相同，第一月现金差两个月租金", () => {
  const quarter = calculateMonth(fresh({ rentCycle: 3 }));
  const monthly = calculateMonth(fresh({ rentCycle: 1 }));
  assert.equal(quarter.operatingSurplus, monthly.operatingSurplus);
  assert.equal(quarter.cash, monthly.cash-9000);
  assert.equal(quarter.rentPaid, 13500);
  assert.equal(calculateMonth(settleMonth(fresh(),DEFAULT_DECISION)).rentPaid,0);
});
test("季度末预付租金归零，全年现金与结余能够核对", () => {
  const run=year(fresh()); const s=summarize(run);
  assert.equal(run.months.length,12);
  assert.equal(s.prepaidRent,0);
  assert.equal(s.cash,run.setup.budget-s.startup-s.deposit+s.surplus);
  const first=summarize(settleMonth(fresh(),DEFAULT_DECISION));
  assert.equal(first.prepaidRent,9000);
  assert.equal(first.cash,DEFAULT_SETUP.budget-first.startup-first.deposit+first.surplus-first.prepaidRent);
});
test("相同情景与决策可复现，输入不被修改", () => {
  const run=fresh();const original=JSON.stringify(run);
  assert.deepEqual(year(run),year(fresh()));
  assert.equal(JSON.stringify(run),original);
});
test("服务能力约束订单，自己顶班有时间成本，更多人力有工资成本", () => {
  const solo=calculateMonth(fresh({ownerHours:0}),{...DEFAULT_DECISION,staff:0});
  const hired=calculateMonth(fresh({ownerHours:0}),{...DEFAULT_DECISION,staff:1});
  assert.equal(solo.served,0);assert.equal(solo.ownerHours,0);
  assert.ok(hired.served>0);assert.equal(hired.wages,5600);
  const owner=calculateMonth(fresh({ownerHours:48}),{...DEFAULT_DECISION,staff:0});
  assert.ok(owner.served>0);assert.ok(owner.ownerHours>200);assert.equal(owner.wages,0);
  assert.ok(hired.served<=hired.demand);
});
test("价格影响需求和每单收入，推广和延时各有成本", () => {
  const low=calculateMonth(fresh(),{...DEFAULT_DECISION,price:18});
  const high=calculateMonth(fresh(),{...DEFAULT_DECISION,price:32});
  assert.ok(low.demand>high.demand);assert.equal(high.revenue,high.served*32);
  const normal=calculateMonth(fresh());
  const promo=calculateMonth(fresh(),{...DEFAULT_DECISION,marketing:true,extendedHours:true});
  assert.ok(promo.demand>normal.demand);assert.equal(promo.marketing,1600);
  assert.equal(promo.ownerHours,normal.ownerHours+26);assert.equal(promo.overhead,normal.overhead+400);
});
test("预算与非有限输入被阻止，不接受不支持的模型参数", () => {
  for(const bad of [{budget:NaN},{rent:Infinity},{ownerHours:-1},{area:0},{dailyDemand:-1},{budget:60000},{rentCycle:2}]){
    assert.ok(validateSetup({...DEFAULT_SETUP,...bad} as Setup).length>0);
  }
  assert.throws(()=>calculateMonth(fresh(),{...DEFAULT_DECISION,staff:9} as Decision));
});
test("现金不足提前结束，年度之后不能重复结算", () => {
  const run=year(fresh({budget:100000,dailyDemand:10}),{...DEFAULT_DECISION,staff:2});
  assert.ok(run.months.length<12);assert.ok(summarize(run).cash<0);
  assert.throws(()=>settleMonth(run,DEFAULT_DECISION));
  assert.throws(()=>settleMonth(year(fresh()),DEFAULT_DECISION));
});
test("可恢复存档；损坏、版本不符和账本被改动时拒绝恢复", () => {
  const run=year(fresh());
  const save={version:1,phase:"review",run,baseline:null};
  assert.ok(parseSave(JSON.stringify(save)));
  assert.equal(parseSave("{broken"),null);
  assert.equal(parseSave(JSON.stringify({...save,version:2})),null);
  assert.equal(parseSave(JSON.stringify({...save,run:{...run,months:[{...run.months[0],cash:999999}]}})),null);
  assert.equal(parseSave(JSON.stringify({...save,run:{...run,research:{...run.research,suggestions:[{}]}}})),null);
});
test("不同方案组合都遵守现金守恒与订单上界", () => {
  for(const price of [18,25,32]) for(const staff of [0,1,2]) for(const rentCycle of [1,3] as const){
    const run=year(fresh({rentCycle}),{...DEFAULT_DECISION,price,staff});
    for(const month of run.months){
      assert.ok(month.served<=month.demand);assert.ok(month.served>=0);
      assert.equal(month.lost,month.demand-month.served);
      assert.equal(month.cashChange,month.operatingSurplus+month.rentExpense-month.rentPaid);
    }
    const s=summarize(run);
    assert.equal(s.cash,run.setup.budget-s.startup-s.deposit+s.surplus-s.prepaidRent);
  }
});
