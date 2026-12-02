# 部署与本地编辑

项目说明：[GitHub Pages](https://pseudopau.github.io/Sitescout/)；真实地图：[Vercel](https://sitescout-chi.vercel.app)。

## GitHub Pages：默认展示入口

- 内容：项目介绍、真实地图互动体验、同版源码 ZIP。
- `demo/` 是薄入口，嵌入 Vercel 上的同一工作台；无需复制页面或拆分跨域接口。
- 地图和周边查询使用真实高德 API，计算由 Vercel 的现有接口完成。密钥只放平台环境变量；浏览器用 JS Key 可见，服务端 Key 与安全密钥不发到客户端。
- `npm run build:demo` 输出 `demo/out`；项目路径通过 `PAGES_BASE_PATH=/Sitescout` 设置，`SITESCOUT_APP_URL` 填 Vercel 正式域名（公开网址，不是密钥）。
- GitHub Settings → Pages → Source 选择 GitHub Actions。`.github/workflows/pages.yml` 在 `codex/pages-vercel-release` 推送时部署，也可手动触发。合并主线时同步改为 main，避免旧分支互相覆盖。
- 推送工作流需要凭证具备 workflow 权限。此前被此权限拦截；权限更新后以实际发布结果为准。
- 下载包由明确文件清单生成，排除 `.env.local`、Git、依赖、构建产物、本地归档和个人图片。

## Vercel：可选完整地图版

1. 从 GitHub 导入 PseudoPau/Sitescout，选择当前发布分支；框架 Next.js，根目录项目根，Build Command 为 `npm run build`。
2. 在 Settings → Environment Variables 中填入 `.env.example` 的三个高德变量，作用于需要的 Preview / Production 环境。不要将密钥写进仓库。
3. 项目使用香港函数区域 hkg1。高德控制台如限制来源域名，补充实际部署域名；未放行会导致地图失败。
4. 部署后检查地图选点、周边查询、费用修改、双铺位比较。大陆网络需实测，免费域名不能承诺大陆稳定可用。

仅使用免费计划，不购买资源。当前无 AI 模型调用。周边查询有进程内缓存与限流；多实例之间不共享限额，小规模试用仍需在高德控制台观察配额，后续再决定是否增加共享限流。

## 本地继续编辑

下载并解压，安装 Node.js 22.13+，运行 `npm ci` 与 `npm run dev -- --port 3010`。可选复制 `.env.example` 为 `.env.local` 接真实地图。界面在 `src/features/shop`，地图在 `src/components/location-map.tsx`，计算在 `skills/sitescout/scripts`。本地配置不上传。
