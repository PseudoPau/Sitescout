# 当前架构

2026-12-02 · 单一Next.js应用，无账号和数据库。

| 位置 | 职责 |
| --- | --- |
| `src/app/page.tsx` | 正式页面入口 |
| `src/features/shop/` | 工作台、单店报告、参数、算账表、报价、问铺与比较 |
| `src/features/shop/lib/workspace.ts` | 默认经营条件、铺位状态、比较／删除、研究回填与策略撤回 |
| `src/components/location-map.tsx` | 真实高德地图、标点操作、视口避让和样本疏排 |
| `src/types/` | 前后端共用地图及报价数据类型 |
| `src/lib/` | 供应商查询、安全代理、请求校验与报价规则提取 |
| `skills/sitescout/scripts/` | 唯一计算内核与四类业态／四档地区参考模型 |
| `tests/` | 内核、当前铺位状态、接口与降级测试 |

网页先用同一内核即时计算，再防抖请求服务端校验；断网保留本地结果。未另起一套公式。经营计划、计算结果及地图类型直接复用公共定义。

## 状态与来源

看过的铺位、当前铺位、两个比较成员分别管理。每铺独立保留参数、来源、清单、备注和观察。研究绑定铺位与版本；移动后旧响应作废，地区参考值不覆盖手填或报价。换经营做法不改位置、租金和单量，撤回只还原该次策略字段。

所有状态只在页面内存；每铺最多3张、每张10MB照片，仅本地对象URL预览。退出页面释放URL。前端不含演示地图或模拟研究响应。

## 接口

| 接口 | 行为 |
| --- | --- |
| `GET /api/config` | 启用状态和公开JS Key；不返回服务端密钥 |
| `POST /api/research` | 地址／逆编码、500米内场所与相关店样本、2公里内公开咨询机构；校验坐标半径，处理歧义与部分失败 |
| `POST /api/evaluate` | 校验并执行共用确定性内核 |
| `POST /api/quote` | 提取报价文字，不读取图片、不补造缺失字段 |
| `/_AMapService/*` | 重写到同源安全代理，限定供应商域名、路径和超时 |

配置见 `.env.example`。研究缓存10分钟，单进程每小时最多60次新查询；多实例不共享限流。无密钥／查询失败仍可手填算账。公开地点不是完整店数，更不是客流预测。

## 部署与密钥配置

当前需部署完整Next.js服务。GitHub Pages只托管静态文件，无法运行现有POST接口、动态配置和安全代理；仅配置GitHub Secrets也不会产生后端。完整服务部署于 Vercel，Pages 只做介绍与内嵌体验入口。[GitHub说明](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

由项目维护者统一配置，普通用户不需要提供Key。

| 配置 | 本地位置 | 线上位置与用途 |
| --- | --- | --- |
| `AMAP_JS_KEY` | 根目录`.env.local` | 托管项目环境变量；通过`/api/config`向浏览器提供，仅此项可公开 |
| `AMAP_JS_SECURITY_CODE` | 同上 | 服务端环境变量；地图同源代理注入，不下发浏览器 |
| `AMAP_WEB_SERVICE_KEY` | 同上 | 服务端环境变量；地址、周边资料查询，不下发浏览器 |

若选Vercel，在项目Settings → Environment Variables配置，按Preview、Production区分；后两项使用Secret类型。更改后重新部署。上线域名确定后，在高德控制台配置JS Key域名白名单，预览域名也要匹配；安全密钥继续走代理。[Vercel配置](https://vercel.com/docs/environment-variables)、[高德安全密钥](https://lbs.amap.com/api/javascript-api-v2/guide/abc/jscode)

**AI当前未接入，不需要Key。** 将来确定供应商和用途后，再实现服务端AI接口并增加`AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`等配置；这些名称是预留方案，现在填写不会启用功能。由后端调用模型，网页不存密钥、不直连供应商；上线前为该接口设置调用限额和超时。公开页面不展示密钥设置表单。

静态示例位于 `demo/`，通过 iframe 嵌入 Vercel 上的同一真实地图工作台，不复制业务界面与跨域接口。完整服务仍由 Vercel 或本地 Next.js 承载。发布与源码下载见 [部署说明](deployment.md)。
