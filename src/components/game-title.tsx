"use client";

import { Coffee, Play, RotateCcw, Sparkles } from "lucide-react";
import { openingDecision, openingSetup } from "@/lib/game-opening";
import type { GameTitleProps, ShopIdentity } from "@/types/game";
import ShopScene from "./shop-scene";

const previewIdentity: ShopIdentity = {
  name: "等风来",
  reason: "belonging",
  time: "side_job",
  promise: "familiarity",
};

export default function GameTitle({ saved, onNewGame, onContinue }: GameTitleProps) {
  return <main className="title-screen">
    <section className="title-copy">
      <div className="game-logo"><span><Coffee size={25}/></span>SiteScout</div>
      <div className="title-kicker"><Sparkles size={15}/> 一间小店的人生试衣间</div>
      <h1>开一家<br/><em>不会亏真钱</em>的小店。</h1>
      <p>给店取个名字，选一种你向往的生活。然后亲手经营十二个月，看看理想、时间和现金会把故事带到哪里。</p>
      <div className="title-actions">
        <button className="game-primary" onClick={onNewGame}><Play size={18}/> 开一家新店</button>
        {saved && <button className="game-secondary" onClick={onContinue}><RotateCcw size={17}/> 继续「{saved.identity.name}」<small>第 {saved.run.months.length + 1} 月</small></button>}
      </div>
      <div className="title-meta"><span>约 25 分钟</span><i/> <span>社区咖啡店</span><i/> <span>每次选择都有代价</span></div>
    </section>
    <section className="title-world" aria-label="等风来咖啡店预览">
      <div className="sun-disc"/>
      <div className="world-note note-a">“陈姐还是老样子。”</div>
      <div className="world-note note-b">今天也要把账算明白</div>
      <ShopScene decision={openingDecision(previewIdentity)} setup={openingSetup(previewIdentity)} month={4} active shopName={previewIdentity.name}/>
      <div className="title-ticket"><span>你的第一年</span><strong>12</strong><small>个月，会留下怎样的店？</small></div>
    </section>
  </main>;
}
