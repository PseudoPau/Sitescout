import assert from "node:assert/strict";

const base = process.env.SITESCOUT_TEST_URL ?? "http://127.0.0.1:3010";
const send = (path, body, headers = {}) =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const { calculateOperatingPlan } = await import(
  "../skills/sitescout/scripts/engine.ts"
);
const { createDefaultPlan } = await import("../src/features/shop/lib/workspace.ts");
const plan = createDefaultPlan("beverage", "regional_city");
const response = await send("/api/evaluate", plan);
assert.equal(response.status, 200);
assert.deepEqual((await response.json()).result, calculateOperatingPlan(plan));
assert.equal((await send("/api/evaluate", { ...plan, rent: -1 })).status, 400);
assert.equal(
  (await send("/api/evaluate", plan, { Origin: "https://unrelated.test" }))
    .status,
  403,
);
assert.equal(
  (
    await send("/api/research", {
      address: "测试",
      family: "unknown",
      business: "测试",
    })
  ).status,
  400,
);
const oversized = await fetch(`${base}/api/evaluate`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: " ".repeat(9000),
});
assert.equal(oversized.status, 413);
const config = await (await fetch(`${base}/api/config`)).json();
const quote = await send("/api/quote", {
  text: "42平，月租9500元，押二付一，物业费350元，无转让费",
});
assert.equal(quote.status, 200);
assert.equal((await quote.json()).result.rent, 9500);
assert.equal((await send("/api/quote", { text: 123 })).status, 400);
assert.equal(
  (
    await send(
      "/api/quote",
      { text: "月租9500元" },
      { Origin: "https://unrelated.test" },
    )
  ).status,
  403,
);
assert.equal(typeof config.mapEnabled, "boolean");
assert.ok(
  !Object.keys(config).some((k) => /security|serviceKey|secret/i.test(k)),
);
if (process.env.SITESCOUT_TEST_DEGRADED === "1") {
  assert.equal(config.mapEnabled, false);
  assert.equal(config.researchEnabled, false);
  assert.equal(
    (
      await send("/api/research", {
        address: "上海市黄浦区南京东路353号",
        family: "beverage",
        business: "咖啡店",
      })
    ).status,
    503,
  );
}
console.log(
  "API smoke: shared calculation, validation, origin, size, config and optional degradation passed.",
);
