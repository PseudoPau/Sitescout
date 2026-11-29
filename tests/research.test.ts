import test from "node:test";
import assert from "node:assert/strict";
import { researchLocation } from "../src/lib/amap-service.ts";

test("missing map key degrades instead of returning invented evidence", async () => {
  const previous = process.env.AMAP_WEB_SERVICE_KEY;
  delete process.env.AMAP_WEB_SERVICE_KEY;
  try {
    await assert.rejects(() => researchLocation({ address: "测试城市街道" }), /NOT_CONFIGURED/);
  } finally {
    if (previous) process.env.AMAP_WEB_SERVICE_KEY = previous;
  }
});

test("empty rural POI response remains an explicit evidence gap", async () => {
  const previous = process.env.AMAP_WEB_SERVICE_KEY;
  const originalFetch = globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY = "test-key";
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return Response.json(url.pathname.includes("geocode")
      ? { status: "1", geocodes: [{ formatted_address: "测试县测试村", location: "102.700000,25.040000" }] }
      : { status: "1", pois: [] });
  }) as typeof fetch;

  try {
    const result = await researchLocation({ address: "测试县测试村" });
    assert.equal(result.poiCount, 0);
    assert.ok(result.evidence.some((item) => item.kind === "gap" && item.detail.includes("不等于门前客流")));
    assert.ok(result.evidence.some((item) => item.detail.includes("空结果不代表")));
    assert.ok(!JSON.stringify(result).includes("test-key"));
  } finally {
    globalThis.fetch = originalFetch;
    if (previous) process.env.AMAP_WEB_SERVICE_KEY = previous;
    else delete process.env.AMAP_WEB_SERVICE_KEY;
  }
});

test("ambiguous address and provider timeout fail visibly", async () => {
  const previous = process.env.AMAP_WEB_SERVICE_KEY;
  const originalFetch = globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY = "test-key";
  try {
    globalThis.fetch = (async () => Response.json({ status: "1", geocodes: [] })) as typeof fetch;
    await assert.rejects(() => researchLocation({ address: "人民路" }), /NOT_FOUND/);

    globalThis.fetch = (async () => { throw new Error("request timeout"); }) as typeof fetch;
    await assert.rejects(() => researchLocation({ address: "测试城市测试路" }), /timeout/);
  } finally {
    globalThis.fetch = originalFetch;
    if (previous) process.env.AMAP_WEB_SERVICE_KEY = previous;
    else delete process.env.AMAP_WEB_SERVICE_KEY;
  }
});
