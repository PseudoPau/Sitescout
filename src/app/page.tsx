"use client";

import { useEffect, useMemo, useState } from "react";
import LocationMap from "@/components/location-map";
import { loadCandidates, removeCandidate, saveCandidate, type SavedCandidate } from "@/lib/candidates";
import {
  BUSINESS_MODELS,
  MARKET_MODELS,
  evaluateSite,
  type BusinessFamily,
  type EvaluationInput,
  type EvaluationResult,
  type MarketProfile,
} from "@/lib/evaluation";
import type { LocationPoint, LocationResearch } from "@/types/location";

type AdvancedValues = Pick<
  EvaluationInput,
  "monthlyRent" | "areaSqm" | "totalBudget" | "ticketPrice" | "grossMargin" | "staffCount" | "expectedDailyUnits"
>;

const familyOrder: BusinessFamily[] = ["beverage", "light_food", "retail", "service"];
const marketOrder: MarketProfile[] = ["major_city", "regional_city", "county_town", "rural"];

function formatMoney(value: number) {
  if (value >= 10_000) return `${(value / 10_000).toFixed(value >= 100_000 ? 0 : 1)} 万`;
  return new Intl.NumberFormat("zh-CN").format(value);
}

function metricText(result: EvaluationResult, key: "breakEvenDailyUnits" | "maxMonthlyRent" | "minimumStartupCash") {
  const value = result[key];
  if (key === "breakEvenDailyUnits") return `${value.min}–${value.max} 单/天`;
  const suffix = key === "maxMonthlyRent" ? "/月" : "";
  return `${formatMoney(value.min)}–${formatMoney(value.max)}${suffix}`;
}

