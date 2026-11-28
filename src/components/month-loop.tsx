"use client";

import { Check, Clock3, Coffee, Store, Users, Wallet } from "lucide-react";
import { eventFor, isFinished, money, summarize } from "@/lib/simulation";
import type { Decision } from "@/types/simulation";
import type { MonthLoopProps } from "@/types/game";
import ShopScene from "./shop-scene";

const priceOptions = [
  { value: 18, label: "亲切价" },
  { value: 25, label: "平衡" },
  { value: 32, label: "精品价" },
];

const staffOptions = [
  { value: 0, label: "自己守" },
  { value: 1, label: "请 1 人" },
  { value: 2, label: "请 2 人" },
];

export default function MonthLoop({ identity, run, decision, stage, onDecision, onSettle, onContinue }: MonthLoopProps) {
  const summary = summarize(run);
  const latest = run.months.at(-1);
  const nextMonth = run.months.length + 1;
  const event = eventFor(Math.min(12, nextMonth), run.setup.profile);

  function change<K extends keyof Decision>(key: K, value: Decision[K]) {
    onDecision({ ...decision, [key]: value });
  }

  return <main className="month-loop">
    <header className="month-header">
      <div>
        <span><Coffee size={15}/> {identity.name} · {stage === "plan" ? `第 ${nextMonth} 月` : `第 ${latest?.month} 月结束`}</span>
        <h1>{stage === "plan" ? "先定方案，再开门。" : "这个月，店里发生了这些事。"}</h1>
      </div>
      <div className={`cash-badge ${summary.cash < 20000 ? "warning" : ""}`}><Wallet size={18}/><span>现金<strong>¥{money(summary.cash)}</strong></span></div>
    </header>

    <div className="month-timeline" aria-label="年度进度">{Array.from({ length: 12 }, (_, index) => <span key={index} className={index < run.months.length ? "done" : index === run.months.length ? "current" : ""}><b>{index + 1}</b></span>)}</div>

    <div className="month-board">
      <section className="month-shop">
        <ShopScene decision={decision} setup={run.setup} latest={latest} month={run.months.length} active={false} shopName={identity.name}/>
        <div className="shop-quick-stats">
          <span><Store size={16}/> ¥{decision.price} / 杯</span>
          <span><Users size={16}/> {decision.staff === 0 ? "老板自己守" : `${decision.staff} 位店员`}</span>
          <span><Clock3 size={16}/> 老板每周 {run.setup.ownerHours} 小时</span>
        </div>
      </section>

      {stage === "plan" ? <section className="month-plan" aria-label={`第 ${nextMonth} 月经营方案`}>
        <div className="month-event-brief"><span>本月情况</span><h2>{event.title}</h2><p>{event.description}</p></div>
        <div className="decision-head"><div><span>本月经营方案</span><h2>你准备怎么做？</h2></div><strong>第 {nextMonth} 月</strong></div>

        <div className="decision-group">
          <span>一杯卖多少</span>
          <div className="decision-options">{priceOptions.map(option => <button key={option.value} aria-pressed={decision.price === option.value} className={decision.price === option.value ? "selected" : ""} onClick={() => change("price", option.value)}><strong>¥{option.value}</strong><small>{option.label}</small></button>)}</div>
        </div>

        <div className="decision-group">
          <span>店里几个人</span>
          <div className="decision-options">{staffOptions.map(option => <button key={option.value} aria-pressed={decision.staff === option.value} className={decision.staff === option.value ? "selected" : ""} onClick={() => change("staff", option.value)}><strong>{option.value === 0 ? "1 人" : `${option.value + 1} 人`}</strong><small>{option.label}</small></button>)}</div>
        </div>

        <div className="decision-extras">
          <button aria-pressed={decision.marketing} className={decision.marketing ? "selected" : ""} onClick={() => change("marketing", !decision.marketing)}><span>{decision.marketing && <Check size={15}/>}做推广</span><small>−¥1,600 · 更多客人</small></button>
          <button aria-pressed={decision.extendedHours} className={decision.extendedHours ? "selected" : ""} onClick={() => change("extendedHours", !decision.extendedHours)}><span>{decision.extendedHours && <Check size={15}/>}晚打烊</span><small>−¥400 · 多 26 小时</small></button>
        </div>

        <button className="settle-month" onClick={onSettle}>按这个方案经营第 {nextMonth} 月</button>
      </section> : latest && <section className="month-result" aria-live="polite">
        <div className={`result-verdict ${latest.operatingSurplus >= 0 ? "positive" : "negative"}`}><span>第 {latest.month} 月结算</span><h2>{latest.operatingSurplus >= 0 ? "这个月有结余。" : "这个月没赚回来。"}</h2><small>方案：¥{latest.decision.price} / 杯 · {latest.decision.staff} 位店员</small></div>

        <div className="result-metrics">
          <div><span>卖出</span><strong>{money(latest.served)} <small>杯</small></strong></div>
          <div><span>营业额</span><strong>¥{money(latest.revenue)}</strong></div>
          <div><span>经营结余</span><strong className={latest.operatingSurplus < 0 ? "negative" : ""}>¥{money(latest.operatingSurplus)}</strong></div>
          <div><span>月末现金</span><strong className={latest.cash < 20000 ? "negative" : ""}>¥{money(latest.cash)}</strong></div>
        </div>

        <div className="result-facts">
          <p><b>{latest.lost > 0 ? `${money(latest.lost)} 杯没接住` : "本月客人都接住了"}</b><span>{latest.lost > 0 ? "人手或营业方式限制了销量" : "当前人手足够"}</span></p>
          <p><b>老板投入 {money(latest.ownerHours)} 小时</b><span>时间也是经营成本</span></p>
          {latest.eventCost > 0 && <p><b>额外支出 ¥{money(latest.eventCost)}</b><span>{latest.event.title}</span></p>}
          {latest.rentPaid > latest.rentExpense && <p><b>本月实付房租 ¥{money(latest.rentPaid)}</b><span>包含预付租金</span></p>}
        </div>

        {latest.month % 3 === 0 && <div className="quarter-marker">第 {latest.month / 3} 季度完成 <span>下一月可以换一种经营方法</span></div>}
        <button className="settle-month" onClick={onContinue}>{isFinished(run) ? "看看这一年的结局" : `进入第 ${latest.month + 1} 月`}</button>
      </section>}
    </div>
  </main>;
}
