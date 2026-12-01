import type { Metadata } from "next"
import type { ReactNode } from "react"
import { DM_Sans, Noto_Sans_TC, Shippori_Mincho } from "next/font/google"

import { TooltipProvider } from "@/components/ui/tooltip"

import "./globals.css"

const noto = Noto_Sans_TC({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  variable: "--font-noto",
  display: "swap",
})

const mincho = Shippori_Mincho({
  weight: ["500", "600"],
  subsets: ["latin"],
  variable: "--font-shippori",
  display: "swap",
})

const dm = DM_Sans({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-dm",
  display: "swap",
})

export const metadata: Metadata = {
  title: "測候 — 日本即時觀測",
  description: "用氣象廳公開觀測網，即時看全日本氣溫、降雨、風、地震、海嘯與警報。",
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-Hant" className={`dark ${noto.variable} ${mincho.variable} ${dm.variable}`}>
      <body>
        <TooltipProvider delay={250}>{children}</TooltipProvider>
      </body>
    </html>
  )
}
