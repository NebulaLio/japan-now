import catalogJson from "../data/stations.json"
import { CITIES, prefectureName } from "./geo"
import {
  classifyTsunami,
  dedupeQuakes,
  extractWarningLinks,
  finiteNumbers,
  intensityRank,
  observationPair,
  parseCod,
  slotIndex,
} from "./parse"
import type {
  CityForecast,
  LiveReport,
  Quake,
  SourceStatus,
  StationObs,
  TsunamiItem,
  WarningBulletin,
} from "./types"
import { parseWarningXml } from "./warnings"

type CatalogRow = [string, string, string, number, number, number]

const catalog = catalogJson as unknown as Record<string, CatalogRow>

const AMEDAS_TIME = "https://www.jma.go.jp/bosai/amedas/data/latest_time.txt"
const AMEDAS_MAP = "https://www.jma.go.jp/bosai/amedas/data/map"
const QUAKE_LIST = "https://www.jma.go.jp/bosai/quake/data/list.json"
const TSUNAMI_LIST = "https://www.jma.go.jp/bosai/tsunami/data/list.json"
const EXTRA_FEED = "https://www.data.jma.go.jp/developer/xml/feed/extra.xml"
const FORECAST = "https://www.jma.go.jp/bosai/forecast/data/forecast"
const OVERVIEW = "https://www.jma.go.jp/bosai/forecast/data/overview_forecast"

const TTL_MS = 50_000

type Cache = { at: number; data: LiveReport }

let cached: Cache | null = null
let pending: Promise<LiveReport> | null = null

type QuakeRaw = {
  eid?: string
  ttl?: string
  at?: string
  rdt?: string
  anm?: string
  en_anm?: string
  cod?: string
  mag?: string
  maxi?: string
  ser?: string | number
  int?: { code?: string; maxi?: string }[]
}

type TsunamiRaw = {
  eid?: string
  at?: string
  rdt?: string
  anm?: string
  mag?: string
  kind?: { kind?: string }[]
}

type ForecastArea = {
  area?: { name?: string; code?: string }
  weatherCodes?: string[]
  weathers?: string[]
  winds?: string[]
  pops?: string[]
  temps?: string[]
}

type ForecastBlock = {
  reportDatetime?: string
  timeSeries?: { timeDefines?: string[]; areas?: ForecastArea[] }[]
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 180)
  return "取資料失敗"
}

async function getText(url: string, timeoutMs = 12000): Promise<string> {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      accept: "application/json, application/xml, text/plain, */*",
      "user-agent": "Sokkou/1.0 (Japan public-data viewer)",
    },
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.text()
}

function jstStamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00"
  return `${pick("year")}${pick("month")}${pick("day")}${pick("hour")}${pick("minute")}${pick("second")}`
}

function clockJst(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date)
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await task(items[index])
    }
  })
  await Promise.all(workers)
  return results
}

async function loadAmedas(): Promise<{
  source: SourceStatus
  at: string | null
  stations: StationObs[]
}> {
  try {
    const latest = (await getText(AMEDAS_TIME, 8000)).trim()
    let cursor = new Date(latest)
    if (Number.isNaN(cursor.getTime())) throw new Error("觀測時刻無法讀取")
    let map: Record<string, Record<string, unknown>> | null = null
    let used = cursor
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const stamp = jstStamp(cursor)
      try {
        map = JSON.parse(await getText(`${AMEDAS_MAP}/${stamp}.json`, 12000)) as Record<
          string,
          Record<string, unknown>
        >
        used = cursor
        break
      } catch {
        cursor = new Date(cursor.getTime() - 10 * 60 * 1000)
      }
    }
    if (!map) throw new Error("測站分布圖暫時取不到")
    const stations: StationObs[] = []
    for (const [id, obs] of Object.entries(map)) {
      const meta = catalog[id]
      if (!meta) continue
      const [name, en, kana, lat, lon, alt] = meta
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
      stations.push({
        id,
        name,
        en,
        kana,
        lat,
        lon,
        alt,
        temp: observationPair(obs.temp),
        humidity: observationPair(obs.humidity),
        wind: observationPair(obs.wind),
        windDir: observationPair(obs.windDirection),
        rain1h: observationPair(obs.precipitation1h),
        rain10m: observationPair(obs.precipitation10m),
        pressure: observationPair(obs.pressure),
      })
    }
    const at = used.toISOString()
    return {
      at,
      stations,
      source: {
        id: "amedas",
        label: "測站",
        ok: stations.length > 0,
        detail:
          stations.length > 0
            ? `アメダス ${clockJst(at)} · ${stations.length} 站`
            : "這一時刻沒有可定位的測站",
      },
    }
  } catch (error) {
    return {
      at: null,
      stations: [],
      source: {
        id: "amedas",
        label: "測站",
        ok: false,
        detail: errorMessage(error),
      },
    }
  }
}

