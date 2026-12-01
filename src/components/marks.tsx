import type { Severity, TsunamiLevel } from "@/lib/types"

const INTENSITY: Record<string, { bg: string; fg: string }> = {
  "1": { bg: "#e7e8f3", fg: "#242733" },
  "2": { bg: "#9ec0e6", fg: "#102033" },
  "3": { bg: "#6fbe6a", fg: "#08210a" },
  "4": { bg: "#f2e15a", fg: "#2c2508" },
  "5-": { bg: "#f2b23a", fg: "#2a1c05" },
  "5+": { bg: "#ef7a2a", fg: "#fff8f3" },
  "6-": { bg: "#e23b2f", fg: "#fff7f5" },
  "6+": { bg: "#b41414", fg: "#fff6f4" },
  "7": { bg: "#7a1f6d", fg: "#fff5fb" },
}

export function intensityStyle(maxi: string): { bg: string; fg: string } {
  return INTENSITY[maxi] ?? { bg: "#3c342c", fg: "#f4efe6" }
}

export function IntensityMark({ maxi, compact = false }: { maxi: string; compact?: boolean }) {
  const tone = intensityStyle(maxi)
  return (
    <span
      className={
        compact
          ? "grid h-7 min-w-7 place-items-center rounded-sm px-1 font-num text-xs font-semibold"
          : "grid size-11 place-items-center rounded-md font-num text-sm font-semibold"
      }
      style={{ background: tone.bg, color: tone.fg }}
    >
      {maxi || "—"}
    </span>
  )
}

export function weatherKind(code: string): "sun" | "cloud" | "rain" | "snow" | "unknown" {
  const group = Math.floor(Number(code) / 100)
  if (group === 1) return "sun"
  if (group === 2) return "cloud"
  if (group === 3) return "rain"
  if (group === 4) return "snow"
  return "unknown"
}

export function WeatherGlyph({ code }: { code: string }) {
  const kind = weatherKind(code)
  const common = "size-8"
  if (kind === "sun") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <circle cx="16" cy="16" r="5" fill="#e0b15a" />
        <g stroke="#e0b15a" strokeWidth="1.6" strokeLinecap="round">
          <path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M24.5 7.5l-2 2M9.5 22.5l-2 2" />
        </g>
      </svg>
    )
  }
  if (kind === "rain") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <path d="M10 18h12a5 5 0 0 0 .4-10 7 7 0 0 0-13.4 2A4 4 0 0 0 10 18z" fill="#c9d5df" />
        <path d="M12 21l-1 4M17 21l-1 4M22 21l-1 4" stroke="#7eb8c9" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === "snow") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <path d="M10 16h12a5 5 0 0 0 .4-10 7 7 0 0 0-13.4 2A4 4 0 0 0 10 16z" fill="#d5dde6" />
        <path d="M12 22v4M16 21v5M20 22v4" stroke="#f4efe6" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === "cloud") {
    return (
      <svg viewBox="0 0 32 32" className={common} aria-hidden>
        <path d="M9 20h14a5 5 0 0 0 .3-10 7.5 7.5 0 0 0-14.4 2.2A4.2 4.2 0 0 0 9 20z" fill="#c5c0b6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32" className={common} aria-hidden>
      <circle cx="16" cy="16" r="6" fill="none" stroke="#c5c0b6" strokeWidth="1.6" />
    </svg>
  )
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  special: "特別警報",
  warning: "警報",
  advisory: "注意報",
  cleared: "解除",
  info: "資訊",
}

export function severityTone(severity: Severity): string {
  if (severity === "special") return "#c46bd4"
  if (severity === "warning") return "#e23b2f"
  if (severity === "advisory") return "#e0b15a"
  if (severity === "cleared") return "#7f8c86"
  return "#c5c0b6"
}

export const TSUNAMI_LABEL: Record<TsunamiLevel, string> = {
  major: "大津波警報",
  warning: "津波警報",
  advisory: "津波注意報",
  minor: "輕微海面變動",
  cleared: "解除",
  info: "津波資訊",
}
