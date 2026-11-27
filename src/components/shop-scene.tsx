"use client";

import type { Decision, MonthResult, Setup } from "@/types/simulation";

function Person({ x, y, color, delay = 0, walking = false }: { x: number; y: number; color: string; delay?: number; walking?: boolean }) {
  return <g className={walking ? "customer walking" : "customer"} style={{ animationDelay: `-${delay}s` }}>
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="24" rx="9" ry="3" fill="#203b3225" />
      <path d="M-4 10v12m8-12v12" stroke="#385044" strokeWidth="4" strokeLinecap="round" />
      <rect x="-7" y="-7" width="14" height="21" rx="6" fill={color} />
      <circle cy="-14" r="7" fill="#eec7a1" />
      <path d="M-7-17q7-11 14 0" fill="#3d4037" />
    </g>
  </g>;
}

export default function ShopScene({ decision, setup, latest, month, active, shopName = "青禾" }: {
  decision: Decision; setup: Setup; latest?: MonthResult; month: number; active: boolean; shopName?: string;
}) {
  const workers = decision.staff + (setup.ownerHours > 0 ? 1 : 0);
  const queue = latest ? Math.min(5, Math.ceil(latest.lost / Math.max(1, latest.demand) * 8)) : decision.staff === 0 ? 5 : 2;
  const signName = shopName.trim().slice(0, 12) || "小店";
  return <div className={`shop-scene ${active ? "is-active" : ""}`}>
    <div className="scene-label"><span className="live-dot" />{active ? "小店营业中" : "你的一间小店"}<span>动画为模拟表达</span></div>
    <svg viewBox="0 0 900 600" role="img" aria-label={`咖啡小店，${workers} 位参与经营，${queue} 人排队；顾客为模拟表达`}>
      <defs>
        <linearGradient id="ground" x2="0" y2="1"><stop stopColor="#edf0df" /><stop offset="1" stopColor="#d8e3d2" /></linearGradient>
        <linearGradient id="wall" x2="0" y2="1"><stop stopColor="#fff5df" /><stop offset="1" stopColor="#f0dfc0" /></linearGradient>
        <linearGradient id="window" x2="1" y2="1"><stop stopColor="#a7c5b3" /><stop offset="1" stopColor="#d5e4c7" /></linearGradient>
        <filter id="shadow"><feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#183c2b" floodOpacity=".13" /></filter>
      </defs>
      <ellipse cx="461" cy="520" rx="315" ry="47" fill="#87a88c" opacity=".15" />
      <g filter="url(#shadow)">
        <path d="M95 368 442 180 814 367 465 565Z" fill="#c6d6bd" />
        <path d="M95 368v15l370 197v-15Z" fill="#9bb899" />
        <path d="M465 565v15l349-198v-15Z" fill="#acc4a7" />
        <path d="M95 368 442 180 814 367 465 565Z" fill="url(#ground)" />
        <path d="m106 406 365 173 323-177-63-32-265 143-299-155Z" fill="#e6e3d2" />
        <path d="m123 427 337 161m82-81 232-129" stroke="#d1d3bf" strokeWidth="2" strokeDasharray="9 14" />
        <path d="M230 350 441 235 666 349 455 468Z" fill="#e2c394" />
        <path d="m230 350 211-115v-163L230 184Z" fill="url(#wall)" />
        <path d="m441 235 225 114V187L441 72Z" fill="#e8d5b3" />
        <path d="m226 185 215-116 231 116-11 17L442 92 236 202Z" fill="#28594b" />
        <path d="m267 205 118-63v95l-118 63Z" fill="url(#window)" stroke="#6e9278" strokeWidth="5" />
        <path d="m325 174v95m-57-22 117-63" stroke="#e9efda" strokeWidth="4" />
        <path d="m477 143 143 73v32l-143-73Z" fill="#376852" />
        <text x="520" y="183" transform="rotate(27 520 183)" fontSize={signName.length > 7 ? 15 : 20} letterSpacing="2" fill="#fff4d5">{signName}</text>
        <path d="m473 220 141 72v39l-141-72Z" fill="#8ca989" />
        <path d="m481 225 127 65" stroke="#e9efd9" strokeWidth="3" />
        <path d="m441 240 143 74-139 77-144-75Z" fill="#eee2c4" />
        <path d="m301 316v47l144 75v-47Z" fill="#bc8a5c" />
        <path d="m445 391 139-77v47l-139 77Z" fill="#d2a976" />
        <path d="m301 316 144 75 139-77" fill="none" stroke="#faf0d8" strokeWidth="7" />
        <path d="m328 291 43-23 53 27-43 24Z" fill="#6b8072" />
        <path d="m328 291v-33l43-23v33Z" fill="#d3d8cb" />
        <path d="m371 235 53 27v33l-53-27Z" fill="#829285" />
        <path d="m338 264 23-12" stroke="#355245" strokeWidth="7" />
        <path d="m400 281v12" stroke="#384c40" strokeWidth="4" />
        <path d="m396 294 10 5" stroke="#795d42" strokeWidth="3" />
        <path className="steam" d="m399 246q-8-8 0-16m8 20q-8-8 0-16" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
        <path d="m503 310 30-16 20 11-30 16Z" fill="#dfd8b9" />
        {[0,1,2].map(i=><g key={i} transform={`translate(${478+i*17} ${323+i*9})`}><path d="m0 0 10-5 9 4-10 5Z" fill="#fff" /><path d="m0 0v12l9 5V4Z" fill="#faf3dc" /><path d="m9 4 10-5v12l-10 6Z" fill="#d2cfb2" /></g>)}
        {workers>0 && <Person x={453} y={269} color="#3b7461" />}
        {workers>1 && <Person x={526} y={284} color="#d2905c" />}
        {workers>2 && <Person x={400} y={244} color="#88a292" />}
        <path d="m574 420 52-28 25 13-52 29Z" fill="#244a3d" />
        <path d="m574 420v49l25 13v-48Z" fill="#315a47" />
        <path d="m599 434 52-29v49l-52 28Z" fill="#476c51" />
        <text x="605" y="444" transform="rotate(-28 605 444)" fontSize="15" fill="#f9e9bc">¥{decision.price}</text>
        <path d="m181 358 0-65m-15 10q15-40 30-5" stroke="#8d9e69" strokeWidth="8" strokeLinecap="round" />
        <ellipse cx="182" cy="348" rx="21" ry="11" fill="#b27c53" /><path d="m161 348 7 31q14 10 28 0l7-31" fill="#cb986b" />
        <circle cx="183" cy="286" r="30" fill="#789d6c" /><circle cx="166" cy="296" r="21" fill="#94b683" />
        {setup.fitout==="standard" && <g><path d="m269 388 41-22 36 19-41 22Z" fill="#f2d3a0" /><path d="M306 407v35" stroke="#9b7652" strokeWidth="5" /><circle cx="292" cy="399" r="9" fill="#819a76" /></g>}
        <path d="m723 376v-90" stroke="#8e9d6c" strokeWidth="6" />
        <circle cx="723" cy="278" r="33" fill="#789a6e" /><circle cx="741" cy="289" r="26" fill="#95ad7c" /><circle cx="707" cy="294" r="23" fill="#9eb888" />
      </g>
      {Array.from({length:queue},(_,i)=><Person key={i} x={500+i*28} y={424+i*14} color={["#d28059","#678a9e","#c7ae60","#8b817c","#b9848c"][i]} delay={i} />)}
      <g className="walker walker-a"><Person x={252} y={432} color="#ce9f5f" walking delay={0} /></g>
      <g className="walker walker-b"><Person x={670} y={382} color="#749886" walking delay={4} /></g>
      {decision.marketing && <g><path d="m216 390v48m35-35v48" stroke="#775d41" strokeWidth="4" /><path d="m213 390 41 20v35l-41-21Z" fill="#e99a62" /><text x="219" y="416" transform="rotate(27 219 416)" fontSize="13" fill="white">今日推荐</text></g>}
      <g className="speech-bubble"><rect x="583" y="348" width="115" height="38" rx="19" fill="white" /><text x="600" y="372" fontSize="15" fill="#3c5846">{queue>3?"等一会儿再来":"一杯带走，谢谢"}</text></g>
      <text x="80" y="558" fill="#6c816a" fontSize="14">{month ? `第 ${month} 个月 · ${setup.profile==="community"?"社区":"办公"}情景` : "还没开门，先想想怎么经营"}</text>
    </svg>
    <div className="scene-bottom"><span>☕ 售价 ¥{decision.price}</span><span>{decision.staff} 位雇员 · 老板每周 {setup.ownerHours} 小时</span></div>
  </div>;
}