function toQuake(row: QuakeRaw & { eid: string }): Quake | null {
  const point = parseCod(row.cod)
  if (!point) return null
  const magnitude = Number(row.mag)
  const prefs = (row.int ?? [])
    .map((item) => ({
      name: prefectureName(String(item.code ?? "")),
      maxi: String(item.maxi ?? ""),
    }))
    .filter((item) => item.maxi)
    .sort((a, b) => intensityRank(b.maxi) - intensityRank(a.maxi))
    .slice(0, 4)
  return {
    id: row.eid,
    time: row.at || row.rdt || "",
    name: row.anm || "震源不明",
    nameEn: row.en_anm || "",
    mag: Number.isFinite(magnitude) ? magnitude : null,
    depthKm: point.depthKm,
    maxi: row.maxi || "",
    lat: point.lat,
    lon: point.lon,
    prefs,
  }
}

async function loadQuakes(): Promise<{ source: SourceStatus; quakes: Quake[] }> {
  try {
    const rows = JSON.parse(await getText(QUAKE_LIST)) as QuakeRaw[]
    const unique = dedupeQuakes(
      rows.filter((row): row is QuakeRaw & { eid: string; ttl: string } =>
        Boolean(row.eid && row.ttl),
      ),
    )
    const quakes = unique
      .map(toQuake)
      .filter((quake): quake is Quake => quake != null)
      .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
      .slice(0, 40)
    const latest = quakes[0]
    return {
      quakes,
      source: {
        id: "quake",
        label: "地震",
        ok: true,
        detail: latest
          ? `最新 ${latest.name}${latest.mag != null ? ` M${latest.mag.toFixed(1)}` : ""}`
          : "目前沒有可定位的地震",
      },
    }
  } catch (error) {
    return {
      quakes: [],
      source: { id: "quake", label: "地震", ok: false, detail: errorMessage(error) },
    }
  }
}

async function loadTsunami(): Promise<{ source: SourceStatus; tsunami: TsunamiItem[] }> {
  try {
    const rows = JSON.parse(await getText(TSUNAMI_LIST, 8000)) as TsunamiRaw[]
    const tsunami = rows.slice(0, 4).map((row, index) => {
      const texts = (row.kind ?? []).map((item) => item.kind || "").filter(Boolean)
      const unique = [...new Set(texts)]
      return {
        id: row.eid || `tsunami-${index}`,
        time: row.at || row.rdt || "",
        name: row.anm || "震源不明",
        mag: row.mag || "",
        level: classifyTsunami(unique),
        summary: unique.slice(0, 2).join("、") || "津波資訊",
      }
    })
    const lead = tsunami[0]
    return {
      tsunami,
      source: {
        id: "tsunami",
        label: "海嘯",
        ok: true,
        detail: lead ? `${lead.name} · ${lead.summary}` : "目前沒有津波公報",
      },
    }
  } catch (error) {
    return {
      tsunami: [],
      source: { id: "tsunami", label: "海嘯", ok: false, detail: errorMessage(error) },
    }
  }
}

async function loadWarnings(now = Date.now()): Promise<{
  source: SourceStatus
  warnings: WarningBulletin[]
}> {
  try {
    const atom = await getText(EXTRA_FEED, 12000)
    const links = extractWarningLinks(atom).slice(0, 28)
    const parsed: Array<WarningBulletin | null> = []
    let stopped = false
    const pool = mapPool(links, 8, async (link) => {
      if (stopped) return null
      try {
        const xml = await getText(link.url, 7000)
        const bulletin = parseWarningXml(xml)
        const item = bulletin ? { code: link.code, ...bulletin } : null
        parsed.push(item)
        return item
      } catch {
        parsed.push(null)
        return null
      }
    })
    await Promise.race([pool, new Promise((resolve) => setTimeout(resolve, 9000))])
    stopped = true
    const warnings = parsed
      .filter((item): item is WarningBulletin => item != null)
      .sort((a, b) => {
        const rank = { special: 0, warning: 1, advisory: 2, info: 3, cleared: 4 }
        const bySeverity = rank[a.severity] - rank[b.severity]
        if (bySeverity !== 0) return bySeverity
        return Date.parse(b.time) - Date.parse(a.time)
      })
    const active = warnings.filter((item) => item.severity !== "cleared")
    const fresh = active.filter((item) => now - Date.parse(item.time) < 18 * 3600 * 1000)
    return {
      warnings,
      source: {
        id: "warning",
        label: "警報",
        ok: true,
        detail:
          fresh.length > 0
            ? `近 18 小時有 ${fresh.length} 則仍在生效的公報`
            : active.length > 0
              ? `${active.length} 則公報仍列有注意事項`
              : "這段高頻度饋流裡沒有新的警報",
      },
    }
  } catch (error) {
    return {
      warnings: [],
      source: { id: "warning", label: "警報", ok: false, detail: errorMessage(error) },
    }
  }
}

function seriesValue(
  block: ForecastBlock | undefined,
  key: "weathers" | "winds" | "weatherCodes" | "pops" | "temps",
  now: number,
) {
  const series = block?.timeSeries?.find((item) => item.areas?.some((area) => area[key]?.length))
  if (!series) return { area: "", value: "" }
  const area = series.areas?.[0]
  const values = area?.[key] ?? []
  if (values.length === 0) return { area: area?.area?.name ?? "", value: "" }
  const index = Math.min(slotIndex(series.timeDefines ?? [], now), values.length - 1)
  return { area: area?.area?.name ?? "", value: String(values[index] ?? "") }
}

