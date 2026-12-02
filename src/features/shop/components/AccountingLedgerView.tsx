"use client";

import React from "react";
import { SlidersHorizontal } from "lucide-react";
import type { ShopPlan, SiteRecord, ValueSource } from "@/features/shop/types/sitescout";
import { useEvaluation } from "../lib/use-evaluation";
import { formatCurrency } from "@/features/shop/lib/engine";

interface AccountingLedgerViewProps {
  site: SiteRecord;
  onEditParams: () => void;
}

const SOURCE_TEXT: Record<ValueSource, string> = {
  reference: "参考",
  user: "自填",
  quote: "报价",
};

const LedgerRow: React.FC<{
  label: string;
  value: string;
  tag?: string | null;
  tone?: "default" | "positive" | "negative" | "bold";
}> = ({ label, value, tag, tone = "default" }) => (
  <tr className={`border-b border-[#edf0e9] last:border-0 ${tone === "default" ? "" : "bg-[#f6f6f1]"}`}>
    <th scope="row" className="px-3 py-2.5 text-left font-normal text-[#3f4a3f]">
      <span className={tone === "default" ? "" : "font-semibold"}>{label}</span>
      {tag && <span className="ml-1.5 text-[11px] text-[#697568] whitespace-nowrap">{tag}</span>}
    </th>
    <td className={`px-3 py-2.5 text-right font-mono-num tabular-nums whitespace-nowrap ${
      tone === "positive" ? "font-semibold text-[#2c5b40]"
        : tone === "negative" ? "font-semibold text-[#b42318]"
          : tone === "bold" ? "font-semibold text-[#1e271e]" : "text-[#1e271e]"
    }`}>{value}</td>
  </tr>
);

const LedgerGroup: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <tbody>
    <tr>
      <th colSpan={2} scope="rowgroup" className="px-3 pt-5 pb-2 text-left text-xs font-semibold text-[#2c5b40]">
        {title}
      </th>
    </tr>
    {children}
  </tbody>
);

export const AccountingLedgerView: React.FC<AccountingLedgerViewProps> = ({ site, onEditParams }) => {
  const plan = site.plan;
  const res = useEvaluation(plan);
  const money = (value: number) => `¥${formatCurrency(value)}`;
  const getTag = (key: keyof ShopPlan): string | null => {
    const source = site.sources[key];
    if (source) return SOURCE_TEXT[source];
    return !site.edited[key] && key !== "budget" ? "参考" : null;
  };
  const monthlyOrders = plan.orders * plan.days;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-sm font-bold text-[#1e271e]">算账表 · 铺位 {site.label}</h2>
        <p className="text-xs text-[#697568] mt-1">
          假设每天 {plan.orders} 单，每月营业 {plan.days} 天。参考值可修改。
        </p>
      </div>

      <div className="rounded-xl border border-[#e4e9e1] overflow-hidden">
        <table className="w-full text-xs" aria-label={`铺位${site.label}算账表`}>
          <thead className="bg-[#f6f6f1] text-[#697568]">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-left font-medium">项目</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">金额 / 数量</th>
            </tr>
          </thead>
          <LedgerGroup title="每卖一单">
            <LedgerRow label="每单收入" tag={getTag("ticket")} value={money(plan.ticket)} />
            <LedgerRow label="原料 / 货品成本" tag={getTag("unitCost")} value={money(plan.unitCost)} />
            {plan.fee > 0 && <LedgerRow label="每单平台 / 通道费" tag={getTag("fee")} value={money(plan.fee)} />}
            <LedgerRow label="每单毛利" value={money(res.contribution)} tone={res.contribution > 0 ? "positive" : "negative"} />
            <LedgerRow label="每天保本单量" value={res.breakEvenOrders === null ? "无法保本" : `${res.breakEvenOrders} 单`} tone={res.breakEvenOrders === null ? "negative" : "bold"} />
          </LedgerGroup>
          <LedgerGroup title="每月固定开销">
            <LedgerRow label="铺面月租" tag={getTag("rent")} value={money(plan.rent)} />
            <LedgerRow label={`小伙伴工资（${plan.staff}位）`} value={money(res.staffCost)} />
            <LedgerRow label="店主工资" tag={getTag("ownerPay")} value={money(plan.ownerPay)} />
            <LedgerRow label="水电网络等杂费" tag={getTag("overhead")} value={money(plan.overhead)} />
            {plan.property > 0 && <LedgerRow label="物业附加费" tag={getTag("property")} value={money(plan.property)} />}
            <LedgerRow label="固定开销合计" value={money(res.fixed)} tone="bold" />
          </LedgerGroup>
          <LedgerGroup title="每月收支">
            <LedgerRow label="营业收入" value={money(monthlyOrders * plan.ticket)} />
            <LedgerRow label="原料 / 货品及渠道费" value={money(monthlyOrders * (plan.unitCost + plan.fee))} />
            <LedgerRow label="固定开销" value={money(res.fixed)} />
            <LedgerRow label={res.monthlyBalance < 0 ? "每月倒贴" : "每月剩余"} value={money(Math.abs(res.monthlyBalance))} tone={res.monthlyBalance < 0 ? "negative" : "positive"} />
            <LedgerRow label="按此单量能承担的月租" value={res.maxRent > 0 ? money(res.maxRent) : "暂无余力付租"} />
          </LedgerGroup>
          <LedgerGroup title="开起来要准备的钱">
            <LedgerRow label="装修" value={money(plan.area * plan.fitout)} />
            <LedgerRow label="设备" tag={getTag("equipment")} value={money(plan.equipment)} />
            <LedgerRow label="首批备货" tag={getTag("inventory")} value={money(plan.inventory)} />
            {plan.transfer > 0 && <LedgerRow label="转让费" tag={getTag("transfer")} value={money(plan.transfer)} />}
            <LedgerRow label={`房租押付（押${plan.depositMonths}付${plan.prepaidMonths}）`} value={money(plan.rent * (plan.depositMonths + plan.prepaidMonths))} />
            <LedgerRow label="开业前支出" value={money(res.openingPayment)} tone="bold" />
            <LedgerRow label={`预留周转金（${plan.runwayMonths}个月）`} value={money(res.workingCash)} />
            <LedgerRow label="启动资金合计" value={money(res.startup)} tone="bold" />
            {plan.budget !== null && res.budgetGap !== null && <>
              <LedgerRow label="手里可用资金" value={money(plan.budget)} />
              <LedgerRow label={res.budgetGap < 0 ? "还差" : "扣除启动资金后剩余"} value={money(Math.abs(res.budgetGap))} tone={res.budgetGap < 0 ? "negative" : "positive"} />
            </>}
          </LedgerGroup>
        </table>
      </div>
      <p className="text-xs text-[#697568] leading-relaxed">周转金已扣除预付期间的租金，避免重复计算。单量是假设，月结余会随实际经营变化。</p>
      <button
        type="button"
        onClick={onEditParams}
        className="w-full min-h-[44px] rounded-xl bg-[#f4f7f2] hover:bg-[#e8f0e6] text-xs font-semibold text-[#2c5b40] inline-flex items-center justify-center gap-1.5"
      >
        <SlidersHorizontal size={14} />
        修改这些参数
      </button>
    </div>
  );
};
