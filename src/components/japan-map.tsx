"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import type { GeoJSONSource, Map } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"

import { JAPAN_VIEW } from "@/lib/geo"
import { downwindBearing, windFromCode } from "@/lib/parse"
import type { Quake, StationObs } from "@/lib/types"

export type MapLayer = "temp" | "rain" | "wind" | "quake"

export type MapSelection =
  | { kind: "station"; id: string }
  | { kind: "quake"; id: string }
  | null

export type CameraTarget = {
  token: number
  lon: number
  lat: number
  zoom: number
}

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] }

const TEMP_COLOR: unknown[] = [
  "interpolate",
  ["linear"],
  ["get", "temp"],
  -12,
  "#314e86",
  -2,
  "#6f93b8",
  5,
  "#ead7b4",
  12,
  "#e39a4a",
  20,
  "#e15a32",
  28,
  "#b42318",
]

const TEMP_RADIUS: unknown[] = ["interpolate", ["linear"], ["zoom"], 3.8, 2.1, 6, 4.4, 9, 8]

const RAIN_COLOR: unknown[] = [
  "interpolate",
  ["linear"],
  ["get", "rain"],
  0,
  "#2a3338",
  1,
  "#3cb8c9",
  8,
  "#e7fbff",
  30,
  "#ffffff",
]

const RAIN_OPACITY: unknown[] = ["case", [">", ["get", "rain"], 0], 0.95, 0.14]

const RAIN_RADIUS: unknown[] = ["interpolate", ["linear"], ["get", "rain"], 0, 2.1, 1, 5, 10, 9, 40, 15]

const QUAKE_RADIUS: unknown[] = [
  "interpolate",
  ["linear"],
  ["coalesce", ["get", "mag"], 1],
  0,
  7,
  3,
  12,
  5,
  20,
  7.5,
  32,
]

const QUAKE_RADIUS_EMPH: unknown[] = [
  "interpolate",
  ["linear"],
  ["coalesce", ["get", "mag"], 1],
  0,
  10,
  3,
  18,
  5,
  28,
  7.5,
  42,
]

const INTENSITY_COLOR: unknown[] = [
  "match",
  ["get", "maxi"],
  "1",
  "#e7e8f3",
  "2",
  "#9ec0e6",
  "3",
  "#6fbe6a",
  "4",
  "#f2e15a",
  "5-",
  "#f2b23a",
  "5+",
  "#ef7a2a",
  "6-",
  "#e23b2f",
  "6+",
  "#b41414",
  "7",
  "#7a1f6d",
  "#b7aa9a",
]

const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark"

function windArrow(): ImageData {
  const canvas = document.createElement("canvas")
  canvas.width = 48
  canvas.height = 48
  const context = canvas.getContext("2d")
  if (!context) throw new Error("無法繪製風向")
  context.translate(24, 24)
  context.strokeStyle = "#f4efe6"
  context.fillStyle = "#f4efe6"
  context.lineWidth = 3
  context.lineCap = "round"
  context.beginPath()
  context.moveTo(0, 14)
  context.lineTo(0, -10)
  context.stroke()
  context.beginPath()
  context.moveTo(0, -16)
  context.lineTo(8, -5)
  context.lineTo(-8, -5)
  context.closePath()
  context.fill()
  return context.getImageData(0, 0, 48, 48)
}

function stationCollection(stations: StationObs[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: stations.map((station) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [station.lon, station.lat] },
      properties: {
        kind: "station",
        id: station.id,
        name: station.name,
        temp: station.temp,
        hasTemp: station.temp == null ? 0 : 1,
        rain: station.rain1h ?? 0,
        wind: station.wind ?? 0,
        bearing: downwindBearing(station.windDir),
        windLabel: windFromCode(station.windDir).label,
      },
    })),
  }
}

function quakeCollection(quakes: Quake[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: quakes.map((quake) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [quake.lon, quake.lat] },
      properties: {
        kind: "quake",
        id: quake.id,
        name: quake.name,
        mag: quake.mag ?? 1,
        magLabel: quake.mag == null ? "—" : quake.mag.toFixed(1),
        maxi: quake.maxi,
      },
    })),
  }
}

