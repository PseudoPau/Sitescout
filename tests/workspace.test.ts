import test from "node:test";
import assert from "node:assert/strict";
import { calculateOperatingPlan } from "../skills/sitescout/scripts/engine.ts";
import {
  toggleCompareSite,
  applyLocationResearch,
  createSiteRecord,
  createDefaultPlan,
  deleteSiteRecord,
  EMPTY_WORKSPACE,
  moveSitePoint,
  shuffleSiteStrategy,
  removeFromCompare,
  selectActiveSite,
  undoSiteStrategy,
} from "../src/features/shop/lib/workspace.ts";
import type { WorkspaceState } from "../src/features/shop/types/sitescout.ts";
import type { LocationResearch } from "../src/types/location.ts";

const p = {
  ...createDefaultPlan("beverage", "regional_city"),
  rent: 6000,
  area: 20,
  ticket: 25,
  unitCost: 8,
  fee: 2,
  staff: 1,
  wage: 5000,
  ownerPay: 4000,
  overhead: 2000,
  property: 300,
  orders: 60,
  days: 30,
  equipment: 20000,
  fitout: 1000,
  inventory: 5000,
  transfer: 10000,
};
test("按完整账目核算，店主报酬与预付不重复", () => {
  const r = calculateOperatingPlan(p);
  assert.equal(r.contribution, 15);
  assert.equal(r.fixed, 17300);
  assert.equal(r.breakEvenOrders, 39);
  assert.equal(r.monthlyBalance, 9700);
  assert.equal(r.openingPayment, 73000);
  assert.equal(r.workingCash, 45900);
  assert.equal(r.startup, 118900);
  assert.equal(
    calculateOperatingPlan({ ...p, prepaidMonths: 3 }).startup,
    r.startup,
  );
  assert.equal(
    calculateOperatingPlan({ ...p, prepaidMonths: 5 }).startup,
    r.startup + 12000,
  );
});
test("租金和毛利单调；店主收入在所有指标同口径", () => {
  const r = calculateOperatingPlan(p),
    expensive = calculateOperatingPlan({ ...p, rent: 12000 }),
    better = calculateOperatingPlan({ ...p, unitCost: 4 });
  assert.ok(expensive.breakEvenOrders! > r.breakEvenOrders!);
  assert.ok(expensive.startup >= r.startup);
  assert.ok(better.breakEvenOrders! < r.breakEvenOrders!);
  assert.ok(better.monthlyBalance > r.monthlyBalance);
  assert.equal(
    calculateOperatingPlan({ ...p, ownerPay: 0 }).monthlyBalance,
    r.monthlyBalance + 4000,
  );
});
test("零雇员、零销量和每单亏损均能表达，无 Infinity", () => {
  const solo = calculateOperatingPlan({ ...p, staff: 0, orders: 0 });
  assert.equal(solo.staffCost, 0);
  assert.ok(solo.monthlyBalance < 0);
  const bad = calculateOperatingPlan({ ...p, unitCost: 30 });
  assert.equal(bad.breakEvenOrders, null);
  assert.ok(bad.warnings.length);
  assert.ok(!JSON.stringify(bad).includes("Infinity"));
  assert.equal(calculateOperatingPlan({ ...p, budget: 0 }).runway, 0);
  assert.equal(calculateOperatingPlan({ ...p, budget: null }).runway, null);
});
test("非法、缺失和小数人数输入被拒绝", () => {
  for (const update of [
    { ticket: 0 },
    { rent: NaN },
    { unitCost: -1 },
    { days: 32 },
    { staff: 0.5 },
    { orders: 0.5 },
    { budget: Infinity },
  ])
    assert.throws(() => calculateOperatingPlan({ ...p, ...update }));
  assert.deepEqual(
    calculateOperatingPlan(p),
    calculateOperatingPlan(structuredClone(p)),
  );
});
const a = createSiteRecord(
  "a",
  "1",
  "上海市测试路1号",
  { lng: 121.47, lat: 31.23, name: "一号" },
  "咖啡",
  "beverage",
);
const b = createSiteRecord(
  "b",
  "2",
  "上海市测试路2号",
  { lng: 121.48, lat: 31.24, name: "二号" },
  "咖啡",
  "beverage",
);
const c = createSiteRecord("c", "3", "上海市测试路3号", null, "咖啡", "beverage");
const initial: WorkspaceState = {
  ...EMPTY_WORKSPACE,
  sites: [a, b, c],
  activeId: "a",
};
test("点击第三个标点查看，保留原比较；×不删除资料", () => {
  const pair = toggleCompareSite(toggleCompareSite(initial, "a"), "b");
  assert.equal(pair.comparing, true);
  const third = selectActiveSite(pair, "c");
  assert.equal(third.activeId, "c");
  assert.deepEqual(third.compareIds, ["a", "b"]);
  assert.equal(third.comparing, false);
  const removed = removeFromCompare(pair, "b");
  assert.equal(removed.sites.length, 3);
  assert.deepEqual(removed.compareIds, ["a"]);
  assert.equal(removed.activeId, "a");
  assert.equal(removed.comparing, false);
});
test("第三铺必须明确替换；删除自动维护当前与比较成员", () => {
  const pair = toggleCompareSite(toggleCompareSite(initial, "a"), "b");
  assert.deepEqual(toggleCompareSite(pair, "c").compareIds, ["a", "b"]);
  assert.deepEqual(toggleCompareSite(pair, "c", "a").compareIds, ["c", "b"]);
  const removed = deleteSiteRecord(pair, "a");
  assert.equal(removed.sites.length, 2);
  assert.equal(removed.activeId, "b");
  assert.deepEqual(removed.compareIds, ["b"]);
});
const research: LocationResearch = {
  point: { lng: 110, lat: 30, name: "测试村" },
  queriedAt: "2026-12-01",
  radius: 500,
  market: "rural",
  admin: "测试村",
  places: [],
  peers: [],
  contacts: [],
  warnings: [],
};
test("研究推断地区但不覆盖手填值，过期研究不能覆盖移动后的铺位", () => {
  const edited = {
    ...a,
    plan: { ...a.plan, rent: 12345 },
    edited: { rent: true as const },
  };
  const updated = applyLocationResearch(edited, research, 0);
  assert.equal(updated.market, "rural");
  assert.equal(updated.plan.rent, 12345);
  assert.equal(updated.plan.wage, 3400);
  const moved = moveSitePoint(edited, research.point);
  assert.equal(moved.plan.rent, 12345);
  assert.equal(moved.research, null);
  assert.deepEqual(applyLocationResearch(moved, research, 0), moved);
});
test("换策略不改租金位置与销量；撤回不覆盖后来填的租金", () => {
  const changed = { ...a, ...shuffleSiteStrategy(a, 0) };
  assert.equal(changed.plan.rent, a.plan.rent);
  assert.equal(changed.plan.orders, a.plan.orders);
  assert.equal(changed.point, a.point);
  const afterEdit = { ...changed, plan: { ...changed.plan, rent: 12345 } };
  const undone = undoSiteStrategy(afterEdit);
  assert.equal(undone.plan.staff, a.plan.staff);
  assert.equal(undone.plan.rent, 12345);
});
