export type SourceId = "amedas" | "quake" | "tsunami" | "warning" | "forecast"

export type SourceStatus = {
  id: SourceId
  label: string
  ok: boolean
  detail: string
}

export type StationObs = {
  id: string
  name: string
  en: string
  kana: string
  lat: number
  lon: number
  alt: number
  temp: number | null
  humidity: number | null
  wind: number | null
  windDir: number | null
  rain1h: number | null
  rain10m: number | null
  pressure: number | null
}

export type Quake = {
  id: string
  time: string
  name: string
  nameEn: string
  mag: number | null
  depthKm: number | null
  maxi: string
  lat: number
  lon: number
  prefs: { name: string; maxi: string }[]
}

export type TsunamiLevel =
  | "major"
  | "warning"
  | "advisory"
  | "minor"
  | "cleared"
  | "info"

export type TsunamiItem = {
  id: string
  time: string
  name: string
  mag: string
  level: TsunamiLevel
  summary: string
}

export type Severity = "special" | "warning" | "advisory" | "cleared" | "info"

export type WarningKind = {
  name: string
  areas: string[]
}

export type WarningBulletin = {
  code: string
  title: string
  time: string
  headline: string
  severity: Severity
  kinds: WarningKind[]
}

export type CityForecast = {
  code: string
  zh: string
  lat: number
  lon: number
  area: string
  time: string
  weather: string
  weatherCode: string
  wind: string
  pop: number | null
  tempMin: number | null
  tempMax: number | null
  overview: string
}

export type LiveReport = {
  fetchedAt: string
  amedasAt: string | null
  sources: SourceStatus[]
  stations: StationObs[]
  quakes: Quake[]
  tsunami: TsunamiItem[]
  warnings: WarningBulletin[]
  forecasts: CityForecast[]
  extremes: {
    cold: StationObs | null
    hot: StationObs | null
    wind: StationObs | null
    rain: StationObs | null
  }
  counts: {
    stations: number
    raining: number
    warnings: number
    advisories: number
    specials: number
  }
}
