"use client";

import React, { useId, useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import type { ShopPlan, SiteRecord } from "@/features/shop/types/sitescout";
import { useEvaluation } from "../lib/use-evaluation";
import { formatCurrency, formatWan } from "@/features/shop/lib/engine";
import { ASK_CHECKLIST_TEMPLATES } from "@/features/shop/lib/workspace";
import { NumberField } from "@/features/shop/components/NumberField";

interface ShopReportProps {
  site: SiteRecord;
  onPlan: <K extends keyof ShopPlan>(key: K, value: ShopPlan[K]) => void;
  onShuffle: () => void;
  onUndo: () => void;
  onOpenIntake: () => void;
  onOpenAsk: () => void;
  onOpenEvidence: () => void;
  onOpenLedger: () => void;
  initialShowAssumptions?: boolean;
}

export const ShopReport: React.FC<ShopReportProps> = ({
  site,
  onPlan,
  onShuffle,
  onUndo,
  onOpenIntake,
  onOpenAsk,
  onOpenEvidence,
  onOpenLedger,
  initialShowAssumptions = false,
}) => {
  const assumptionsId = useId();
  const [editingSiteFacts, setEditingSiteFacts] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(
    initialShowAssumptions,
  );

  const plan = site.plan;
  const result = useEvaluation(plan);

  const sliderMax = Math.max(
    300,
    plan.orders,
    (result.breakEvenOrders ?? 0) * 2,
  );
  const breakEvenPct =
    result.breakEvenOrders !== null
      ? Math.min(96, Math.max(4, (result.breakEvenOrders / sliderMax) * 100))
      : null;
  const currentPct = Math.min(
    100,
    Math.max(0, (plan.orders / sliderMax) * 100),
  );

  const todoAskCount = ASK_CHECKLIST_TEMPLATES.filter(
    (item) => (site.checklist[item.id] ?? "todo") !== "verified",
  ).length;

  const rentIsReference = !site.edited.rent && site.sources.rent !== "quote";
  const areaIsReference = !site.edited.area && site.sources.area !== "quote";
  const needsRealQuote = rentIsReference || areaIsReference;

  const getSource = (key: keyof ShopPlan) => {
    if (site.sources[key]) return site.sources[key];
    return !site.edited[key] && key !== "budget" ? "reference" : "user";
  };

  const renderNum = (
    key: keyof ShopPlan,
    label: string,
    unit: string,
    opts: {
      min?: number;
      max?: number;
      integer?: boolean;
      optional?: boolean;
    } = {},
  ) => (
    <NumberField
      key={key}
      compact
      label={label}
      value={plan[key] as number | null}
      unit={unit}
      source={getSource(key)}
      onChange={(val) => onPlan(key, val as ShopPlan[typeof key])}
      {...opts}
    />
  );

  return (
    <article
      className="px-3.5 pt-2.5 pb-3.5 md:px-5 md:pt-3.5 md:pb-4 flex flex-col gap-3"
      aria-label={`铺位${site.label}算账`}
    >
      {/* 1. Single Quiet Condition Line + Nearby Link */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEditingSiteFacts((v) => !v)}
            className="min-h-[34px] px-2.5 -ml-1 rounded-lg bg-[#f3f3ee] hover:bg-[#e8f0e6] text-xs text-[#1c221d] inline-flex items-center gap-1.5 transition-colors"
          >
            <span className="font-semibold tabular-nums">
              月租 ¥{formatCurrency(plan.rent)} · {plan.area}㎡
            </span>
            {needsRealQuote && <span className="text-[#646960]">参考</span>}
            <Pencil size={11} className="text-[#2c5b40]" />
          </button>

          <button
            type="button"
            onClick={onOpenEvidence}
            className="min-h-[34px] text-xs text-[#646960] hover:text-[#1c221d] inline-flex items-center gap-0.5 shrink-0"
          >
            <span>
              {site.research
                ? `周边 ${site.research.peers.length} 条样本`
                : site.researchStatus === "loading"
                  ? "周边查询中"
                  : "看周边资料"}
            </span>
            <ChevronRight size={13} />
          </button>
        </div>

        {editingSiteFacts && (
          <div className="grid grid-cols-2 gap-2.5 pt-0.5">
            {renderNum("rent", "每月租金", "元")}
            {renderNum("area", "铺面面积", "㎡", { min: 0.1 })}
          </div>
        )}
      </div>

      {/* 2. Unified Verdict Block — Warm Ivory-Sage Paper */}
      <section
        aria-label="核心判断"
        className="rounded-2xl bg-[#f6f6f1] p-3.5 flex flex-col gap-3"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs text-[#5a655a] block">每天卖够就保本</span>
            {result.breakEvenOrders === null ? (
              <strong className="text-lg font-bold text-[#b42318] block mt-0.5">
                定价亏损
              </strong>
            ) : (
              <>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <strong className="text-2xl font-bold text-[#2c5b40] font-mono-num tracking-tight">
                    {result.breakEvenOrders}
                  </strong>
                  <span className="text-sm font-semibold text-[#1e271e]">
                    单/天
                  </span>
                </div>
                <span className="text-xs text-[#697568] block">
                  约流水 ¥{formatCurrency(result.breakEvenRevenue ?? 0)}
                </span>
              </>
            )}
          </div>

          <div className="border-l border-[#dce3d9] pl-3">
            <span className="text-xs text-[#5a655a] block">开起来要掏</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <strong className="text-2xl font-bold text-[#1e271e] font-mono-num tracking-tight">
                {formatWan(result.startup).replace("万", "")}
              </strong>
              <span className="text-sm font-semibold text-[#1e271e]">万</span>
            </div>
            <span className="text-xs text-[#697568] block truncate">
              启动 {formatWan(result.openingPayment)} + {plan.runwayMonths}
              月兜底
            </span>
          </div>
        </div>

        {/* Direct Interactive Slider */}
        <div className="border-t border-[#e2e7df] pt-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#1e271e]">
              假设每天卖{" "}
              <strong className="font-mono-num text-sm text-[#2c5b40]">
                {plan.orders}
              </strong>{" "}
              单：
              {result.monthlyBalance < 0 ? (
                <strong className="text-[#b42318] font-semibold">
                  每月倒贴 ¥{formatCurrency(Math.abs(result.monthlyBalance))}
                </strong>
              ) : result.monthlyBalance === 0 ? (
                <strong className="text-[#2c5b40] font-semibold">
                  刚好打平
                </strong>
              ) : (
                <strong className="text-[#2c5b40] font-semibold">
                  每月剩 ¥{formatCurrency(result.monthlyBalance)}
                </strong>
              )}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="减少5单"
                onClick={() => onPlan("orders", Math.max(0, plan.orders - 5))}
                className="min-h-[32px] min-w-[32px] md:min-h-[28px] md:min-w-[28px] rounded-lg bg-white hover:bg-[#e8f0e6] inline-flex items-center justify-center text-[#1e271e]"
              >
                <Minus size={12} />
              </button>
              <button
                type="button"
                aria-label="增加5单"
                onClick={() =>
                  onPlan("orders", Math.min(10000, plan.orders + 5))
                }
                className="min-h-[32px] min-w-[32px] md:min-h-[28px] md:min-w-[28px] rounded-lg bg-white hover:bg-[#e8f0e6] inline-flex items-center justify-center text-[#1e271e]"
              >
                <Plus size={12} />
              </button>
            </div>
          </div>

          <div className="relative h-6 flex items-center">
            <div className="w-full h-2 rounded-full bg-[#dce3d9] overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  result.monthlyBalance < 0 ? "bg-[#b42318]" : "bg-[#2c5b40]"
                }`}
                style={{ width: `${currentPct}%` }}
              />
            </div>
            {breakEvenPct !== null && (
              <div
                style={{ left: `${breakEvenPct}%` }}
                className="absolute top-0 bottom-0 flex flex-col items-center pointer-events-none -translate-x-1/2"
              >
                <span className="w-0.5 h-3.5 bg-[#1e271e]/55 mt-1" />
              </div>
            )}
            <input
              type="range"
              aria-label={`铺位${site.label}每天单量`}
              min={0}
              max={sliderMax}
              step={1}
              value={plan.orders}
              onChange={(e) => onPlan("orders", Number(e.target.value))}
              className="sc-slider absolute inset-0 w-full h-full"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-xs text-[#697568] truncate">
              已扣房租、人工及你 ¥{formatCurrency(plan.ownerPay)} 自薪
            </span>
            <button
              type="button"
              aria-expanded={showAssumptions}
              aria-controls={assumptionsId}
              onClick={() => setShowAssumptions((v) => !v)}
              className="shrink-0 text-xs font-semibold text-[#2c5b40] hover:underline inline-flex items-center gap-0.5 min-h-[28px]"
            >
              <span>怎么算的</span>
              <ChevronDown
                size={13}
                className={showAssumptions ? "rotate-180" : ""}
              />
            </button>
          </div>
        </div>
      </section>

      {showAssumptions && (
        <div id={assumptionsId} className="pt-1 pb-1 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            {renderNum("ticket", "平均每单收入", "元", { min: 0.01 })}
            {renderNum("unitCost", "每单原料成本", "元")}
            {renderNum("staff", "雇几位小伙伴", "位", {
              integer: true,
              max: 100,
            })}
            {renderNum("ownerPay", "店主每月工资", "元")}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="min-h-[36px] inline-flex items-center gap-1.5 text-xs text-[#1e271e] cursor-pointer">
              <input
                type="checkbox"
                checked={plan.ownerWorks}
                onChange={(e) => onPlan("ownerWorks", e.target.checked)}
                className="w-4 h-4 accent-[#2c5b40]"
              />
              <span>店主也看店</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onShuffle}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#f4f7f2] hover:bg-[#e8f0e6] text-xs font-medium text-[#1e271e] inline-flex items-center gap-1"
              >
                <RefreshCw size={12} />
                换个经营做法
              </button>
              {site.previousPlan && (
                <button
                  type="button"
                  onClick={onUndo}
                  className="min-h-[34px] px-2 text-xs text-[#2c5b40] inline-flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  撤回
                </button>
              )}
            </div>
          </div>

          <details className="group pt-2 border-t border-[#eaeee8]">
            <summary className="min-h-[40px] px-3 py-2 rounded-lg bg-[#f4f7f2] hover:bg-[#e8f0e6] flex items-center justify-between gap-2 text-xs font-medium text-[#2c5b40] cursor-pointer list-none">
              <span>装修 / 设备 / 押付等更多参数</span>
              <ChevronDown size={14} className="shrink-0 group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              {renderNum("days", "每月营业", "天", {
                min: 1,
                max: 31,
                integer: true,
              })}
              {renderNum("wage", "小伙伴月薪", "元")}
              {renderNum("equipment", "设备投入", "元")}
              {renderNum("fitout", "每平装修", "元")}
              {renderNum("inventory", "首批备货", "元")}
              {renderNum("overhead", "水电固定费", "元")}
              {renderNum("transfer", "转让费", "元")}
              {renderNum("property", "物业附加费", "元")}
              {renderNum("depositMonths", "押金", "个月", { max: 36 })}
              {renderNum("prepaidMonths", "预付租金", "个月", { max: 36 })}
              {renderNum("runwayMonths", "预留周转", "月", {
                max: 24,
                integer: true,
              })}
              {renderNum("budget", "手里可用资金", "元", { optional: true })}
            </div>
            <label className="flex items-center justify-between gap-2 text-xs text-[#697568] mt-3">
              <span>客群备忘（不改账）</span>
              <select
                value={plan.storeType}
                onChange={(e) => onPlan("storeType", e.target.value)}
                className="sc-audience-select min-h-[36px] px-2 rounded-lg bg-[#f4f6f2] font-normal text-[#1e271e]"
              >
                <option>还没确定</option>
                <option>周边居民</option>
                <option>上班的人</option>
                <option>逛街的人</option>
                <option>专程来的客人</option>
              </select>
            </label>
          </details>
          <button
            type="button"
            onClick={onOpenLedger}
            className="self-start min-h-[34px] text-xs text-[#2c5b40] inline-flex items-center gap-0.5 hover:underline"
          >
            查看算账表
            <ChevronRight size={13} />
          </button>
        </div>
      )}

      {result.warnings.map((w) => (
        <p
          key={w}
          className="text-xs text-[#8a5314] bg-[#fef6e7] px-3 py-2 rounded-xl"
        >
          {w}
        </p>
      ))}

      {/* 3. Two Compact Side-by-Side Next Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenIntake}
          className="min-h-[48px] px-3 py-2 rounded-xl bg-white border border-[#e4e4dc] hover:border-[#2c5b40] flex items-center gap-2 text-left transition-colors"
        >
          <Camera size={15} className="text-[#2c5b40] shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#1c221d] block truncate">
              拍牌 / 贴报价
            </span>
            <span className="text-xs text-[#646960] block truncate">
              {needsRealQuote ? "当前参考租金" : "已按报价算"}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenAsk}
          className="min-h-[48px] px-3 py-2 rounded-xl bg-white border border-[#e4e4dc] hover:border-[#2c5b40] flex items-center gap-2 text-left transition-colors"
        >
          <ClipboardCheck size={15} className="text-[#2c5b40] shrink-0" />
          <div className="min-w-0">
            <span className="text-xs font-semibold text-[#1c221d] block truncate">
              问房东避坑
            </span>
            <span className="text-xs text-[#646960] block truncate">
              {todoAskCount > 0 ? `${todoAskCount} 项待核实` : "已核实完"}
            </span>
          </div>
        </button>
      </div>
    </article>
  );
};
