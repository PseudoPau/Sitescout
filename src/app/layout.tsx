import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiteScout · 小店，先算算",
  description:
    "在真实地图上看铺位，调整经营策略，算清开店投入、保本要求和不同销量下的账。",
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
