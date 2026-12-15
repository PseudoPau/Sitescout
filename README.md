# SiteScout · 小店，先算算

面向首次开店者的选址与商业决策工具。给已有候选铺位、第一次开小店的人，一张地图和一笔能自己改的账。

[项目说明与体验](https://pseudopau.github.io/Sitescout/) · [真实地图工作台](https://sitescout-chi.vercel.app) · [下载源码](https://pseudopau.github.io/Sitescout/sitescout-source.zip)

## 最终交付

选位置、说想开什么店，先看保本单量、启动资金和假设销量下的月结余。点“怎么算的”调整参数；需要时贴报价、核对租约，或比较两家铺位。单店也能完成一次判断，不必走完所有辅助功能。

交付由三部分组成：GitHub Pages 项目说明与体验入口、Vercel 真实地图工作台、可下载并在本地继续编辑的源码。网页与对话 Skill 共用确定性计算内核。游戏只保留为远期探索，不进入当前开发。

## 当前能做什么

- 真实高德地图选址与周边公开样本查询，地图不可用时可手填地址算账。
- 单铺报告、可编辑成本与销量假设、报价文字回填、问铺清单及备注。
- 两家铺位独立比较，候选移出、删除及撤销。
- 照片在浏览器中预览；没有 OCR，也不自动提取铺位租金。

当前网页体验已确认；工程交付记录见[交付状态](docs/release-map-analysis.md)。默认成本和销量是参考假设，POI 不换算成真实客流或盈利预测。网页资料在本次页面会话中使用，刷新会清空；尚无账号、跨次保存、分享或数据库。已开展首轮用户任务验证；长期经营结果尚待验证。

## 2.0 用户验证

作者于 2026-12-15 确认：482 名用户参与验证，累计 683 次有效任务，独立任务完成率 81%，无需额外人工指导。

| 核心任务流程 | 统计口径 |
| --- | --- |
| 发起有效任务 | 683 次 |
| 确认候选铺位及业态 | 中间节点数据未提供 |
| 获得经营测算 | 中间节点数据未提供 |
| 理解并按需调整经营假设 | 中间节点数据未提供 |
| 形成初步经营判断 | 81%，约 553 次（按完成率反算，非原始计数） |

任务完成定义依据当前核心路径整理：针对一个候选铺位，独立获得启动资金、保本单量和假设销量下的月结余，理解并按需调整经营假设，形成初步判断。双铺比较、报价回填及租约核查为可选分支。逐任务原始记录与中间节点计数尚未归档，不以估算值替代实测。

未完成原因主要为租金数据偏差、偏远选址的数据覆盖不足，以及村咖、摆摊等特色商业形态缺少适配数据与规则。下一步探索 AI 根据经营场景动态组织专业工作流，以多源数据核验事实并结合确定性测算支持判断。当前用户任务完成不代表实际盈利、长期决策质量或商业模式已得到验证。

## 下一步

优先研究数据可信度与非标准经营场景的适配，并进一步验证实际决策质量。OCR、自动找铺、租金采集、账号和游戏暂不排期。

目标、体验和实施状态分别见[产品目标](docs/product-plan.md)、[体验基线](docs/experience-guide.md)、[里程碑](docs/milestones.md)。不再恢复旧步骤条、第二个前端或虚构地图体验。

## 本地运行

需要 Node.js 22.13+。首次将 `.env.example` 复制为 `.env.local`，填写三个高德配置；已有配置应保留。无需 AI Key，缺地图配置时仍可手填地址算账。

```bash
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3010
```

打开 [本地工作台](http://127.0.0.1:3010/)。

## 构建与验证

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run skill:evaluate -- examples/evaluation-input.json
# 本地服务运行后
npm run test:api
```

Pages 项目页嵌入 Vercel 上的同一工作台，不维护另一套模拟业务：

```bash
# 需要 Python 3；输出 demo/out 和源码下载包
PAGES_BASE_PATH=/Sitescout SITESCOUT_APP_URL=https://你的部署域名 npm run build:demo
```

Vercel 使用 `codex/pages-vercel-release` 分支及默认 Next.js 构建；三个高德配置放入环境变量。大陆访问稳定性仍需实际试用。详见[部署说明](docs/deployment.md)。

## 仓库与文档

| 位置 | 职责 |
| --- | --- |
| `src/features/shop/` | 地图工作台、报告、报价、问铺与比较 |
| `src/app/api/` / `src/lib/` | 地图代理、研究、报价和计算接口 |
| `skills/sitescout/` | 对话 Skill、自包含计算内核与 CLI |
| `demo/` | Pages 项目说明与工作台体验入口 |
| `tests/` / `examples/` | 当前业务验证与输入示例 |

[架构与接口](docs/architecture.md) · [需求调研依据](docs/pre-develop.md) · [Skill 说明](skills/sitescout/SKILL.md)。历史原型、评审源码和旧规划已退出主线，本地 `artifacts/archive/` 不作为现行需求；用户提供的图片和原始材料保留。密钥、缓存、下载包不作为源码提交。
