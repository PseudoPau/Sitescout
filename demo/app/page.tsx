"use client";
import {useState} from "react";
export default function Page(){
 const [trying,setTrying]=useState(false);
 const source=`${process.env.NEXT_PUBLIC_DEMO_BASE || ""}/sitescout-source.zip`;
 const live=process.env.NEXT_PUBLIC_APP_URL || "";
 if(trying&&live)return <main className="h-dvh flex flex-col overflow-hidden">
   <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2 bg-[#315d46] text-white text-sm"><button className="underline" onClick={()=>setTrying(false)}>项目说明</button><a href={live} target="_blank" rel="noopener noreferrer" className="underline">独立打开地图</a></div>
   <iframe title="SiteScout 真实地图工作台" src={live} className="flex-1 min-h-0 w-full border-0" allow="clipboard-write" />
 </main>;
 return <main className="min-h-dvh bg-[#f5f7f4] text-[#243e30] px-6 py-16 sm:py-24"><div className="max-w-2xl mx-auto">
  <p className="font-semibold mb-8">SiteScout · 小店，先算算</p><h1 className="text-4xl sm:text-5xl leading-tight font-semibold">想开店，<br/>先把这笔账算明白。</h1>
  <p className="text-lg mt-6 leading-relaxed text-[#617064]">在地图上选一个铺位，改几项费用，看看每天要卖多少、开业要准备多少钱。也可以把两家铺位放在一起算。</p>
  <div className="flex flex-wrap gap-3 my-8"><button className="bg-[#315d46] text-white rounded-xl px-6 py-3 font-semibold disabled:opacity-50" disabled={!live} onClick={()=>setTrying(true)}>{live?"试算一家店":"真实地图体验待部署"}</button><a className="border border-[#bfcabd] rounded-xl px-6 py-3" href={source} download>下载源码</a><a className="px-3 py-3 underline" href="https://github.com/PseudoPau/Sitescout/tree/codex/pages-vercel-release">GitHub</a></div>
  <p className="text-sm text-[#617064]">体验使用真实高德地图，地图查询由 Vercel 后端提供。成本、销量是可修改的参考假设，不是实际客流或盈利预测。刷新会清空本页资料。</p>
  <section className="mt-12 border-t border-[#dce3d9] pt-8"><h2 className="text-xl font-semibold">下载后，在自己的电脑上改</h2><p className="mt-3 leading-relaxed">安装 Node.js 22.13 或更新版本，解压源码，在项目文件夹中运行：</p><pre className="mt-4 p-5 rounded-xl bg-white overflow-x-auto text-sm">{`npm ci\nnpm run dev -- --port 3010`}</pre><p className="mt-3 text-sm leading-relaxed">打开 localhost:3010。连接真实地图：复制 .env.example 为 .env.local，填写自己的三个高德配置。下载包不附带密钥。界面在 src/features/shop，算账内核在 skills/sitescout/scripts，具体说明见 README。</p></section>
 </div></main>;
}
