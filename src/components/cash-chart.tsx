import { openingCash, money } from "@/lib/simulation";
import type { Run } from "@/types/simulation";

export default function CashChart({ run, baseline }: { run: Run; baseline: Run | null }) {
  const current = [openingCash(run.setup), ...run.months.map(m=>m.cash)];
  const previous = baseline ? [openingCash(baseline.setup), ...baseline.months.map(m=>m.cash)] : [];
  const all = [...current, ...previous, 0];
  const min = Math.min(...all); const max = Math.max(...all, 10000);
  const y = (value:number) => 155-(value-min)/(max-min)*125;
  const points = (values:number[]) => values.map((value,i)=>`${30+i*48},${y(value)}`).join(" ");
  return <div className="cash-chart">
    <div className="section-heading"><h3>这一年的现金</h3><span>实线 本局{baseline?" · 虚线 上次":""}</span></div>
    <svg viewBox="0 0 650 200" role="img" aria-label={`本局现金从 ${money(current[0])} 元变为 ${money(current.at(-1)??0)} 元`}>
      <line x1="30" x2="610" y1={y(0)} y2={y(0)} stroke="#d0d7cc" strokeDasharray="5 5" />
      {previous.length>0 && <polyline points={points(previous)} fill="none" stroke="#b4baaa" strokeWidth="3" strokeDasharray="7 6" />}
      <polyline points={points(current)} fill="none" stroke="#28644f" strokeWidth="4" strokeLinejoin="round" />
      {current.map((v,i)=><circle key={i} cx={30+i*48} cy={y(v)} r={i===current.length-1?5:3} fill="#28644f" />)}
      {[0,3,6,9,12].map(m=><text key={m} x={30+m*48} y="185" textAnchor="middle" fontSize="13" fill="#6b796b">{m===0?"开门":`${m}月`}</text>)}
      <text x="32" y="20" fontSize="13" fill="#6b796b">最高 ¥{money(max)}</text>
    </svg>
  </div>;
}