function numberFromInput(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function RangeCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

export default function Home() {
  const [address, setAddress] = useState("");
  const [businessFamily, setBusinessFamily] = useState<BusinessFamily | "">("");
  const [marketProfile, setMarketProfile] = useState<MarketProfile | "">("");
  const [advanced, setAdvanced] = useState<AdvancedValues>({});
  const [point, setPoint] = useState<LocationPoint | null>(null);
  const [selectionSource, setSelectionSource] = useState<"address" | "map">("address");
  const [research, setResearch] = useState<LocationResearch | null>(null);
  const [researchState, setResearchState] = useState<"idle" | "loading" | "ready" | "fallback">("idle");
  const [researchMessage, setResearchMessage] = useState("");
  const [candidates, setCandidates] = useState<SavedCandidate[]>([]);
  const [savedFlash, setSavedFlash] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setCandidates(loadCandidates(window.localStorage)), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const evaluationInput = useMemo<EvaluationInput | null>(() => {
    const locationName = address.trim() || point?.name || "";
    if (!locationName || !businessFamily) return null;
    return {
      location: point ? { address: locationName, lat: point.lat, lng: point.lng } : locationName,
      businessType: BUSINESS_MODELS[businessFamily].label,
      businessFamily,
      marketProfile: marketProfile || undefined,
      ...advanced,
    };
  }, [address, point, businessFamily, marketProfile, advanced]);

  const result = useMemo(() => {
    if (!evaluationInput) return null;
    try {
      return evaluateSite(evaluationInput);
    } catch {
      return null;
    }
  }, [evaluationInput]);

  const researchTarget = selectionSource === "map" && point
    ? `point|${point.lng}|${point.lat}`
    : `address|${address.trim()}`;

  useEffect(() => {
    const [kind, first, second] = researchTarget.split("|");
    if (!businessFamily || (kind === "address" && first.length < 4) || (kind === "point" && (!first || !second))) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setResearchState("loading");
      setResearchMessage("");
      const payload = kind === "point" ? { lng: Number(first), lat: Number(second) } : { address: first };
      try {
        const response = await fetch("/api/research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "地图研究暂时不可用");
        const next = data as LocationResearch;
        setResearch(next);
        setPoint(next.point);
        if (kind === "point") setAddress(next.point.name);
        setResearchState("ready");
      } catch (error) {
        if (controller.signal.aborted) return;
        setResearch(null);
        setResearchState("fallback");
        setResearchMessage(error instanceof Error ? error.message : "地图研究暂时不可用");
      }
    }, 650);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [businessFamily, researchTarget]);

  function updateAdvanced(key: keyof AdvancedValues, value: string) {
    setAdvanced((current) => ({ ...current, [key]: numberFromInput(value) }));
  }

  function handleMapSelect(next: LocationPoint) {
    setSelectionSource("map");
    setPoint(next);
    setAddress(next.name);
  }

  function handleAddressChange(value: string) {
    setSelectionSource("address");
    setAddress(value);
    setPoint(null);
    if (value.trim().length < 4) {
      setResearchState("idle");
      setResearch(null);
    }
  }

  function handleSave() {
    if (!evaluationInput || !result) return;
    const locationName = typeof evaluationInput.location === "string" ? evaluationInput.location : evaluationInput.location.address;
    const candidate: SavedCandidate = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      name: locationName.slice(0, 28),
      input: evaluationInput,
      result,
    };
    setCandidates(saveCandidate(window.localStorage, candidate));
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1200);
  }

  function handleLoad(candidate: SavedCandidate) {
    const location = candidate.input.location;
    setAddress(typeof location === "string" ? location : location.address);
    setPoint(typeof location === "string" || location.lat === undefined || location.lng === undefined
      ? null
      : { name: location.address, lat: location.lat, lng: location.lng });
    setSelectionSource(typeof location === "string" ? "address" : "map");
    setBusinessFamily(candidate.result.businessFamily);
    setMarketProfile(candidate.input.marketProfile ?? "");
    setAdvanced({
      monthlyRent: candidate.input.monthlyRent,
      areaSqm: candidate.input.areaSqm,
      totalBudget: candidate.input.totalBudget,
      ticketPrice: candidate.input.ticketPrice,
      grossMargin: candidate.input.grossMargin,
      staffCount: candidate.input.staffCount,
      expectedDailyUnits: candidate.input.expectedDailyUnits,
    });
  }

  function handleRemove(id: string) {
    setCandidates(removeCandidate(window.localStorage, id));
  }

  const defaults = businessFamily ? BUSINESS_MODELS[businessFamily] : null;
  const completed = Boolean(address.trim() || point) && Boolean(businessFamily);
  const requiredCount = Number(Boolean(address.trim() || point)) + Number(Boolean(businessFamily));

  return (
    <main className="workspace">
      <section className="map-pane">
        <header className="brand-row">
          <div><strong>SiteScout</strong><span>小店铺位压力测试</span></div>
          <span className="assumption-badge">参考模型</span>
        </header>

        <div className="address-box">
          <label htmlFor="address">候选铺位</label>
          <input
            id="address"
            value={address}
            onChange={(event) => handleAddressChange(event.target.value)}
            placeholder="输入城市 + 街道 + 门牌，或点击地图"
            autoComplete="street-address"
          />
          <span className={`research-dot ${researchState}`} />
        </div>

        <LocationMap point={point} onSelect={handleMapSelect} />

        <div className="evidence-bar">
          {researchState === "loading" && <span>正在核对地址与周边…</span>}
          {researchState === "ready" && research && <span>已定位 · 500 米内返回 {research.poiCount} 条部分地点</span>}
          {researchState === "fallback" && <span>{researchMessage} 地址仍可用于模型。</span>}
          {researchState === "idle" && <span>免费地图仅核对位置与周边，不估算客流。</span>}
        </div>
      </section>

      <aside className="result-pane">
        <section className="required-inputs">
          <div className="section-title"><span>业态</span><small>必填 {requiredCount}/2</small></div>
          <div className="family-grid">
            {familyOrder.map((family) => (
              <button key={family} className={businessFamily === family ? "selected" : ""} onClick={() => setBusinessFamily(family)}>
                {BUSINESS_MODELS[family].label}
              </button>
            ))}
          </div>
        </section>

        {!completed || !result ? (
          <section className="empty-result">
            <span className="empty-index">01 + 02</span>
            <h1>选位置，再选业态</h1>
            <p>结果会自动出现，无需填写整张表。</p>
          </section>
        ) : (
          <>
            <section className={`verdict verdict-${result.verdict}`}>
              <div><span>当前判断</span><h1>{result.verdictLabel}</h1></div>
              <small>模型 {result.confidence === "high" ? "较完整" : result.confidence === "medium" ? "部分已知" : "多项待核实"}</small>
            </section>

            <section className="metrics">
              <RangeCard label="保本日单量" value={metricText(result, "breakEvenDailyUnits")} note="覆盖月租、人工和日常开支" />
              <RangeCard label="月租上限" value={metricText(result, "maxMonthlyRent")} note="基于当前日单量假设" />
              <RangeCard label="最低启动资金" value={metricText(result, "minimumStartupCash")} note="含押付与三个月缓冲" />
            </section>

            <section className="next-action"><span>现在只做这件事</span><strong>{result.nextAction}</strong></section>
            <div className="result-actions">
              <button className="primary-button" onClick={handleSave}>{savedFlash ? "已保存" : "保存为候选"}</button>
              <span>本机最多保留 2 个</span>
            </div>
          </>
        )}

        <details className="assumptions">
          <summary>调整假设 <span>修改后立即重算</span></summary>
          <div className="advanced-grid">
            <label>地区档位
              <select value={marketProfile} onChange={(event) => setMarketProfile(event.target.value as MarketProfile | "")}>
                <option value="">根据地址推断</option>
                {marketOrder.map((market) => <option key={market} value={market}>{MARKET_MODELS[market].label}</option>)}
              </select>
            </label>
            <label>真实月租（元）<input type="number" min="0" value={advanced.monthlyRent ?? ""} placeholder={businessFamily ? "待核实" : ""} onChange={(event) => updateAdvanced("monthlyRent", event.target.value)} /></label>
            <label>套内面积（㎡）<input type="number" min="1" value={advanced.areaSqm ?? ""} placeholder={defaults ? String(defaults.area) : ""} onChange={(event) => updateAdvanced("areaSqm", event.target.value)} /></label>
            <label>总预算（元）<input type="number" min="0" value={advanced.totalBudget ?? ""} placeholder="待核实" onChange={(event) => updateAdvanced("totalBudget", event.target.value)} /></label>
            <label>客单价（元）<input type="number" min="1" value={advanced.ticketPrice ?? ""} placeholder={defaults ? String(defaults.ticketPrice) : ""} onChange={(event) => updateAdvanced("ticketPrice", event.target.value)} /></label>
            <label>毛利率（0–1）<input type="number" min="0.01" max="1" step="0.01" value={advanced.grossMargin ?? ""} placeholder={defaults ? String(defaults.grossMargin) : ""} onChange={(event) => updateAdvanced("grossMargin", event.target.value)} /></label>
            <label>人员（人）<input type="number" min="1" value={advanced.staffCount ?? ""} placeholder={defaults ? String(defaults.staffCount) : ""} onChange={(event) => updateAdvanced("staffCount", event.target.value)} /></label>
            <label>预期日单量<input type="number" min="1" value={advanced.expectedDailyUnits ?? ""} placeholder={defaults ? String(defaults.referenceDailyUnits) : ""} onChange={(event) => updateAdvanced("expectedDailyUnits", event.target.value)} /></label>
          </div>
          <p className="assumption-note">空白项使用业态与地区参考值，并在结果中保持低置信度。</p>
          {research?.evidence?.length ? (
            <div className="research-list">
              {research.evidence.map((item) => <p key={item.title}><strong>{item.title}</strong>{item.detail}</p>)}
            </div>
          ) : null}
        </details>

        {candidates.length > 0 && (
          <section className="candidate-section">
            <div className="section-title"><span>{candidates.length === 2 ? "候选对比" : "已存候选"}</span><small>{candidates.length}/2</small></div>
            <div className={`candidate-grid count-${candidates.length}`}>
              {candidates.map((candidate) => (
                <article key={candidate.id} className="candidate-card">
                  <button className="candidate-main" onClick={() => handleLoad(candidate)}>
                    <span>{candidate.name}</span><strong>{candidate.result.verdictLabel}</strong>
                    <small>{metricText(candidate.result, "breakEvenDailyUnits")} · 租金上限 {metricText(candidate.result, "maxMonthlyRent")}</small>
                  </button>
                  <button className="remove-button" aria-label={`删除 ${candidate.name}`} onClick={() => handleRemove(candidate.id)}>×</button>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer>结果用于压力测试，不是客流或盈利预测。</footer>
      </aside>
    </main>
  );
}
