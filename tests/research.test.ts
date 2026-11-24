import { test } from "node:test";
import assert from "node:assert/strict";
import { researchLocation } from "../src/lib/amap-service.ts";

test("无密钥时拒绝真实研究，不返回虚构结果", async () => {
  const previous=process.env.AMAP_WEB_SERVICE_KEY;
  delete process.env.AMAP_WEB_SERVICE_KEY;
  try { await assert.rejects(()=>researchLocation({address:"测试城市街道"}),/NOT_CONFIGURED/); }
  finally { if(previous) process.env.AMAP_WEB_SERVICE_KEY=previous; }
});
test("研究保留来源与缺口，POI 数量不转成销量", async () => {
  const previous=process.env.AMAP_WEB_SERVICE_KEY;const originalFetch=globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY="test-key";
  const calls:URL[]=[];
  globalThis.fetch=(async(input: string | URL | Request)=>{
    const url=new URL(input instanceof Request?input.url:input);calls.push(url);
    return Response.json(url.pathname.includes("geocode")
      ?{status:"1",geocodes:[{formatted_address:"测试城市测试街道",location:"121.470000,31.230000"}]}
      :{status:"1",pois:[{id:"sample",name:"测试咖啡店"}]});
  }) as typeof fetch;
  try{
    const result=await researchLocation({address:"测试街道"});
    assert.equal(result.mode,"live");assert.equal(result.point.lng,121.47);
    assert.equal(result.poiCount,1);assert.equal(calls.length,2);
    assert.ok(result.evidence.some(e=>e.kind==="gap" && e.detail.includes("门前客流")));
    assert.ok(!("dailyDemand" in result));assert.ok(!JSON.stringify(result).includes("test-key"));
    assert.equal(calls[1].searchParams.get("page_size"),"25");
  }finally{globalThis.fetch=originalFetch;if(previous)process.env.AMAP_WEB_SERVICE_KEY=previous;else delete process.env.AMAP_WEB_SERVICE_KEY;}
});
test("供应商错误和空地址不冒充研究成功", async () => {
  const previous=process.env.AMAP_WEB_SERVICE_KEY;const originalFetch=globalThis.fetch;
  process.env.AMAP_WEB_SERVICE_KEY="test-key";
  try{
    globalThis.fetch=(async()=>Response.json({status:"0",info:"INVALID_USER_KEY"})) as typeof fetch;
    await assert.rejects(()=>researchLocation({address:"测试街道"}),/PROVIDER_ERROR/);
    globalThis.fetch=(async()=>Response.json({status:"1",geocodes:[]})) as typeof fetch;
    await assert.rejects(()=>researchLocation({address:"不存在地址"}),/NOT_FOUND/);
    await assert.rejects(()=>researchLocation({lng:999,lat:31}),/INVALID_LOCATION/);
  }finally{globalThis.fetch=originalFetch;if(previous)process.env.AMAP_WEB_SERVICE_KEY=previous;else delete process.env.AMAP_WEB_SERVICE_KEY;}
});
