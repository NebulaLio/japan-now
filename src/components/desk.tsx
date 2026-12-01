"use client"

import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { IntensityMark, SEVERITY_LABEL, TSUNAMI_LABEL, WeatherGlyph, severityTone } from "@/components/marks"
import { RelativeTime } from "@/components/relative-time"
import { fmt } from "@/lib/format"
import { intensityRank, windFromCode } from "@/lib/parse"
import type { CityForecast, LiveReport, Quake, StationObs } from "@/lib/types"

export type DeskTab = "quake" | "warning" | "weather" | "station"
export type QuakeFilter = "all" | "felt" | "m4"

function depthLabel(km: number | null): string {
  if (km == null) return "深度不明"
  if (km <= 0) return "很淺"
  return `深度 ${fmt(km, km < 10 ? 1 : 0)} km`
}

export function stationMatches(station: StationObs, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return false
  return (
    station.name.toLowerCase().includes(needle) ||
    station.en.toLowerCase().includes(needle) ||
    station.kana.toLowerCase().includes(needle)
  )
}

function Extreme({
  label,
  value,
  unit,
  place,
  onClick,
}: {
  label: string
  value: string
  unit: string
  place: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className="rounded-xl border border-paper/10 bg-paper/4 px-3 py-2 text-left transition hover:border-[#e0b15a]/70 disabled:cursor-default disabled:hover:border-paper/10"
    >
      <span className="block text-[11px] tracking-[0.16em] text-paper/50">{label}</span>
      <span className="mt-1 block font-num text-[1.65rem] leading-none text-paper">
        {value}
        <span className="ml-0.5 text-sm text-paper/55">{unit}</span>
      </span>
      <span className="mt-1 block truncate text-xs text-paper/70">{place}</span>
    </button>
  )
}

export function Desk({
  report,
  tab,
  onTab,
  quakeFilter,
  onQuakeFilter,
  selectedStationId,
  selectedQuakeId,
  cityCode,
  query,
  onQuery,
  onStation,
  onQuake,
  onCity,
}: {
  report: LiveReport
  tab: DeskTab
  onTab: (tab: DeskTab) => void
  quakeFilter: QuakeFilter
  onQuakeFilter: (filter: QuakeFilter) => void
  selectedStationId: string | null
  selectedQuakeId: string | null
  cityCode: string
  query: string
  onQuery: (query: string) => void
  onStation: (station: StationObs) => void
  onQuake: (quake: Quake) => void
  onCity: (forecast: CityForecast) => void
}) {
  const quakes = report.quakes.filter((quake) => {
    if (quakeFilter === "felt") return intensityRank(quake.maxi) >= intensityRank("1")
    if (quakeFilter === "m4") return (quake.mag ?? 0) >= 4
    return true
  })
  const matches = query.trim()
    ? report.stations.filter((station) => stationMatches(station, query)).slice(0, 12)
    : []
  const scrollerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const viewport = scrollerRef.current?.querySelector("[data-slot='scroll-area-viewport']")
    if (viewport instanceof HTMLElement) viewport.scrollTop = 0
  }, [tab])

  const windy = [...report.stations]
    .filter((station) => (station.wind ?? 0) >= 8)
    .sort((a, b) => (b.wind ?? 0) - (a.wind ?? 0))
    .slice(0, 5)

  return (
    <div className="flex h-auto flex-col lg:h-full lg:min-h-0">
      <div className="shrink-0 space-y-3 border-b border-paper/10 px-4 py-4">
        <div className="grid grid-cols-2 gap-2">
          <Extreme
            label="最低氣溫"
            value={fmt(report.extremes.cold?.temp)}
            unit="°"
            place={report.extremes.cold?.name ?? "尚無測站"}
            onClick={report.extremes.cold ? () => onStation(report.extremes.cold as StationObs) : undefined}
          />
          <Extreme
            label="最高氣溫"
            value={fmt(report.extremes.hot?.temp)}
            unit="°"
            place={report.extremes.hot?.name ?? "尚無測站"}
            onClick={report.extremes.hot ? () => onStation(report.extremes.hot as StationObs) : undefined}
          />
          <Extreme
            label="最大風速"
            value={fmt(report.extremes.wind?.wind)}
            unit="m/s"
            place={report.extremes.wind?.name ?? "尚無測站"}
            onClick={report.extremes.wind ? () => onStation(report.extremes.wind as StationObs) : undefined}
          />
          <Extreme
            label="一小時雨量"
            value={report.extremes.rain ? fmt(report.extremes.rain.rain1h) : "0"}
            unit="mm"
            place={report.extremes.rain?.name ?? "這一小時沒有測到降雨"}
            onClick={report.extremes.rain ? () => onStation(report.extremes.rain as StationObs) : undefined}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["quake", "地震"],
              ["warning", "警報"],
              ["weather", "天氣"],
              ["station", "測站"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={tab === id ? "default" : "outline"}
              aria-pressed={tab === id}
              onClick={() => onTab(id)}
              className={tab === id ? "" : "border-paper/15 bg-transparent text-paper hover:bg-paper/8"}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div ref={scrollerRef} className="lg:min-h-0 lg:flex-1">
      <ScrollArea className="lg:h-full">
        <div className="space-y-3 px-4 py-4">
          {tab === "quake" ? (
            <QuakePane
              report={report}
              quakes={quakes}
              filter={quakeFilter}
              onFilter={onQuakeFilter}
              selectedId={selectedQuakeId}
              onQuake={onQuake}
            />
          ) : null}
          {tab === "warning" ? <WarningPane report={report} /> : null}
          {tab === "weather" ? (
            <WeatherPane report={report} cityCode={cityCode} onCity={onCity} />
          ) : null}
          {tab === "station" ? (
            <StationPane
              report={report}
              query={query}
              onQuery={onQuery}
              matches={matches}
              windy={windy}
              selectedId={selectedStationId}
              onStation={onStation}
            />
          ) : null}
          <Separator className="bg-paper/10" />
          <p className="text-[11px] leading-relaxed text-paper/50">
            畫面讀的是氣象廳公開網：アメダス約每 10 分鐘、地震與警報隨公報更新。這不是緊急地震速報。避難與防災以氣象廳和當地政府為準。
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
            <a className="text-[#e0b15a] underline-offset-2 hover:underline" href="https://www.jma.go.jp/bosai/map.html" target="_blank" rel="noreferrer">
              防災天氣圖
            </a>
            <a className="text-[#e0b15a] underline-offset-2 hover:underline" href="https://www.jma.go.jp/bosai/quake/" target="_blank" rel="noreferrer">
              地震情報
            </a>
            <a className="text-[#e0b15a] underline-offset-2 hover:underline" href="https://www.data.jma.go.jp/developer/xml/feed/extra.xml" target="_blank" rel="noreferrer">
              警報 XML
            </a>
          </p>
        </div>
      </ScrollArea>
      </div>
    </div>
  )
}

