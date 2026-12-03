"use client";
import { useState, type ReactNode } from "react";
import { calculateOperatingPlan } from "../../skills/sitescout/scripts/engine";
import { parseQuoteText } from "../../src/lib/quote";
import { ASK_CHECKLIST_TEMPLATES } from "../../src/features/shop/lib/workspace";

const money = (n: number) => "¥" + n.toLocaleString("zh-CN", {maximumFractionDigits:2});
const repo = "https://github.com/PseudoPau/Sitescout/tree/codex/pages-vercel-release";
const link = "text-[#315d46] underline underline-offset-4 decoration-[#97ab98]";
const button = "rounded-md border border-[#d7dbcf] px-3 py-2 text-sm hover:bg-[#eef0e8]";
const heading = "text-[25px] sm:text-[29px] font-semibold tracking-tight text-[#222b23] leading-snug";
const variants = [
  {name:"A / 全 AI Agent", title:"把找铺交给 AI", description:"用户只管描述需求，Agent 自行搜索、调查、分析并给出建议。", merit:"入口自然，开放性高。", limit:"与豆包等通用 AI 正面竞争；铺源、消费数据和现实核验仍然是问题。", status:"未选"},
  {name:"B / AI + GUI", title:"在专业软件里加入 AI", description:"地图、经营报告与对话助手共存，AI 可以提出建议或协助填表。", merit:"对话和直接操作可以互补。", limit:"如果只是加一个聊天框，价值有限；还需维护模型服务、界面、状态同步与评估。", status:"未选"},
  {name:"C / Skill + GUI", title:"半 AI，半参数化", description:"把专业能力交给外部 Agent，同时提供可以独立运行的图形界面。", merit:"没有 AI 时，仍然可以看场地、算成本、比较和问铺。", limit:"暂时没有内置的主动研究；外部 Skill 与网页也不是实时同步的。", status:"当前方案"},
];
const quoteSample = "门面 38 平，月租 8000，押三付三，转让费 6 万，设备可以谈。";

