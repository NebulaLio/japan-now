import type { Severity, TsunamiLevel } from "./types"

const WIND_LABELS = [
  "無風",
  "東北偏北",
  "東北",
  "東北偏東",
  "東",
  "東南偏東",
  "東南",
  "東南偏南",
  "南",
  "西南偏南",
  "西南",
  "西南偏西",
  "西",
  "西北偏西",
  "西北",
  "西北偏北",
  "北",
] as const

export function windFromCode(code: number | null): {
  label: string
  fromDeg: number | null
} {
  if (code == null || !Number.isInteger(code) || code < 0 || code > 16) {
    return { label: "風向不明", fromDeg: null }
  }
  if (code === 0) return { label: WIND_LABELS[0], fromDeg: null }
  const fromDeg = code === 16 ? 0 : code * 22.5
  return { label: WIND_LABELS[code], fromDeg }
}

export function downwindBearing(code: number | null): number {
  const { fromDeg } = windFromCode(code)
  if (fromDeg == null) return -1
  return (fromDeg + 180) % 360
}

export function parseCod(cod: string | undefined | null): {
  lat: number
  lon: number
  depthKm: number | null
} | null {
  if (!cod) return null
  const match = cod
    .trim()
    .match(/^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)([+-]\d+)?\/?$/)
  if (!match) return null
  const lat = Number(match[1])
  const lon = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  let depthKm: number | null = null
  if (match[3]) {
    const meters = Math.abs(Number(match[3]))
    depthKm = Number.isFinite(meters) ? Math.round(meters / 100) / 10 : null
  }
  return { lat, lon, depthKm }
}

export function quakeRank(title: string): number {
  if (title.includes("震源・震度")) return 3
  if (title.includes("震源に関する")) return 2
  if (title.includes("震度速報")) return 1
  return 0
}

export function quakeScore(row: {
  ttl: string
  ser?: string | number
  maxi?: string
  cod?: string
}): number {
  let score = quakeRank(row.ttl) * 10
  const serial = Number(row.ser)
  if (Number.isFinite(serial)) score += serial
  if (row.maxi) score += 5
  if (row.cod) score += 3
  return score
}

export function dedupeQuakes<
  T extends {
    eid: string
    ttl: string
    ser?: string | number
    maxi?: string
    cod?: string
  },
>(rows: T[]): T[] {
  const best = new Map<string, T>()
  for (const row of rows) {
    if (!row.eid) continue
    const prev = best.get(row.eid)
    if (!prev || quakeScore(row) > quakeScore(prev)) best.set(row.eid, row)
  }
  return [...best.values()]
}

const INTENSITY_ORDER = ["", "0", "1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"]

export function intensityRank(maxi: string | undefined | null): number {
  const index = INTENSITY_ORDER.indexOf(maxi ?? "")
  return index < 0 ? 0 : index
}

export function severityFromNames(names: string[]): Severity {
  if (names.some((name) => name.includes("特別警報"))) return "special"
  if (names.some((name) => name.includes("警報"))) return "warning"
  if (names.some((name) => name.includes("注意報"))) return "advisory"
  if (names.length === 0) return "cleared"
  return "info"
}

export function kindRank(name: string): number {
  if (name.includes("特別警報")) return 0
  if (name.includes("警報")) return 1
  if (name.includes("注意報")) return 2
  return 3
}

export function classifyTsunami(texts: string[]): TsunamiLevel {
  const active = texts.filter((text) => !text.includes("解除"))
  const pool = active.length > 0 ? active : texts
  if (pool.some((text) => text.includes("大津波"))) return "major"
  if (pool.some((text) => text.includes("津波警報"))) return "warning"
  if (pool.some((text) => text.includes("津波注意報"))) return "advisory"
  if (texts.length > 0 && texts.every((text) => text.includes("解除"))) {
    return "cleared"
  }
  if (pool.some((text) => text.includes("若干") || text.includes("海面変動"))) {
    return "minor"
  }
  return "info"
}

export function slotIndex(times: string[], nowMs: number): number {
  let index = 0
  for (let i = 0; i < times.length; i += 1) {
    const time = Date.parse(times[i])
    if (Number.isFinite(time) && time <= nowMs) index = i
  }
  return index
}

export function finiteNumbers(values: Array<string | number> | undefined): number[] {
  if (!values) return []
  return values
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
}

const WARNING_LINK =
  /https:\/\/www\.data\.jma\.go\.jp\/developer\/xml\/data\/(\d{14})_0_VPWW53_(\d{6})\.xml/g

export function extractWarningLinks(atom: string): {
  stamp: string
  code: string
  url: string
}[] {
  const best = new Map<string, { stamp: string; code: string; url: string }>()
  for (const match of atom.matchAll(WARNING_LINK)) {
    const url = match[0]
    const stamp = match[1]
    const code = match[2]
    if (!stamp || !code) continue
    const prev = best.get(code)
    if (!prev || stamp > prev.stamp) best.set(code, { stamp, code, url })
  }
  return [...best.values()].sort((a, b) => (a.stamp < b.stamp ? 1 : -1))
}

export function observationPair(value: unknown): number | null {
  if (!Array.isArray(value)) return null
  const reading = value[0]
  return typeof reading === "number" && Number.isFinite(reading) ? reading : null
}
