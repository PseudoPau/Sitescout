# SiteScout

面向首次开店者的选址与商业决策工具。  
*A site-selection and business decision tool for first-time shop owners.*

[项目介绍与体验 / Project site and demo](https://pseudopau.github.io/Sitescout/) · [发布版源码 / Release source](https://github.com/PseudoPau/Sitescout/tree/codex/pages-vercel-release) · [Atlas](https://pseudopau.github.io/Atlas/)

## 产品想法 / Product concept

1.0 将专业选址分析抽象为自动化工作流；2.0 围绕已有候选铺位的首次开店者重新设计产品。

开店选址从预算出发，扣除装修、设备等前期投入，反推可以承受的租金与保本所需客流。通过地图、经营假设和 AI 辅助分析，让选址决策中的条件可以比较和调整。

Start with a budget, account for setup costs, and work backward to affordable rent and break-even demand. Explore locations and business assumptions with AI assistance.

## 当前状态 / Status

2.0 已发布地图工作台与共享计算 Skill。482 名用户参与验证，累计 683 次有效任务，独立任务完成率 81%。任务完成口径、能力缺口与下一步方向见[发布版验证记录](https://github.com/PseudoPau/Sitescout/blob/codex/pages-vercel-release/README.md#20-用户验证)。当前网页采用确定性计算，AI 动态组织工作流及多源数据核验为后续探索；长期经营结果尚未验证。

Version 2.0 has shipped a map workspace and a shared calculation skill. In author-reported validation, 482 users initiated 683 valid task attempts, with an 81% independent completion rate. Long-term business outcomes remain unvalidated.

## 本地启动 / Getting started

当前发布版运行方式见[发布分支](https://github.com/PseudoPau/Sitescout/tree/codex/pages-vercel-release)。以下为历史主线启动方式。

```bash
npm install
npm run dev
```

打开 / Open http://localhost:3000.

产品方案 / Product brief: [docs/project_context.md](docs/project_context.md)
