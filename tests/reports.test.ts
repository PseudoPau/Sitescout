import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETUP, DEFAULT_DECISION, settleMonth, openingCash, calculateMonth, startupCost, depositCost, validateSetup } from "../src/lib/simulation.ts";
import { quarterlyReports, totalReport, periodReport, reportHtml } from "../src/lib/reports.ts";
import { DEFAULT_CONDITIONS, createManualResearch, demandFromTraffic, validateConditions } from "../src/lib/conditions.ts";
import { parseSave } from "../src/lib/storage.ts";
import type { Run } from "../src/types/simulation.ts";
function fresh():Run {
  return {id:"reports",seed:7217,setup:{...DEFAULT_SETUP},decision:{...DEFAULT_DECISION},research:createManualResearch("测试市青禾路88号"),conditions:{...DEFAULT_CONDITIONS,addressStatus:"confirmed"},months:[],startedAt:"2026-11-24T00:00:00Z"};
}
function advance(count:number):Run {
  let run=fresh();for(let i=0;i<count;i++)run=settleMonth(run,DEFAULT_DECISION);return run;
}
test("只生成已结算的完整季度，累计报告不会提前叫年报",()=>{
  assert.equal(totalReport(fresh()),null);
  assert.equal(quarterlyReports(advance(2)).length,0);
  assert.equal(quarterlyReports(advance(3)).length,1);
  const partial=totalReport(advance(5))!;
  assert.equal(partial.complete,false);assert.ok(!partial.title.includes("年度"));
  assert.throws(()=>periodReport(advance(3),1,4,"invalid","",true));
  const q2=quarterlyReports(advance(6))[1];
  assert.deepEqual(q2.months.map(m=>m.month),[4,5,6]);
});
test("季度现金衔接，四季相加等于年报，启动金和押金不重复计费",()=>{
  const run=advance(12),quarters=quarterlyReports(run),annual=totalReport(run)!;
  assert.equal(annual.complete,true);assert.equal(quarters.length,4);
  assert.equal(quarters[0].openingCash,openingCash(run.setup));
  quarters.forEach((q,i)=>{
    assert.equal(q.openingCash+q.cashChange,q.closingCash);
    if(i>0) assert.equal(q.openingCash,quarters[i-1].closingCash);
  });
  for(const field of ["revenue","materials","wages","operatingSurplus","cashChange","served","ownerHours"] as const){
    assert.equal(quarters.reduce((sum,q)=>sum+q[field],0),annual[field]);
  }
  assert.equal(annual.closingCash,run.setup.budget-startupCost(run.setup)-depositCost(run.setup)+annual.operatingSurplus);
});
test("用户报价进入计算，零需求也可以模拟，非法金额被拦截",()=>{
  const run=fresh();run.setup={...run.setup,startupInvestment:40000,depositMonths:1,unitMaterialCost:9.5,employeeWage:6500,monthlyOverhead:1800};
  const month=calculateMonth(run);
  assert.equal(startupCost(run.setup),40000);assert.equal(depositCost(run.setup),4500);
  assert.equal(month.materials,Math.round(month.served*9.5));assert.equal(month.wages,6500);assert.equal(month.overhead,1800);
  run.setup.dailyDemand=0;assert.equal(calculateMonth(run).served,0);
  assert.equal(validateSetup({...run.setup,unitMaterialCost:NaN}).length>0,true);
});
test("人流只经显式转化假设进入需求，已确认人流须有来源记录",()=>{
  assert.equal(demandFromTraffic(1200,2),24);assert.equal(demandFromTraffic(0,0),0);
  assert.throws(()=>demandFromTraffic(1000,21));
  const run=fresh(),conditions={...run.conditions!,demandMethod:"traffic" as const,trafficStatus:"confirmed" as const,dailyFootfall:1200};
  assert.ok(validateConditions(conditions,run.research).length>0);
  assert.deepEqual(validateConditions({...conditions,trafficNote:"工作日午间现场计数，外推全天"},run.research),[]);
  assert.ok(validateConditions({...conditions,dailyFootfall:null},run.research).length>0);
  assert.ok(validateConditions({...conditions,addressStatus:"assumed"},run.research).length>0);
});
test("手动地址无伪造坐标，存档保留依据并拒绝需求与依据矛盾",()=>{
  const run=fresh();run.conditions={...run.conditions!,demandMethod:"traffic",dailyFootfall:2000,trafficStatus:"assumed"};
  run.setup.dailyDemand=demandFromTraffic(2000,2);
  const settled=settleMonth(run,DEFAULT_DECISION);
  const save={version:1,phase:"playing",run:settled,baseline:null};
  assert.ok(parseSave(JSON.stringify(save)));assert.equal(run.research.point.lng,null);
  assert.equal(parseSave(JSON.stringify({...save,run:{...settled,conditions:{...run.conditions,dailyFootfall:1000}}})),null);
  assert.equal(parseSave(JSON.stringify({...save,run:{...settled,research:{...run.research,mode:"live"}}})),null);
});
test("可阅读报告保留数据来源，用户文本不能注入可执行 HTML",()=>{
  const run=advance(3);run.research.point.name='<script>alert("地址")</script>';
  run.conditions!.trafficNote='<img src=x onerror="alert(1)">';
  const html=reportHtml(run,quarterlyReports(run)[0]);
  assert.ok(html.includes("用户填写，未联网核验"));assert.ok(html.includes("暂用假设"));
  assert.ok(html.includes("&lt;script&gt;"));assert.ok(!html.includes("<script>"));assert.ok(!html.includes("<img"));
  assert.ok(html.includes("第 1 至 3 月"));
});
