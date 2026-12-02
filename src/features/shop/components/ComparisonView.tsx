"use client";

import React, { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import type { ShopPlan, SiteRecord } from "@/features/shop/types/sitescout";
import { useEvaluation } from "../lib/use-evaluation";
import { formatCurrency, formatWan } from "@/features/shop/lib/engine";
import { ASK_CHECKLIST_TEMPLATES } from "@/features/shop/lib/workspace";
import { NumberField } from "@/features/shop/components/NumberField";

interface ComparisonViewProps {
  sites: [SiteRecord, SiteRecord];
  onPlan: (
    siteId: string,
    key: keyof ShopPlan,
    value: ShopPlan[keyof ShopPlan],
  ) => void;
  onRemove: (siteId: string) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  sites,
  onPlan,
  onRemove,
}) => {
  const [siteA, siteB] = sites;
  const [editId, setEditId] = useState<string>(siteA.id);

  const resA = useEvaluation(siteA.plan);
  const resB = useEvaluation(siteB.plan);

  const fixedDiff = resB.fixed - resA.fixed;
  const todoCount = (site: SiteRecord) =>
    ASK_CHECKLIST_TEMPLATES.filter(
      (i) => (site.checklist[i.id] ?? "todo") !== "verified",
    ).length;

  const getSource = (site: SiteRecord, key: keyof ShopPlan) =>
    site.sources[key] ?? (!site.edited[key] ? "reference" : "user");

  const activeSite = editId === siteB.id ? siteB : siteA;
  const activeRes = activeSite.id === siteB.id ? resB : resA;
  const editPlan = activeSite.plan;
  const sliderMax = Math.max(
    300,
    editPlan.orders,
    (activeRes.breakEvenOrders ?? 0) * 2,
  );

  const rows = [
    {
      label: "每月租金",
      a: `¥${formatCurrency(siteA.plan.rent)}`,
      b: `¥${formatCurrency(siteB.plan.rent)}`,
    },
    {
      label: "每天保本",
      a:
        resA.breakEvenOrders === null ? "难保本" : `${resA.breakEvenOrders} 单`,
      b:
        resB.breakEvenOrders === null ? "难保本" : `${resB.breakEvenOrders} 单`,
    },
    {
      label: "试算月余缺",
      a: `${resA.monthlyBalance < 0 ? "差" : "剩"}¥${formatCurrency(
        Math.abs(resA.monthlyBalance),
      )} (${siteA.plan.orders}单)`,
      b: `${resB.monthlyBalance < 0 ? "差" : "剩"}¥${formatCurrency(
        Math.abs(resB.monthlyBalance),
      )} (${siteB.plan.orders}单)`,
      aTone: resA.monthlyBalance < 0 ? "text-[#b42318]" : "text-[#2c5b40]",
      bTone: resB.monthlyBalance < 0 ? "text-[#b42318]" : "text-[#2c5b40]",
    },
    {
      label: "开店要掏",
      a: formatWan(resA.startup),
      b: formatWan(resB.startup),
    },
    {
      label: "租约待问",
      a: `缺 ${todoCount(siteA)} 项`,
      b: `缺 ${todoCount(siteB)} 项`,
    },
  ];

  return (
    <div className="p-3.5 md:p-5 flex flex-col gap-3">
      {/* 1. 1-Sentence Takeaway */}
      <h2 className="text-sm font-bold text-[#1e271e]">
        铺{siteB.label}每月固定开销比铺{siteA.label}
        {fixedDiff >= 0 ? "多" : "少"} ¥{formatCurrency(Math.abs(fixedDiff))}
      </h2>

      {/* 2. Compact Side-by-Side Table Inside Fixed 420px Width */}
      <div className="rounded-2xl bg-[#f6f6f1] p-3">
        <div className="grid grid-cols-[74px_1fr_1fr] gap-2 items-center pb-2 border-b border-[#e5e5dd]">
          <span className="text-xs text-[#646960]">对比项</span>
          {[siteA, siteB].map((site, idx) => (
            <div
              key={site.id}
              className="flex items-center justify-between gap-1 min-w-0"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-4 h-4 rounded-full text-white text-[11px] font-semibold inline-flex items-center justify-center shrink-0 font-mono-num ${
                    idx === 0 ? "bg-[#2c5b40]" : "bg-[#b87b24]"
                  }`}
                >
                  {site.label}
                </span>
                <span className="text-xs font-bold text-[#1c221d] truncate">
                  {site.business}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onRemove(site.id)}
                aria-label={`将铺位${site.label}移出对比`}
                className="min-h-[32px] min-w-[26px] inline-flex items-center justify-center text-[#646960] hover:text-[#1c221d] rounded"
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>

        <div className="divide-y divide-[#e6e6de]">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[74px_1fr_1fr] gap-2 py-2 items-center text-xs"
            >
              <span className="text-[#646960]">{row.label}</span>
              <span
                className={`font-semibold tabular-nums ${
                  row.aTone ?? "text-[#1c221d]"
                }`}
              >
                {row.a}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  row.bTone ?? "text-[#1c221d]"
                }`}
              >
                {row.b}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Segmented Inline Editor (No Width Jumping!) */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f3f3ee]">
          {[siteA, siteB].map((site, idx) => (
            <button
              key={site.id}
              type="button"
              onClick={() => setEditId(site.id)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                activeSite.id === site.id
                  ? "bg-white text-[#1c221d] shadow-xs"
                  : "text-[#646960]"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-white text-[11px] font-semibold inline-flex items-center justify-center font-mono-num ${
                  idx === 0 ? "bg-[#2c5b40]" : "bg-[#b87b24]"
                }`}
              >
                {site.label}
              </span>
              <span>调铺位 {site.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            compact
            label="每月租金"
            value={editPlan.rent}
            unit="元"
            source={getSource(activeSite, "rent")}
            onChange={(v) => v !== null && onPlan(activeSite.id, "rent", v)}
          />
          <NumberField
            compact
            label="铺面面积"
            value={editPlan.area}
            unit="㎡"
            min={0.1}
            source={getSource(activeSite, "area")}
            onChange={(v) => v !== null && onPlan(activeSite.id, "area", v)}
          />
        </div>

        <div className="rounded-xl bg-[#f4f6f2] px-3 py-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span>
              假设每天卖{" "}
              <strong className="font-mono-num text-sm text-[#2c5b40]">
                {editPlan.orders}
              </strong>{" "}
              单
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="减少5单"
                onClick={() =>
                  onPlan(
                    activeSite.id,
                    "orders",
                    Math.max(0, editPlan.orders - 5),
                  )
                }
                className="min-h-[34px] min-w-[34px] rounded-lg bg-white inline-flex items-center justify-center"
              >
                <Minus size={13} />
              </button>
              <button
                type="button"
                aria-label="增加5单"
                onClick={() =>
                  onPlan(activeSite.id, "orders", editPlan.orders + 5)
                }
                className="min-h-[34px] min-w-[34px] rounded-lg bg-white inline-flex items-center justify-center"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-2 rounded-full bg-[#dce3d9] overflow-hidden">
              <div
                className={`h-full ${
                  activeRes.monthlyBalance < 0 ? "bg-[#b42318]" : "bg-[#2c5b40]"
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    (editPlan.orders / sliderMax) * 100,
                  )}%`,
                }}
              />
            </div>
            <input
              type="range"
              aria-label={`铺位${activeSite.label}每天单量`}
              min={0}
              max={sliderMax}
              value={editPlan.orders}
              onChange={(e) =>
                onPlan(activeSite.id, "orders", Number(e.target.value))
              }
              className="sc-slider absolute inset-0 w-full h-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
