import test from "node:test";
import assert from "node:assert/strict";
import { parseQuoteText } from "../src/lib/quote.ts";
import {
  applyLocationResearch,
  createSiteRecord,
  moveSitePoint,
} from "../src/features/shop/lib/workspace.ts";

test("实际报价按原文提取：万元、千分位与中文押付", () => {
  const result = parseQuoteText(
    "临街铺52㎡，月租11,800元，押二付三，转让费3.8万，物业500/月",
  );
  assert.equal(result.rent, 11800);
  assert.equal(result.area, 52);
  assert.equal(result.transfer, 38000);
  assert.equal(result.depositMonths, 2);
  assert.equal(result.prepaidMonths, 3);
  assert.equal(result.property, 500);
  assert.equal(parseQuoteText("月租1.2万，无转让费").transfer, 0);
});

test("不把年租、负数、零面积或空白补成有效月租", () => {
  assert.equal(parseQuoteText("租金10万元/年，物业费600元/年").rent, null);
  assert.equal(parseQuoteText("物业费600元/年").property, null);
  assert.equal(parseQuoteText("月租-500元").rent, null);
  assert.equal(parseQuoteText("面积0㎡").area, null);
  assert.equal(parseQuoteText("").rent, null);
  assert.equal(parseQuoteText("押999付999").depositMonths, null);
});

test("新版研究补地区成本，但不覆盖报价与手填，也不覆盖移动后的铺", () => {
  const site = createSiteRecord(
    "one",
    "1",
    "真实地址",
    null,
    "咖啡店",
    "beverage",
  );
  site.plan.rent = 9600;
  site.sources.rent = "quote";
  site.plan.area = 42;
  site.edited.area = true;
  const research = {
    point: { name: "测试坐标", lng: 121.4, lat: 31.2 },
    queriedAt: "2026-12-02T00:00:00Z",
    radius: 500,
    admin: "测试地区",
    places: [],
    peers: [],
    contacts: [],
    warnings: [],
    market: "major_city" as const,
  };
  const updated = applyLocationResearch(site, research, 0);
  assert.equal(updated.plan.rent, 9600);
  assert.equal(updated.plan.area, 42);
  assert.equal(updated.market, "major_city");
  assert.ok(updated.plan.wage > site.plan.wage);
  assert.equal(updated.address, "真实地址");
  const moved = moveSitePoint(updated, { lng: 120, lat: 30, name: "新位置" });
  assert.equal(applyLocationResearch(moved, research, 0), moved);
});
