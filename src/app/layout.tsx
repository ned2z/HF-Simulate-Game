import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const ibmThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-thai",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "ALPHA-9 TERMINAL | เกมจำลองกลยุทธ์ Option & บริหารพอร์ต Hedge Fund 50 วัน",
  description:
    "เกมวางแผนจำลองเหตุการณ์การเทรด Spot, Perp และ Option Strategy 3D พร้อมเหตุการณ์ข่าวโลกกว่า 100 เหตุการณ์ ระบบสอนเล่นจับมือทำ และระบบพัฒนาสายอาชีพผู้จัดการกองทุน",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th" className={`${ibmThai.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased selection:bg-amber-500/30">{children}</body>
    </html>
  );
}