async function loadCity(code: string, zh: string, lat: number, lon: number, now: number): Promise<CityForecast | null> {
  const [forecastText, overviewText] = await Promise.all([
    getText(`${FORECAST}/${code}.json`, 10000),
    getText(`${OVERVIEW}/${code}.json`, 10000).catch(() => ""),
  ])
  const blocks = JSON.parse(forecastText) as ForecastBlock[]
  const block = blocks[0]
  const weather = seriesValue(block, "weathers", now)
  const codeSlot = seriesValue(block, "weatherCodes", now)
  const wind = seriesValue(block, "winds", now)
  const popSlot = seriesValue(block, "pops", now)
  const tempSeries = block?.timeSeries?.find((item) => item.areas?.some((area) => area.temps))
  const temps = finiteNumbers(tempSeries?.areas?.[0]?.temps)
  let overview = ""
  if (overviewText) {
    try {
      const parsed = JSON.parse(overviewText) as { text?: string; targetArea?: string }
      overview = String(parsed.text ?? "").replace(/[ \t\u3000]+/g, " ").trim().slice(0, 700)
    } catch {
      overview = ""
    }
  }
  const popText = popSlot.value.trim()
  const pop = popText === "" ? Number.NaN : Number(popText)
  return {
    code,
    zh,
    lat,
    lon,
    area: weather.area || zh,
    time: block?.reportDatetime || "",
    weather: weather.value,
    weatherCode: codeSlot.value,
    wind: wind.value,
    pop: Number.isFinite(pop) ? pop : null,
    tempMin: temps.length ? Math.min(...temps) : null,
    tempMax: temps.length ? Math.max(...temps) : null,
    overview,
  }
}

async function loadForecasts(now = Date.now()): Promise<{
  source: SourceStatus
  forecasts: CityForecast[]
}> {
  const results = await Promise.all(
    CITIES.map(async (city) => {
      try {
        return await loadCity(city.code, city.zh, city.lat, city.lon, now)
      } catch {
        return null
      }
    }),
  )
  const forecasts = results.filter((item): item is CityForecast => item != null)
  return {
    forecasts,
    source: {
      id: "forecast",
      label: "預報",
      ok: forecasts.length > 0,
      detail:
        forecasts.length > 0
          ? `${forecasts.length} / ${CITIES.length} 個代表城市`
          : "府県預報暫時取不到",
    },
  }
}

function pickExtreme(
  stations: StationObs[],
  read: (station: StationObs) => number | null,
  direction: "min" | "max",
  ignoreZero = false,
): StationObs | null {
  let best: StationObs | null = null
  let bestValue = direction === "min" ? Infinity : -Infinity
  for (const station of stations) {
    const value = read(station)
    if (value == null) continue
    if (ignoreZero && value <= 0) continue
    if (direction === "min" ? value < bestValue : value > bestValue) {
      best = station
      bestValue = value
    }
  }
  return best
}

export async function buildLiveReport(now = Date.now()): Promise<LiveReport> {
  const [amedas, quakes, tsunami, warnings, forecasts] = await Promise.all([
    loadAmedas(),
    loadQuakes(),
    loadTsunami(),
    loadWarnings(now),
    loadForecasts(now),
  ])
  const stations = amedas.stations
  return {
    fetchedAt: new Date(now).toISOString(),
    amedasAt: amedas.at,
    sources: [
      amedas.source,
      quakes.source,
      tsunami.source,
      warnings.source,
      forecasts.source,
    ],
    stations,
    quakes: quakes.quakes,
    tsunami: tsunami.tsunami,
    warnings: warnings.warnings,
    forecasts: forecasts.forecasts,
    extremes: {
      cold: pickExtreme(stations, (station) => station.temp, "min"),
      hot: pickExtreme(stations, (station) => station.temp, "max"),
      wind: pickExtreme(stations, (station) => station.wind, "max"),
      rain: pickExtreme(stations, (station) => station.rain1h, "max", true),
    },
    counts: {
      stations: stations.length,
      raining: stations.filter((station) => (station.rain1h ?? 0) > 0).length,
      specials: warnings.warnings.filter((item) => item.severity === "special").length,
      warnings: warnings.warnings.filter((item) => item.severity === "warning").length,
      advisories: warnings.warnings.filter((item) => item.severity === "advisory").length,
    },
  }
}

export function getLive(): Promise<LiveReport> {
  if (cached && Date.now() - cached.at < TTL_MS) return Promise.resolve(cached.data)
  if (!pending) {
    pending = buildLiveReport()
      .then((data) => {
        cached = { at: Date.now(), data }
        return data
      })
      .catch((error) => {
        if (cached) return cached.data
        throw error
      })
      .finally(() => {
        pending = null
      })
  }
  return pending
}