function applyLayer(map: Map, layer: MapLayer) {
  const circles = "stations-circle"
  if (layer === "wind") {
    map.setLayoutProperty(circles, "visibility", "none")
    map.setLayoutProperty("wind-arrow", "visibility", "visible")
  } else {
    map.setLayoutProperty(circles, "visibility", "visible")
    map.setLayoutProperty("wind-arrow", "visibility", "none")
  }
  if (layer === "rain") {
    map.setFilter(circles, null)
    map.setPaintProperty(circles, "circle-color", RAIN_COLOR as never)
    map.setPaintProperty(circles, "circle-opacity", RAIN_OPACITY as never)
    map.setPaintProperty(circles, "circle-radius", RAIN_RADIUS as never)
  } else {
    map.setFilter(circles, ["==", ["get", "hasTemp"], 1])
    map.setPaintProperty(circles, "circle-color", TEMP_COLOR as never)
    map.setPaintProperty(circles, "circle-opacity", layer === "quake" ? 0.2 : 0.92)
    map.setPaintProperty(circles, "circle-radius", TEMP_RADIUS as never)
  }
  map.setPaintProperty(
    "quakes-glow",
    "circle-radius",
    (layer === "quake" ? QUAKE_RADIUS_EMPH : QUAKE_RADIUS) as never,
  )
  map.setPaintProperty("quakes-glow", "circle-opacity", layer === "quake" ? 0.28 : 0.16)
}

function tipNode(properties: GeoJSON.GeoJsonProperties): HTMLElement {
  const props = properties ?? {}
  const root = document.createElement("div")
  root.className = "sokkou-tip"
  const title = document.createElement("p")
  title.className = "sokkou-tip-title"
  title.textContent = String(props.name ?? "")
  const meta = document.createElement("p")
  if (props.kind === "quake") {
    meta.textContent = `M${props.magLabel} · 震度 ${props.maxi || "—"}`
  } else if (Number(props.hasTemp) === 1) {
    const rain = Number(props.rain)
    const rainText = rain > 0 ? ` · 雨 ${rain.toFixed(1)} mm` : ""
    meta.textContent = `${Number(props.temp).toFixed(1)}°C · ${props.windLabel}${rainText}`
  } else {
    meta.textContent = String(props.windLabel ?? "沒有氣溫")
  }
  root.append(title, meta)
  return root
}

