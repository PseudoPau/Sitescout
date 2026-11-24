// 只压测只读本地页面；不调用收费地图或 AI 接口。
import { performance } from "node:perf_hooks";
const base = process.env.CHECK_URL || "http://127.0.0.1:3000";
const url = new URL(base);
if (!["127.0.0.1", "localhost"].includes(url.hostname)) throw new Error("只允许测量本地实例，避免向外部站点发起负载");
const concurrency = Math.min(20,Math.max(1,Number(process.env.CHECK_CONCURRENCY)||5));
const total = Math.min(200,Math.max(1,Number(process.env.CHECK_REQUESTS)||30));
const durations=[];let completed=0;let failed=0;
async function worker(){
  while(completed<total){
    completed+=1;const start=performance.now();
    try{const response=await fetch(url,{signal:AbortSignal.timeout(15000)});await response.arrayBuffer();if(!response.ok)failed+=1;}
    catch{failed+=1;}
    durations.push(performance.now()-start);
  }
}
const started=performance.now();
await Promise.all(Array.from({length:concurrency},worker));
durations.sort((a,b)=>a-b);
console.log(JSON.stringify({url:url.origin,requests:total,concurrency,failed,totalMs:Math.round(performance.now()-started),p50Ms:Math.round(durations[Math.floor(durations.length*.5)]),p95Ms:Math.round(durations[Math.min(durations.length-1,Math.floor(durations.length*.95))]),note:"本机只读页面测量，不代表云平台容量或商业数据配额。"},null,2));
if(failed)process.exitCode=1;
