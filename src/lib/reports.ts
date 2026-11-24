import type { MonthResult, PeriodReport, Run } from "../types/simulation";
import { MODEL_VERSION, money, openingCash, startupCost, depositCost } from "./simulation.ts";
import { CONDITION_FIELDS, STATUS_LABELS } from "./conditions.ts";

export function periodReport(run: Run, start: number, end: number, id: string, title: string, complete: boolean): PeriodReport {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start || end > run.months.length) throw new Error("报告只能使用已经结算的月份");
  const months = run.months.slice(start - 1, end);
  const sum = (field: keyof Pick<MonthResult, "revenue" | "materials" | "wages" | "overhead" | "marketing" | "rentExpense" | "rentPaid" | "eventCost" | "operatingSurplus" | "cashChange" | "served" | "lost" | "ownerHours">) => months.reduce((total, month)=>total + month[field], 0);
  return {
    id, title, startMonth: start, endMonth: end, complete,
    revenue: sum("revenue"), materials: sum("materials"), wages: sum("wages"),
    overhead: sum("overhead"), marketing: sum("marketing"), rentExpense: sum("rentExpense"), rentPaid: sum("rentPaid"),
    eventCost: sum("eventCost"), operatingSurplus: sum("operatingSurplus"), cashChange: sum("cashChange"),
    served: sum("served"), lost: sum("lost"), ownerHours: sum("ownerHours"),
    openingCash: start === 1 ? openingCash(run.setup) : run.months[start - 2].cash,
    closingCash: months.at(-1)!.cash, months,
  };
}
export function quarterlyReports(run: Run): PeriodReport[] {
  return Array.from({ length: Math.floor(run.months.length / 3) }, (_, i)=>periodReport(run, i*3+1, i*3+3, "q"+(i+1), "第 "+(i+1)+" 季度经营模拟报告", true));
}
export function totalReport(run: Run): PeriodReport | null {
  if (!run.months.length) return null;
  const annual = run.months.length === 12;
  return periodReport(run, 1, run.months.length, "total", annual ? "年度经营模拟报告" : "截至第 "+run.months.length+" 月经营模拟报告", annual);
}
export function reportNotes(report: PeriodReport): string[] {
  const notes: string[] = [];
  if (report.rentPaid !== report.rentExpense) notes.push("本期实际付租 "+money(report.rentPaid)+" 元，当期租金费用 "+money(report.rentExpense)+" 元，差额影响现金，不是重复算费用。");
  if (report.months.some(m=>m.operatingSurplus>0 && m.cashChange<0)) notes.push("本期出现了有经营结余、但现金减少的月份，需看实际付款日期。");
  if (report.lost > 0) notes.push("有 "+money(report.lost)+" 单模拟需求未承接，可比较增配人手的收入与新增成本。");
  if (report.ownerHours > 0) notes.push("老板投入 "+money(report.ownerHours)+" 小时，未折算为工资扣除。");
  notes.push("销量、季节和未来事件均为模拟；已确认的现实条件也不构成收益保证。");
  return notes;
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c=>({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]!));
export function reportHtml(run: Run, report: PeriodReport): string {
  const e = escapeHtml;
  const rows = report.months.map(m=>"<tr>"+[m.month+" 月",money(m.revenue),money(m.materials+m.wages+m.overhead+m.marketing+m.rentExpense+m.eventCost),money(m.operatingSurplus),money(m.rentPaid),money(m.cashChange),money(m.cash)].map(v=>"<td>"+e(v)+"</td>").join("")+"</tr>").join("");
  const facts = CONDITION_FIELDS.map(([key,label])=>"<li>"+label+"："+(run.research.mode==="demo"?"虚构示例":run.conditions?STATUS_LABELS[run.conditions[key]]:"未记录确认状态")+"</li>").join("");
  const metrics = [["营业收入",report.revenue],["经营结余",report.operatingSurplus],["本期现金变化",report.cashChange],["期末现金",report.closingCash]].map(([label,value])=>"<div><span>"+label+"</span><strong>¥"+money(Number(value))+"</strong></div>").join("");
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(report.title)+"</title><style>body{font:16px/1.8 system-ui,sans-serif;color:#273e34;max-width:950px;margin:40px auto;padding:24px}h1{font-size:28px}.metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.metrics div{padding:18px;background:#eef3e9;border-radius:10px}.metrics span,.metrics strong{display:block}.metrics strong{font-size:25px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:right}th:first-child,td:first-child{text-align:left}.table{overflow:auto}small{color:#687566}@media print{body{margin:0}}"+
    "</style><h1>"+e(report.title)+"</h1><p>"+e(run.research.point.name)+" · 第 "+report.startMonth+" 至 "+report.endMonth+" 月 · "+(report.complete?"完整期间":"未满一年")+"<br><small>经营预演，不是该铺位的实际经营账或收益预测。模型 "+MODEL_VERSION+"</small></p><div class=metrics>"+metrics+"</div><h2>资金与时间</h2><p>期初现金 ¥"+money(report.openingCash)+"；期末现金 ¥"+money(report.closingCash)+"；老板投入 "+money(report.ownerHours)+" 小时。启动投入 ¥"+money(startupCost(run.setup))+"，押金占用 ¥"+money(depositCost(run.setup))+"，两者不重复计入本期经营费用。</p><h2>按月账本</h2><div class=table><table><thead><tr><th>月份</th><th>收入</th><th>经营费用</th><th>经营结余</th><th>实际付租</th><th>现金变化</th><th>现金余额</th></tr></thead><tbody>"+rows+"</tbody></table></div><h2>本期观察</h2><ul>"+reportNotes(report).map(n=>"<li>"+e(n)+"</li>").join("")+"</ul><h2>依据与待确认项</h2><ul>"+facts+"</ul><p>地址来源："+e(run.research.mode==="live"?"高德查询与用户选点":run.research.mode==="manual"?"用户填写，未联网核验":"虚构教学场景")+"。</p><p>参考需求 "+money(run.setup.dailyDemand)+" 单/日。"+(run.conditions?.demandMethod==="traffic"?"由日均经过人数 "+money(run.conditions.dailyFootfall??0)+" 人 × 购买转化假设 "+run.conditions.conversionRate+"% 推演；人流不等于订单。":"日订单为情景假设。")+"人流记录："+e(run.conditions?.trafficNote || "尚未提供")+"。</p><p><small>经营结余未包含独立税费、折旧与融资核算，非会计净利润。下一步请核实租金付款、成本报价与分时段人流，再调整参数重新模拟。</small></p></html>";
}
