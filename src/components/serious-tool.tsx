"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Check, Coffee, MapPin, RotateCcw, Search, ShieldCheck, Store, TriangleAlert } from "lucide-react";
import LocationMap from "./location-map";
import OperatingReports from "./operating-reports";
import { DEFAULT_CONDITIONS, createManualResearch, demandFromTraffic, validateConditions } from "@/lib/conditions";
import { DEMO_RESEARCH } from "@/lib/research";
import { analyzeToolScenario } from "@/lib/tool-scenarios";
import { DEFAULT_DECISION, DEFAULT_SETUP, MODEL_VERSION, money, openingCash, validateSetup } from "@/lib/simulation";
import type { Decision, LocationPoint, Research, Setup, SiteConditions } from "@/types/simulation";

type ToolStep = "location" | "site" | "business" | "report";
type BusinessType = "coffee" | "tea" | "bakery";

interface ToolDraft {
  name: string;
  business: BusinessType;
  setup: Setup;
  decision: Decision;
}

const EMPTY_RESEARCH: Research = {
  ...DEMO_RESEARCH,
  mode: "manual",
  point: { lng: null, lat: null, name: "" },
  evidence: [],
  suggestions: [],
  poiCount: 0,
};

const DEFAULT_DRAFT: ToolDraft = {
  name: "候选小店",
  business: "coffee",
  setup: {
    ...DEFAULT_SETUP,
    startupInvestment: 58000,
    unitMaterialCost: 8,
    employeeWage: 5600,
    monthlyOverhead: 2000,
    depositMonths: 2,
  },
  decision: { ...DEFAULT_DECISION },
};

const BUSINESS_OPTIONS: Record<BusinessType, {
  name: string; description: string; price: number; material: number; investment: number;
  fitout: Setup["fitout"]; demand: number;
}> = {
  coffee: { name: "社区咖啡", description: "中等客单，兼顾堂食与带走", price: 25, material: 8, investment: 58000, fitout: "lean", demand: 40 },
  tea: { name: "现制茶饮", description: "客单较低，依赖订单量与出杯能力", price: 18, material: 6, investment: 48000, fitout: "lean", demand: 55 },
  bakery: { name: "烘焙轻食", description: "设备投入和损耗更高，客单也更高", price: 32, material: 12, investment: 88000, fitout: "standard", demand: 30 },
};

const STEPS: { key: ToolStep; label: string }[] = [
  { key: "location", label: "地图选址" },
  { key: "site", label: "铺位条件" },
  { key: "business", label: "确认业态" },
  { key: "report", label: "模拟报告" },
];

