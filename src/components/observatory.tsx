"use client"

import { useEffect, useMemo, useState } from "react"

import { Desk, stationMatches, type DeskTab, type QuakeFilter } from "@/components/desk"
import { JapanMap, type CameraTarget, type MapLayer, type MapSelection } from "@/components/japan-map"
import { IntensityMark } from "@/components/marks"
import { RelativeTime } from "@/components/relative-time"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatClock, formatDate, fmt } from "@/lib/format"
import { JAPAN_VIEW } from "@/lib/geo"
import { windFromCode } from "@/lib/parse"
import type { LiveReport, Quake, StationObs } from "@/lib/types"

function windLabel(station: StationObs): string {
  return windFromCode(station.windDir).label
}

const LAYERS: { id: MapLayer; label: string }[] = [
  { id: "temp", label: "氣溫" },
  { id: "rain", label: "雨" },
  { id: "wind", label: "風" },
  { id: "quake", label: "地震" },
]

function Clock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const update = () => setNow(new Date())
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [])
  return (
    <div className="text-right">
      <p className="text-[11px] tracking-[0.14em] text-paper/45">
        {now ? formatDate(now, "Asia/Tokyo") : "日本時間"}
      </p>
      <p className="font-num text-[1.7rem] leading-none tracking-tight text-paper">
        {now ? formatClock(now, "Asia/Tokyo") : "--:--:--"}
      </p>
      <p className="mt-1 text-[11px] text-paper/50">
        東京時間{now ? ` · 上海 ${formatClock(now, "Asia/Shanghai")}` : ""}
      </p>
    </div>
  )
}

