export function fmt(value: number | null | undefined, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return "—"
  return value.toFixed(digits)
}

export function formatClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date)
}

export function formatDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("zh-Hant", {
    timeZone,
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date)
}

export function formatAbsolute(iso: string, timeZone = "Asia/Tokyo"): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "時間不明"
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ""
  return `${pick("day")}/${pick("month")} ${pick("hour")}:${pick("minute")}`
}

export function formatRelative(iso: string, now = Date.now()): string {
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return "時間不明"
  const minutes = Math.round((now - time) / 60000)
  if (Math.abs(minutes) < 1) return "剛剛"
  if (minutes < 0) return formatAbsolute(iso)
  if (minutes < 60) return `${minutes} 分鐘前`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} 小時前`
  const days = Math.round(hours / 24)
  return `${days} 天前`
}

export function hoursAgo(iso: string, now = Date.now()): number {
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return Number.POSITIVE_INFINITY
  return (now - time) / 3600000
}
