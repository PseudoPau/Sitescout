"use client";

import { Check, MapPin } from "lucide-react";
import { DEFAULT_CONDITIONS, STATUS_LABELS, demandFromTraffic } from "@/lib/conditions";
import { money } from "@/lib/simulation";
import type { ConfirmationState, Research, Setup, SiteConditions } from "@/types/simulation";

function StatusSelect({ label, value, onChange, demo }: { label: string; value: ConfirmationState; onChange(value: ConfirmationState): void; demo: boolean }) {
  return <label className="confirmation-select">{label}<select aria-label={label} value={value} disabled={demo} onChange={e=>onChange(e.target.value as ConfirmationState)}>
    {Object.entries(STATUS_LABELS).map(([key,name])=><option key={key} value={key}>{name}</option>)}
  </select></label>;
}
export default function ConditionsForm({ setup, conditions = DEFAULT_CONDITIONS, research, onSetup, onConditions, onAddress }: {
  setup: Setup; conditions: SiteConditions; research: Research;
  onSetup(value: Partial<Setup>): void; onConditions(value: Partial<SiteConditions>): void; onAddress(value: string): void;
}) {
  const demo=research.mode==="demo";
  const costChange = (patch: Partial<Setup>) => onSetup(patch);
  const trafficChange = (patch: Partial<SiteConditions>) => onConditions({...patch,trafficStatus:"assumed"});
  let derived: number | null = null;
  try { if (conditions.dailyFootfall!==null) derived=demandFromTraffic(conditions.dailyFootfall,conditions.conversionRate); } catch { /* 输入未完成时先等待确认。 */ }
  return <div className="conditions-form">
    <section className="condition-group">
      <div className="condition-heading"><span className="condition-number">1</span><h3>确认候选铺位</h3><span className="tag">{demo?"虚构示例":research.mode==="live"?"已查询周边":"用户填写 · 未联网核验"}</span></div>
      <label>铺位完整地址<input type="text" aria-label="确认铺位地址" value={research.point.name} maxLength={120} disabled={demo} onChange={e=>onAddress(e.target.value)}/></label>
      <StatusSelect label="地址确认状态" value={conditions.addressStatus} demo={demo} onChange={addressStatus=>onConditions({addressStatus})}/>
      <p className="field-note"><MapPin size={13}/> {research.mode==="live"?"修改地址后需要重新查询周边，原地点资料不会继续沿用。":demo?"示例中的地址、租金和成本始终作为假设。":"这个地址由你提供，系统尚未定位坐标或查询周边。"}</p>
    </section>
    <section className="condition-group">
      <div className="condition-heading"><span className="condition-number">2</span><h3>租金与可投入资源</h3></div>
      <label className="slider-label">启动预算 <strong>¥{money(setup.budget)}</strong><input type="range" aria-label="启动预算" min="60000" max="300000" step="5000" value={setup.budget} onChange={e=>onSetup({budget:Number(e.target.value)})}/></label>
      <div className="field-pair"><label>月租金（元）<input aria-label="月租金" type="number" min="500" max="50000" value={setup.rent} onChange={e=>onSetup({rent:Number(e.target.value)})}/></label><label>店铺面积（㎡）<input aria-label="店铺面积" type="number" min="10" max="100" value={setup.area} onChange={e=>onSetup({area:Number(e.target.value)})}/></label></div>
      <div className="field-pair"><label>付租方式<select aria-label="租金支付" value={setup.rentCycle} onChange={e=>onSetup({rentCycle:Number(e.target.value) as Setup["rentCycle"]})}><option value="3">每季预付</option><option value="1">每月支付</option></select></label><label>押金月数<input aria-label="押金月数" type="number" min="0" max="12" step="1" value={setup.depositMonths??2} onChange={e=>onSetup({depositMonths:Number(e.target.value)})}/></label></div>
      <StatusSelect label="租金确认状态" value={conditions.rentStatus} demo={demo} onChange={rentStatus=>onConditions({rentStatus})}/>
      <p className="field-note">用房东的实际报价与付款条件替换假设。地图不会提供该铺位的真实租金。</p>
      <label className="slider-label">每周能亲自守店多久 <strong>{setup.ownerHours} 小时</strong><input aria-label="每周守店时间" type="range" min="0" max="60" step="6" value={setup.ownerHours} onChange={e=>onSetup({ownerHours:Number(e.target.value)})}/></label>
    </section>
    <section className="condition-group">
      <div className="condition-heading"><span className="condition-number">3</span><h3>确认开店与经营成本</h3></div>
      <p className="field-note">可先选参考配置，再用报价替换。以下金额会直接进入经营计算。</p>
      <div className="choice-pair">{(["lean","standard"] as const).map(fitout=><button key={fitout} className={`fitout-choice ${setup.fitout===fitout?"selected":""}`} aria-pressed={setup.fitout===fitout} onClick={()=>onSetup({fitout,startupInvestment:undefined})}><span>{fitout==="lean"?"轻装参考":"标准参考"}{setup.fitout===fitout&&<Check size={16}/>}</span><strong>¥{fitout==="lean"?"58,000":"88,000"}</strong><small>{fitout==="lean"?"基础设备与装修":"设备能力较高，投入更多"}</small></button>)}</div>
      <div className="field-pair"><label>装修设备投入（元）<input aria-label="装修设备投入" type="number" min="0" max="500000" value={setup.startupInvestment??(setup.fitout==="lean"?58000:88000)} onChange={e=>costChange({startupInvestment:Number(e.target.value)})}/></label><label>转让费（元）<input aria-label="转让费" type="number" min="0" max="300000" value={setup.transferFee} onChange={e=>costChange({transferFee:Number(e.target.value)})}/></label></div>
      <div className="field-pair"><label>每单材料成本（元）<input aria-label="每单材料成本" type="number" min="0" max="100" step="0.5" value={setup.unitMaterialCost??8} onChange={e=>costChange({unitMaterialCost:Number(e.target.value)})}/></label><label>每位员工月成本（元）<input aria-label="员工月成本" type="number" min="0" max="30000" value={setup.employeeWage??5600} onChange={e=>costChange({employeeWage:Number(e.target.value)})}/></label></div>
      <label>每月水电与杂费（元）<input aria-label="每月杂费" type="number" min="0" max="50000" value={setup.monthlyOverhead??2000} onChange={e=>costChange({monthlyOverhead:Number(e.target.value)})}/></label>
      <StatusSelect label="成本确认状态" value={conditions.costStatus} demo={demo} onChange={costStatus=>onConditions({costStatus})}/>
    </section>
    <section className="condition-group">
      <div className="condition-heading"><span className="condition-number">4</span><h3>人流依据与需求假设</h3></div>
      <label>客群情景<select aria-label="客群情景" value={setup.profile} onChange={e=>onSetup({profile:e.target.value as Setup["profile"]})}><option value="community">社区生活</option><option value="office">办公通勤</option></select></label>
      <p className="field-note">{research.mode==="live"?research.suggestions[0]:"请根据现场环境选择，系统不把地点样本当成客流。"}</p>
      <label>日均经过人数（人／日，可暂空）<input aria-label="日均经过人数" type="number" min="0" max="50000" placeholder="尚未取得" value={conditions.dailyFootfall??""} onChange={e=>trafficChange({dailyFootfall:e.target.value===""?null:Number(e.target.value)})}/></label>
      <label>观察时段或资料来源<textarea aria-label="人流观察记录" maxLength={500} placeholder="例如：工作日午间现场计数；说明是否外推到全天" value={conditions.trafficNote} onChange={e=>trafficChange({trafficNote:e.target.value})}/></label>
      <StatusSelect label="人流确认状态" value={conditions.trafficStatus} demo={demo} onChange={trafficStatus=>onConditions({trafficStatus})}/>
      <label>用什么推演需求<select aria-label="需求推演方式" value={conditions.demandMethod} onChange={e=>onConditions({demandMethod:e.target.value as SiteConditions["demandMethod"]})}><option value="orders">人流暂缺，先假设每日订单</option><option value="traffic">以人流与购买转化假设推演</option></select></label>
      {conditions.demandMethod==="traffic"?<>
        <label>购买转化假设（%）<input aria-label="购买转化假设" type="number" min="0" max="20" step="0.1" value={conditions.conversionRate} onChange={e=>onConditions({conversionRate:Number(e.target.value)})}/></label>
        <div className="derived-demand">参考需求 <strong>{derived===null?"待补充":money(derived)+" 单／日"}</strong><small>日均经过人数 × 购买转化假设；参考售价 ¥25，尚未扣除服务能力限制。</small></div>
      </>:<label>假设每日潜在订单<input aria-label="假设每日需求" type="number" min="0" max="10000" value={setup.dailyDemand} onChange={e=>onSetup({dailyDemand:Number(e.target.value)})}/></label>}
      <p className="field-note">经过不等于购买，购买意愿也不等于能完成的订单。购买转化、季节与未来事件仍是模型假设。</p>
    </section>
  </div>;
}
