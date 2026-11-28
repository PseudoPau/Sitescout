import { test } from "node:test";
import assert from "node:assert/strict";
import { createOpeningRun, openingDecision, openingSetup, validateShopIdentity } from "../src/lib/game-opening.ts";
import { parseGameSave } from "../src/lib/game-storage.ts";
import { settleMonth, validateDecision, validateSetup } from "../src/lib/simulation.ts";
import type { GuestPromise, OpeningReason, ShopIdentity, TimeCommitment } from "../src/types/game.ts";

const reasons: OpeningReason[] = ["belonging", "business", "escape"];
const times: TimeCommitment[] = ["hands_on", "side_job", "delegate"];
const promises: GuestPromise[] = ["speed", "familiarity", "craft"];

function identity(patch: Partial<ShopIdentity> = {}): ShopIdentity {
  return { name: "等风来", reason: "belonging", time: "side_job", promise: "familiarity", ...patch };
}

test("开店身份只接受完整且长度合适的选择", () => {
  assert.equal(validateShopIdentity(identity()), true);
  assert.equal(validateShopIdentity(identity({ name: "店" })), false);
  assert.equal(validateShopIdentity(identity({ name: " 超长并且前后有空格 " })), false);
  assert.equal(validateShopIdentity({ ...identity(), reason: "unknown" }), false);
  assert.equal(validateShopIdentity(null), false);
});

test("27 种序章组合都能生成合法且可结算的经营开局", () => {
  for (const reason of reasons) for (const time of times) for (const promise of promises) {
    const choice = identity({ reason, time, promise });
    const setup = openingSetup(choice);
    const decision = openingDecision(choice);
    assert.deepEqual(validateSetup(setup), []);
    assert.equal(validateDecision(decision), true);
    const run = createOpeningRun(choice, `${reason}-${time}-${promise}`, "2026-11-27T00:00:00.000Z");
    assert.equal(run.months.length, 0);
    assert.equal(settleMonth(run, decision).months.length, 1);
  }
});

test("序章选择会落到明确的时间、人手、定价和装修策略", () => {
  assert.deepEqual(openingDecision(identity({ time: "hands_on", promise: "speed" })), { price: 18, staff: 0, marketing: false, extendedHours: false });
  assert.equal(openingSetup(identity({ time: "delegate" })).ownerHours, 6);
  assert.equal(openingDecision(identity({ time: "delegate" })).staff, 2);
  assert.equal(openingSetup(identity({ promise: "craft" })).fitout, "standard");
});

test("新版存档可以恢复，身份或账本被篡改时拒绝", () => {
  const profile = identity();
  const fresh = createOpeningRun(profile, "save-test", "2026-11-27T00:00:00.000Z");
  const run = settleMonth(fresh, fresh.decision);
  const save = { version: 2, phase: "playing", identity: profile, run, baseline: null, monthStage: "result" };
  assert.equal(parseGameSave(JSON.stringify(save))?.monthStage, "result");
  assert.equal(parseGameSave(JSON.stringify({ ...save, monthStage: undefined }))?.monthStage, "plan");
  assert.equal(parseGameSave(JSON.stringify({ ...save, monthStage: "unknown" })), null);
  assert.equal(parseGameSave(JSON.stringify({ ...save, run: fresh })), null);
  assert.equal(parseGameSave(JSON.stringify({ ...save, identity: { ...profile, name: "A" } })), null);
  assert.equal(parseGameSave(JSON.stringify({ ...save, run: { ...run, months: [{ ...run.months[0], cash: 999999 }] } })), null);
  assert.equal(parseGameSave(JSON.stringify({ ...save, version: 3 })), null);
});