function QuakePane({
  report,
  quakes,
  filter,
  onFilter,
  selectedId,
  onQuake,
}: {
  report: LiveReport
  quakes: Quake[]
  filter: QuakeFilter
  onFilter: (filter: QuakeFilter) => void
  selectedId: string | null
  onQuake: (quake: Quake) => void
}) {
  const source = report.sources.find((item) => item.id === "quake")
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-paper/55">{source?.ok ? source.detail : "地震情報暫時中斷"}</p>
        <div className="flex gap-1">
          {(
            [
              ["all", "全部"],
              ["felt", "有感"],
              ["m4", "M4+"],
            ] as const
          ).map(([id, label]) => (
            <Button
              key={id}
              type="button"
              size="xs"
              variant={filter === id ? "secondary" : "ghost"}
              onClick={() => onFilter(id)}
              className="text-paper"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {report.tsunami.map((item) => (
        <article key={item.id} className="rounded-xl border border-paper/10 bg-paper/4 px-3 py-2">
          <p className="text-[11px] tracking-[0.14em] text-[#7eb8c9]">{TSUNAMI_LABEL[item.level]}</p>
          <p className="mt-1 text-sm text-paper">
            {item.name}
            {item.mag ? ` · M${item.mag}` : ""}
          </p>
          <p className="text-xs text-paper/60">
            {item.summary} · <RelativeTime iso={item.time} />
          </p>
        </article>
      ))}
      {quakes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-paper/15 px-3 py-6 text-center text-sm text-paper/60">
          {source?.ok ? "這個篩選下沒有地震。" : source?.detail}
        </p>
      ) : (
        <ul className="space-y-2">
          {quakes.map((quake) => {
            const active = quake.id === selectedId
            return (
              <li key={quake.id}>
                <button
                  type="button"
                  onClick={() => onQuake(quake)}
                  className={`flex w-full gap-3 rounded-xl border px-2.5 py-2 text-left transition ${
                    active ? "border-[#e0b15a]/80 bg-[#e0b15a]/10" : "border-paper/10 bg-paper/3 hover:border-paper/25"
                  }`}
                >
                  <IntensityMark maxi={quake.maxi} />
                  <span className="min-w-0">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-medium text-paper">{quake.name}</span>
                      <span className="shrink-0 font-num text-sm text-paper/80">
                        {quake.mag == null ? "規模不明" : `M${quake.mag.toFixed(1)}`}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-paper/55">
                      <RelativeTime iso={quake.time} /> · {depthLabel(quake.depthKm)}
                    </span>
                    {quake.prefs.length > 0 ? (
                      <span className="mt-1 block truncate text-[11px] text-paper/45">
                        {quake.prefs.map((pref) => `${pref.name} ${pref.maxi}`).join(" · ")}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function WarningPane({ report }: { report: LiveReport }) {
  const source = report.sources.find((item) => item.id === "warning")
  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-paper/55">
        {source?.detail}。只列出高頻度隨時饋流裡最新的公報，沒出現的地區代表這段時間沒有新發布。
      </p>
      <p className="font-num text-xs text-paper/70">
        特別警報 {report.counts.specials} · 警報 {report.counts.warnings} · 注意報 {report.counts.advisories}
      </p>
      {report.warnings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-paper/15 px-3 py-6 text-center text-sm text-paper/60">
          {source?.ok ? "目前沒有新的警報公報。" : source?.detail}
        </p>
      ) : (
        <ul className="space-y-2">
          {report.warnings.map((warning) => (
            <li key={`${warning.code}-${warning.time}`}>
              <article
                className="rounded-xl border border-paper/10 border-l-4 bg-paper/4 px-3 py-2.5"
                style={{ borderLeftColor: severityTone(warning.severity) }}
              >
                <p className="flex items-center justify-between gap-2 text-[11px]">
                  <span style={{ color: severityTone(warning.severity) }}>{SEVERITY_LABEL[warning.severity]}</span>
                  <span className="text-paper/45">
                    <RelativeTime iso={warning.time} />
                  </span>
                </p>
                <h3 className="mt-1 text-sm font-medium text-paper">{warning.title}</h3>
                {warning.headline ? <p className="mt-1 text-xs leading-relaxed text-paper/75">{warning.headline}</p> : null}
                {warning.kinds.length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {warning.kinds.map((kind) => (
                      <li key={kind.name} className="text-[11px] leading-relaxed text-paper/60">
                        <span className="text-paper/85">{kind.name}</span>
                        {kind.areas.length > 0 ? ` · ${kind.areas.join("、")}` : ""}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function WeatherPane({
  report,
  cityCode,
  onCity,
}: {
  report: LiveReport
  cityCode: string
  onCity: (forecast: CityForecast) => void
}) {
  const source = report.sources.find((item) => item.id === "forecast")
  const selected = report.forecasts.find((item) => item.code === cityCode) ?? report.forecasts[0]
  return (
    <div className="space-y-3">
      <p className="text-xs text-paper/55">{source?.ok ? `府県預報 · ${source.detail}` : source?.detail}</p>
      {report.forecasts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-paper/15 px-3 py-6 text-center text-sm text-paper/60">
          城市預報暫時取不到。
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {report.forecasts.map((forecast) => {
            const active = forecast.code === selected?.code
            return (
              <li key={forecast.code}>
                <button
                  type="button"
                  onClick={() => onCity(forecast)}
                  className={`flex h-full w-full flex-col rounded-xl border px-2.5 py-2 text-left ${
                    active ? "border-[#e0b15a]/80 bg-[#e0b15a]/10" : "border-paper/10 bg-paper/3 hover:border-paper/25"
                  }`}
                >
                  <span className="flex items-center justify-between">
                    <span className="font-medium text-paper">{forecast.zh}</span>
                    <WeatherGlyph code={forecast.weatherCode} />
                  </span>
                  <span className="font-num text-lg leading-none text-paper">
                    {fmt(forecast.tempMin, 0)}° / {fmt(forecast.tempMax, 0)}°
                  </span>
                  <span className="mt-1 text-[11px] leading-relaxed text-paper/60">
                    {forecast.weather || "暫無文字預報"}
                  </span>
                  <span className="mt-1 text-[11px] text-paper/45">
                    降水 {forecast.pop == null ? "—" : `${forecast.pop}%`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {selected?.overview ? (
        <article className="rounded-xl border border-paper/10 bg-paper/4 px-3 py-3">
          <p className="text-[11px] tracking-[0.14em] text-paper/45">{selected.area} · 概況原文</p>
          <div className="mt-2 space-y-2 text-sm leading-relaxed text-paper/80">
            {selected.overview
              .split(/\n+/)
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => (
                <p key={line}>{line}</p>
              ))}
          </div>
          {selected.wind ? <p className="mt-2 text-xs text-paper/50">風：{selected.wind}</p> : null}
        </article>
      ) : null}
    </div>
  )
}

function StationPane({
  report,
  query,
  onQuery,
  matches,
  windy,
  selectedId,
  onStation,
}: {
  report: LiveReport
  query: string
  onQuery: (query: string) => void
  matches: StationObs[]
  windy: StationObs[]
  selectedId: string | null
  onStation: (station: StationObs) => void
}) {
  const source = report.sources.find((item) => item.id === "amedas")
  const selected = report.stations.find((station) => station.id === selectedId)
  return (
    <div className="space-y-3">
      <p className="text-xs text-paper/55">
        {source?.ok ? `${source.detail} · 有雨 ${report.counts.raining} 站` : source?.detail}
      </p>
      <Input
        value={query}
        onChange={(event) => onQuery(event.currentTarget.value)}
        placeholder="搜尋測站，例如 稚内、Tokyo"
        aria-label="搜尋測站"
        autoComplete="off"
        className="border-paper/15 bg-paper/5 text-paper placeholder:text-paper/35"
      />
      {selected ? <StationFacts station={selected} /> : null}
      {query.trim() ? (
        matches.length === 0 ? (
          <p className="text-sm text-paper/60">沒有符合的測站。</p>
        ) : (
          <StationList stations={matches} selectedId={selectedId} onStation={onStation} />
        )
      ) : (
        <>
          <p className="text-[11px] tracking-[0.14em] text-paper/45">風速 8 m/s 以上</p>
          {windy.length === 0 ? (
            <p className="text-sm text-paper/60">現在沒有測站達到這個風速。</p>
          ) : (
            <StationList stations={windy} selectedId={selectedId} onStation={onStation} />
          )}
        </>
      )}
    </div>
  )
}

function StationList({
  stations,
  selectedId,
  onStation,
}: {
  stations: StationObs[]
  selectedId: string | null
  onStation: (station: StationObs) => void
}) {
  return (
    <ul className="space-y-1.5">
      {stations.map((station) => (
        <li key={station.id}>
          <button
            type="button"
            onClick={() => onStation(station)}
            className={`flex w-full items-baseline justify-between gap-3 rounded-lg border px-2.5 py-1.5 text-left text-sm ${
              station.id === selectedId ? "border-[#e0b15a]/80" : "border-transparent hover:border-paper/15"
            }`}
          >
            <span className="truncate text-paper">{station.name}</span>
            <span className="shrink-0 font-num text-paper/70">
              {station.temp == null ? "—" : `${fmt(station.temp)}°`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function StationFacts({ station }: { station: StationObs }) {
  const wind = windFromCode(station.windDir)
  const rows = [
    ["氣溫", station.temp == null ? "—" : `${fmt(station.temp)}°C`],
    ["濕度", station.humidity == null ? "—" : `${Math.round(station.humidity)}%`],
    ["風", station.wind == null ? "—" : `${wind.label} ${fmt(station.wind)} m/s`],
    ["10 分鐘雨", station.rain10m == null ? "—" : `${fmt(station.rain10m)} mm`],
    ["1 小時雨", station.rain1h == null ? "—" : `${fmt(station.rain1h)} mm`],
    ["氣壓", station.pressure == null ? "—" : `${fmt(station.pressure)} hPa`],
    ["海拔", `${Math.round(station.alt)} m`],
  ]
  return (
    <article className="rounded-xl border border-paper/10 bg-paper/5 px-3 py-3">
      <p className="text-[11px] tracking-[0.14em] text-paper/45">{station.en || station.kana}</p>
      <h3 className="font-mincho text-2xl text-paper">{station.name}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] text-paper/45">{label}</dt>
            <dd className="font-num text-sm text-paper">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
