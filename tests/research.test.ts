import test from "node:test";
import assert from "node:assert/strict";
import { researchLocation, ResearchError } from "../src/lib/amap-service.ts";
import { readJson, sameOrigin } from "../src/lib/api.ts";

test("缺失地图密钥不会返回编造的周边", async () => {
  const key = process.env.AMAP_WEB_SERVICE_KEY;
  delete process.env.AMAP_WEB_SERVICE_KEY;
  try {
    await assert.rejects(
      () =>
        researchLocation({
          address: "测试村",
          business: "便利店",
          family: "retail",
        }),
      /NOT_CONFIGURED/,
    );
  } finally {
    if (key) process.env.AMAP_WEB_SERVICE_KEY = key;
  }
});
test("地址歧义、农村空样本和部分接口超时显式区分", async () => {
  const key = process.env.AMAP_WEB_SERVICE_KEY,
    fetch = globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY = "test-only";
  try {
    globalThis.fetch = (async () =>
      Response.json({
        status: "1",
        geocodes: [
          { formatted_address: "测试县", location: "110,30", level: "区县" },
        ],
      })) as typeof globalThis.fetch;
    await assert.rejects(
      () =>
        researchLocation({
          address: "测试县",
          business: "便利店",
          family: "retail",
        }),
      (e: unknown) => e instanceof ResearchError && e.code === "AMBIGUOUS",
    );
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.pathname.includes("geocode"))
        return Response.json({
          status: "1",
          geocodes: [
            {
              formatted_address: "测试县测试村1号",
              location: "110,30",
              level: "门牌号",
            },
          ],
        });
      return Response.json({ status: "1", pois: [] });
    }) as typeof globalThis.fetch;
    const empty = await researchLocation({
      address: "测试县测试村1号",
      business: "便利店",
      family: "retail",
    });
    assert.equal(empty.market, "rural");
    assert.deepEqual(empty.places, []);
    assert.deepEqual(empty.peers, []);
    assert.ok(!JSON.stringify(empty).includes("test-only"));
    const successful = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = new URL(input instanceof Request ? input.url : input);
      if (url.searchParams.get("keywords") === "房产中介")
        throw new Error("timeout");
      return successful(input);
    }) as typeof globalThis.fetch;
    const partial = await researchLocation({
      address: "测试县测试村1号",
      business: "便利店",
      family: "retail",
    });
    assert.ok(partial.warnings.some((w) => w.includes("咨询")));
    assert.equal(partial.point.lng, 110);
  } finally {
    globalThis.fetch = fetch;
    if (key) process.env.AMAP_WEB_SERVICE_KEY = key;
    else delete process.env.AMAP_WEB_SERVICE_KEY;
  }
});
test("接口限制正文大小，拒绝跨站但接受本机代理域名", async () => {
  const request = (body: string) =>
    new Request("http://localhost:3010/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
  await assert.rejects(
    () => readJson(request("x".repeat(200)), 20),
    /TOO_LARGE/,
  );
  await assert.rejects(() => readJson(request("{broken")), SyntaxError);
  assert.equal(
    sameOrigin(
      new Request("http://localhost:3010/api/evaluate", {
        headers: {
          Origin: "http://127.0.0.1:3010",
          "Sec-Fetch-Site": "same-origin",
        },
      }),
    ),
    true,
  );
  assert.equal(
    sameOrigin(
      new Request("https://shop.test/api/evaluate", {
        headers: { Origin: "https://evil.test" },
      }),
    ),
    false,
  );
  assert.equal(
    sameOrigin(
      new Request("https://shop.test/api/evaluate", {
        headers: {
          Origin: "https://shop.test",
          "Sec-Fetch-Site": "cross-site",
        },
      }),
    ),
    false,
  );
});

test("周边结果按坐标复核半径，供应商返回远处同名店也不混入", async () => {
  const key = process.env.AMAP_WEB_SERVICE_KEY,
    original = globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY = "test-only";
  globalThis.fetch = (async () =>
    Response.json({
      status: "1",
      pois: [
        { id: "near", name: "附近店", location: "110.0005,30.0002" },
        { id: "far", name: "异地同名店", location: "116.4,39.9" },
      ],
    })) as typeof fetch;
  try {
    const result = await researchLocation({
      lng: 110,
      lat: 30,
      business: "咖啡店",
      family: "beverage",
    });
    assert.deepEqual(
      result.places.map((place) => place.id),
      ["near"],
    );
    assert.deepEqual(
      result.peers.map((place) => place.id),
      ["near"],
    );
    assert.deepEqual(
      result.contacts.map((place) => place.id),
      ["near"],
    );
  } finally {
    globalThis.fetch = original;
    if (key) process.env.AMAP_WEB_SERVICE_KEY = key;
    else delete process.env.AMAP_WEB_SERVICE_KEY;
  }
});
