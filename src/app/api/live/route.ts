import { NextResponse } from "next/server"

import { getLive } from "@/lib/jma"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET() {
  try {
    const report = await getLive()
    return NextResponse.json(report, {
      headers: {
        "cache-control": "public, max-age=20, s-maxage=20, stale-while-revalidate=40",
      },
    })
  } catch {
    return NextResponse.json({ error: "公開資料暫時取不到" }, { status: 502 })
  }
}
