"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Coffee } from "lucide-react";
import { openingDecision, openingSetup } from "@/lib/game-opening";
import type { GameOpeningProps, ShopIdentity } from "@/types/game";
import ShopScene from "./shop-scene";

export default function GameOpening({ onBack, onComplete }: GameOpeningProps) {
  const [name, setName] = useState("");
  const cleanName = name.trim();
  const identity = useMemo<ShopIdentity>(() => ({
    name: cleanName || "未命名小店",
    reason: "belonging",
    time: "side_job",
    promise: "familiarity",
  }), [cleanName]);
  const canOpen = cleanName.length >= 2 && cleanName.length <= 12;

  function openShop() {
    if (!canOpen) return;
    onComplete({ ...identity, name: cleanName });
  }

  return <main className="opening-screen">
    <header className="opening-header">
      <button className="opening-back" onClick={onBack}><ArrowLeft size={18}/> 返回标题</button>
      <div className="opening-brand"><Coffee size={19}/> SiteScout</div>
      <span>开店前</span>
    </header>
    <div className="opening-layout">
      <section className="opening-question">
        <span className="opening-number">先把名字挂上去</span>
        <h1>这间店，<br/>叫什么？</h1>
        <label className="shop-name-field">
          <span>店名</span>
          <input autoFocus value={name} maxLength={12} placeholder="比如：等风来" onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") openShop(); }}/>
          <small className={cleanName.length > 0 && cleanName.length < 2 ? "invalid" : ""}>{cleanName.length}/12 · 至少 2 个字</small>
        </label>
        <button className="opening-next" disabled={!canOpen} onClick={openShop}><Coffee size={18}/> 挂好招牌，直接开门</button>
      </section>
      <section className="opening-preview">
        <div className="preview-caption"><span>招牌预览</span><strong>{identity.name}</strong></div>
        <ShopScene decision={openingDecision(identity)} setup={openingSetup(identity)} month={0} active={false} shopName={identity.name}/>
      </section>
    </div>
  </main>;
}
