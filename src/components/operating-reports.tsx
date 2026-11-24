"use client";

import { useState } from "react";
import { Download, FileText } from "lucide-react";
import type { Run } from "@/types/simulation";
import { money } from "@/lib/simulation";
import { quarterlyReports, totalReport, reportHtml, reportNotes } from "@/lib/reports";
import { CONDITION_FIELDS, STATUS_LABELS } from "@/lib/conditions";

export default function OperatingReports({ run, initial = "total" }: { run: Run; initial?: "total" | "latest" }) {
  const [selection, setSelection] = useState<string | null>(null);
  const quarters = quarterlyReports(run);
  const total = totalReport(run);
  if (!total) return null;
  const available = [...quarters,total];
  const defaultId = initial==="latest" ? quarters.at(-1)?.id ?? "total" : "total";
  const report = available.find(r=>r.id===(selection??defaultId)) ?? total;
  function download() {
    const url=URL.createObjectURL(new Blob([reportHtml(run,report)],{type:"text/html;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download="SiteScout-"+report.title+".html";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const pending = run.conditions ? CONDITION_FIELDS.filter(([key])=>run.conditions![key]!=="confirmed").map(([,label])=>label) : CONDITION_FIELDS.map(([,label])=>label);
  return <section className="operating-reports" aria-label="经营报告册" id="operating-reports">
    <div className="section-heading"><h2><FileText size={18}/> 你的经营报告册</h2><span>已结算月份自动生成</span></div>
    <div className="report-tabs" role="group" aria-label="选择报告">
      {[1,2,3,4].map(q=><button key={q} aria-pressed={report.id==="q"+q} disabled={!quarters.some(r=>r.id==="q"+q)} onClick={()=>setSelection("q"+q)}>第 {q} 季度</button>)}
      <button aria-pressed={report.id==="total"} onClick={()=>setSelection("total")}>{run.months.length===12?"年度报告":"累计报告"}</button>
    </div>
    <div className="report-heading"><div><span className="eyebrow">{run.research.point.name}</span><h3>{report.title}</h3><p>第 {report.startMonth} 至 {report.endMonth} 月 · {report.complete?"完整期间":"尚未满一年"}</p></div><span className="tag">模拟结果</span></div>
    <div className="period-metrics">{[["营业收入",report.revenue],["经营结余",report.operatingSurplus],["现金变化",report.cashChange],["期末现金",report.closingCash]].map(([name,value])=><div key={name}><span>{name}</span><strong>¥{money(Number(value))}</strong></div>)}</div>
    <div className="report-cash-flow"><span>期初现金 ¥{money(report.openingCash)}</span><span>本期收支 {report.cashChange<0?"−":"+"} ¥{money(Math.abs(report.cashChange))}</span><strong>期末 ¥{money(report.closingCash)}</strong></div>
    <div className="report-split"><div><h4>经营费用构成</h4><dl>{[["材料成本",report.materials],["员工成本",report.wages],["水电与杂费",report.overhead],["推广",report.marketing],["当期租金",report.rentExpense],["模拟事件支出",report.eventCost]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>¥{money(Number(value))}</dd></div>)}</dl><p className="field-note">实际付租 ¥{money(report.rentPaid)}。费用与付款分别记录，启动投入和押金不重复扣除。</p></div><div><h4>这段时间发生了什么</h4><p className="period-orders">完成 {money(report.served)} 单 · 老板投入 {money(report.ownerHours)} 小时</p><ul>{reportNotes(report).map(note=><li key={note}>{note}</li>)}</ul></div></div>
    <details className="report-basis"><summary>这份报告基于哪些现实信息</summary><div className="basis-statuses">{CONDITION_FIELDS.map(([key,label])=><span key={key}>{label}<b>{run.research.mode==="demo"?"虚构示例":run.conditions?STATUS_LABELS[run.conditions[key]]:"尚未记录"}</b></span>)}</div><p>地址来源：{run.research.mode==="live"?"高德查询与用户选点":run.research.mode==="manual"?"用户填写，尚未联网核验":"虚构教学场景"}。参考需求 {run.setup.dailyDemand} 单／日。{run.conditions?.demandMethod==="traffic"?"由用户人流记录和购买转化假设推演，非实测销量。":"日订单来自情景假设。"}{run.conditions?.trafficNote&&" 人流记录："+run.conditions.trafficNote}</p></details>
    <div className="report-bottom"><p>{pending.length?"下一步核实："+pending.join("、")+"。":"基础条件由用户确认；购买转化与未来经营仍是模拟。"} 调整依据后可重新模拟。</p><button className="secondary" onClick={download}><Download size={16}/> 导出本期报告</button></div>
  </section>;
}
