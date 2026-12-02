;(() => {
  const AMEDAS_TIME = "https://www.jma.go.jp/bosai/amedas/data/latest_time.txt"
  const AMEDAS_MAP = "https://www.jma.go.jp/bosai/amedas/data/map"
  const QUAKE_LIST = "https://www.jma.go.jp/bosai/quake/data/list.json"
  const TSUNAMI_LIST = "https://www.jma.go.jp/bosai/tsunami/data/list.json"
  const EXTRA_FEED = "https://www.data.jma.go.jp/developer/xml/feed/extra.xml"
  const FORECAST = "https://www.jma.go.jp/bosai/forecast/data/forecast"
  const OVERVIEW = "https://www.jma.go.jp/bosai/forecast/data/overview_forecast"
  const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark"
  const VIEW = { lon: 137.15, lat: 36.05, zoom: 4.72 }
  const WARNING_LINK =
    /https:\/\/www\.data\.jma\.go\.jp\/developer\/xml\/data\/(\d{14})_0_VPWW53_(\d{6})\.xml/g

  const PREFECTURES = {
    "01": "北海道", "02": "青森", "03": "岩手", "04": "宮城", "05": "秋田", "06": "山形",
    "07": "福島", "08": "茨城", "09": "栃木", "10": "群馬", "11": "埼玉", "12": "千葉",
    "13": "東京", "14": "神奈川", "15": "新潟", "16": "富山", "17": "石川", "18": "福井",
    "19": "山梨", "20": "長野", "21": "岐阜", "22": "靜岡", "23": "愛知", "24": "三重",
    "25": "滋賀", "26": "京都", "27": "大阪", "28": "兵庫", "29": "奈良", "30": "和歌山",
    "31": "鳥取", "32": "島根", "33": "岡山", "34": "廣島", "35": "山口", "36": "德島",
    "37": "香川", "38": "愛媛", "39": "高知", "40": "福岡", "41": "佐賀", "42": "長崎",
    "43": "熊本", "44": "大分", "45": "宮崎", "46": "鹿兒島", "47": "沖繩",
  }
  const CITIES = [
    { code: "016000", zh: "札幌", lat: 43.064, lon: 141.347 },
    { code: "040000", zh: "仙台", lat: 38.268, lon: 140.869 },
    { code: "130000", zh: "東京", lat: 35.681, lon: 139.767 },
    { code: "150000", zh: "新潟", lat: 37.916, lon: 139.036 },
    { code: "170000", zh: "金澤", lat: 36.561, lon: 136.656 },
    { code: "230000", zh: "名古屋", lat: 35.181, lon: 136.906 },
    { code: "270000", zh: "大阪", lat: 34.694, lon: 135.502 },
    { code: "340000", zh: "廣島", lat: 34.396, lon: 132.46 },
    { code: "400000", zh: "福岡", lat: 33.59, lon: 130.401 },
    { code: "471000", zh: "那霸", lat: 26.212, lon: 127.679 },
  ]
  const WIND_LABELS = [
    "無風", "東北偏北", "東北", "東北偏東", "東", "東南偏東", "東南", "東南偏南",
    "南", "西南偏南", "西南", "西南偏西", "西", "西北偏西", "西北", "西北偏北", "北",
  ]
  const INTENSITY_ORDER = ["", "0", "1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"]
  const INTENSITY = {
    "1": ["#e7e8f3", "#242733"],
    "2": ["#9ec0e6", "#102033"],
    "3": ["#6fbe6a", "#08210a"],
    "4": ["#f2e15a", "#2c2508"],
    "5-": ["#f2b23a", "#2a1c05"],
    "5+": ["#ef7a2a", "#fff8f3"],
    "6-": ["#e23b2f", "#fff7f5"],
    "6+": ["#b41414", "#fff6f4"],
    "7": ["#7a1f6d", "#fff5fb"],
  }
  const SEVERITY_LABEL = {
    special: "特別警報",
    warning: "警報",
    advisory: "注意報",
    cleared: "解除",
    info: "資訊",
  }
  const SEVERITY_TONE = {
    special: "#c46bd4",
    warning: "#e23b2f",
    advisory: "#e0b15a",
    cleared: "#7f8c86",
    info: "#c5c0b6",
  }
  const TSUNAMI_LABEL = {
    major: "大津波警報",
    warning: "津波警報",
    advisory: "津波注意報",
    minor: "輕微海面變動",
    cleared: "解除",
    info: "津波資訊",
  }
  const TABS = [
    ["quake", "地震"],
    ["warning", "警報"],
    ["weather", "天氣"],
    ["station", "測站"],
  ]
  const LAYERS = [
    ["temp", "氣溫"],
    ["rain", "雨"],
    ["wind", "風"],
    ["quake", "地震"],
  ]
  const GLYPH = {
    sun: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="5" fill="#e0b15a"/><g stroke="#e0b15a" stroke-width="1.6" stroke-linecap="round"><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2 2M22.5 22.5l2 2M24.5 7.5l-2 2M9.5 22.5l-2 2"/></g></svg>`,
    rain: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 18h12a5 5 0 0 0 .4-10 7 7 0 0 0-13.4 2A4 4 0 0 0 10 18z" fill="#c9d5df"/><path d="M12 21l-1 4M17 21l-1 4M22 21l-1 4" stroke="#7eb8c9" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    snow: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 16h12a5 5 0 0 0 .4-10 7 7 0 0 0-13.4 2A4 4 0 0 0 10 16z" fill="#d5dde6"/><path d="M12 22v4M16 21v5M20 22v4" stroke="#f4efe6" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    cloud: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 20h14a5 5 0 0 0 .3-10 7.5 7.5 0 0 0-14.4 2.2A4.2 4.2 0 0 0 9 20z" fill="#c5c0b6"/></svg>`,
    unknown: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6" fill="none" stroke="#c5c0b6" stroke-width="1.6"/></svg>`,
  }

  const state = {
    catalog: null,
    report: null,
    layer: "temp",
    tab: "quake",
    quakeFilter: "all",
    selected: null,
    query: "",
    mapQuery: "",
    cityCode: "130000",
    refreshing: false,
    refreshError: null,
    sourceFocus: "amedas",
    pendingExtra: true,
    now: Date.now(),
  }

  let map = null
  let mapReady = false
  let pulse = null
  let generation = 0

  const $ = (id) => document.getElementById(id)

  function h(tag, props, ...kids) {
    const node = document.createElement(tag)
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (value == null || value === false) continue
        if (key === "class") node.className = value
        else if (key === "text") node.textContent = String(value)
        else if (key.startsWith("on")) node.addEventListener(key.slice(2), value)
        else node.setAttribute(key, value === true ? "" : String(value))
      }
    }
    for (const kid of kids) append(node, kid)
    return node
  }

  function append(node, kid) {
    if (kid == null || kid === false) return
    if (Array.isArray(kid)) {
      for (const item of kid) append(node, item)
      return
    }
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)))
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild)
  }

  function fmt(value, digits = 1) {
    if (value == null || !Number.isFinite(value)) return "—"
    return value.toFixed(digits)
  }

  function formatClock(date, timeZone) {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(date)
  }

  function formatDate(date, timeZone) {
    return new Intl.DateTimeFormat("zh-Hant", {
      timeZone,
      month: "long",
      day: "numeric",
      weekday: "short",
    }).format(date)
  }

  function formatAgo(iso, now = state.now) {
    const time = Date.parse(iso)
    if (!Number.isFinite(time)) return "時間不明"
    const minutes = Math.round((now - time) / 60000)
    if (Math.abs(minutes) < 1) return "剛剛"
    if (minutes < 0) return formatAbsolute(iso)
    if (minutes < 60) return `${minutes} 分鐘前`
    const hours = Math.round(minutes / 60)
    if (hours < 24) return `${hours} 小時前`
    return `${Math.round(hours / 24)} 天前`
  }

  function formatAbsolute(iso) {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return "時間不明"
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tokyo",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date)
    const pick = (type) => parts.find((part) => part.type === type)?.value ?? ""
    return `${pick("day")}/${pick("month")} ${pick("hour")}:${pick("minute")}`
  }

  function jstStamp(date) {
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
    const pick = (type) => parts.find((part) => part.type === type)?.value ?? "00"
    return `${pick("year")}${pick("month")}${pick("day")}${pick("hour")}${pick("minute")}${pick("second")}`
  }

  function clockJst(iso) {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return iso
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tokyo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date)
  }

  function errorMessage(error) {
    if (error && error.name === "AbortError") return "連線逾時"
    if (error instanceof Error) return error.message.slice(0, 180)
    return "取資料失敗"
  }

  async function getText(url, timeoutMs = 12000) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const response = await fetch(url, { cache: "no-store", signal: ctrl.signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.text()
    } finally {
      clearTimeout(timer)
    }
  }

  function observationPair(value) {
    if (!Array.isArray(value)) return null
    const reading = value[0]
    return typeof reading === "number" && Number.isFinite(reading) ? reading : null
  }

  function windFromCode(code) {
    if (code == null || !Number.isInteger(code) || code < 0 || code > 16) {
      return { label: "風向不明", fromDeg: null }
    }
    if (code === 0) return { label: WIND_LABELS[0], fromDeg: null }
    return { label: WIND_LABELS[code], fromDeg: code === 16 ? 0 : code * 22.5 }
  }

  function downwindBearing(code) {
    const { fromDeg } = windFromCode(code)
    if (fromDeg == null) return -1
    return (fromDeg + 180) % 360
  }

  function parseCod(cod) {
    if (!cod) return null
    const match = String(cod).trim().match(/^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)([+-]\d+)?\/?$/)
    if (!match) return null
    const lat = Number(match[1])
    const lon = Number(match[2])
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
    let depthKm = null
    if (match[3]) {
      const meters = Math.abs(Number(match[3]))
      depthKm = Number.isFinite(meters) ? Math.round(meters / 100) / 10 : null
    }
    return { lat, lon, depthKm }
  }

  function quakeRank(title) {
    if (title.includes("震源・震度")) return 3
    if (title.includes("震源に関する")) return 2
    if (title.includes("震度速報")) return 1
    return 0
  }

  function quakeScore(row) {
    let score = quakeRank(row.ttl || "") * 10
    const serial = Number(row.ser)
    if (Number.isFinite(serial)) score += serial
    if (row.maxi) score += 5
    if (row.cod) score += 3
    return score
  }

  function intensityRank(maxi) {
    const index = INTENSITY_ORDER.indexOf(maxi ?? "")
    return index < 0 ? 0 : index
  }

  function prefectureName(code) {
    return PREFECTURES[String(code).padStart(2, "0")] ?? `分區 ${code}`
  }

  function severityFromNames(names) {
    if (names.some((name) => name.includes("特別警報"))) return "special"
    if (names.some((name) => name.includes("警報"))) return "warning"
    if (names.some((name) => name.includes("注意報"))) return "advisory"
    if (names.length === 0) return "cleared"
    return "info"
  }

  function kindRank(name) {
    if (name.includes("特別警報")) return 0
    if (name.includes("警報")) return 1
    if (name.includes("注意報")) return 2
    return 3
  }

  function classifyTsunami(texts) {
    const active = texts.filter((text) => !text.includes("解除"))
    const pool = active.length > 0 ? active : texts
    if (pool.some((text) => text.includes("大津波"))) return "major"
    if (pool.some((text) => text.includes("津波警報"))) return "warning"
    if (pool.some((text) => text.includes("津波注意報"))) return "advisory"
    if (texts.length > 0 && texts.every((text) => text.includes("解除"))) return "cleared"
    if (pool.some((text) => text.includes("若干") || text.includes("海面変動"))) return "minor"
    return "info"
  }

  function slotIndex(times, nowMs) {
    let index = 0
    for (let i = 0; i < times.length; i += 1) {
      const time = Date.parse(times[i])
      if (Number.isFinite(time) && time <= nowMs) index = i
    }
    return index
  }

  function finiteNumbers(values) {
    if (!Array.isArray(values)) return []
    return values.map((value) => Number(value)).filter((value) => Number.isFinite(value))
  }

  function kata(text) {
    return text.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
  }

  function stationMatches(station, query) {
    const needle = kata(query.trim().toLowerCase())
    if (!needle) return false
    return [station.name, station.en, station.kana].some((value) => kata(String(value).toLowerCase()).includes(needle))
  }

  function depthLabel(km) {
    if (km == null) return "深度不明"
    if (km <= 0) return "很淺"
    return `深度 ${fmt(km, km < 10 ? 1 : 0)} km`
  }

  function weatherKind(code) {
    const group = Math.floor(Number(code) / 100)
    if (group === 1) return "sun"
    if (group === 2) return "cloud"
    if (group === 3) return "rain"
    if (group === 4) return "snow"
    return "unknown"
  }

  function glyph(code) {
    const node = h("span", { class: "glyph", "aria-hidden": "true" })
    node.innerHTML = GLYPH[weatherKind(code)]
    return node
  }

  function badge(maxi, compact) {
    const tone = INTENSITY[maxi] ?? ["#3c342c", "#f4efe6"]
    return h("span", {
      class: compact ? "badge sm" : "badge",
      style: `background:${tone[0]};color:${tone[1]}`,
      text: maxi || "—",
    })
  }

  async function mapPool(items, limit, task) {
    const results = new Array(items.length)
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

  async function loadAmedas() {
    try {
      const latest = (await getText(AMEDAS_TIME, 8000)).trim()
      let cursor = new Date(latest)
      if (Number.isNaN(cursor.getTime())) throw new Error("觀測時刻無法讀取")
      let mapJson = null
      let used = cursor
      for (let attempt = 0; attempt < 4; attempt += 1) {
        const stamp = jstStamp(cursor)
        try {
          mapJson = JSON.parse(await getText(`${AMEDAS_MAP}/${stamp}.json`, 12000))
          used = cursor
          break
        } catch {
          cursor = new Date(cursor.getTime() - 10 * 60 * 1000)
        }
      }
      if (!mapJson) throw new Error("測站分布圖暫時取不到")
      const stations = []
      for (const [id, obs] of Object.entries(mapJson)) {
        const meta = state.catalog[id]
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
          detail: stations.length > 0 ? `アメダス ${clockJst(at)} · ${stations.length} 站` : "這一時刻沒有可定位的測站",
        },
      }
    } catch (error) {
      return {
        at: null,
        stations: [],
        source: { id: "amedas", label: "測站", ok: false, detail: errorMessage(error) },
      }
    }
  }

  function toQuake(row) {
    const point = parseCod(row.cod)
    if (!point) return null
    const magnitude = Number(row.mag)
    const prefs = (row.int ?? [])
      .map((item) => ({ name: prefectureName(String(item.code ?? "")), maxi: String(item.maxi ?? "") }))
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

  async function loadQuakes() {
    try {
      const rows = JSON.parse(await getText(QUAKE_LIST))
      const best = new Map()
      for (const row of rows) {
        if (!row.eid || !row.ttl) continue
        const prev = best.get(row.eid)
        if (!prev || quakeScore(row) > quakeScore(prev)) best.set(row.eid, row)
      }
      const quakes = [...best.values()]
        .map(toQuake)
        .filter(Boolean)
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
      return { quakes: [], source: { id: "quake", label: "地震", ok: false, detail: errorMessage(error) } }
    }
  }

  async function loadTsunami() {
    try {
      const rows = JSON.parse(await getText(TSUNAMI_LIST, 8000))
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
      return { tsunami: [], source: { id: "tsunami", label: "海嘯", ok: false, detail: errorMessage(error) } }
    }
  }

  function localChildren(node, name) {
    if (!node) return []
    return [...node.children].filter((child) => child.localName === name)
  }

  function textOf(node) {
    return (node?.textContent || "").replace(/\s+/g, " ").trim()
  }

  function collectKinds(info) {
    if (!info) return []
    const grouped = new Map()
    for (const item of localChildren(info, "Item")) {
      const areas = localChildren(localChildren(item, "Areas")[0], "Area")
        .map((area) => textOf(localChildren(area, "Name")[0]))
        .filter(Boolean)
      for (const kind of localChildren(item, "Kind")) {
        const name = textOf(localChildren(kind, "Name")[0])
        if (!name || name === "解除") continue
        const set = grouped.get(name) ?? new Set()
        for (const area of areas) set.add(area)
        grouped.set(name, set)
      }
    }
    return [...grouped.entries()]
      .map(([name, areas]) => ({ name, areas: [...areas].slice(0, 8) }))
      .sort((a, b) => kindRank(a.name) - kindRank(b.name) || a.name.localeCompare(b.name, "ja"))
      .slice(0, 8)
  }

  function parseWarningXml(xml) {
    const doc = new DOMParser().parseFromString(xml, "text/xml")
    if (doc.querySelector("parsererror")) return null
    const head = doc.getElementsByTagNameNS("*", "Head")[0]
    if (!head) return null
    const headline = localChildren(head, "Headline")[0]
    const infos = localChildren(headline, "Information")
    const subareas = infos.find((info) => (info.getAttribute("type") || "").includes("一次細分区域"))
    const prefecture = infos.find((info) => (info.getAttribute("type") || "").includes("府県予報区等"))
    const kinds = collectKinds(subareas)
    const resolved = kinds.length > 0 ? kinds : collectKinds(prefecture)
    return {
      title: textOf(localChildren(head, "Title")[0]) || "氣象警報・注意報",
      time: textOf(localChildren(head, "ReportDateTime")[0]),
      headline: textOf(localChildren(headline, "Text")[0]),
      severity: severityFromNames(resolved.map((kind) => kind.name)),
      kinds: resolved,
    }
  }

  function extractWarningLinks(atom) {
    const best = new Map()
    for (const match of atom.matchAll(WARNING_LINK)) {
      const url = match[0]
      const stamp = match[1]
      const code = match[2]
      const prev = best.get(code)
      if (!prev || stamp > prev.stamp) best.set(code, { stamp, code, url })
    }
    return [...best.values()].sort((a, b) => (a.stamp < b.stamp ? 1 : -1))
  }

  async function loadWarnings(now) {
    try {
      const atom = await getText(EXTRA_FEED, 12000)
      const links = extractWarningLinks(atom).slice(0, 28)
      const parsed = []
      let stopped = false
      const pool = mapPool(links, 8, async (link) => {
        if (stopped) return null
        try {
          const bulletin = parseWarningXml(await getText(link.url, 7000))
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
      const rank = { special: 0, warning: 1, advisory: 2, info: 3, cleared: 4 }
      const warnings = parsed
        .filter(Boolean)
        .sort((a, b) => rank[a.severity] - rank[b.severity] || Date.parse(b.time) - Date.parse(a.time))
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
      return { warnings: [], source: { id: "warning", label: "警報", ok: false, detail: errorMessage(error) } }
    }
  }

  function seriesValue(block, key, now) {
    const series = block?.timeSeries?.find((item) => item.areas?.some((area) => area[key]?.length))
    if (!series) return { area: "", value: "" }
    const area = series.areas?.[0]
    const values = area?.[key] ?? []
    if (values.length === 0) return { area: area?.area?.name ?? "", value: "" }
    const index = Math.min(slotIndex(series.timeDefines ?? [], now), values.length - 1)
    return { area: area?.area?.name ?? "", value: String(values[index] ?? "") }
  }

  async function loadCity(city, now) {
    const [forecastText, overviewText] = await Promise.all([
      getText(`${FORECAST}/${city.code}.json`, 10000),
      getText(`${OVERVIEW}/${city.code}.json`, 10000).catch(() => ""),
    ])
    const blocks = JSON.parse(forecastText)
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
        const parsed = JSON.parse(overviewText)
        overview = String(parsed.text ?? "").replace(/[ \t\u3000]+/g, " ").trim().slice(0, 700)
      } catch {
        overview = ""
      }
    }
    const pop = popSlot.value.trim() === "" ? Number.NaN : Number(popSlot.value)
    return {
      code: city.code,
      zh: city.zh,
      lat: city.lat,
      lon: city.lon,
      area: weather.area || city.zh,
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

  async function loadForecasts(now) {
    const results = await Promise.all(
      CITIES.map(async (city) => {
        try {
          return await loadCity(city, now)
        } catch {
          return null
        }
      }),
    )
    const forecasts = results.filter(Boolean)
    return {
      forecasts,
      source: {
        id: "forecast",
        label: "預報",
        ok: forecasts.length > 0,
        detail: forecasts.length > 0 ? `${forecasts.length} / ${CITIES.length} 個代表城市` : "府県預報暫時取不到",
      },
    }
  }

  function pickExtreme(stations, read, direction, ignoreZero = false) {
    let best = null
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

  function assemble(parts, now) {
    const stations = parts.amedas.stations
    const warnings = parts.warnings.warnings
    return {
      fetchedAt: new Date(now).toISOString(),
      amedasAt: parts.amedas.at,
      sources: [
        parts.amedas.source,
        parts.quakes.source,
        parts.tsunami.source,
        parts.warnings.source,
        parts.forecasts.source,
      ],
      stations,
      quakes: parts.quakes.quakes,
      tsunami: parts.tsunami.tsunami,
      warnings,
      forecasts: parts.forecasts.forecasts,
      extremes: {
        cold: pickExtreme(stations, (station) => station.temp, "min"),
        hot: pickExtreme(stations, (station) => station.temp, "max"),
        wind: pickExtreme(stations, (station) => station.wind, "max"),
        rain: pickExtreme(stations, (station) => station.rain1h, "max", true),
      },
      counts: {
        stations: stations.length,
        raining: stations.filter((station) => (station.rain1h ?? 0) > 0).length,
        specials: warnings.filter((item) => item.severity === "special").length,
        warnings: warnings.filter((item) => item.severity === "warning").length,
        advisories: warnings.filter((item) => item.severity === "advisory").length,
      },
    }
  }

  const emptyExtra = {
    warnings: { warnings: [], source: { id: "warning", label: "警報", ok: true, detail: "警報公報讀取中" } },
    forecasts: { forecasts: [], source: { id: "forecast", label: "預報", ok: true, detail: "城市預報讀取中" } },
  }

  async function refresh() {
    if (!state.catalog) return
    const token = ++generation
    state.refreshing = true
    state.refreshError = null
    paintChrome()
    const now = Date.now()
    try {
      const [amedas, quakes, tsunami] = await Promise.all([loadAmedas(), loadQuakes(), loadTsunami()])
      if (token !== generation) return
      const previous = state.report
      state.pendingExtra = true
      state.report = assemble(
        {
          amedas,
          quakes,
          tsunami,
          warnings: previous
            ? { warnings: previous.warnings, source: previous.sources.find((item) => item.id === "warning") }
            : emptyExtra.warnings,
          forecasts: previous
            ? { forecasts: previous.forecasts, source: previous.sources.find((item) => item.id === "forecast") }
            : emptyExtra.forecasts,
        },
        now,
      )
      state.refreshing = false
      paint()
      const [warnings, forecasts] = await Promise.all([loadWarnings(now), loadForecasts(now)])
      if (token !== generation) return
      state.pendingExtra = false
      state.report = assemble({ amedas, quakes, tsunami, warnings, forecasts }, now)
      paint()
    } catch (error) {
      if (token !== generation) return
      state.refreshing = false
      state.pendingExtra = false
      state.refreshError = state.report ? "這次更新沒有成功，畫面仍是上一筆。" : errorMessage(error)
      paintChrome()
    }
  }

  function tickClock() {
    const now = new Date()
    state.now = now.getTime()
    $("clock-date").textContent = formatDate(now, "Asia/Tokyo")
    $("clock-time").textContent = formatClock(now, "Asia/Tokyo")
    $("clock-sub").textContent = `東京時間 · 香港 ${formatClock(now, "Asia/Hong_Kong")}`
    for (const node of document.querySelectorAll("[data-ago]")) {
      node.textContent = formatAgo(node.getAttribute("data-ago"))
    }
  }

  function selectedStation() {
    if (state.selected?.kind !== "station" || !state.report) return null
    return state.report.stations.find((station) => station.id === state.selected.id) ?? null
  }

  function selectedQuake() {
    if (state.selected?.kind !== "quake" || !state.report) return null
    return state.report.quakes.find((quake) => quake.id === state.selected.id) ?? null
  }

  function focusStation(station, fly) {
    state.selected = { kind: "station", id: station.id }
    state.mapQuery = ""
    $("map-query").value = ""
    paint()
    if (fly) flyTo(station.lon, station.lat, 7.1)
    else syncSelection()
  }

  function focusQuake(quake) {
    state.selected = { kind: "quake", id: quake.id }
    state.tab = "quake"
    paint()
    flyTo(quake.lon, quake.lat, 6.2)
  }

function flyTo(lon, lat, zoom, exact = false) {
  if (!map || !mapReady) return
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  map.flyTo({
    center: [lon, lat],
    zoom: exact ? zoom : Math.max(map.getZoom(), zoom),
    duration: reduce ? 0 : 900,
    essential: true,
  })
}

function restartBar() {
  const bar = $("bar")
  const next = bar.cloneNode(false)
  bar.replaceWith(next)
  next.id = "bar"
}

  function paintChrome() {
    const report = state.report
    const sources = $("sources")
    clear(sources)
    const list = report?.sources ?? [
      { id: "amedas", label: "測站", ok: false, detail: "讀取中" },
      { id: "quake", label: "地震", ok: false, detail: "讀取中" },
      { id: "tsunami", label: "海嘯", ok: false, detail: "讀取中" },
      { id: "warning", label: "警報", ok: false, detail: "讀取中" },
      { id: "forecast", label: "預報", ok: false, detail: "讀取中" },
    ]
    for (const source of list) {
      sources.append(
        h(
          "button",
          {
            type: "button",
            class: `chip${source.ok ? "" : " bad"}${state.sourceFocus === source.id ? " on" : ""}`,
            title: source.detail,
            onclick: () => {
              state.sourceFocus = source.id
              paintChrome()
            },
          },
          h("span", { class: "dot" }),
          source.label,
        ),
      )
    }
    const focused = list.find((source) => source.id === state.sourceFocus) ?? list[0]
    $("source-line").textContent = focused?.detail || "正在讀取氣象廳公開資料…"
    $("fetched").textContent = report ? formatAgo(report.fetchedAt) : "尚未更新"
    $("fetched").setAttribute("data-ago", report?.fetchedAt || "")
    const button = $("refresh")
    button.disabled = state.refreshing
    button.textContent = state.refreshing ? "更新中" : "更新"
    const error = $("error")
    error.hidden = !state.refreshError
    error.textContent = state.refreshError || ""
    const banner = $("tsunami")
    const fetchedMs = report ? Date.parse(report.fetchedAt) : 0
    const alert = report?.tsunami.find((item) => {
      if (item.level !== "major" && item.level !== "warning") return false
      return fetchedMs - Date.parse(item.time) < 24 * 3600 * 1000
    })
    banner.hidden = !alert
    banner.textContent = alert
      ? `${alert.level === "major" ? "大津波警報" : "津波警報"} · ${alert.name} · ${alert.summary}`
      : ""
  }

  function extreme(label, value, unit, place, station) {
    return h(
      "button",
      {
        type: "button",
        class: "extreme",
        disabled: station ? null : true,
        onclick: station ? () => focusStation(station, true) : null,
      },
      h("span", { class: "k", text: label }),
      h("span", { class: "v" }, value, h("span", { class: "u", text: unit })),
      h("span", { class: "p", text: place }),
    )
  }

  function paintExtremes() {
    const box = $("extremes")
    clear(box)
    const report = state.report
    if (!report) {
      for (const label of ["最低氣溫", "最高氣溫", "最大風速", "一小時雨量"]) {
        box.append(extreme(label, "—", "", "讀取中"))
      }
      return
    }
    const { cold, hot, wind, rain } = report.extremes
    box.append(
      extreme("最低氣溫", fmt(cold?.temp), "°", cold?.name ?? "尚無測站", cold),
      extreme("最高氣溫", fmt(hot?.temp), "°", hot?.name ?? "尚無測站", hot),
      extreme("最大風速", fmt(wind?.wind), "m/s", wind?.name ?? "尚無測站", wind),
      extreme("一小時雨量", rain ? fmt(rain.rain1h) : "0", "mm", rain?.name ?? "這一小時沒有測到降雨", rain),
    )
  }

  function paintTabs() {
    const tabs = $("tabs")
    clear(tabs)
    for (const [id, label] of TABS) {
      tabs.append(
        h("button", {
          type: "button",
          class: `tab${state.tab === id ? " on" : ""}`,
          role: "tab",
          "aria-selected": state.tab === id ? "true" : "false",
          text: label,
          onclick: () => {
            state.tab = id
            paintDesk()
            paintTabs()
          },
        }),
      )
    }
  }

  function paintLayers() {
    const layers = $("layers")
    clear(layers)
    for (const [id, label] of LAYERS) {
      layers.append(
        h("button", {
          type: "button",
          class: `layer${state.layer === id ? " on" : ""}`,
          "aria-pressed": state.layer === id ? "true" : "false",
          text: label,
          onclick: () => {
            state.layer = id
            paintLayers()
            paintLegend()
            applyLayer()
          },
        }),
      )
    }
    layers.append(
      h("button", {
        type: "button",
        class: "layer",
        text: "全圖",
        onclick: () => flyTo(VIEW.lon, VIEW.lat, VIEW.zoom, true),
      }),
    )
  }

  function paintLegend() {
    const legend = $("legend")
    clear(legend)
    if (state.layer === "wind") {
      legend.append(h("div", { class: "legend" }, h("p", { text: "箭頭指向風吹去的方向，只畫 2 m/s 以上" })))
      return
    }
    if (state.layer === "quake") {
      legend.append(
        h(
          "div",
          { class: "legend legend-marks" },
          ["1", "3", "5-", "6-", "7"].map((maxi) => badge(maxi, true)),
        ),
      )
      return
    }
    const rain = state.layer === "rain"
    legend.append(
      h(
        "div",
        { class: "legend" },
        h("div", {
          class: "scale",
          style: rain
            ? "background:linear-gradient(90deg,#2a3338,#3cb8c9 35%,#e7fbff)"
            : "background:linear-gradient(90deg,#314e86,#6f93b8,#ead7b4,#e39a4a,#e15a32,#b42318)",
        }),
        h(
          "div",
          { class: "scale-labels" },
          rain
            ? [h("span", { text: "0 mm" }), h("span", { text: "30 mm / 1h" })]
            : ["-12°", "5°", "20°", "28°"].map((label) => h("span", { text: label })),
        ),
      ),
    )
  }

  function paintSelection() {
    const box = $("selection")
    clear(box)
    const station = selectedStation()
    const quake = selectedQuake()
    if (station) {
      const wind = windFromCode(station.windDir)
      const bits = []
      if (station.temp != null) bits.push(`${fmt(station.temp)}°`)
      if (station.wind != null) bits.push(`${wind.label} ${fmt(station.wind)} m/s`)
      box.append(h("p", { class: "pick plain" }, station.name, bits.length ? ` ${bits.join(" · ")}` : ""))
    }
    if (quake) {
      box.append(
        h(
          "div",
          { class: "pick" },
          badge(quake.maxi, true),
          h("p", {}, quake.name, " ", quake.mag == null ? "規模不明" : `M${quake.mag.toFixed(1)}`),
        ),
      )
    }
  }

  function paintSuggest() {
    const list = $("suggest")
    clear(list)
    const query = state.mapQuery.trim()
    if (!query || !state.report) {
      list.hidden = true
      return
    }
    list.hidden = false
    const matches = state.report.stations.filter((station) => stationMatches(station, query)).slice(0, 6)
    if (matches.length === 0) {
      list.append(h("li", { class: "empty", text: "沒有這個測站" }))
      return
    }
    for (const station of matches) {
      list.append(
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", onclick: () => focusStation(station, true) },
            h("span", { text: station.name }),
            h("span", { class: "num", text: station.temp == null ? "" : `${fmt(station.temp)}°` }),
          ),
        ),
      )
    }
  }

  function sourceOf(id) {
    return state.report?.sources.find((item) => item.id === id)
  }

  function emptyBox(text) {
    return h("p", { class: "empty-box", text })
  }

  function stationButton(station) {
    const active = station.id === selectedStation()?.id
    return h(
      "button",
      { type: "button", class: `row${active ? " on" : ""}`, onclick: () => focusStation(station, true) },
      h("span", { class: "name", text: station.name }),
      h("span", { class: "num", text: station.temp == null ? "—" : `${fmt(station.temp)}°` }),
    )
  }

  function stationFacts(station) {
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
    return h(
      "article",
      { class: "facts" },
      h("p", { class: "en", text: station.en || station.kana }),
      h("h3", { text: station.name }),
      h(
        "dl",
        {},
        rows.map(([label, value]) => [h("dt", { text: label }), h("dd", { text: value })]),
      ),
    )
  }

  function quakePane() {
    const report = state.report
    const source = sourceOf("quake")
    const quakes = (report?.quakes ?? []).filter((quake) => {
      if (state.quakeFilter === "felt") return intensityRank(quake.maxi) >= intensityRank("1")
      if (state.quakeFilter === "m4") return (quake.mag ?? 0) >= 4
      return true
    })
    const filters = [
      ["all", "全部"],
      ["felt", "有感"],
      ["m4", "M4+"],
    ]
    return h(
      "div",
      { class: "stack" },
      h(
        "div",
        { class: "pane-head" },
        h("p", { class: "lead", text: source?.ok ? source.detail : "地震情報暫時中斷" }),
        h(
          "div",
          { class: "filters" },
          filters.map(([id, label]) =>
            h("button", {
              type: "button",
              class: `filter${state.quakeFilter === id ? " on" : ""}`,
              text: label,
              onclick: () => {
                state.quakeFilter = id
                paintDesk()
              },
            }),
          ),
        ),
      ),
      (report?.tsunami ?? []).map((item) =>
        h(
          "article",
          { class: "card", style: "border-left-color:#7eb8c9" },
          h("p", { style: "color:#7eb8c9;letter-spacing:.14em", text: TSUNAMI_LABEL[item.level] }),
          h("h3", { text: `${item.name}${item.mag ? ` · M${item.mag}` : ""}` }),
          h("p", {}, item.summary, " · ", h("span", { "data-ago": item.time, text: formatAgo(item.time) })),
        ),
      ),
      quakes.length === 0
        ? emptyBox(source?.ok ? "這個篩選下沒有地震。" : source?.detail || "地震情報讀取中。")
        : h(
            "ul",
            { class: "list" },
            quakes.map((quake) => {
              const active = quake.id === selectedQuake()?.id
              return h(
                "li",
                {},
                h(
                  "button",
                  { type: "button", class: `quake${active ? " on" : ""}`, onclick: () => focusQuake(quake) },
                  badge(quake.maxi),
                  h(
                    "span",
                    { class: "body" },
                    h(
                      "span",
                      { class: "top" },
                      h("span", { class: "name", text: quake.name }),
                      h("span", { class: "num", text: quake.mag == null ? "規模不明" : `M${quake.mag.toFixed(1)}` }),
                    ),
                    h(
                      "span",
                      { class: "meta" },
                      h("span", { "data-ago": quake.time, text: formatAgo(quake.time) }),
                      ` · ${depthLabel(quake.depthKm)}`,
                    ),
                    quake.prefs.length
                      ? h("span", { class: "prefs", text: quake.prefs.map((pref) => `${pref.name} ${pref.maxi}`).join(" · ") })
                      : null,
                  ),
                ),
              )
            }),
          ),
    )
  }

  function warningPane() {
    const report = state.report
    const source = sourceOf("warning")
    return h(
      "div",
      { class: "stack" },
      h("p", {
        class: "lead",
        text: `${source?.detail || "警報讀取中"}。只列出高頻度隨時饋流裡最新的公報，沒出現的地區代表這段時間沒有新發布。`,
      }),
      h("p", {
        class: "counts",
        text: `特別警報 ${report?.counts.specials ?? 0} · 警報 ${report?.counts.warnings ?? 0} · 注意報 ${report?.counts.advisories ?? 0}`,
      }),
      !report || (report.warnings.length === 0 && state.pendingExtra)
        ? emptyBox("警報公報讀取中。")
        : report.warnings.length === 0
          ? emptyBox(source?.ok ? "目前沒有新的警報公報。" : source?.detail)
          : h(
              "ul",
              { class: "list" },
              report.warnings.map((warning) =>
                h(
                  "li",
                  {},
                  h(
                    "article",
                    { class: "card", style: `border-left-color:${SEVERITY_TONE[warning.severity]}` },
                    h(
                      "p",
                      { class: "pane-head" },
                      h("span", { style: `color:${SEVERITY_TONE[warning.severity]}`, text: SEVERITY_LABEL[warning.severity] }),
                      h("span", { "data-ago": warning.time, text: formatAgo(warning.time) }),
                    ),
                    h("h3", { text: warning.title }),
                    warning.headline ? h("p", { text: warning.headline }) : null,
                    warning.kinds.map((kind) =>
                      h("p", { class: "kind" }, h("b", { text: kind.name }), kind.areas.length ? ` · ${kind.areas.join("、")}` : ""),
                    ),
                  ),
                ),
              ),
            ),
    )
  }

  function weatherPane() {
    const report = state.report
    const source = sourceOf("forecast")
    const forecasts = report?.forecasts ?? []
    const selected = forecasts.find((item) => item.code === state.cityCode) ?? forecasts[0]
    return h(
      "div",
      { class: "stack" },
      h("p", { class: "lead", text: source?.ok ? `府県預報 · ${source.detail}` : source?.detail || "城市預報讀取中。" }),
      forecasts.length === 0
        ? emptyBox(state.pendingExtra ? "城市預報讀取中。" : "城市預報暫時取不到。")
        : h(
            "ul",
            { class: "cities" },
            forecasts.map((forecast) => {
              const active = forecast.code === selected?.code
              return h(
                "li",
                {},
                h(
                  "button",
                  {
                    type: "button",
                    class: `city${active ? " on" : ""}`,
                    onclick: () => {
                      state.cityCode = forecast.code
                      paintDesk()
                      flyTo(forecast.lon, forecast.lat, 6.6)
                    },
                  },
                  h("span", { class: "top" }, h("span", { class: "name", text: forecast.zh }), glyph(forecast.weatherCode)),
                  h("span", { class: "temp", text: `${fmt(forecast.tempMin, 0)}° / ${fmt(forecast.tempMax, 0)}°` }),
                  h("span", { class: "sub", text: forecast.weather || "暫無文字預報" }),
                  h("span", { class: "sub", text: `降水 ${forecast.pop == null ? "—" : `${forecast.pop}%`}` }),
                ),
              )
            }),
          ),
      selected?.overview
        ? h(
            "article",
            { class: "card" },
            h("p", { class: "section-label", text: `${selected.area} · 概況原文` }),
            h("p", { class: "overview", text: selected.overview }),
            selected.wind ? h("p", { text: `風：${selected.wind}` }) : null,
          )
        : null,
    )
  }

  function stationPane() {
    const report = state.report
    const source = sourceOf("amedas")
    const query = state.query.trim()
    const matches = query && report ? report.stations.filter((station) => stationMatches(station, query)).slice(0, 12) : []
    const windy = report
      ? [...report.stations].filter((station) => (station.wind ?? 0) >= 8).sort((a, b) => (b.wind ?? 0) - (a.wind ?? 0)).slice(0, 5)
      : []
    const selected = selectedStation()
    const input = h("input", {
      id: "station-query",
      type: "search",
      placeholder: "搜尋測站，例如 稚内、Tokyo",
      "aria-label": "搜尋測站",
      autocomplete: "off",
      value: state.query,
    })
    input.addEventListener("input", () => {
      state.query = input.value
      paintDesk()
    })
    return h(
      "div",
      { class: "stack" },
      h("p", {
        class: "lead",
        text: source?.ok ? `${source.detail} · 有雨 ${report.counts.raining} 站` : source?.detail || "測站讀取中。",
      }),
      h("div", { class: "search" }, input),
      selected ? stationFacts(selected) : null,
      query
        ? matches.length === 0
          ? h("p", { class: "meta", text: "沒有符合的測站。" })
          : h("ul", { class: "list" }, matches.map((station) => h("li", {}, stationButton(station))))
        : [
            h("p", { class: "section-label", text: "風速 8 m/s 以上" }),
            windy.length === 0
              ? h("p", { class: "meta", text: report ? "現在沒有測站達到這個風速。" : "測站讀取中。" })
              : h("ul", { class: "list" }, windy.map((station) => h("li", {}, stationButton(station)))),
          ],
    )
  }

  function footnotes() {
    return [
      h("p", {
        class: "note",
        text: "畫面讀的是氣象廳公開網：アメダス約每 10 分鐘、地震與警報隨公報更新。這不是緊急地震速報。避難與防災以氣象廳和當地政府為準。",
      }),
      h(
        "p",
        { class: "links" },
        h("a", { href: "https://www.jma.go.jp/bosai/map.html", target: "_blank", rel: "noreferrer", text: "防災天氣圖" }),
        h("a", { href: "https://www.jma.go.jp/bosai/quake/", target: "_blank", rel: "noreferrer", text: "地震情報" }),
        h("a", { href: EXTRA_FEED, target: "_blank", rel: "noreferrer", text: "警報 XML" }),
      ),
    ]
  }

  function paintDesk() {
    const pane = $("pane")
    const keepFocus = document.activeElement?.id === "station-query"
    const scroll = pane.scrollTop
    clear(pane)
    if (!state.report && !state.refreshError) {
      pane.append(emptyBox("正在讀取氣象廳公開資料…"))
    } else if (!state.report) {
      pane.append(emptyBox(state.refreshError || "資料暫時取不到。"))
    } else if (state.tab === "quake") pane.append(quakePane())
    else if (state.tab === "warning") pane.append(warningPane())
    else if (state.tab === "weather") pane.append(weatherPane())
    else pane.append(stationPane())
    for (const node of footnotes()) pane.append(node)
    if (keepFocus) {
      const input = $("station-query")
      if (input) {
        input.focus()
        const end = input.value.length
        input.setSelectionRange(end, end)
      }
    } else {
      pane.scrollTop = scroll
    }
  }

  function collection(features) {
    return { type: "FeatureCollection", features }
  }

  function stationFeatures() {
    return collection(
      (state.report?.stations ?? []).map((station) => ({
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
    )
  }

  function quakeFeatures() {
    return collection(
      (state.report?.quakes ?? []).map((quake) => ({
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
    )
  }

  function windArrow() {
    const canvas = document.createElement("canvas")
    canvas.width = 48
    canvas.height = 48
    const context = canvas.getContext("2d")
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

  function applyLayer() {
    if (!map || !mapReady) return
    const layer = state.layer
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
      map.setPaintProperty(circles, "circle-color", ["interpolate", ["linear"], ["get", "rain"], 0, "#2a3338", 1, "#3cb8c9", 8, "#e7fbff", 30, "#ffffff"])
      map.setPaintProperty(circles, "circle-opacity", ["case", [">", ["get", "rain"], 0], 0.95, 0.14])
      map.setPaintProperty(circles, "circle-radius", ["interpolate", ["linear"], ["get", "rain"], 0, 2.1, 1, 5, 10, 9, 40, 15])
    } else {
      map.setFilter(circles, ["==", ["get", "hasTemp"], 1])
      map.setPaintProperty(circles, "circle-color", [
        "interpolate", ["linear"], ["get", "temp"],
        -12, "#314e86", -2, "#6f93b8", 5, "#ead7b4", 12, "#e39a4a", 20, "#e15a32", 28, "#b42318",
      ])
      map.setPaintProperty(circles, "circle-opacity", layer === "quake" ? 0.2 : 0.92)
      map.setPaintProperty(circles, "circle-radius", ["interpolate", ["linear"], ["zoom"], 3.8, 2.1, 6, 4.4, 9, 8])
    }
    const radius = layer === "quake" ? [0, 10, 3, 18, 5, 28, 7.5, 42] : [0, 7, 3, 12, 5, 20, 7.5, 32]
    map.setPaintProperty("quakes-glow", "circle-radius", ["interpolate", ["linear"], ["coalesce", ["get", "mag"], 1], ...radius])
    map.setPaintProperty("quakes-glow", "circle-opacity", layer === "quake" ? 0.28 : 0.16)
  }

  function syncSources() {
    if (!map || !mapReady) return
    map.getSource("stations")?.setData(stationFeatures())
    map.getSource("quakes")?.setData(quakeFeatures())
    applyLayer()
    syncSelection()
    syncPulse()
  }

  function syncSelection() {
    if (!map || !mapReady) return
    const station = selectedStation()
    const quake = selectedQuake()
    const point = station ? [station.lon, station.lat] : quake ? [quake.lon, quake.lat] : null
    map.getSource("selected")?.setData(
      point
        ? collection([{ type: "Feature", geometry: { type: "Point", coordinates: point }, properties: {} }])
        : collection([]),
    )
  }

  function syncPulse() {
    pulse?.remove()
    pulse = null
    if (!map || !mapReady || !window.maplibregl) return
    const latest = state.report?.quakes[0]
    if (!latest) return
    const age = Date.now() - Date.parse(latest.time)
    if (age > 6 * 3600 * 1000) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const element = document.createElement("div")
    element.className = reduce ? "quake-dot" : "quake-pulse"
    pulse = new maplibregl.Marker({ element, anchor: "center" }).setLngLat([latest.lon, latest.lat]).addTo(map)
  }

  function tipNode(properties) {
    const props = properties ?? {}
    const root = h("div", { class: "sokkou-tip" })
    root.append(h("p", { class: "sokkou-tip-title", text: String(props.name ?? "") }))
    const meta = h("p")
    if (props.kind === "quake") meta.textContent = `M${props.magLabel} · 震度 ${props.maxi || "—"}`
    else if (Number(props.hasTemp) === 1) {
      const rain = Number(props.rain)
      meta.textContent = `${Number(props.temp).toFixed(1)}°C · ${props.windLabel}${rain > 0 ? ` · 雨 ${rain.toFixed(1)} mm` : ""}`
    } else meta.textContent = String(props.windLabel ?? "沒有氣溫")
    root.append(meta)
    return root
  }

  function initMap() {
    if (!window.maplibregl) {
      $("map-fallback").hidden = false
      $("map-fallback").textContent = "地圖程式沒有載入，左側觀測仍可用。"
      return
    }
    const narrow = window.matchMedia("(max-width: 959px)").matches
    map = new maplibregl.Map({
      container: "map",
      style: MAP_STYLE,
      center: [VIEW.lon, VIEW.lat],
      zoom: narrow ? 3.8 : VIEW.zoom,
      attributionControl: { compact: true },
      minZoom: 3.2,
      maxZoom: 11.5,
    })
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right")
    map.on("load", () => {
      map.addImage("wind-arrow", windArrow(), { pixelRatio: 2 })
      const empty = collection([])
      map.addSource("stations", { type: "geojson", data: empty })
      map.addSource("quakes", { type: "geojson", data: empty })
      map.addSource("selected", { type: "geojson", data: empty })
      const intensity = [
        "match", ["get", "maxi"],
        "1", "#e7e8f3", "2", "#9ec0e6", "3", "#6fbe6a", "4", "#f2e15a",
        "5-", "#f2b23a", "5+", "#ef7a2a", "6-", "#e23b2f", "6+", "#b41414", "7", "#7a1f6d",
        "#b7aa9a",
      ]
      map.addLayer({
        id: "stations-circle",
        type: "circle",
        source: "stations",
        paint: {
          "circle-color": "#e0b15a",
          "circle-radius": 3,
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
          "icon-size": ["interpolate", ["linear"], ["get", "wind"], 2, 0.5, 10, 0.85, 20, 1.15],
          visibility: "none",
        },
      })
      map.addLayer({
        id: "quakes-glow",
        type: "circle",
        source: "quakes",
        paint: {
          "circle-color": intensity,
          "circle-radius": 12,
          "circle-opacity": 0.16,
          "circle-stroke-width": 1.5,
          "circle-stroke-color": intensity,
          "circle-stroke-opacity": 0.9,
        },
      })
      map.addLayer({
        id: "quakes-core",
        type: "circle",
        source: "quakes",
        paint: {
          "circle-color": intensity,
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
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "sokkou-popup" })
      const hideTip = () => {
        map.getCanvas().style.cursor = ""
        popup.remove()
      }
      for (const layerId of ["stations-circle", "wind-arrow", "quakes-core"]) {
        map.on("mousemove", layerId, (event) => {
          const feature = event.features?.[0]
          if (!feature) return
          map.getCanvas().style.cursor = "pointer"
          popup.setLngLat(event.lngLat).setDOMContent(tipNode(feature.properties)).addTo(map)
        })
        map.on("mouseleave", layerId, hideTip)
      }
      map.on("click", (event) => {
        const features = map.queryRenderedFeatures(event.point, {
          layers: ["quakes-core", "wind-arrow", "stations-circle"],
        })
        const feature = features?.[0]
        const id = feature?.properties?.id
        const kind = feature?.properties?.kind
        if ((kind === "station" || kind === "quake") && id) {
          state.selected = { kind, id: String(id) }
          if (kind === "quake") state.tab = "quake"
        } else state.selected = null
        paint()
      })
      mapReady = true
      $("map-fallback").hidden = true
      syncSources()
      map.resize()
    })
    window.setTimeout(() => {
      if (!mapReady) {
        const fallback = $("map-fallback")
        fallback.hidden = false
        fallback.textContent = "地圖底圖暫時載入不到，左側觀測仍可用。"
      }
    }, 12000)
    new ResizeObserver(() => map?.resize()).observe($("map"))
  }

let paintedAt = ""

function paint() {
  paintChrome()
  paintExtremes()
  paintTabs()
  paintLayers()
  paintLegend()
  paintSelection()
  paintSuggest()
  paintDesk()
  syncSources()
  const at = state.report?.fetchedAt || ""
  if (at !== paintedAt) {
    paintedAt = at
    restartBar()
  }
}

  $("refresh").addEventListener("click", () => {
    void refresh()
  })
  const mapQuery = $("map-query")
  mapQuery.addEventListener("input", () => {
    state.mapQuery = mapQuery.value
    paintSuggest()
  })
  mapQuery.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const first = state.report?.stations.find((station) => stationMatches(station, state.mapQuery))
      if (first) {
        event.preventDefault()
        focusStation(first, true)
      }
    }
    if (event.key === "Escape") {
      state.mapQuery = ""
      mapQuery.value = ""
      paintSuggest()
    }
  })

  tickClock()
  window.setInterval(tickClock, 1000)
  paint()
  initMap()

  fetch("stations.json")
    .then((response) => {
      if (!response.ok) throw new Error(`測站名錄 HTTP ${response.status}`)
      return response.json()
    })
    .then((catalog) => {
      state.catalog = catalog
      return refresh()
    })
    .catch((error) => {
      state.refreshError = errorMessage(error)
      paintChrome()
      paintDesk()
    })

  window.setInterval(() => {
    if (state.catalog && !state.refreshing) void refresh()
  }, 60000)
})()