function Figure({label,children,caption}:{label:string;children:ReactNode;caption?:string}){
  return <figure className="my-8 border border-[#dedfd5] rounded-lg bg-[#fffefa] p-4 sm:p-6">
    <div className="text-[11px] tracking-[.12em] text-[#687369] mb-4">{label}</div>{children}
    {caption && <figcaption className="mt-4 text-xs leading-relaxed text-[#70776d]">{caption}</figcaption>}
  </figure>;
}
function Range({label,value,min,max,step=1,onChange,display}:{label:string;value:number;min:number;max:number;step?:number;onChange:(n:number)=>void;display?:string}){
  return <label className="block py-2"><span className="flex justify-between gap-2 text-sm"><span>{label}</span><strong className="tabular-nums">{display??value}</strong></span><input className="w-full accent-[#315d46] mt-2" type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}/></label>;
}
function Routes(){
 const [i,setI]=useState(2);
 const v=variants[i];
 return <Figure label="01 / ELSE IF" caption="概念沙盘：三种架构是设计推演，并非三个经过用户测试的版本。">
  <div className="grid grid-cols-3 gap-2">{variants.map((x,j)=><button type="button" aria-pressed={i===j} key={x.name} onClick={()=>setI(j)} className={button+(i===j?" bg-[#e3e9de] border-[#829780]":"")}>{x.name}</button>)}</div>
  <div className="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-5 items-center">
   <svg viewBox="0 0 300 175" className="w-full" role="img" aria-label={v.title}>
    <rect x="1" y="1" width="298" height="173" rx="5" fill="#e8ebe1"/>
    {i===0?<><rect x="22" y="20" width="256" height="135" rx="7" fill="#fffefa"/><rect x="115" y="32" width="148" height="27" rx="5" fill="#dbe5d5"/><text x="189" y="49" textAnchor="middle" fontSize="10" fill="#315d46">帮我研究这个位置</text><rect x="36" y="72" width="210" height="48" rx="5" fill="#f0efe7"/><text x="46" y="92" fontSize="10" fill="#315d46">调查、分析、建议……</text><path d="M46 106h176" stroke="#bdc9b6" strokeWidth="3"/><rect x="36" y="133" width="227" height="10" rx="4" fill="#e5e8de"/></>:
    <>{Array.from({length:24},(_,j)=><rect key={j} x={(j%6)*50+3} y={Math.floor(j/6)*43+4} width="37" height="31" rx="2" fill="#c9d4c2"/>)}<path d="M0 83L300 105M111 0L92 175" stroke="#fffefa" strokeWidth="8"/><circle cx="76" cy="85" r="7" fill="#315d46" stroke="white" strokeWidth="2"/><rect x="154" y="12" width="134" height="151" rx="5" fill="#fffefa"/><text x="165" y="31" fontSize="11" fill="#315d46">{i===1?"分析 / AI 助手":"一间铺子的账"}</text>{[49,67,85,103].map((y,j)=><g key={y}><path d={"M165 "+y+"h107"} stroke="#c9d4c2" strokeWidth="3"/><circle cx={180+j*16} cy={y} r="3" fill="#315d46"/></g>)}<rect x="165" y="122" width="107" height="27" rx="4" fill="#e3e9de"/><text x="219" y="139" fontSize="10" textAnchor="middle" fill="#315d46">{i===1?"问 AI":"即时重算"}</text></>}
   </svg>
   <div className="space-y-2 text-sm leading-relaxed"><h3 className="font-semibold text-lg">{v.title}</h3><p>{v.description}</p><p>{v.merit}</p><p className="text-[#62695f]">{v.limit}</p><p className="text-xs text-[#315d46]">{v.status}</p></div>
  </div>
 </Figure>;
}
function Economics(){
 const [sessions,setSessions]=useState(1000);
 const [edits,setEdits]=useState(12);
 const [base,setBase]=useState(2);
 const [assist,setAssist]=useState(2);
 const [inputPrice,setInputPrice]=useState(2);
 const [outputPrice,setOutputPrice]=useState(8);
 const per=(2000*inputPrice+500*outputPrice)/1000000;
 const rows=[{name:"A · 全对话",calls:base+edits},{name:"B · AI + GUI",calls:base+assist},{name:"C · 独立网页",calls:0}];
 const max=Math.max(...rows.map(r=>r.calls),1);
 return <Figure label="02 / ECONOMICS" caption="情景测算，不是实测账单。每次假设 2,000 输入、500 输出 token；单价可改，不代表任何模型当前报价。未含搜索、地图、缓存、重试、开发和维护。A 可批处理，B 的确定性编辑也可以零调用；C 在外部 Agent 中使用 Skill 时，模型费用仍存在，由宿主环境承担。">
  <p className="text-sm leading-relaxed">假设一次找铺研究需要初始分析，再反复改租金、销量、人手。比较三种实现方式的模型调用。</p>
  <div className="grid sm:grid-cols-2 gap-x-6 mt-3"><Range label="每月研究次数" value={sessions} min={100} max={10000} step={100} onChange={setSessions}/><Range label="每次条件修改" value={edits} min={0} max={30} onChange={setEdits}/><Range label="初始分析调用" value={base} min={1} max={10} onChange={setBase}/><Range label="B 额外咨询调用" value={assist} min={0} max={10} onChange={setAssist}/><Range label="输入 / 百万 token" value={inputPrice} min={0} max={30} onChange={setInputPrice} display={money(inputPrice)}/><Range label="输出 / 百万 token" value={outputPrice} min={0} max={80} onChange={setOutputPrice} display={money(outputPrice)}/></div>
  <div className="mt-4 space-y-4">{rows.map(r=><div key={r.name}><div className="flex justify-between gap-3 text-sm tabular-nums"><strong>{r.name}</strong><span>{r.calls} 次/研究 · {money(r.calls*sessions*per)}/月</span></div><div className="h-2 bg-[#eaece4] rounded mt-2 overflow-hidden"><div className="h-full bg-[#829780]" style={{width:(100*r.calls/max)+"%"}}/></div></div>)}</div>
  <p className="mt-4 text-sm text-[#62695f]">在这个假设里，C 网页没有模型调用，但不是零运行成本。即使模型很便宜，额外的服务、评估、等待与错误处理也需要有人维护。</p>
 </Figure>;
}
function Lease(){
 const [rent,setRent]=useState(8000);
 const [transfer,setTransfer]=useState(60000);
 const [months,setMonths]=useState("6");
 const a=9500*3, b=rent*Number(months)+transfer;
 return <Figure label="03 / TWO LEASES" caption="虚构报价。押金、预付租金与转让费均占用前期现金，但并非同类费用；未计装修设备等。">
  <div className="grid sm:grid-cols-2 gap-5"><div><h3 className="font-semibold">A · 直租</h3><p className="text-sm mt-2">月租 9,500 · 押二付一</p><p className="mt-4 text-xs text-[#687369]">签约时支付</p><strong className="text-3xl tabular-nums">{money(a)}</strong></div><div><h3 className="font-semibold">B · 转让</h3><Range label="月租" value={rent} min={4000} max={16000} step={500} onChange={setRent} display={money(rent)}/><Range label="转让费" value={transfer} min={0} max={120000} step={5000} onChange={setTransfer} display={money(transfer)}/><label className="text-sm">支付方式 <select className="border border-[#d7dbcf] rounded p-1" value={months} onChange={e=>setMonths(e.target.value)}><option value="6">押三付三</option><option value="3">押二付一</option><option value="2">押一付一</option></select></label><p className="mt-4 text-xs text-[#687369]">签约时支付</p><strong className="text-3xl tabular-nums">{money(b)}</strong></div></div>
  <div className="mt-5 space-y-2">{[{k:"A",r:a,t:0},{k:"B",r:rent*Number(months),t:transfer}].map(x=><div key={x.k} className="flex items-center gap-2 text-xs"><span>{x.k}</span><div className="flex flex-1 h-5 bg-[#eeefe8] rounded overflow-hidden"><span className="bg-[#829780]" style={{width:x.r/Math.max(a,b)*100+"%"}}/><span className="bg-[#bda480]" style={{width:x.t/Math.max(a,b)*100+"%"}}/></div></div>)}</div><p className="mt-3 text-xs text-[#687369]">绿色：押金及预付租金 · 棕色：转让费</p>
 </Figure>;
}
function Coffee(){
 const [rent,setRent]=useState(8000);
 const [orders,setOrders]=useState(55);
 const [staff,setStaff]=useState(1);
 const result=calculateOperatingPlan({rent,area:40,ticket:24,unitCost:8,fee:0,staff,wage:5600,ownerPay:6000,ownerWorks:true,days:30,orders,overhead:2500,property:0,equipment:30000,fitout:1000,inventory:5000,transfer:0,depositMonths:2,prepaidMonths:1,runwayMonths:3,budget:null,storeType:"社区饮品"});
 const threshold=result.breakEvenOrders??0;
 return <Figure label="04 / WHAT DOES RENT MEAN?" caption="交互图直接调用产品的共享计算内核。示例假设：40㎡、客单24元、单笔成本8元、员工月薪5600元、店主报酬6000元、其他固定成本2500元、每月营业30天；并非真实经营预测。">
  <div className="grid sm:grid-cols-3 gap-4"><Range label="月租" value={rent} min={4000} max={16000} step={500} onChange={setRent} display={money(rent)}/><Range label="雇员（不含店主）" value={staff} min={0} max={3} onChange={setStaff}/><Range label="假设日订单" value={orders} min={0} max={120} onChange={setOrders}/></div>
  <div className="grid grid-cols-2 gap-3 mt-4"><div><p className="text-xs text-[#687369]">每日保本</p><strong className="text-3xl tabular-nums">{threshold} 单</strong></div><div><p className="text-xs text-[#687369]">假设月结余（已扣店主报酬）</p><strong className={"text-2xl tabular-nums "+(result.monthlyBalance<0?"text-[#a23d2c]":"text-[#315d46]")}>{money(result.monthlyBalance)}</strong></div></div>
  <svg viewBox="0 0 320 128" className="w-full mt-4" role="img" aria-label={"保本需要"+threshold+"单，假设销量"+orders+"单"}>{Array.from({length:Math.max(120,threshold)},(_,i)=><g key={i} transform={"translate("+(7+(i%20)*16)+" "+(5+Math.floor(i/20)*18)+")"}><path d="M0 2h9l-1 10H1Z M9 3h3v6H9" fill={i<orders?"#75916f":"#e0e3d9"} stroke={i<threshold?"#315d46":"#b9c0b3"} strokeWidth=".75"/></g>)}</svg>
  <p className="text-xs text-[#687369]">每杯代表一单，绿色填充为假设销量，深绿轮廓为保本所需单量。</p>
 </Figure>;
}
function Fieldwork(){
 const [quote,setQuote]=useState(quoteSample);
 const [checked,setChecked]=useState<string[]>([]);
 const [copied,setCopied]=useState(false);
 const parsed=parseQuoteText(quote);
 const todo=ASK_CHECKLIST_TEMPLATES.filter(x=>!checked.includes(x.id));
 const message=todo.length?"你好，想确认一下这间铺面：\n"+todo.map((x,i)=>(i+1)+". "+x.askPrompt).join("\n"):"本清单已确认，签约前请核对书面约定。";
 return <>
 <Figure label="05 / A MESSAGE FROM THE BROKER" caption="与工作台共用文字解析规则；未识别的值保持为空，实际写入账本前仍需用户确认。">
  <textarea aria-label="中介报价示例" className="w-full min-h-24 bg-[#f3f3ec] rounded p-3 text-sm leading-relaxed" value={quote} onChange={e=>setQuote(e.target.value)}/>
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-sm">{[{k:"月租",v:parsed.rent===null?"—":money(parsed.rent)},{k:"面积",v:parsed.area===null?"—":parsed.area+"㎡"},{k:"押付",v:parsed.depositMonths===null&&parsed.prepaidMonths===null?"—":"押"+(parsed.depositMonths??"?")+"付"+(parsed.prepaidMonths??"?")},{k:"转让费",v:parsed.transfer===null?"—":money(parsed.transfer)}].map(x=><div key={x.k}><p className="text-xs text-[#687369]">{x.k}</p><strong>{x.v}</strong></div>)}</div>
 </Figure>
 <p>而排烟、免租期、办证和解约条件，需要向具体的人确认。把它们列出来，问到新信息之后再回来改账。</p>
 <Figure label="06 / STILL TO ASK" caption="清单与当前产品共用八项模板；勾选不等于法律或办证核验通过。">
  <div className="space-y-2">{ASK_CHECKLIST_TEMPLATES.map(x=><label className="flex gap-2 items-start text-sm" key={x.id}><input className="accent-[#315d46] mt-1" type="checkbox" checked={checked.includes(x.id)} onChange={e=>{setCopied(false);setChecked(old=>e.target.checked?[...old,x.id]:old.filter(y=>y!==x.id))}}/><span className={checked.includes(x.id)?"line-through text-[#81877d]":""}>{x.label}</span></label>)}</div>
  <div className="mt-4 bg-[#f3f3ec] p-3 rounded text-xs whitespace-pre-line leading-relaxed">{message}</div><button type="button" className={button+" mt-3"} onClick={async()=>{try{await navigator.clipboard.writeText(message);setCopied(true)}catch{setCopied(false)}}}>{copied?"已复制":"复制问话"}</button>
 </Figure></>;
}
export default function Page(){
 const [trying,setTrying]=useState(false);
 const source=(process.env.NEXT_PUBLIC_DEMO_BASE||"")+"/sitescout-source.zip";
 const live=process.env.NEXT_PUBLIC_APP_URL||"";
 if(trying&&live)return <main className="h-dvh flex flex-col overflow-hidden"><div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2 bg-[#315d46] text-white text-sm"><button className="underline" onClick={()=>setTrying(false)}>返回笔记</button><a href={live} target="_blank" rel="noopener noreferrer" className="underline">独立打开地图</a></div><iframe title="SiteScout 真实地图工作台" src={live} className="flex-1 min-h-0 w-full border-0" allow="clipboard-write"/></main>;
 return <main className="min-h-dvh bg-[#faf8f4] text-[#303630]">
  <header className="border-b border-[#e5e4dc]"><nav className="max-w-[780px] mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4 text-sm"><a href="#top" className="font-semibold text-[#293a2e]">SiteScout</a><div className="flex gap-4 items-center"><a href={repo} className={link}>源码</a><button type="button" disabled={!live} className="text-[#315d46] disabled:opacity-50" onClick={()=>setTrying(true)}>打开地图 ↗</button></div></nav></header>
  <article id="top" className="max-w-[780px] mx-auto px-5 sm:px-8 pt-12 sm:pt-20 pb-20 text-[16px] leading-[1.85]">
   <header className="mb-12"><p className="text-xs tracking-widest text-[#697569]">PROJECT NOTES / 2025–2026</p><h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-[#222b23]">Making SiteScout</h1><p className="mt-4 text-lg text-[#62695f]">开一家小店之前</p></header>
   <section className="space-y-5 mb-14"><h2 className={heading}>01 / 两次 SiteScout</h2>
    <p>去年有个朋友第一次开店，选址的时候遇到了不少困难。我恰好知道一些商业选址的方法，就和他一起做了些研究。后来把这套流程抽象出来，交给 AI 执行，再做了一个小程序。输入一个地点和经营方向，系统就能围绕周边业态、交通和消费人群展开研究，得到一份分析结果。</p>
    <p>小程序上线二十来天，积累了 400 多位点击使用的用户，当时还挺有成就感。一个月左右，因为 AI 应用的合规问题被下架，项目就搁置了。</p>
    <div className="border-y border-[#dedfd5] py-4 flex gap-8 items-baseline"><strong className="text-3xl tabular-nums">400+</strong><span className="text-sm text-[#697569]">2025 年小程序短期使用记录（作者回顾，非留存或付费数据）</span></div>
    <p>今年重新打开项目，过去需要一套专门工作流的事情，通用 AI 已经能完成不少。当专业能力可以被 AI 取代，我们还需要为它设计怎样的产品？</p>
    <p>第一版从专业方法出发，是一个抽象工具。第二版想从使用它的人出发，做一个用户产品。</p>
   </section>
   <section className="space-y-5 mb-14"><h2 className={heading}>02 / 人们是怎么找铺的？</h2>
    <p>这次我回到去年的种子用户，想办法联系他们进行访谈和复盘，也找房东、中介聊了聊。目标人群逐渐明确：为了谋生而开店的人、想做副业的人，以及经营经验有限的小店经营者。三者并不互斥，钱和时间都是他们需要认真考虑的东西。</p>
    <p>公开材料也提供了一些线索。有人拿三十万元考虑做副业，纠结请人还是让父母看店；有人原计划投入四万元，最后却花了十万元。除了选址，谁来经营、开店前要拿出多少钱、出了问题怎样退出，都需要考虑。</p>
    <p className="text-xs text-[#687369]">补充阅读：<a className={link} href="https://cn.v2ex.com/t/984574">30 万元本金，开什么店</a> · <a className={link} href="https://www.jiemian.com/article/7080154.html">小店经营者访谈</a> · <a className={link} href="https://www.yicai.com/news/101905719.html">关店与经营成本</a>。上述案例为案头资料，不是本项目的访谈样本；访谈人数及逐条反馈未在此公布。</p>
    <p>找铺的过程很零碎：看地图、扫街、问中介、拿报价、算账，再去看另一间。地图平台有地理数据，商业平台有消费数据，中介有具体铺源。个人开发者很难在这些资源上与他们竞争。</p>
    <p>不过，从看中一间铺子到签下合同，仍有许多事情需要经营者自己想清楚。SiteScout 可以从这里开始。</p>
   </section>
   <section className="space-y-5 mb-14"><h2 className={heading}>03 / SiteScout 还可以是什么？</h2>
    <p>我和 AI 推演过一个类似经营游戏的城市探索方案：在地图上选择一个地方，由 AI 提出几种生意，再继续探索。这很有趣，不过对于已经找铺很久、希望尽快获得收入的人，未必是最需要的体验。</p>
    <p>如果让 AI 直接替人研究呢？我也想过一个生意参谋，从看铺、经营建议延伸到风水、门头和生意改善。问题在于，模型再强，也不会凭空知道一家铺子的真实租金、客流或销量。考虑到用户的需求与产品成本，我最后比较了三条路线。</p>
    <Routes/>
    <p><strong>A，全 AI Agent。</strong>如果只是让 AI 完成所有研究，为什么不直接用豆包？我没有更好的基础模型，也没有独家的商业数据，很难证明一个独立应用在这条路上有优势。</p>
    <p><strong>B，AI + GUI。</strong>这是很常见的做法。不过我不太喜欢在传统软件旁边简单加一个聊天框：如果没有明确的新能力，两套交互和模型服务的维护并不划算。做得好的混合界面当然不是这样。</p>
    <p><strong>C，Skill + GUI。</strong>把相对稳定的专业能力抽出来，AI 可以调用，人也可以直接操作。半 AI，半参数化。没有 AI 的时候，少了自然语言理解和主动研究，但核心工具依然能用。</p>
    <Economics/>
    <p>模型成本只是其中一部分。对于低频、对价格敏感的产品，我还需要考虑长期维护、响应时间和错误的代价。当前选择 C，并不意味着它已经被证明更便宜或更好用，而是它能在没有模型服务的条件下先交付一个可用的工具。</p>
   </section>
   <section className="space-y-5 mb-14"><h2 className={heading}>04 / 聚焦几个具体的问题</h2>
    <p>城市漫游、自动推荐生意、空间改造先放一放。把产品缩到三件事：算成本、看场地、租赁避坑。</p>
    <h3 className="font-semibold text-lg">算成本</h3><p>一间月租 9,500 元的直租铺，和一间月租 8,000 元但需要 6 万元转让费的铺子，哪间更容易开起来？如果前者押二付一，后者押三付三，后者签约时反而要多拿出 79,500 元。</p>
    <Lease/>
    <p>再假设一杯咖啡卖 24 元，单笔变动成本 8 元。房租每月增加 4,000 元，就需要多卖 250 杯才能抵消。这比预测一家店的收入更容易拿去和现实对照。</p>
    <Coffee/>
    <p>店主自己的报酬也单独算。对于谋生或副业的人，在店里投入的时间不应该默认免费。</p>
    <h3 className="font-semibold text-lg">看场地</h3><p>保留地图，是为了将这笔账与一个实际地点联系起来。周边的住宅、交通与商铺样本可以帮助观察，但不能直接换算成销量。单店就可以完成一次研究；如果有另一间候选铺，比较各自的投入与保本条件即可。</p>
    <div className="border-l-2 border-[#a5b39c] pl-4 text-sm leading-relaxed"><p>桌面面板固定 420 像素，两店比较也不加宽；手机用可收起的底部面板。代价是部分参数需要展开查看，换来地图仍能被操作。</p><button type="button" disabled={!live} onClick={()=>setTrying(true)} className={link+" mt-2 disabled:opacity-50"}>当前地图界面 ↗</button></div>
    <h3 className="font-semibold text-lg">租赁避坑</h3><p>中介发来的报价不一定是表格。让程序提取已知条件，经确认后填入账本，省得在路边重新输入一遍。</p>
    <Fieldwork/>
    <h3 className="font-semibold text-lg mt-8">Roadmap / 优先级</h3>
    <div className="border-y border-[#dedfd5] divide-y divide-[#dedfd5] text-sm leading-relaxed">
     <div className="py-4 grid grid-cols-[65px_1fr] gap-3"><strong>P0 · 已交付</strong><div>算成本、看场地、报价回填、租赁清单、两铺比较；Skill 和共享计算内核。先让已有候选铺位的人可以独立完成一次测算。</div></div>
     <div className="py-4 grid grid-cols-[65px_1fr] gap-3"><strong>P1 · 验证</strong><div>15 个真实案例、10 名目标用户（计划）。观察能否理解参考值、修改真实租金、识别漏项并自主比较；再判断 OCR、持续记录是否必要。</div></div>
     <div className="py-4 grid grid-cols-[65px_1fr] gap-3"><strong>Later</strong><div>主动研究 Agent、自动找铺、门店改善、城市探索。先验证新增价值及数据可得性，不承诺开发时间。</div></div>
    </div>
    <p className="text-xs text-[#687369]">12 月 2 日的<a className={link} href={repo.replace("/tree/","/blob/")+"/docs/release-map-analysis.md"}>交付记录</a>记载 46 项测试通过；下一阶段样本量来自<a className={link} href={repo.replace("/tree/","/blob/")+"/docs/milestones.md"}>里程碑计划</a>。工程测试不等于用户验证。未来优先级为本文整理的建议。</p>
   </section>
   <section className="space-y-5 mb-12"><h2 className={heading}>05 / AI 时代还需要 GUI 吗？</h2>
    <p>假如我告诉 AI：“我看中一间四十平方米的铺子，月租八千，想做咖啡外带。” AI 很适合理解这句话、提取条件、调用工具。但接下来如果要反复试不同的房租、人手和销量，直接拖动参数可能更方便。</p>
    <Figure label="07 / ONE ENGINE, TWO INTERFACES" caption="当前网页与 Skill 共用确定性计算内核。图示为能力调用关系，不代表外部对话状态与网页实时同步。">
     <svg viewBox="0 0 320 166" className="w-full" role="img" aria-label="人通过GUI，外部Agent通过Skill使用同一个计算内核"><rect x="5" y="5" width="145" height="43" rx="5" fill="#e4e9dd"/><rect x="170" y="5" width="145" height="43" rx="5" fill="#e4e9dd"/><text x="77" y="22" textAnchor="middle" fontSize="12" fill="#315d46">Human</text><text x="77" y="37" textAnchor="middle" fontSize="10" fill="#315d46">地图 / GUI</text><text x="242" y="22" textAnchor="middle" fontSize="12" fill="#315d46">Agent</text><text x="242" y="37" textAnchor="middle" fontSize="10" fill="#315d46">自然语言 / Skill</text><path d="M77 48V79H160V101M242 48V79H160" stroke="#829780" strokeWidth="1.5" fill="none"/><rect x="5" y="101" width="310" height="55" rx="5" fill="#315d46"/><text x="160" y="124" textAnchor="middle" fontSize="13" fill="white">Shared Engine</text><text x="160" y="142" textAnchor="middle" fontSize="10" fill="white">经营条件 / 确定性计算</text></svg>
     <div className="grid grid-cols-2 gap-4 text-sm mt-2"><div><strong>GUI</strong><p>修改参数，实时计算。</p></div><div><strong>Skill</strong><p>理解条件，调用计算，提示核实。</p><a className={link} href={repo.replace("/tree/","/blob/")+"/skills/sitescout/SKILL.md"}>查看 Skill 定义 ↗</a></div></div>
    </Figure>
    <p>AI 参与调研、沙盘推演与实现；我负责确定服务对象、取舍、交互方式和验收。网页里的地图查询、报价解析、计算与反馈由程序完成，不需要模型密钥。外部 Agent 可以根据 Skill 的规则组织研究、调用内核并解释结果。现实条件和最后的决定仍然需要使用者确认。</p>
    <p>这次并没有完成一个自主调查城市的 Agent。对于同一任务，究竟是对话还是直接操作更好，需要用相同案例去测：任务完成时间、输入次数、条件识别错误、计算正确性，以及用户能否解释结果。先记录，不给自己预设赢家。</p>
    <p>如果再做一次，我想更早拿着可操作的账本回到种子用户身边。一个人知道自己每天需要卖多少单之后，会不会因此去核实一些之前没有想到的事情？这比多加一个 AI 功能更值得验证。</p>
   </section>
   <footer className="border-t border-[#dedfd5] pt-6 text-sm text-[#687369] space-y-3"><div className="flex flex-wrap gap-4"><button type="button" disabled={!live} className={link+" disabled:opacity-50"} onClick={()=>setTrying(true)}>网页体验</button><a className={link} href={repo}>GitHub</a><a className={link} href={source} download>下载源码</a><a className={link} href={repo.replace("/tree/","/blob/")+"/docs/deployment.md"}>本地运行</a></div><p className="text-xs">2026.12 · 经营数字与模型费用为可改假设；无真实客流或盈利预测。当前网页不支持跨次保存，照片仅本地预览。研究、交付及待验证事项分别标注。</p></footer>
  </article>
 </main>;
}
