import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SiteScout · 小店经营预演器",
  description: "填写预算、租金、成本与需求假设，用三种一年情景看清小店的盈亏平衡、现金安全与敏感变量。",
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
