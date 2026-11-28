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
      <p>给店取名，经营十二个月，看看现金和生活会变成什么样。</p>
      <div className="title-actions">
        <button className="game-primary" onClick={onNewGame}><Play size={18}/> 开一家新店</button>
        {saved && <button className="game-secondary" onClick={onContinue}><RotateCcw size={17}/> 继续「{saved.identity.name}」<small>{saved.phase === "review" || saved.run.months.length >= 12 ? "查看结局" : saved.monthStage === "result" ? `查看第 ${saved.run.months.length} 月结果` : `第 ${saved.run.months.length + 1} 月`}</small></button>}
      </div>
      <div className="title-meta"><span>12 个月</span><i/> <span>社区咖啡店</span><i/> <span>约 25 分钟</span></div>
    </section>
    <section className="title-world" aria-label="等风来咖啡店预览">
      <ShopScene decision={openingDecision(previewIdentity)} setup={openingSetup(previewIdentity)} month={4} active={false} shopName={previewIdentity.name}/>
    </section>
  </main>;
}