export default function SeriousTool() {
  const [step, setStep] = useState<ToolStep>("location");
  const [draft, setDraft] = useState<ToolDraft>(DEFAULT_DRAFT);
  const [submitted, setSubmitted] = useState<ToolDraft>(DEFAULT_DRAFT);
  const [conditions, setConditions] = useState<SiteConditions>({ ...DEFAULT_CONDITIONS, demandMethod: "traffic" });
  const [research, setResearch] = useState<Research>(EMPTY_RESEARCH);
  const [point, setPoint] = useState<LocationPoint>(DEMO_RESEARCH.point);
  const [address, setAddress] = useState("");
  const [selectedMapPoint, setSelectedMapPoint] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [generatedAt, setGeneratedAt] = useState("");
  const analysis = useMemo(() => analyzeToolScenario(submitted.name, submitted.setup, submitted.decision), [submitted]);
  const base = analysis.base;
  const stepIndex = STEPS.findIndex(item => item.key === step);

  function updateSetup(patch: Partial<Setup>) {
    setDraft(value => ({ ...value, setup: { ...value.setup, ...patch } }));
    const keys = Object.keys(patch);
    setConditions(value => ({
      ...value,
      ...(keys.some(key => ["rent", "area", "rentCycle", "depositMonths"].includes(key)) ? { rentStatus: "assumed" as const } : {}),
      ...(keys.some(key => ["fitout", "startupInvestment", "unitMaterialCost", "employeeWage", "monthlyOverhead"].includes(key)) ? { costStatus: "assumed" as const } : {}),
    }));
    setErrors([]);
  }

  function updateDecision(patch: Partial<Decision>) {
    setDraft(value => ({ ...value, decision: { ...value.decision, ...patch } }));
    setErrors([]);
  }

  async function researchPoint(useAddress: boolean) {
    if (loading) return;
    if (useAddress && address.trim().length < 2) { setNotice("请输入包含城市和街道的具体地址。"); return; }
    setLoading(true); setNotice(""); setErrors([]);
    try {
      const response = await fetch("/api/research", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(useAddress ? { address: address.trim() } : { lng: point.lng, lat: point.lat }),
        signal: AbortSignal.timeout(20000),
      });
      const value: Research & { error?: string } = await response.json();
      if (!response.ok) throw new Error(value.error || "地点研究失败");
      setResearch(value); setPoint(value.point); setAddress(value.point.name); setSelectedMapPoint(false);
      setConditions(current => ({ ...current, addressStatus: "confirmed" }));
      if (value.suggestedProfile) updateSetup({ profile: value.suggestedProfile });
      setNotice("地址与周边背景已取得。人流、租金和成本仍需要你确认。可继续填写铺位条件。");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "地点研究暂不可用。你仍可手动确认候选地址。");
    } finally { setLoading(false); }
  }

  function useManualAddress() {
    try {
      const value = createManualResearch(address);
      setResearch(value); setPoint(value.point); setSelectedMapPoint(false);
      setConditions(current => ({ ...current, addressStatus: "confirmed" }));
      setNotice("已记录候选地址，但尚未联网定位。报告会保留这项缺口。");
      setErrors([]);
    } catch (error) { setNotice(error instanceof Error ? error.message : "请检查候选地址"); }
  }

  function confirmLocation() {
    if (research.point.name.trim().length < 2 || conditions.addressStatus !== "confirmed") {
      setErrors(["请先在地图选点并查询，或手动确认具体候选地址"]); return;
    }
    setErrors([]); setStep("site"); window.scrollTo(0, 0);
  }

  function confirmSite() {
    const problems: string[] = [];
    if (!Number.isFinite(draft.setup.budget) || draft.setup.budget < 30000) problems.push("请填写至少 3 万元的可投入预算");
    if (!Number.isFinite(draft.setup.rent) || draft.setup.rent < 500) problems.push("请填写候选铺位月租金");
    if (!Number.isFinite(draft.setup.area) || draft.setup.area < 10) problems.push("请填写候选铺位面积");
    if (conditions.demandMethod === "traffic") {
      if (conditions.dailyFootfall === null) problems.push("请填写估算或实测的日均经过人数");
      if (!conditions.trafficNote.trim()) problems.push("请写明人流估算时段或依据");
    }
    if (conditions.demandMethod === "orders" && draft.setup.dailyDemand <= 0) problems.push("请填写日均潜在订单假设");
    setErrors(problems);
    if (problems.length) return;
    setStep("business"); window.scrollTo(0, 0);
  }

  function chooseBusiness(type: BusinessType) {
    const option = BUSINESS_OPTIONS[type];
    setDraft(value => ({
      ...value,
      business: type,
      decision: { ...value.decision, price: option.price },
      setup: {
        ...value.setup,
        fitout: option.fitout,
        startupInvestment: option.investment,
        unitMaterialCost: option.material,
        dailyDemand: conditions.demandMethod === "traffic" && conditions.dailyFootfall !== null
          ? demandFromTraffic(conditions.dailyFootfall, conditions.conversionRate)
          : option.demand,
      },
    }));
    setConditions(value => ({ ...value, costStatus: "assumed" }));
    setErrors([]);
  }

  function calculate() {
    const dailyDemand = conditions.demandMethod === "traffic"
      ? demandFromTraffic(conditions.dailyFootfall ?? 0, conditions.conversionRate)
      : draft.setup.dailyDemand;
    const effectiveSetup = { ...draft.setup, dailyDemand };
    const problems = [
      ...validateConditions(conditions, research),
      ...validateSetup(effectiveSetup),
    ];
    if (draft.decision.price <= (effectiveSetup.unitMaterialCost ?? 8)) problems.push("客单价必须高于每单材料成本");
    setErrors([...new Set(problems)]);
    if (problems.length) return;
    const option = BUSINESS_OPTIONS[draft.business];
    setSubmitted({ ...draft, name: `${research.point.name} · ${option.name}`, setup: effectiveSetup, decision: { ...draft.decision } });
    setGeneratedAt(new Date().toLocaleString("zh-CN", { hour12: false }));
    setStep("report"); window.scrollTo(0, 0);
  }

  function reset() {
    setStep("location"); setDraft(DEFAULT_DRAFT); setSubmitted(DEFAULT_DRAFT);
    setConditions({ ...DEFAULT_CONDITIONS, demandMethod: "traffic" });
    setResearch(EMPTY_RESEARCH); setPoint(DEMO_RESEARCH.point); setAddress("");
    setSelectedMapPoint(false); setNotice(""); setErrors([]); setGeneratedAt(""); window.scrollTo(0, 0);
  }

  const demandGap = base.summary.lost / Math.max(1, base.summary.served);
  const findings = [
    base.summary.surplus < 0
      ? "基准情景全年经营结余为负，当前需求、客单价和固定成本无法形成正循环。"
      : `基准情景全年经营结余为正，但启动投入仍${base.summary.recovered >= 0 ? "已经回收" : "没有回收"}。`,
    demandGap > 0.15
      ? "潜在订单中有较多未被承接，继续引流前应先检查人手、面积和出单能力。"
      : "当前服务能力基本承接了模型中的需求，增加人手未必带来更多销量。",
    base.summary.ownerHours > 600
      ? "店主全年投入时间较高。模型没有把这部分时间扣成工资，需要单独判断是否可持续。"
      : "店主时间投入相对可控，仍需准备请假、替班和高峰期安排。",
  ];

  return <main className="tool-shell">
    <header className="tool-topbar">
      <button className="tool-brand" onClick={reset}><span><Coffee size={20}/></span><div><strong>SiteScout</strong><small>小店经营预演器</small></div></button>
      <nav><button onClick={reset}>新建评估</button><Link href="/game">游戏原型 <ArrowRight size={14}/></Link></nav>
    </header>

    <div className="tool-stepper" aria-label="评估流程">{STEPS.map((item, index) => <div key={item.key} className={index < stepIndex ? "complete" : index === stepIndex ? "current" : ""}><span>{index < stepIndex ? <Check size={12}/> : index + 1}</span><b>{item.label}</b></div>)}</div>

    {notice && <div className="tool-notice" role="status">{notice}</div>}
    {errors.length > 0 && <ul className="tool-errors global" role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}

    {step === "location" && <section className="tool-flow-card">
      <div className="tool-flow-copy"><span className="tool-kicker"><MapPin size={15}/> 第一步</span><h1>先确认你在考虑的<br/>是哪一个铺位。</h1><p>地图与周边信息用于描述现实背景。它不会自动生成客流、租金或销量。</p>
        <form className="tool-address-search" onSubmit={event => { event.preventDefault(); void researchPoint(true); }}><input value={address} maxLength={120} placeholder="输入城市、街道和门牌" onChange={event => setAddress(event.target.value)}/><button disabled={loading}><Search size={16}/>{loading ? "查询中" : "查询地址"}</button></form>
        <button className="tool-manual" disabled={address.trim().length < 2 || loading} onClick={useManualAddress}>无法联网时，手动确认这个地址</button>
        {research.point.name && <div className="tool-location-confirmed"><Check size={17}/><div><strong>{research.point.name}</strong><small>{research.mode === "live" ? `已查询 500 米周边 · ${research.poiCount} 条地点样本` : "用户填写 · 尚未联网核验"}</small></div></div>}
        {research.evidence.length > 0 && <div className="tool-evidence">{research.evidence.slice(0, 3).map(item => <p key={item.title}><b>{item.title}</b><span>{item.detail}</span></p>)}</div>}
      </div>
      <div className="tool-map-panel"><LocationMap point={point} onSelect={value => { setPoint(value); setSelectedMapPoint(true); setNotice("地图位置已选中。查询这个点后才能取得地址与周边背景。"); }}/>{selectedMapPoint && point.lng !== null && point.lat !== null && <button className="tool-map-research" disabled={loading} onClick={() => void researchPoint(false)}>{loading ? "正在查询" : "查询地图选中的位置"} · {point.lng.toFixed(4)}, {point.lat.toFixed(4)}</button>}</div>
      <div className="tool-flow-actions"><span/><button className="tool-next" onClick={confirmLocation}>确认铺位，填写条件 <ArrowRight size={17}/></button></div>
    </section>}

    {step === "site" && <section className="tool-flow-card compact">
      <div className="tool-section-heading"><div><span className="tool-kicker"><Store size={15}/> 第二步</span><h1>这个铺位，最关键的条件是什么？</h1><p>{research.point.name}</p></div><div className="tool-audit-note"><ShieldCheck size={19}/><span>金额与人流由你填写。可以使用估算，但报告会保留依据状态。</span></div></div>
      <div className="tool-condition-grid">
        <fieldset><legend>资金与铺位</legend>
          <label>可投入预算<input type="number" min="30000" max="1000000" step="5000" value={draft.setup.budget} onChange={event => updateSetup({ budget: Number(event.target.value) })}/></label>
          <label>月租金<input type="number" min="500" max="50000" step="500" value={draft.setup.rent} onChange={event => updateSetup({ rent: Number(event.target.value) })}/></label>
          <label>面积（㎡）<input type="number" min="10" max="100" value={draft.setup.area} onChange={event => updateSetup({ area: Number(event.target.value) })}/></label>
          <label>押金月数<input type="number" min="0" max="12" value={draft.setup.depositMonths} onChange={event => updateSetup({ depositMonths: Number(event.target.value) })}/></label>
          <label>付租方式<select value={draft.setup.rentCycle} onChange={event => updateSetup({ rentCycle: Number(event.target.value) as Setup["rentCycle"] })}><option value="1">按月支付</option><option value="3">按季预付</option></select></label>
          <label>租金依据<select value={conditions.rentStatus} onChange={event => setConditions(value => ({ ...value, rentStatus: event.target.value as SiteConditions["rentStatus"] }))}><option value="confirmed">已有房东报价</option><option value="assumed">暂用估算</option><option value="unknown">尚未取得</option></select></label>
        </fieldset>
        <fieldset><legend>人流与需求</legend>
          <label>需求推演方式<select value={conditions.demandMethod} onChange={event => setConditions(value => ({ ...value, demandMethod: event.target.value as SiteConditions["demandMethod"] }))}><option value="traffic">人流 × 购买转化</option><option value="orders">直接假设潜在订单</option></select></label>
          {conditions.demandMethod === "traffic" ? <>
            <label>日均经过人数<input type="number" min="0" max="50000" value={conditions.dailyFootfall ?? ""} placeholder="例如 800" onChange={event => setConditions(value => ({ ...value, dailyFootfall: event.target.value === "" ? null : Number(event.target.value), trafficStatus: "assumed" }))}/></label>
            <label>购买转化假设（%）<input type="number" min="0" max="20" step="0.1" value={conditions.conversionRate} onChange={event => setConditions(value => ({ ...value, conversionRate: Number(event.target.value) }))}/></label>
            <label>人流依据<select value={conditions.trafficStatus} onChange={event => setConditions(value => ({ ...value, trafficStatus: event.target.value as SiteConditions["trafficStatus"] }))}><option value="confirmed">已现场观察</option><option value="assumed">暂用估算</option><option value="unknown">尚未取得</option></select></label>
            <label className="wide">观察时段或估算依据<textarea maxLength={500} value={conditions.trafficNote} placeholder="例如：工作日 12:00–13:00 现场计数，再外推到全天" onChange={event => setConditions(value => ({ ...value, trafficNote: event.target.value, trafficStatus: value.trafficStatus === "unknown" ? "assumed" : value.trafficStatus }))}/></label>
            <p className="tool-derived wide">参考潜在订单 <strong>{conditions.dailyFootfall === null ? "待填写" : `${demandFromTraffic(conditions.dailyFootfall, conditions.conversionRate)} 单/日`}</strong><small>经过人数 × 购买转化，仅是需求起点。</small></p>
          </> : <label>日均潜在订单<input type="number" min="0" max="10000" value={draft.setup.dailyDemand} onChange={event => updateSetup({ dailyDemand: Number(event.target.value) })}/></label>}
        </fieldset>
      </div>
      <div className="tool-flow-actions"><button className="tool-back" onClick={() => setStep("location")}><ArrowLeft size={16}/> 返回选址</button><button className="tool-next" onClick={confirmSite}>确认铺位条件 <ArrowRight size={17}/></button></div>
    </section>}

    {step === "business" && <section className="tool-flow-card compact">
      <div className="tool-section-heading"><div><span className="tool-kicker"><Coffee size={15}/> 第三步</span><h1>确认准备经营什么。</h1><p>先使用一种参考业态，再把价格、投入和成本改成你的真实方案。</p></div></div>
      <div className="tool-business-options">{(Object.entries(BUSINESS_OPTIONS) as [BusinessType, typeof BUSINESS_OPTIONS[BusinessType]][]).map(([key, option]) => <button key={key} className={draft.business === key ? "selected" : ""} onClick={() => chooseBusiness(key)}><span>{draft.business === key && <Check size={14}/>}</span><strong>{option.name}</strong><p>{option.description}</p><small>参考客单 ¥{option.price} · 设备装修 ¥{money(option.investment)}</small></button>)}</div>
      <div className="tool-condition-grid business-costs"><fieldset><legend>业态成本与能力</legend>
        <label>装修设备投入<input type="number" min="0" max="500000" step="1000" value={draft.setup.startupInvestment} onChange={event => updateSetup({ startupInvestment: Number(event.target.value) })}/></label>
        <label>平均客单价<select value={draft.decision.price} onChange={event => updateDecision({ price: Number(event.target.value) })}><option value="18">¥18</option><option value="25">¥25</option><option value="32">¥32</option></select></label>
        <label>每单材料成本<input type="number" min="0" max="100" step="0.5" value={draft.setup.unitMaterialCost} onChange={event => updateSetup({ unitMaterialCost: Number(event.target.value) })}/></label>
        <label>每月水电杂费<input type="number" min="0" max="50000" step="100" value={draft.setup.monthlyOverhead} onChange={event => updateSetup({ monthlyOverhead: Number(event.target.value) })}/></label>
        <label>成本依据<select value={conditions.costStatus} onChange={event => setConditions(value => ({ ...value, costStatus: event.target.value as SiteConditions["costStatus"] }))}><option value="confirmed">已有报价</option><option value="assumed">参考估算</option><option value="unknown">尚未取得</option></select></label>
      </fieldset><fieldset><legend>人手与店主时间</legend>
        <label>雇员人数<select value={draft.decision.staff} onChange={event => updateDecision({ staff: Number(event.target.value) })}><option value="0">不雇人</option><option value="1">1 人</option><option value="2">2 人</option></select></label>
        <label>每位员工月成本<input type="number" min="0" max="30000" step="500" value={draft.setup.employeeWage} onChange={event => updateSetup({ employeeWage: Number(event.target.value) })}/></label>
        <label className="wide">店主每周守店时间 <strong>{draft.setup.ownerHours} 小时</strong><input type="range" min="0" max="60" step="6" value={draft.setup.ownerHours} onChange={event => updateSetup({ ownerHours: Number(event.target.value) })}/></label>
        <p className="tool-derived wide">开门前预计留下 <strong className={openingCash(draft.setup) < 20000 ? "negative" : ""}>¥{money(openingCash(draft.setup))}</strong><small>预算减设备装修、转让费与押金，不含首期租金。</small></p>
      </fieldset></div>
      <div className="tool-flow-actions"><button className="tool-back" onClick={() => setStep("site")}><ArrowLeft size={16}/> 返回铺位条件</button><button className="tool-next" onClick={calculate}><Calculator size={17}/> 生成模拟经营报告</button></div>
    </section>}

    {step === "report" && <section className="tool-report">
      <div className="tool-report-hero"><div><span className="tool-kicker"><Calculator size={15}/> 模拟经营报告</span><h1>{submitted.name}</h1><p>{BUSINESS_OPTIONS[submitted.business].name} · {conditions.demandMethod === "traffic" ? "人流与购买转化推演" : "潜在订单假设"} · 12个月 · {MODEL_VERSION}<br/>生成于 {generatedAt}</p></div><button onClick={() => setStep("business")}><ArrowLeft size={15}/> 修改方案</button></div>
      <div className="tool-results">
        <div className="tool-headline-metrics">
          <div><span>基准经营结余</span><strong className={base.summary.surplus < 0 ? "negative" : ""}>¥{money(base.summary.surplus)}</strong><small>未扣启动投入</small></div>
          <div><span>一年后现金</span><strong className={base.summary.cash < 0 ? "negative" : ""}>¥{money(base.summary.cash)}</strong><small>押金仍被占用</small></div>
          <div><span>日均盈亏平衡</span><strong>{analysis.breakEvenDailyOrders === null ? "无法达到" : `${analysis.breakEvenDailyOrders} 单`}</strong><small>不含突发事件与启动投入</small></div>
          <div><span>现金可撑</span><strong>{base.runwayMonth ? `约 ${base.runwayMonth - 1} 个月` : "至少 12 个月"}</strong><small>按基准情景</small></div>
        </div>
        <div className="tool-scenarios">{analysis.scenarios.map(scenario => <article key={scenario.key} className={scenario.key === "base" ? "base" : ""}><div><span>{scenario.label}</span>{scenario.key === "base" && <b><Check size={12}/> 当前方案</b>}</div><small>{scenario.note} · {scenario.run.setup.dailyDemand} 单/日</small><dl><div><dt>年度经营结余</dt><dd className={scenario.summary.surplus < 0 ? "negative" : ""}>¥{money(scenario.summary.surplus)}</dd></div><div><dt>期末现金</dt><dd className={scenario.summary.cash < 0 ? "negative" : ""}>¥{money(scenario.summary.cash)}</dd></div><div><dt>完成 / 流失</dt><dd>{money(scenario.summary.served)} / {money(scenario.summary.lost)}</dd></div></dl></article>)}</div>
        <div className="tool-report-columns"><div><div className="tool-findings"><h3>这组条件首先要核实什么</h3>{findings.map((finding, index) => <p key={finding}><span>{index + 1}</span>{finding}</p>)}</div><div className="tool-sensitivity"><div><span>敏感性</span><h3>哪些变化最容易吃掉经营结余</h3></div>{analysis.sensitivity.slice(0, 3).map(item => <article key={item.label}><TriangleAlert size={17}/><div><strong>{item.label}</strong><small>{item.note}</small></div><b>−¥{money(item.impact)}</b></article>)}</div></div><aside className="tool-source-summary"><h3>输入依据</h3><p><span>地址</span><b>{research.mode === "live" ? "已联网查询" : "用户填写"}</b></p><p><span>租金</span><b>{conditions.rentStatus === "confirmed" ? "已有报价" : "估算/待确认"}</b></p><p><span>人流</span><b>{conditions.trafficStatus === "confirmed" ? "已现场观察" : "估算/待确认"}</b></p><p><span>成本</span><b>{conditions.costStatus === "confirmed" ? "已有报价" : "参考值/待确认"}</b></p><small>报告的可信度取决于这些输入。三种情景用于暴露风险范围，不代表真实销量概率。</small></aside></div>
        <details className="tool-period-report"><summary>查看季度与年度经营明细</summary><OperatingReports run={base.run} initial="total"/></details>
        <details className="tool-method"><summary>查看计算边界与口径</summary><ul><li>每月按 26 个营业日计算，价格、人手与成本全年保持不变。</li><li>三种情景只改变潜在订单；季节、开业、设备检修和竞争事件使用固定脚本。</li><li>盈亏平衡订单只覆盖租金、员工、材料和日常杂费，不含启动投入与店主工资。</li><li>地图周边只描述环境，不会被直接换算为门前客流或销量。</li></ul></details>
      </div>
      <div className="tool-report-actions"><button className="tool-back" onClick={() => setStep("business")}><ArrowLeft size={16}/> 修改经营方案</button><button className="tool-next" onClick={reset}><RotateCcw size={16}/> 评估另一个铺位</button></div>
    </section>}

    <footer className="tool-footer"><span>SiteScout · 小店经营预演器</span><span>现实条件由用户核实，未来经营使用情景模拟。</span></footer>
  </main>;
}
