"use client";

import { useEffect, useRef, useState } from "react";
import { Coffee, MapPin, Play, Pause, RotateCcw, Wallet, Users, Clock3, Check, Download, BookOpen, ChevronRight, X, Leaf, SlidersHorizontal } from "lucide-react";
import LocationMap from "./location-map";
import ShopScene from "./shop-scene";
import CashChart from "./cash-chart";
import ConditionsForm from "./conditions-form";
import OperatingReports from "./operating-reports";
import GameTitle from "./game-title";
import GameOpening from "./game-opening";
import { DEFAULT_CONDITIONS, CONDITION_FIELDS, STATUS_LABELS, createManualResearch, demandFromTraffic, validateConditions } from "@/lib/conditions";
import { DEFAULT_DECISION, DEFAULT_SETUP, depositCost, eventFor, exportReport, isFinished, money, openingCash, reviewLessons, settleMonth, startupCost, summarize, validateSetup } from "@/lib/simulation";
import { DEMO_RESEARCH } from "@/lib/research";
import { createOpeningRun, openingReasonLine } from "@/lib/game-opening";
import { GAME_SAVE_KEY, parseGameSave } from "@/lib/game-storage";
import type { Decision, LocationPoint, Research, Run, Setup, SiteConditions } from "@/types/simulation";
import type { GamePhase, GameSaveData, ShopIdentity } from "@/types/game";

const steps = ["经营一年", "我的店志"];

