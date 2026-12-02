import "../../src/app/globals.css";
export const metadata = { title: "SiteScout · 小店，先算算 · 项目与体验", description: "先改一笔账，再考虑开一家店。真实地图体验与本地源码下载。" };
export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