export function JapanMap({
  stations,
  quakes,
  layer,
  selected,
  camera,
  onPick,
  children,
}: {
  stations: StationObs[]
  quakes: Quake[]
  layer: MapLayer
  selected: MapSelection
  camera: CameraTarget | null
  onPick: (selection: MapSelection) => void
  children?: ReactNode
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<Map | null>(null)
  const onPickRef = useRef(onPick)
  const [ready, setReady] = useState(false)
  onPickRef.current = onPick

  const stationsGeo = useMemo(() => stationCollection(stations), [stations])
  const quakesGeo = useMemo(() => quakeCollection(quakes), [quakes])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let map: Map | null = null
    let cancelled = false
    const popupHolder: { current: import("maplibre-gl").Popup | null } = { current: null }

    void import("maplibre-gl").then((maplibregl) => {
      if (cancelled) return
      maplibregl.setWorkerUrl("/maplibre-gl-worker.js")
      map = new maplibregl.Map({
        container,
        style: MAP_STYLE,
        center: [JAPAN_VIEW.lon, JAPAN_VIEW.lat],
        zoom: JAPAN_VIEW.zoom,
        attributionControl: { compact: true },
        minZoom: 3.5,
        maxZoom: 11.5,
      })
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right")
      map.on("load", () => {
        if (!map || cancelled) return
        map.addImage("wind-arrow", windArrow(), { pixelRatio: 2 })
        map.addSource("stations", { type: "geojson", data: EMPTY })
        map.addSource("quakes", { type: "geojson", data: EMPTY })
        map.addSource("selected", { type: "geojson", data: EMPTY })
        map.addLayer({
          id: "stations-circle",
          type: "circle",
          source: "stations",
          paint: {
            "circle-color": TEMP_COLOR as never,
            "circle-radius": TEMP_RADIUS as never,
            "circle-opacity": 0.92,
            "circle-stroke-width": 0.6,
            "circle-stroke-color": "rgba(20,16,12,0.55)",
          },
        })
        map.addLayer({
          id: "wind-arrow",
          type: "symbol",
          source: "stations",
          filter: ["all", [">=", ["get", "wind"], 2], [">=", ["get", "bearing"], 0]],
          layout: {
            "icon-image": "wind-arrow",
            "icon-rotate": ["get", "bearing"],
            "icon-rotation-alignment": "map",
            "icon-allow-overlap": false,
            "icon-size": ["interpolate", ["linear"], ["get", "wind"], 2, 0.5, 10, 0.85, 20, 1.15] as never,
            visibility: "none",
          },
        })
        map.addLayer({
          id: "quakes-glow",
          type: "circle",
          source: "quakes",
          paint: {
            "circle-color": INTENSITY_COLOR as never,
            "circle-radius": QUAKE_RADIUS as never,
            "circle-opacity": 0.16,
            "circle-stroke-width": 1.5,
            "circle-stroke-color": INTENSITY_COLOR as never,
            "circle-stroke-opacity": 0.9,
          },
        })
        map.addLayer({
          id: "quakes-core",
          type: "circle",
          source: "quakes",
          paint: {
            "circle-color": INTENSITY_COLOR as never,
            "circle-radius": 3.5,
            "circle-stroke-width": 1,
            "circle-stroke-color": "#16130f",
          },
        })
        map.addLayer({
          id: "selected-ring",
          type: "circle",
          source: "selected",
          paint: {
            "circle-radius": 16,
            "circle-color": "rgba(0,0,0,0)",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#e0b15a",
          },
        })

        const popup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 12,
          className: "sokkou-popup",
        })
        popupHolder.current = popup
        const hideTip = () => {
          if (map) map.getCanvas().style.cursor = ""
          popup.remove()
        }
        for (const layerId of ["stations-circle", "wind-arrow", "quakes-core"]) {
          map.on("mousemove", layerId, (event) => {
            const feature = event.features?.[0]
            if (!feature || !map) return
            map.getCanvas().style.cursor = "pointer"
            popup.setLngLat(event.lngLat).setDOMContent(tipNode(feature.properties)).addTo(map)
          })
          map.on("mouseleave", layerId, hideTip)
        }
        map.on("click", (event) => {
          const features = map?.queryRenderedFeatures(event.point, {
            layers: ["quakes-core", "wind-arrow", "stations-circle"],
          })
          const feature = features?.[0]
          const id = feature?.properties?.id
          const kind = feature?.properties?.kind
          if ((kind === "station" || kind === "quake") && id) {
            onPickRef.current({ kind, id: String(id) })
            return
          }
          onPickRef.current(null)
        })
        mapRef.current = map
        setReady(true)
      })
    })

    const observer = new ResizeObserver(() => map?.resize())
    observer.observe(container)

    return () => {
      cancelled = true
      observer.disconnect()
      popupHolder.current?.remove()
      map?.remove()
      mapRef.current = null
      setReady(false)
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    ;(map.getSource("stations") as GeoJSONSource | undefined)?.setData(stationsGeo)
    ;(map.getSource("quakes") as GeoJSONSource | undefined)?.setData(quakesGeo)
    applyLayer(map, layer)
  }, [ready, stationsGeo, quakesGeo, layer])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    let coordinates: [number, number] | null = null
    if (selected?.kind === "station") {
      const station = stations.find((item) => item.id === selected.id)
      if (station) coordinates = [station.lon, station.lat]
    } else if (selected?.kind === "quake") {
      const quake = quakes.find((item) => item.id === selected.id)
      if (quake) coordinates = [quake.lon, quake.lat]
    }
    const data: GeoJSON.FeatureCollection = coordinates
      ? {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              geometry: { type: "Point", coordinates },
              properties: {},
            },
          ],
        }
      : EMPTY
    ;(map.getSource("selected") as GeoJSONSource | undefined)?.setData(data)
  }, [ready, selected, stations, quakes])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !camera) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    map.flyTo({
      center: [camera.lon, camera.lat],
      zoom: Math.max(map.getZoom(), camera.zoom),
      duration: reduce ? 0 : 900,
      essential: true,
    })
  }, [camera, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    let marker: import("maplibre-gl").Marker | null = null
    let cancelled = false
    const latest = quakes[0]
    const age = latest ? Date.now() - Date.parse(latest.time) : Number.POSITIVE_INFINITY
    if (!latest || age > 6 * 3600 * 1000) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    void import("maplibre-gl").then((maplibregl) => {
      if (cancelled || mapRef.current !== map) return
      const element = document.createElement("div")
      element.className = reduce ? "quake-dot" : "quake-pulse"
      marker = new maplibregl.Marker({ element, anchor: "center" })
        .setLngLat([latest.lon, latest.lat])
        .addTo(map)
    })
    return () => {
      cancelled = true
      marker?.remove()
    }
  }, [ready, quakes])

  return (
    <div className="relative h-full min-h-[420px] overflow-hidden bg-[#16130f]">
      <div ref={containerRef} className="sokkou-map" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(14,12,10,0.42)_100%)]" />
      {children}
    </div>
  )
}

export function resetCamera(): CameraTarget {
  return { token: Date.now(), ...JAPAN_VIEW }
}