export default function ShopGame() {
  const [phase, setPhase] = useState<GamePhase>("title");
  const [identity, setIdentity] = useState<ShopIdentity | null>(null);
  const [research, setResearch] = useState<Research>(DEMO_RESEARCH);
  const [point, setPoint] = useState<LocationPoint>(DEMO_RESEARCH.point);
  const [selectedMapPoint, setSelectedMapPoint] = useState(false);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [setup, setSetup] = useState<Setup>(DEFAULT_SETUP);
  const [conditions, setConditions] = useState<SiteConditions>({...DEFAULT_CONDITIONS});
  const [decision, setDecision] = useState<Decision>(DEFAULT_DECISION);
  const [run, setRun] = useState<Run | null>(null);
  const [baseline, setBaseline] = useState<Run | null>(null);
  const [saved, setSaved] = useState<GameSaveData | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ledger, setLedger] = useState(false);
  const [mobileControls, setMobileControls] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const decisionRef = useRef(decision);

  useEffect(() => { decisionRef.current = decision; }, [decision]);
  useEffect(() => { window.scrollTo(0, 0); }, [phase]);
  useEffect(() => {
    if (!mobileControls) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileControls(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobileControls]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
    try {
      const raw = localStorage.getItem(GAME_SAVE_KEY);
      if (raw) {
        const parsed = parseGameSave(raw);
        if (parsed) setSaved(parsed);
        else setNotice("这份店铺记录无法校验，可以重新开一间店。");
      }
    } catch { setNotice("浏览器暂不能读取存档，仍可正常体验。"); }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!run || !identity || (phase !== "playing" && phase !== "review")) return;
    const timeout = window.setTimeout(() => {
      try {
        const snapshot:GameSaveData={version:2,phase,identity,run:{...run,decision},baseline};
        localStorage.setItem(GAME_SAVE_KEY,JSON.stringify(snapshot));setSaved(snapshot);
      }
      catch { setNotice("这次没能保存进度。请保持页面打开，或在复盘中导出记录。"); }
    }, 250);
    return () => clearTimeout(timeout);
  }, [run, decision, phase, baseline, identity]);
  useEffect(() => {
    if (!running || !run || phase !== "playing") return;
    let elapsed = 0;
    const interval = window.setInterval(() => { elapsed += 100; setProgress(Math.min(100, elapsed / 40)); }, 100);
    const timeout = window.setTimeout(() => {
      const next = settleMonth(run, decisionRef.current);
      setRun(next); setProgress(0);
      if (isFinished(next)) { setRunning(false); setPhase("review"); }
      else if ([3, 6, 9].includes(next.months.length)) {
        setRunning(false); setNotice("季度报告已生成。看看本季的收入与现金，再决定下一季怎么经营。");
      }
    }, 4000);
    return () => { clearInterval(interval); clearTimeout(timeout); };
  }, [running, run, phase]);

  const phaseIndex = ["playing", "review"].indexOf(phase);
  const last = run?.months.at(-1);
  const summary = run ? summarize(run) : null;
  const upcoming = eventFor(Math.min(12, (run?.months.length ?? 0) + 1), setup.profile);

  function updateSetup(patch: Partial<Setup>) {
    setSetup(s=>({...s,...patch})); setErrors([]);
    const keys=Object.keys(patch);
    setConditions(c=>({...c,
      ...(keys.some(k=>["rent","area","rentCycle","depositMonths"].includes(k))?{rentStatus:"assumed" as const}:{}),
      ...(keys.some(k=>["fitout","startupInvestment","unitMaterialCost","employeeWage","monthlyOverhead","transferFee"].includes(k))?{costStatus:"assumed" as const}:{}),
    }));
  }
  function editAddress(value: string) {
    const next=createManualResearch(value.trim().length>=2?value:"待确认地址");
    next.point.name=value;
    if(value.trim().length<2) next.evidence=[];
    setResearch(next);setPoint(next.point);setAddress(value);
    setConditions(c=>({...c,addressStatus:"assumed"}));setErrors([]);
  }
  function useManualAddress() {
    try {
      const next=createManualResearch(address);
      setResearch(next);setPoint(next.point);setBaseline(null);setSelectedMapPoint(false);
      setSetup({...DEFAULT_SETUP});setConditions({...DEFAULT_CONDITIONS,addressStatus:"confirmed"});
      setErrors([]);setNotice("地址由你提供，尚未联网核验。请继续确认租金、成本与人流依据。");setPhase("setup");
    } catch(error) {setNotice(error instanceof Error?error.message:"请检查候选地址");}
  }
  function changeDecision<K extends keyof Decision>(key: K, value: Decision[K]) { setDecision(d=>({...d,[key]:value})); }

  async function researchPoint(useAddress: boolean) {
    if (loading) return;
    if (useAddress && address.trim().length < 2) { setNotice("请输入包含城市、街道的具体地址。"); return; }
    setLoading(true); setNotice("");
    try {
      const response = await fetch("/api/research", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useAddress ? { address: address.trim() } : { lng: point.lng, lat: point.lat }),
        signal: AbortSignal.timeout(20000),
      });
      const value: Research & { error?: string } = await response.json();
      if (!response.ok) throw new Error(value.error || "研究暂时失败");
      if (value.mode !== "live" || !Array.isArray(value.evidence)) throw new Error("收到的研究资料不完整");
      setResearch(value); setPoint(value.point); setAddress(value.point.name);setConditions({...DEFAULT_CONDITIONS,addressStatus:"confirmed"}); setBaseline(null); setSelectedMapPoint(false);
      if (value.suggestedProfile) setSetup(s=>({...s,profile:value.suggestedProfile!}));
      setNotice("地点背景已更新。需求、租金和未来销量仍需另外确认。");
    } catch (error) { setNotice(error instanceof Error ? error.message : "网络暂不可用，请稍后重试"); }
    finally { setLoading(false); }
  }

  function chooseDemo() {
    setResearch(DEMO_RESEARCH); setPoint(DEMO_RESEARCH.point); setSelectedMapPoint(false);
    setBaseline(null); setNotice(""); setConditions({...DEFAULT_CONDITIONS});setErrors([]); setSetup({...DEFAULT_SETUP}); setPhase("setup");
  }
  function startRun() {
    const conditionProblems=validateConditions(conditions,research);
    if(conditionProblems.length){setErrors(conditionProblems);return;}
    const effectiveSetup={...setup,dailyDemand:conditions.demandMethod==="traffic"?demandFromTraffic(conditions.dailyFootfall!,conditions.conversionRate):setup.dailyDemand};
    const problems = validateSetup(effectiveSetup); setErrors(problems);
    if (problems.length) return;
    setSetup(effectiveSetup);
    const newRun: Run = {
      id: crypto.randomUUID(), seed: baseline?.seed ?? 7217, setup: effectiveSetup, research, conditions:{...conditions},
      decision: { ...DEFAULT_DECISION }, months: [], startedAt: new Date().toISOString(),
    };
    setRun(newRun); setDecision(DEFAULT_DECISION); setRunning(false); setProgress(0); setLedger(false); setMobileControls(false); setNotice(""); setPhase("playing");
  }
  function startStory(nextIdentity: ShopIdentity) {
    const newRun = createOpeningRun(nextIdentity, crypto.randomUUID(), new Date().toISOString());
    setIdentity(nextIdentity); setRun(newRun); setSetup(newRun.setup); setResearch(newRun.research); setPoint(newRun.research.point);
    setDecision(newRun.decision); setConditions({...DEFAULT_CONDITIONS}); setBaseline(null); setRunning(false); setProgress(0);
    setLedger(false); setMobileControls(false); setErrors([]); setNotice(`「${nextIdentity.name}」开门了。你${openingReasonLine(nextIdentity.reason)}，这一年会给出自己的回答。`); setPhase("playing");
  }
  function resume() {
    if (!saved) return;
    setConditions(saved.run.conditions??{...DEFAULT_CONDITIONS,addressStatus:saved.run.research.mode==="demo"?"assumed":"confirmed"});
    setIdentity(saved.identity); setRun(saved.run); setSetup(saved.run.setup); setResearch(saved.run.research); setPoint(saved.run.research.point);
    setBaseline(saved.baseline); setDecision(saved.run.decision); setPhase(isFinished(saved.run) ? "review" : "playing"); setNotice("已恢复存档，经营保持暂停。");
  }
  function replay() {
    if (!run || !identity) return;
    const next = createOpeningRun(identity, crypto.randomUUID(), new Date().toISOString(), run.seed);
    setBaseline(run); setRun(next); setSetup(next.setup); setResearch(next.research); setPoint(next.research.point);
    setDecision(next.decision); setRunning(false); setProgress(0); setLedger(false); setNotice("同样的起点，再试一种经营方法。"); setPhase("playing");
  }
  function advanceOnce() {
    if (!run || running || isFinished(run)) return;
    setNotice("");
    const next = settleMonth(run, decision); setRun(next);
    if (isFinished(next)) setPhase("review");
    else if(next.months.length%3===0) setNotice("第 "+next.months.length/3+" 季度报告已生成，往下查看，再决定下一季怎么经营。");
  }
  function download() {
    if (!run) return;
    const url = URL.createObjectURL(new Blob([exportReport(run)], { type: "application/json;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "SiteScout-经营记录.json"; link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  if (phase === "title") return <div className="game-entry-shell"><GameTitle saved={saved} onNewGame={()=>{setNotice("");setPhase("opening");}} onContinue={resume}/></div>;
  if (phase === "opening") return <div className="game-entry-shell"><GameOpening onBack={()=>setPhase("title")} onComplete={startStory}/></div>;

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" aria-label="SiteScout 标题页" onClick={()=>{setRunning(false);setPhase("title");}}>
        <span className="brand-mark"><Coffee size={21}/></span><span>SiteScout<span className="brand-sub">开一家不会亏真钱的小店</span></span>
      </button>
      <nav className="journey" aria-label="开店旅程">{steps.map((step,i)=><span key={step} className={i===phaseIndex?"current":i<phaseIndex?"complete":""}><b>{i<phaseIndex?<Check size={12}/>:i+1}</b><span>{step}</span></span>)}</nav>
      <span className="edition"><Leaf size={14}/> 开店模拟盘</span>
    </header>

    {notice && <div className="notice" role="status"><span>{notice}</span><button aria-label="关闭提示" onClick={()=>setNotice("")}><X size={16}/></button></div>}

    {phase==="location" && <main className="location-layout">
      <section className="intro">
        <div className="eyebrow"><span/> 一间店的可能性</div>
        <h1>想开的那间店，<br/>先试着<span>经营一年。</span></h1>
        <p className="lead">选一个你心动的位置，把开店的想象放进现实条件里。招人、定价、接待顾客，看看一年后留下了什么。</p>
        <div className="intro-details"><span><Clock3 size={17}/> 12 个月 · 随时暂停</span><span><Coffee size={17}/> 先从咖啡小店开始</span></div>
        <button className="primary large" onClick={()=>document.getElementById("candidate-address")?.focus()}><MapPin size={17}/> 从我的候选铺位开始</button>
        <button className="text-button demo-entry" onClick={chooseDemo}><Play size={16}/> 先用示例体验流程</button>
        {saved && <button className="resume-button" onClick={resume}><RotateCcw size={16}/> 继续上次的小店 <span>第 {saved.run.months.length} 月</span></button>}
        <div className="intro-foot"><BookOpen size={17}/><p>这里没有稳赚的答案。<br/>你会看见钱的去向，也会看见自己的时间。</p></div>
      </section>
      <section className="location-workspace">
        <div className="section-heading"><div><span className="eyebrow">从你关心的位置开始</span><h2>这间店，开在哪里？</h2></div><MapPin size={22}/></div>
        <form className="search-row" onSubmit={e=>{e.preventDefault();void researchPoint(true);}}>
          <MapPin size={18}/><input id="candidate-address" aria-label="候选铺位地址" placeholder="输入城市、街道或完整地址" value={address} onChange={e=>setAddress(e.target.value)} maxLength={120}/>
          <button type="submit" disabled={loading}>{loading?"查询中…":"查周边"}</button>
        </form>
        <button className="secondary full manual-entry" disabled={loading||address.trim().length<2} onClick={useManualAddress}>使用这个地址，手动确认经营条件</button>
        <p className="field-note">可先查周边，也可直接填写条件。手动地址不会伪造定位或研究结果。</p>
        <LocationMap point={point} onSelect={value=>{setPoint(value);setSelectedMapPoint(true);setNotice("位置已选中，点击研究这个点查看真实周边资料。");}}/>
        {selectedMapPoint && point.lng!==null && point.lat!==null && <button className="secondary full" disabled={loading} onClick={()=>void researchPoint(false)}>{loading?"正在查询周边…":"研究这个点"} · {point.lng.toFixed(4)}, {point.lat.toFixed(4)}</button>}
        {research.mode!=="demo"?<>
          <div className="research-heading"><span className="tag live">{research.mode==="live"?"真实地点背景":"用户提供的地址"}</span><span>{new Date(research.queriedAt).toLocaleDateString("zh-CN")}</span></div>
          <div className="evidence-grid">{research.evidence.map((item,i)=><details key={i}><summary><span className={`evidence-icon ${item.kind}`}>{item.kind==="gap"?"?":i+1}</span><span>{item.title}</span><ChevronRight size={15}/></summary><p>{item.detail}</p><small>{item.source}{item.url&&<> · <a href={item.url} target="_blank" rel="noreferrer">查看来源</a></>}</small></details>)}</div>
          {research.mode==="live"&&<button className="primary full" disabled={loading||selectedMapPoint} onClick={()=>{setConditions(c=>({...c,addressStatus:"confirmed"}));setPhase("setup");setErrors([]);}}>用这个地点确认信息</button>}
        </>:<div className="location-empty">填入现实中看中的铺位，先了解周边，再确认你的开店条件。</div>}
        <p className="fine-print">地点与周边来自研究，未来需求和顾客来自模拟。不会把地图上的店铺数量当作你的销量。</p>
      </section>
    </main>}

    {phase==="setup" && <main className="setup-layout">
      <section className="setup-visual">
        <div className="eyebrow"><MapPin size={15}/>{research.point.name}</div>
        <h1>{baseline?"这次，换个想法试试。":"先把现实条件，确认好。"}</h1>
        <ShopScene decision={DEFAULT_DECISION} setup={setup} month={0} active={false} shopName={identity?.name}/>
        <div className="funding-strip"><div><span>筹备投入</span><strong>¥{money(startupCost(setup))}</strong></div><div><span>押金占用</span><strong>¥{money(depositCost(setup))}</strong></div><div><span>开门前现金</span><strong className={openingCash(setup)<0?"negative":""}>¥{money(openingCash(setup))}</strong></div></div>
        <div className="advice-note"><Leaf size={19}/><p>{research.suggestions[0]}<br/>设备和装修是投入，押金是占用，留下的现金才用来周转。</p></div>
      </section>
      <section className="setup-form">
        <div className="section-heading"><h2>确认这间铺位的经营条件</h2></div>
        <p className="field-note">不确定的金额可以先试算。请标明依据，报告会保留待确认项。</p>
        <ConditionsForm setup={setup} conditions={conditions} research={research} onSetup={updateSetup} onConditions={patch=>{setConditions(c=>({...c,...patch}));setErrors([]);}} onAddress={editAddress}/>
        <div className="conditions-audit">{CONDITION_FIELDS.map(([key,label])=><span key={key}>{label}<b>{research.mode==="demo"?"虚构示例":STATUS_LABELS[conditions[key]]}</b></span>)}</div>
        {errors.length>0 && <ul className="form-errors" role="alert">{errors.map(error=><li key={error}>{error}</li>)}</ul>}
        <button className="primary full large" onClick={startRun}><Coffee size={18}/> 用这些条件开始模拟</button>
        <button className="text-button full" onClick={()=>{setPhase("location");setBaseline(null);}}>返回选点</button>
      </section>
    </main>}

    {phase==="playing" && run && summary && <main className="game-layout">
      <section className="game-main">
        <div className="game-heading"><div><div className="eyebrow"><Coffee size={14}/>{identity?.name ?? "我的小店"}{identity && <small>· {openingReasonLine(identity.reason)}</small>}</div><h1>把日子经营起来。</h1></div><span className="tag">第 {run.months.length} / 12 月</span></div>
        <div className="metrics"><div><Wallet size={18}/><span>手里现金<strong className={summary.cash<20000?"negative":""}>¥{money(summary.cash)}</strong></span></div><div><Leaf size={18}/><span>累计经营结余<strong>¥{money(summary.surplus)}</strong></span></div><div><Clock3 size={18}/><span>老板已投入<strong>{summary.ownerHours} <small>小时</small></strong></span></div></div>
        <ShopScene decision={decision} setup={run.setup} latest={last} month={run.months.length} active={running} shopName={identity?.name}/>
        <div className="timeline" aria-label="年度进度">{Array.from({length:12},(_,i)=><span key={i} className={i<run.months.length?"done":i===run.months.length?"now":""}>{i+1}<small>月</small></span>)}</div>
        <progress className="month-progress" value={progress} max="100" aria-label="本月经营进度"/>
        <div className="playbar"><button className="primary" onClick={()=>{setRunning(r=>!r);setNotice("");}}>{running?<Pause size={17}/>:<Play size={17}/>} {running?"暂停经营":"继续营业"}</button><button className="secondary" disabled={running} onClick={advanceOnce}>推进一个月</button><button className="secondary mobile-controls-trigger" aria-controls="operating-controls" aria-expanded={mobileControls} onClick={()=>setMobileControls(true)}><SlidersHorizontal size={15}/> 经营方案</button><button className="text-button" onClick={()=>setLedger(l=>!l)}><BookOpen size={16}/>{ledger?"收起账本":"看看账本"}</button><span>每季结束生成报告，再决定下一季怎么经营</span></div>
        {last && <div className="month-receipt"><span>第 {last.month} 月</span><p>完成 <b>{money(last.served)}</b> 单，另有 <b>{money(last.lost)}</b> 单模拟需求未承接。<br/>经营结余 <b>¥{money(last.operatingSurplus)}</b>，现金变化 <b>¥{money(last.cashChange)}</b>{last.rentPaid>last.rentExpense?"，本月预付了季度租金。":"。"}</p></div>}
        {run.months.length>=3&&<OperatingReports run={run} initial="latest"/>}
        {ledger && <Ledger run={run}/>}
      </section>
      {mobileControls && <button className="control-backdrop" aria-label="关闭经营方案背景" onClick={()=>setMobileControls(false)}/>}
      <aside className={`control-panel ${mobileControls?"mobile-open":""}`}>
        <div className="event-card"><span className="eyebrow">接下来 · 第 {run.months.length+1} 月</span><h2>{upcoming.title}</h2><p>{upcoming.description}</p><span className="tag">模拟情景</span></div>
        <div className="control-body" id="operating-controls"><div className="section-heading"><h2>怎么经营，由你决定</h2><SlidersHorizontal size={18}/><button className="mobile-sheet-close" aria-label="收起经营方案" onClick={()=>setMobileControls(false)}><X size={19}/></button></div>
          <span className="field-title">一杯咖啡卖多少</span><div className="segmented">{[18,25,32].map(price=><button key={price} aria-label={`售价 ${price} 元`} aria-pressed={decision.price===price} className={decision.price===price?"selected":""} onClick={()=>changeDecision("price",price)}>¥{price}</button>)}</div><p className="field-note">低价有更多需求，也会减少每单留下的钱。</p>
          <span className="field-title">再雇几个人 <Users size={16}/></span><div className="segmented">{[0,1,2].map(staff=><button key={staff} aria-label={`雇佣 ${staff} 人`} aria-pressed={decision.staff===staff} className={decision.staff===staff?"selected":""} onClick={()=>changeDecision("staff",staff)}>{staff===0?"自己扛":`${staff} 位`}</button>)}</div><p className="field-note">每位雇员 ¥{money(setup.employeeWage??5600)} / 月，老板每周另投入 {setup.ownerHours} 小时。</p>
          <label className="toggle-row"><span><b>做一点推广</b><small>¥1,600 / 月，模拟需求增加</small></span><input aria-label="做一点推广" type="checkbox" checked={decision.marketing} onChange={e=>changeDecision("marketing",e.target.checked)}/></label>
          <label className="toggle-row"><span><b>晚一点打烊</b><small>多 26 小时 / 月，杂费多 ¥400</small></span><input aria-label="延长营业时间" type="checkbox" checked={decision.extendedHours} onChange={e=>changeDecision("extendedHours",e.target.checked)}/></label>
          <p className="field-note">本月按结算时的方案计算。需求关系是教学假设，非真实经营预测。</p>
        </div>
        <div className="panel-footer"><Coffee size={19}/><p>忙不一定赚得多。<br/>赚钱也不一定有足够现金。</p></div>
      </aside>
    </main>}

    {phase==="review" && run && summary && <main className="review-layout">
      <div className="review-intro"><span className="eyebrow">{run.months.length===12?"一年过去了":"这次先停在这里"}</span><h1>{summary.cash<0?"现金先用完了，这仍是一段完整的店铺故事。":"你的第一间店，留下了什么？"}</h1><p>「{identity?.name ?? "我的小店"}」· 你亲手经营的 {run.months.length} 个月</p></div>
      <OperatingReports run={run} initial="total"/>
      <div className="review-metrics"><Metric title="剩余现金" value={`¥${money(summary.cash)}`} note={`另有押金 ¥${money(summary.deposit)} 仍被占用`}/><Metric title="累计经营结余" value={`¥${money(summary.surplus)}`} note={`启动投入 ¥${money(summary.startup)}，未在此扣除`}/><Metric title="启动投入回收差额" value={`¥${money(summary.recovered)}`} note="累计结余减启动投入，非会计净利润"/><Metric title="老板投入" value={`${money(summary.ownerHours)} 小时`} note="未按工资扣除，也不是免费的时间"/></div>
      <div className="review-columns"><div><CashChart run={run} baseline={baseline}/>
        {baseline && <div className="comparison"><RotateCcw size={20}/><div><h3>和上次同一情景相比</h3><p>期末现金 {summary.cash-summarize(baseline).cash>=0?"多":"少"} ¥{money(Math.abs(summary.cash-summarize(baseline).cash))}；完成订单相差 {money(summary.served-summarize(baseline).served)} 单。</p><small>若同时改了筹备、需求或多个决策，差异来自这些条件的共同变化。</small></div></div>}
        <div className="lesson-card"><h2>比结局更值得带走的事</h2>{reviewLessons(run).map((lesson,i)=><div className="lesson" key={lesson}><span>{i+1}</span><p>{lesson}</p></div>)}</div>
        <details className="ledger-details"><summary>展开完整经营账本</summary><Ledger run={run}/></details>
      </div><aside className="review-next"><div className="eyebrow">这间店留给你的问题</div><h2>下一次，你想换掉什么？</h2><ul><li>少守一点店，生活会不会轻松，也更贵？</li><li>价格变高以后，少一点客人是否反而更好？</li><li>现金紧张时，你愿意放弃店里的哪些坚持？</li><li>如果重来，你还会为同一个理由开店吗？</li></ul><p className="field-note">这是一套半写实的经营模型，用来理解选择的代价，不预测真实收益。</p>
        <button className="primary full" onClick={replay}><RotateCcw size={17}/> 同一情景，再开一次</button><button className="secondary full" onClick={download}><Download size={16}/> 导出经营记录</button><button className="text-button full" onClick={()=>{setPhase("opening");setRunning(false);setBaseline(null);}}>开一间不同的店</button>
      </aside></div>
    </main>}
    <footer className="app-footer"><span>SiteScout · 一间小店的人生预演</span><span>半写实经营模型，不预测真实收益。</span></footer>
  </div>;
}

function Metric({ title, value, note }: { title: string; value: string; note: string }) {
  return <div><span>{title}</span><strong>{value}</strong><small>{note}</small></div>;
}

function Ledger({ run }: { run: Run }) {
  return <div className="ledger"><table><caption>单位：元。经营结余按月承担租金，现金按实际付款；押金不计入费用。</caption><thead><tr><th>月份</th><th>收入</th><th>商品成本</th><th>人工</th><th>杂费与推广</th><th>当期租金</th><th>实际付租</th><th>事件支出</th><th>经营结余</th><th>现金变化</th><th>现金余额</th></tr></thead><tbody>{run.months.map(m=><tr key={m.month}><td>{m.month} 月</td><td>{money(m.revenue)}</td><td>{money(m.materials)}</td><td>{money(m.wages)}</td><td>{money(m.overhead+m.marketing)}</td><td>{money(m.rentExpense)}</td><td>{money(m.rentPaid)}</td><td>{money(m.eventCost)}</td><td>{money(m.operatingSurplus)}</td><td>{money(m.cashChange)}</td><td>{money(m.cash)}</td></tr>)}</tbody></table></div>;
}
