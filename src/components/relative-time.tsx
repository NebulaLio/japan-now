"use client"

import { useEffect, useState } from "react"

import { formatAbsolute, formatRelative } from "@/lib/format"

export function RelativeTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState(() => formatAbsolute(iso))

  useEffect(() => {
    const update = () => setLabel(formatRelative(iso))
    update()
    const id = window.setInterval(update, 30000)
    return () => window.clearInterval(id)
  }, [iso])

  return <time dateTime={iso}>{label}</time>
}
