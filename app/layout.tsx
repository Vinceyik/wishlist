import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import RegisterSW from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "想買清單",
  description: "我感興趣的東西、價錢走勢、減價提醒",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "想買", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#faf8f4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>
        {children}
        <Nav />
        <RegisterSW />
      </body>
    </html>
  );
}
