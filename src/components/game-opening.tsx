"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Coffee } from "lucide-react";
import { openingDecision, openingSetup, PROMISE_OPTIONS, REASON_OPTIONS, TIME_OPTIONS } from "@/lib/game-opening";
import type { GameOpeningProps, GuestPromise, OpeningOption, OpeningReason, ShopIdentity, TimeCommitment } from "@/types/game";
import ShopScene from "./shop-scene";

export default function GameOpening({ onBack, onComplete }: GameOpeningProps) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [reason, setReason] = useState<OpeningReason | null>(null);
  const [time, setTime] = useState<TimeCommitment | null>(null);
  const [promise, setPromise] = useState<GuestPromise | null>(null);
  const cleanName = name.trim();
  const preview = useMemo<ShopIdentity>(() => ({
    name: cleanName || "未命名小店",
    reason: reason ?? "belonging",
    time: time ?? "side_job",
    promise: promise ?? "familiarity",
  }), [cleanName, reason, time, promise]);

  const canContinue = step === 0 ? cleanName.length >= 2 && cleanName.length <= 12
    : step === 1 ? reason !== null
      : step === 2 ? time !== null
        : promise !== null;

  function previous() {
    if (step === 0) onBack();
    else setStep(value => value - 1);
  }

  function next() {
    if (!canContinue) return;
    if (step < 3) {
      setStep(value => value + 1);
      return;
    }
    onComplete({ name: cleanName, reason: reason!, time: time!, promise: promise! });
  }

  return <main className="opening-screen">
    <header className="opening-header">
      <button className="opening-back" onClick={previous}><ArrowLeft size={18}/> {step === 0 ? "返回标题" : "上一步"}</button>
      <div className="opening-brand"><Coffee size={19}/> SiteScout</div>
      <span>{step + 1} / 4</span>
    </header>
    <div className="opening-progress" aria-label={`开店准备第 ${step + 1} 步`}><span style={{ width: `${(step + 1) * 25}%` }}/></div>
    <div className="opening-layout">
      <section className="opening-question">
        {step === 0 && <>
          <span className="opening-number">01 · 店门口的第一块招牌</span>
          <h1>这间店，叫什么名字？</h1>
          <p>它会出现在招牌和账本上。</p>
          <label className="shop-name-field">
            <span>店名</span>
            <input autoFocus value={name} maxLength={12} placeholder="比如：等风来" onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") next(); }}/>
            <small className={cleanName.length > 0 && cleanName.length < 2 ? "invalid" : ""}>{cleanName.length}/12 · 至少 2 个字</small>
          </label>
        </>}
        {step === 1 && <ChoiceStep title="你为什么想开这间店？" description="它会成为这一年的判断标准。" options={REASON_OPTIONS} value={reason} onChange={setReason}/>}
        {step === 2 && <ChoiceStep title="你愿意把多少时间交给它？" description="它会直接决定老板时间和用工。" options={TIME_OPTIONS} value={time} onChange={setTime}/>}
        {step === 3 && <ChoiceStep title="你希望客人记住什么？" description="它会决定开业时的价格与投入。" options={PROMISE_OPTIONS} value={promise} onChange={setPromise}/>}
        <button className="opening-next" disabled={!canContinue} onClick={next}>{step === 3 ? <><Coffee size={18}/> 推开店门</> : <>继续 <ArrowRight size={18}/></>}</button>
      </section>
      <section className="opening-preview">
        <div className="preview-caption"><span>招牌预览</span><strong>{preview.name}</strong></div>
        <ShopScene decision={openingDecision(preview)} setup={openingSetup(preview)} month={0} active={false} shopName={preview.name}/>
        <div className="opening-summary">
          <span className={reason ? "chosen" : ""}>{reason ? <Check size={14}/> : "1"} 开店动机</span>
          <span className={time ? "chosen" : ""}>{time ? <Check size={14}/> : "2"} 时间投入</span>
          <span className={promise ? "chosen" : ""}>{promise ? <Check size={14}/> : "3"} 待客方式</span>
        </div>
      </section>
    </div>
  </main>;
}

function ChoiceStep<T extends string>({ title, description, options, value, onChange }: {
  title: string;
  description: string;
  options: OpeningOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return <>
    <h1>{title}</h1>
    <p>{description}</p>
    <div className="opening-choices">{options.map(option => <button key={option.value} className={value === option.value ? "selected" : ""} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
      <span className="choice-symbol">{option.symbol}</span><span><strong>{option.title}</strong><small>{option.description}</small></span>{value === option.value && <Check className="choice-check" size={18}/>} 
    </button>)}</div>
  </>;
}
