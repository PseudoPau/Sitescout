import test from "node:test";
import assert from "node:assert/strict";
import {
  BUSINESS_MODELS,
  MARKET_MODELS,
  type BusinessFamily,
  type MarketProfile,
} from "../skills/sitescout/scripts/models.ts";
import {
  EvaluationError,
  evaluateSite,
  type EvaluationInput,
} from "../skills/sitescout/scripts/engine.ts";

const families = Object.keys(BUSINESS_MODELS) as BusinessFamily[];
const markets = Object.keys(MARKET_MODELS) as MarketProfile[];

for (const businessFamily of families) {
  for (const marketProfile of markets) {
    test(`${businessFamily} × ${marketProfile} produces usable ranges`, () => {
      const result = evaluateSite({
        location: `${MARKET_MODELS[marketProfile].label}测试地址`,
        businessType: BUSINESS_MODELS[businessFamily].label,
        businessFamily,
        marketProfile,
      });

      assert.equal(result.verdict, "verify");
      assert.ok(result.breakEvenDailyUnits.min > 0);
      assert.ok(
        result.breakEvenDailyUnits.max >= result.breakEvenDailyUnits.min,
      );
      assert.ok(result.maxMonthlyRent.max >= result.maxMonthlyRent.min);
      assert.ok(result.minimumStartupCash.min > 0);
      assert.match(result.nextAction, /月租/);
    });
  }
}

const base: EvaluationInput = {
  location: "杭州市西湖区文三路",
  businessType: "咖啡",
  businessFamily: "beverage",
  marketProfile: "regional_city",
  monthlyRent: 12000,
  areaSqm: 40,
  totalBudget: 500000,
  ticketPrice: 28,
  grossMargin: 0.65,
  staffCount: 2,
  expectedDailyUnits: 100,
};

test("same input is deterministic", () => {
  assert.deepEqual(evaluateSite(base), evaluateSite(structuredClone(base)));
});

test("higher rent raises break-even units", () => {
  const low = evaluateSite({ ...base, monthlyRent: 8000 });
  const high = evaluateSite({ ...base, monthlyRent: 26000 });
  assert.ok(high.breakEvenDailyUnits.min > low.breakEvenDailyUnits.min);
  assert.ok(high.breakEvenDailyUnits.max > low.breakEvenDailyUnits.max);
});

test("higher margin lowers break-even units", () => {
  const low = evaluateSite({ ...base, grossMargin: 0.45 });
  const high = evaluateSite({ ...base, grossMargin: 0.75 });
  assert.ok(high.breakEvenDailyUnits.max < low.breakEvenDailyUnits.max);
});

test("more area and rent cannot lower startup cash", () => {
  const low = evaluateSite({ ...base, areaSqm: 30, monthlyRent: 8000 });
  const high = evaluateSite({ ...base, areaSqm: 70, monthlyRent: 22000 });
  assert.ok(high.minimumStartupCash.min >= low.minimumStartupCash.min);
  assert.ok(high.minimumStartupCash.max >= low.minimumStartupCash.max);
});

test("missing real rent never gives a strong verdict", () => {
  const result = evaluateSite({ ...base, monthlyRent: undefined });
  assert.equal(result.verdict, "verify");
  assert.match(result.nextAction, /月租/);
});

test("confirmed facts can pass conservative conditions", () => {
  const result = evaluateSite({
    ...base,
    monthlyRent: 5000,
    totalBudget: 1000000,
    expectedDailyUnits: 180,
  });
  assert.equal(result.verdict, "continue");
});

test("confirmed rent beyond the survival ceiling stops", () => {
  const result = evaluateSite({
    ...base,
    monthlyRent: 100000,
    expectedDailyUnits: 70,
  });
  assert.equal(result.verdict, "stop");
});

test("invalid numbers are rejected", () => {
  assert.throws(
    () => evaluateSite({ ...base, grossMargin: 1.2 }),
    (error: unknown) =>
      error instanceof EvaluationError && error.code === "invalid_input",
  );
});

test("unknown business asks for a model family", () => {
  assert.throws(
    () => evaluateSite({ location: "测试地址", businessType: "神秘生意" }),
    (error: unknown) =>
      error instanceof EvaluationError && error.code === "unknown_business",
  );
});

test("rural address falls back without POI data", () => {
  const result = evaluateSite({
    location: "云南省某县某村",
    businessType: "便利店",
  });
  assert.equal(result.marketProfile, "rural");
  assert.equal(result.locationConfidence, "low");
  assert.equal(result.verdict, "verify");
});
