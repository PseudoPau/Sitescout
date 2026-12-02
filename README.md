# SiteScout · 小店，先算算

给已有候选铺位、第一次开小店的人，一张地图和一笔能自己改的账。

[项目说明与体验](https://pseudopau.github.io/Sitescout/) · [真实地图工作台](https://sitescout-chi.vercel.app) · [下载源码](https://pseudopau.github.io/Sitescout/sitescout-source.zip)

选位置、说想开什么店，先看保本单量、启动资金和假设销量下的月结余。点「怎么算的」调整参数；需要时贴报价、核对租约，或比较两家铺位。当前网页体验已确认，后续以此为基线。

## 本地运行

需要 Node.js 22.13+。将 `.env.example` 复制为 `.env.local`，填写三个高德配置；缺密钥时仍可手填地址算账。

```bash
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3010
```

打开 [本地工作台](http://127.0.0.1:3010/)。刷新会清空本页资料；照片只在浏览器预览，暂无 OCR。成本与销量默认值是参考假设，地图样本不换算成真实客流或盈利预测。

## 在线体验与源码下载

GitHub Pages 发布项目介绍和真实地图体验入口，嵌入 Vercel 上的同一工作台。点「试算一家店」可调参数、贴报价、比较两家铺位；点「下载源码」获得同版代码，在本地继续编辑。体验与本地编辑共用同一套代码。

```bash
# 构建静态示例（需要 Python 3；输出 demo/out）
PAGES_BASE_PATH=/Sitescout SITESCOUT_APP_URL=https://你的部署域名 npm run build:demo
```

真实地图工作台部署到 Vercel：导入本仓库，选择 `codex/pages-vercel-release` 分支，保留默认 Next.js 构建。三个高德配置放在项目 Settings → Environment Variables，重新部署后生效；无需 AI Key。详细步骤见[部署说明](docs/deployment.md)。

## 工程检查

```bash
npm run lint
npm run typecheck
npm test
npm run build
# 本地服务运行后
npm run test:api
```

网页、服务端与 [Skill](skills/sitescout/SKILL.md) 共用确定性计算内核。Skill 输入示例：

```bash
npm run skill:evaluate -- examples/evaluation-input.json
```

## 文档

- [产品目标](docs/product-plan.md)
- [当前流程、体验与文案](docs/experience-guide.md)
- [架构与接口](docs/architecture.md)
- [需求调研依据](docs/pre-develop.md)
- [里程碑与下一步](docs/milestones.md)
- [交付状态与清理记录](docs/release-map-analysis.md)

旧评审源码、过期规划和原型已退出主线，本地归档位于 `artifacts/archive/`，不作为现行需求。
