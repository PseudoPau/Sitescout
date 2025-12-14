# Project: SiteScout v3.5 (商家选址探针) - CN Edition

## 1. Core Concept & Philosophy (核心理念)
**SiteScout** 是一个为缺乏经验的实体店创业者设计的**反向选址计算器**。
* **Slogan:** "不教你赚钱，只教你不赔死。" (我们界定的是财务生存边界)
* **The Paradigm Shift (逆向逻辑):**
    * ❌ **传统思维:** 输入房租 -> 计算回报率 (ROI)。
    * ✅ **SiteScout 思维:** 输入总预算 -> 扣除沉没成本 -> **反推你能承受的最高房租 (Max Rent)**。
* **AI Persona:** 严厉的财务顾问 (Cruel Consultant)。它不讨好用户，只提供冰冷的红线和风险预警。

## 2. User Flow (用户路径)
1.  **Touch (触点):** 用户打开 Web (Next.js)，秒开全屏地图 (高德地图)。
2.  **Anchor (锚定):** 拖动地图大头针，锁定意向开店位置。
3.  **Input (极简输入):**
    * **业态:** 选择或输入 (如 "咖啡", "剧本杀")。
    * **总预算:** 核心硬约束 (如 300,000 元)。
    * **开关:** 是否接受转让费 (是/否)、设备档次 (标准/极简)。
4.  **Diagnosis (诊断输出):**
    * **房租红线 (Max Rent):** "你每天每平米房租不能超过 X 元"。
    * **流量通缉令 (Traffic Warrant):** "每天必须有 X 人进店才能保本"。
    * **风险色卡:** 红 (必死) / 黄 (高危) / 绿 (安全)。
5.  **Insight (毒舌点评):** 点击 "分析" 按钮，DeepSeek AI 基于周边 POI (星巴克/沙县小吃) 生成犀利的选址评价。

## 3. The Logic Layers (核心逻辑层)
* **L1 - Location (城市修正):**
    * 基于 GPS 自动判断城市等级 (一线 1.2 / 二线 1.0 / 下沉 0.6)。
    * **Brand Radar (富裕指数):** 扫描周边 500m POI。
        * *Tier S:* 星巴克/Lululemon (高租金, 高转化)。
        * *Tier A:* 瑞幸/全家 (中租金, 刚需流)。
        * *Tier B:* 五金店/沙县 (低租金, 路过流)。
* **L2 - Sunk Cost (沉没成本):**
    * 优先扣除硬装、设备、押金和**防御性冻结资金** (转让费缓冲)。
* **L3 - Survival Math (生存倒推):**
    * `流动资金 = 总预算 - 沉没成本`。
    * 基于流动资金支撑 6 个月的假设，反推 **Max Rent**。
* **L4 - Traffic (流量倒推):**
    * 基于房租和毛利，计算 **保本所需客流**。

## 4. Technical Strategy (CN Native & Local-First)
> 基于 PRD Section 8 的最终决策，本项目采用 **"纯前端 + 国产化"** 架构。

* **App Architecture:**
    * **Framework:** Next.js 14 (App Router) - 纯前端模式。
    * **Database:** **None.** 采用 `Local-First` 策略。
    * **Persistence:** 数据存储在 `localStorage` (via Zustand persist)。
    * **Sharing:** 结果通过 URL 参数分享 (e.g. `?budget=30w&city=shanghai`)。
* **External Services (China Optimized):**
    * **Map Engine:** **高德地图 (AMap) JS API 2.0** (无坐标偏移，POI 数据最全)。
    * **AI Engine:** **DeepSeek-V3** (国内直连，低成本，强逻辑)。
    * **Analytics:** **Baidu Tongji** 或 **PostHog (Proxy)** (前端埋点驱动体验优化)。
* **UI/UX Vibe:**
    * **Mobile First:** 专为手机浏览器/微信内嵌页设计。
    * **Style:** 工业风 (Industrial)，高对比度 (红/绿/黑)，信息密度高但布局清晰。
    * **Components:** Shadcn/UI + Tailwind CSS。

## 5. Key Constraints (关键约束)
1.  **No Backend:** 不要尝试连接 Supabase 或任何 SQL 数据库。一切逻辑在客户端完成。
2.  **Performance:** 地图拖动必须流畅，计算必须毫秒级响应。
3.  **Safety:** AI 的输出必须经过 "Hard Lock" (硬锁) 规则校验，防止输出离谱的房租建议。
4.  **Localization:** 所有的文案、货币单位 (CNY)、地图服务必须针对中国大陆环境优化。