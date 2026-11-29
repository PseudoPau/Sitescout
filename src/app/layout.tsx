import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiteScout｜小店铺位压力测试",
  description: "用透明模型算清候选铺位的生存条件。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
