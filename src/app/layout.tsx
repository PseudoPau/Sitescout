import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "SiteScout · 把想开的店，先经营一年",
  description: "选一个真实地点，在半写实的小店经营模拟中看懂钱、时间与开店的取舍。",
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
