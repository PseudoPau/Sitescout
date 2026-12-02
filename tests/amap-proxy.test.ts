import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAmapProxyTarget,
  isSameOriginMapRequest,
} from "../src/lib/amap-proxy.ts";

test("高德代理只把安全密钥加入固定供应商地址", () => {
  const target = buildAmapProxyTarget(
    "https://example.test/_AMapService/v3/config/district?keywords=%E4%B8%8A%E6%B5%B7&jscode=forged",
    ["v3", "config", "district"],
    "server-secret",
  );
  assert.equal(target.origin, "https://restapi.amap.com");
  assert.equal(target.pathname, "/v3/config/district");
  assert.equal(target.searchParams.get("keywords"), "上海");
  assert.equal(target.searchParams.getAll("jscode").length, 1);
  assert.equal(target.searchParams.get("jscode"), "server-secret");
});

test("自定义地图样式使用 webapi 域名，并拒绝路径穿越", () => {
  const target = buildAmapProxyTarget(
    "https://example.test/_AMapService/v4/map/styles?styleid=sample",
    ["v4", "map", "styles"],
    "server-secret",
  );
  assert.equal(target.origin, "https://webapi.amap.com");
  assert.throws(
    () =>
      buildAmapProxyTarget(
        "https://example.test/_AMapService/../private",
        ["..", "private"],
        "secret",
      ),
    /INVALID_PROXY_PATH/,
  );
});

test("地图代理只接受同源浏览器请求", () => {
  assert.equal(
    isSameOriginMapRequest(
      new Request("https://example.test/_AMapService/v3/config", {
        headers: { "Sec-Fetch-Site": "same-origin" },
      }),
    ),
    true,
  );
  assert.equal(
    isSameOriginMapRequest(
      new Request("https://example.test/_AMapService/v3/config", {
        headers: { Referer: "https://example.test/tool" },
      }),
    ),
    true,
  );
  assert.equal(
    isSameOriginMapRequest(
      new Request("https://example.test/_AMapService/v3/config", {
        headers: { Origin: "https://attacker.test" },
      }),
    ),
    false,
  );
  assert.equal(
    isSameOriginMapRequest(
      new Request("https://example.test/_AMapService/v3/config"),
    ),
    false,
  );
});