export function Observatory({ initial }: { initial: LiveReport }) {
  const [report, setReport] = useState(initial)
  const [layer, setLayer] = useState<MapLayer>("temp")
  const [tab, setTab] = useState<DeskTab>("quake")
  const [quakeFilter, setQuakeFilter] = useState<QuakeFilter>("all")
  const [selected, setSelected] = useState<MapSelection>(null)
  const [camera, setCamera] = useState<CameraTarget | null>(null)
  const [query, setQuery] = useState("")
  const [mapQuery, setMapQuery] = useState("")
  const [cityCode, setCityCode] = useState("130000")
  const [refreshing, setRefreshing] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)

  async function refresh() {
    setRefreshing(true)
    try {
      const response = await fetch("/api/live", { cache: "no-store" })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const next = (await response.json()) as LiveReport
      setReport(next)
      setRefreshError(null)
    } catch {
      setRefreshError("這次更新沒有成功，畫面仍是上一筆。")
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const id = window.setInterval(() => {
      void refresh()
    }, 60_000)
    return () => window.clearInterval(id)
  }, [])

  const suggestions = useMemo(() => {
    if (!mapQuery.trim()) return []
    return report.stations.filter((station) => stationMatches(station, mapQuery)).slice(0, 6)
  }, [mapQuery, report.stations])

  const selectedStation =
    selected?.kind === "station"
      ? report.stations.find((station) => station.id === selected.id) ?? null
      : null
  const selectedQuake =
    selected?.kind === "quake" ? report.quakes.find((quake) => quake.id === selected.id) ?? null : null

  function focusStation(station: StationObs) {
    setSelected({ kind: "station", id: station.id })
    setCamera({ token: Date.now(), lon: station.lon, lat: station.lat, zoom: 7.1 })
    setMapQuery("")
  }

  function focusQuake(quake: Quake) {
    setSelected({ kind: "quake", id: quake.id })
    setCamera({ token: Date.now(), lon: quake.lon, lat: quake.lat, zoom: 6.2 })
  }

  const fetchedMs = Date.parse(report.fetchedAt)
  const tsunamiAlert = report.tsunami.find((item) => {
    if (item.level !== "major" && item.level !== "warning") return false
    return fetchedMs - Date.parse(item.time) < 24 * 3600 * 1000
  })

  return (
    <div className="flex min-h-dvh flex-col bg-ink text-paper lg:h-dvh lg:overflow-hidden">
      <a href="#desk" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-paper focus:px-3 focus:py-2 focus:text-ink">
        跳到觀測欄
      </a>
      <header className="shrink-0 border-b border-paper/10">
        <div className="flex items-end justify-between gap-4 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center bg-[#e23b2f] font-mincho text-xl text-white">測</span>
            <div>
              <h1 className="font-mincho text-[2rem] leading-none tracking-[0.08em]">測候</h1>
              <p className="mt-1 text-xs text-paper/55">日本公開觀測網 · 全國即時</p>
            </div>
          </div>
          <Clock />
        </div>
        <div className="flex items-center gap-2 px-4 pb-3 sm:px-5">
          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {report.sources.map((source) => (
              <Tooltip key={source.id}>
                <TooltipTrigger
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${
                    source.ok
                      ? "border-paper/15 text-paper/80"
                      : "border-[#e23b2f]/50 text-[#ffb1a8]"
                  }`}
                >
                  <span className={`mr-1 inline-block size-1.5 rounded-full ${source.ok ? "bg-[#7dcea0]" : "bg-[#e23b2f]"}`} />
                  {source.label}
                </TooltipTrigger>
                <TooltipContent>{source.detail}</TooltipContent>
              </Tooltip>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[11px] text-paper/50">
            <RelativeTime iso={report.fetchedAt} />
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => void refresh()}
              disabled={refreshing}
              className="border-paper/15 bg-transparent text-paper"
            >
              {refreshing ? "更新中" : "更新"}
            </Button>
          </div>
        </div>
        <div className="h-0.5 bg-paper/10">
          <div key={report.fetchedAt} className="progress-shrink h-full bg-[#e23b2f]" />
        </div>
      </header>
      {tsunamiAlert ? (
        <div className="shrink-0 bg-[#e23b2f] px-4 py-2 text-sm text-white sm:px-5">
          {tsunamiAlert.level === "major" ? "大津波警報" : "津波警報"} · {tsunamiAlert.name} · {tsunamiAlert.summary}
        </div>
      ) : null}
      {refreshError ? (
        <p className="shrink-0 bg-[#3a241c] px-4 py-2 text-xs text-[#ffd0c6] sm:px-5">{refreshError}</p>
      ) : null}
      <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] lg:overflow-hidden">
        <aside id="desk" className="order-2 min-h-0 border-paper/10 lg:order-1 lg:overflow-hidden lg:border-r">
          <Desk
            report={report}
            tab={tab}
            onTab={setTab}
            quakeFilter={quakeFilter}
            onQuakeFilter={setQuakeFilter}
            selectedStationId={selectedStation?.id ?? null}
            selectedQuakeId={selectedQuake?.id ?? null}
            cityCode={cityCode}
            query={query}
            onQuery={setQuery}
            onStation={focusStation}
            onQuake={focusQuake}
            onCity={(forecast) => {
              setCityCode(forecast.code)
              setCamera({ token: Date.now(), lon: forecast.lon, lat: forecast.lat, zoom: 6.6 })
            }}
          />
        </aside>
        <section className="relative order-1 h-[68dvh] min-h-[420px] lg:order-2 lg:h-full" aria-label="日本即時觀測地圖">
          <JapanMap
            stations={report.stations}
            quakes={report.quakes}
            layer={layer}
            selected={selected}
            camera={camera}
            onPick={setSelected}
          >
            <div className="pointer-events-auto absolute top-3 right-3 left-3 z-10 flex flex-col gap-2">
            <div className="flex flex-wrap gap-1 sm:pr-60">
              {LAYERS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={layer === item.id ? "default" : "outline"}
                  aria-pressed={layer === item.id}
                  onClick={() => setLayer(item.id)}
                  className={
                    layer === item.id
                      ? ""
                      : "border-paper/20 bg-[#16130f]/80 text-paper backdrop-blur-sm hover:bg-[#16130f]"
                  }
                >
                  {item.label}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="border-paper/20 bg-[#16130f]/80 text-paper"
                onClick={() => setCamera({ token: Date.now(), ...JAPAN_VIEW })}
              >
                全圖
              </Button>
            </div>
            <div className="w-full sm:absolute sm:top-0 sm:right-0 sm:w-56">
              <Input
                value={mapQuery}
                onChange={(event) => setMapQuery(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && suggestions[0]) {
                    event.preventDefault()
                    focusStation(suggestions[0])
                  }
                  if (event.key === "Escape") setMapQuery("")
                }}
                placeholder="搜尋測站"
                aria-label="在地圖上搜尋測站"
                autoComplete="off"
                className="border-paper/20 bg-[#16130f]/85 text-paper backdrop-blur-sm placeholder:text-paper/40"
              />
              {mapQuery.trim() ? (
                <ul className="mt-1 overflow-hidden rounded-lg border border-paper/15 bg-[#1c1814] shadow-xl">
                  {suggestions.length === 0 ? (
                    <li className="px-3 py-2 text-xs text-paper/55">沒有這個測站</li>
                  ) : (
                    suggestions.map((station) => (
                      <li key={station.id}>
                        <button
                          type="button"
                          className="flex w-full items-baseline justify-between gap-2 px-3 py-1.5 text-left text-sm hover:bg-paper/8"
                          onClick={() => focusStation(station)}
                        >
                          <span>{station.name}</span>
                          <span className="font-num text-xs text-paper/55">
                            {station.temp == null ? "" : `${fmt(station.temp)}°`}
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>
            </div>
            <div className="pointer-events-none absolute inset-x-3 bottom-8 z-10 flex flex-col items-start gap-2 sm:right-auto sm:max-w-[55%]">
              {selectedStation ? (
                <p className="pointer-events-auto max-w-full truncate rounded-full border border-paper/15 bg-[#16130f]/90 px-3 py-1.5 text-sm backdrop-blur-sm">
                  {selectedStation.name}
                  <span className="font-num text-paper/75">
                    {selectedStation.temp == null ? "" : ` ${fmt(selectedStation.temp)}°`}
                    {selectedStation.wind == null
                      ? ""
                      : ` · ${windLabel(selectedStation)} ${fmt(selectedStation.wind)} m/s`}
                  </span>
                </p>
              ) : null}
              {selectedQuake ? (
                <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full border border-paper/15 bg-[#16130f]/90 py-1 pr-3 pl-1 backdrop-blur-sm">
                  <IntensityMark maxi={selectedQuake.maxi} compact />
                  <p className="truncate text-sm">
                    {selectedQuake.name}
                    <span className="font-num text-paper/70">
                      {" "}
                      {selectedQuake.mag == null ? "規模不明" : `M${selectedQuake.mag.toFixed(1)}`}
                    </span>
                  </p>
                </div>
              ) : null}
              <Legend layer={layer} />
            </div>
          </JapanMap>
        </section>
      </main>
    </div>
  )
}

function Legend({ layer }: { layer: MapLayer }) {
  if (layer === "wind") {
    return (
      <p className="pointer-events-auto rounded-full border border-paper/15 bg-[#16130f]/80 px-3 py-1 text-[11px] text-paper/75 backdrop-blur-sm">
        箭頭指向風吹去的方向，只畫 2 m/s 以上
      </p>
    )
  }
  if (layer === "quake") {
    return (
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-paper/15 bg-[#16130f]/80 px-2 py-1 backdrop-blur-sm">
        {["1", "3", "5-", "6-", "7"].map((maxi) => (
          <IntensityMark key={maxi} maxi={maxi} compact />
        ))}
      </div>
    )
  }
  const rain = layer === "rain"
  return (
    <div className="pointer-events-auto rounded-xl border border-paper/15 bg-[#16130f]/80 px-3 py-2 backdrop-blur-sm">
      <div
        className="h-2 w-40 rounded-full sm:w-52"
        style={{
          background: rain
            ? "linear-gradient(90deg,#2a3338,#3cb8c9 35%,#e7fbff)"
            : "linear-gradient(90deg,#314e86,#6f93b8,#ead7b4,#e39a4a,#e15a32,#b42318)",
        }}
      />
      <div className="mt-1 flex justify-between font-num text-[10px] text-paper/55">
        {rain ? (
          <>
            <span>0 mm</span>
            <span>30 mm / 1h</span>
          </>
        ) : (
          <>
            <span>-12°</span>
            <span>5°</span>
            <span>20°</span>
            <span>28°</span>
          </>
        )}
      </div>
      <p className="sr-only">{rain ? "一小時雨量色標，由深色到白色" : "氣溫色標，由藍到紅"}</p>
    </div>
  )
}
