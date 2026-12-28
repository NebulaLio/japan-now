;(() => {
  "use strict"

  /* ═══ Endpoints ═══════════════════════════════════════════════ */

  const BOSAI = "https://www.jma.go.jp/bosai"
  const AMEDAS_TIME = `${BOSAI}/amedas/data/latest_time.txt`
  const AMEDAS_MAP = `${BOSAI}/amedas/data/map`
  const AMEDAS_POINT = `${BOSAI}/amedas/data/point`
  const QUAKE_LIST = `${BOSAI}/quake/data/list.json`
  const TSUNAMI_LIST = `${BOSAI}/tsunami/data/list.json`
  const FORECAST = `${BOSAI}/forecast/data/forecast`
  const OVERVIEW = `${BOSAI}/forecast/data/overview_forecast`
  const FEED_SHORT = "https://www.data.jma.go.jp/developer/xml/feed/extra.xml"
  const FEED_LONG = "https://www.data.jma.go.jp/developer/xml/feed/extra_l.xml"
  const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark"
  const WARNING_LINK = /https:\/\/www\.data\.jma\.go\.jp\/developer\/xml\/data\/(\d{14})_0_VPWW53_(\d{6})\.xml/g

  const JAPAN = [[122.6, 24.0], [146.3, 45.6]]
  const CYCLE_MS = 60_000
  const WARNING_EVERY = 3 * 60_000
  const WARNING_LONG_EVERY = 60 * 60_000
  const FORECAST_EVERY = 20 * 60_000
  const STORE_KEY = "sokkou:v2"
  const HOUR = 3_600_000

  /* ═══ Reference tables ════════════════════════════════════════ */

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

  // アメダス番號的前兩碼是府縣（北海道、沖繩再細分）
  const AREAS = {
    "11": "北海道・宗谷", "12": "北海道・上川", "13": "北海道・留萌", "14": "北海道・石狩", "15": "北海道・空知",
    "16": "北海道・後志", "17": "北海道・鄂霍次克", "18": "北海道・根室", "19": "北海道・釧路", "20": "北海道・十勝",
    "21": "北海道・膽振", "22": "北海道・日高", "23": "北海道・渡島", "24": "北海道・檜山",
    "31": "青森", "32": "秋田", "33": "岩手", "34": "宮城", "35": "山形", "36": "福島",
    "40": "茨城", "41": "栃木", "42": "群馬", "43": "埼玉", "44": "東京", "45": "千葉", "46": "神奈川",
    "48": "長野", "49": "山梨", "50": "靜岡", "51": "愛知", "52": "岐阜", "53": "三重",
    "54": "新潟", "55": "富山", "56": "石川", "57": "福井",
    "60": "滋賀", "61": "京都", "62": "大阪", "63": "兵庫", "64": "奈良", "65": "和歌山",
    "66": "岡山", "67": "廣島", "68": "島根", "69": "鳥取", "71": "德島", "72": "香川", "73": "愛媛", "74": "高知",
    "81": "山口", "82": "福岡", "83": "大分", "84": "長崎", "85": "佐賀", "86": "熊本", "87": "宮崎", "88": "鹿兒島",
    "91": "沖繩本島", "92": "沖繩・大東島", "93": "沖繩・宮古島", "94": "沖繩・八重山",
  }
  const AREA_OVERRIDE = { "13011": "11", "15041": "12", "15076": "12", "72176": "71" }
  const REGION_LABEL = { "50066": "靜岡・山梨" }

  const CITIES = [
    { code: "016000", zh: "札幌", lat: 43.064, lon: 141.347 },
    { code: "040000", zh: "仙台", lat: 38.268, lon: 140.869 },
    { code: "130000", zh: "東京", lat: 35.681, lon: 139.767 },
    { code: "150000", zh: "新潟", lat: 37.916, lon: 139.036 },
    { code: "170000", zh: "金澤", lat: 36.561, lon: 136.656 },
    { code: "230000", zh: "名古屋", lat: 35.181, lon: 136.906 },
    { code: "260000", zh: "京都", lat: 35.011, lon: 135.768 },
    { code: "270000", zh: "大阪", lat: 34.694, lon: 135.502 },
    { code: "340000", zh: "廣島", lat: 34.396, lon: 132.46 },
    { code: "400000", zh: "福岡", lat: 33.59, lon: 130.401 },
    { code: "460100", zh: "鹿兒島", lat: 31.596, lon: 130.557 },
    { code: "471000", zh: "那霸", lat: 26.212, lon: 127.679 },
  ]
  const QUICK_PINS = ["44132", "62078", "14163", "61286", "51106", "82182", "91197", "34392", "56227", "54232"]

  const WIND_LABELS = [
    "無風", "東北偏北", "東北", "東北偏東", "東", "東南偏東", "東南", "東南偏南",
    "南", "西南偏南", "西南", "西南偏西", "西", "西北偏西", "西北", "西北偏北", "北",
  ]
  const INTENSITY_ORDER = ["", "0", "1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"]
  const INTENSITY = {
    "1": ["#e7e8f3", "#242733"], "2": ["#9ec0e6", "#102033"], "3": ["#6fbe6a", "#08210a"],
    "4": ["#f2e15a", "#2c2508"], "5-": ["#f2b23a", "#2a1c05"], "5+": ["#ef7a2a", "#1f0e02"],
    "6-": ["#e23b2f", "#fff7f5"], "6+": ["#b41414", "#fff6f4"], "7": ["#7a1f6d", "#fff5fb"],
  }
  const INTENSITY_SUFFIX = { "5-": "弱", "5+": "強", "6-": "弱", "6+": "強" }

  const LEVELS = {
    5: { label: "特別警報", tone: "#e3b8ff" },
    4: { label: "危險警報", tone: "#c77dff" },
    3: { label: "警報", tone: "#ff5a4e" },
    2: { label: "注意報", tone: "#f2c94c" },
    0: { label: "其他", tone: "#a39a8d" },
  }
  const TSUNAMI = {
    major: { label: "大津波警報", tone: "#c77dff", alert: "major" },
    warning: { label: "津波警報", tone: "#ff5a4e", alert: "warning" },
    advisory: { label: "津波注意報", tone: "#f2c94c", alert: "advisory" },
    minor: { label: "輕微海面變動", tone: "#7eb8c9" },
    cleared: { label: "已解除", tone: "#8a9590" },
    info: { label: "津波資訊", tone: "#a39a8d" },
  }

  const RAIN_COLORS = ["#dce9ff", "#8cc4ff", "#3d93ff", "#2f5bff", "#f5e14a", "#f79b38", "#ef3e36", "#c2378c"]
  const SCALES = {
    temp: {
      title: "氣溫", unit: "°C", prop: "temp",
      steps: [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35],
      colors: ["#a58cff", "#7b8dff", "#4aa8ff", "#9fe3f0", "#8ddc9b", "#d6e46a", "#f7d154", "#f7a04a", "#ef6640", "#d93552", "#b8429f"],
    },
    rain: { title: "1 小時雨量", unit: "mm", prop: "rain", steps: [1, 5, 10, 20, 30, 50, 80], colors: RAIN_COLORS },
    rain24: { title: "24 小時雨量", unit: "mm", prop: "rain24", steps: [10, 30, 50, 100, 150, 200, 300], colors: RAIN_COLORS },
    wind: { title: "風速", unit: "m/s", prop: "wind", steps: [5, 10, 15, 20, 25], colors: ["#d8dde6", "#5fa8ff", "#f5e14a", "#f79b38", "#ef3e36", "#c2378c"] },
    snow: {
      title: "積雪深", unit: "cm", prop: "snow",
      steps: [5, 20, 50, 100, 150, 200],
      colors: ["#e6f0ff", "#b3d4ff", "#7fb0ff", "#5b7cff", "#8a5cf0", "#c04fd0", "#ff5fa8"],
    },
  }

  const TABS = [
    ["pins", "關注"],
    ["quake", "地震"],
    ["warning", "警報"],
    ["weather", "天氣"],
    ["station", "測站"],
  ]
  const LAYERS = [
    ["temp", "氣溫"],
    ["rain", "雨量"],
    ["wind", "風"],
    ["snow", "積雪"],
    ["quake", "地震"],
  ]
  const RANKS = [
    ["cold", "低溫"],
    ["hot", "高溫"],
    ["wind", "風"],
    ["rain", "雨"],
    ["snow", "積雪"],
  ]

  // 天氣代碼 → 中文（主天氣 + 時/短暫/轉）。表外代碼退回氣象廳原文。
  const WX_ZH = {
    100: "晴", 101: "晴時多雲", 102: "晴短暫雨", 103: "晴時有雨", 104: "晴短暫雪", 105: "晴時有雪",
    106: "晴短暫雨或雪", 107: "晴時有雨或雪", 108: "晴短暫雷雨", 110: "晴轉時多雲", 111: "晴轉多雲",
    112: "晴轉短暫雨", 113: "晴轉時有雨", 114: "晴轉雨", 115: "晴轉短暫雪", 116: "晴轉時有雪", 117: "晴轉雪",
    118: "晴轉雨或雪", 119: "晴轉雷雨",
    200: "多雲", 201: "多雲時晴", 202: "多雲短暫雨", 203: "多雲時有雨", 204: "多雲短暫雪", 205: "多雲時有雪",
    206: "多雲短暫雨或雪", 207: "多雲時有雨或雪", 208: "多雲短暫雷雨", 209: "霧", 210: "多雲轉時晴", 211: "多雲轉晴",
    212: "多雲轉短暫雨", 213: "多雲轉時有雨", 214: "多雲轉雨", 215: "多雲轉短暫雪", 216: "多雲轉時有雪",
    217: "多雲轉雪", 218: "多雲轉雨或雪", 219: "多雲轉雷雨",
    300: "雨", 301: "雨時晴", 302: "雨時停", 303: "雨時有雪", 304: "雨或雪", 306: "大雨", 308: "暴風雨",
    309: "雨短暫雪", 311: "雨轉晴", 313: "雨轉多雲", 314: "雨轉時有雪", 315: "雨轉雪", 316: "雨或雪轉晴", 317: "雨或雪轉多雲",
    400: "雪", 401: "雪時晴", 402: "雪時停", 403: "雪時有雨", 405: "大雪", 406: "風雪強", 407: "暴風雪",
    409: "雪短暫雨", 411: "雪轉晴", 413: "雪轉多雲", 414: "雪轉雨",
  }

  // 繁體／簡體／舊字 → 日本新字，讓「廣島」「鹿兒島」「濱松」也找得到測站
  const VARIANTS =
    "廣広濱浜兒児澤沢邊辺邉辺瀨瀬櫻桜龍竜齋斎齊斉嶋島縣県壽寿榮栄萬万來来國国驛駅鐵鉄豐豊德徳黑黒靜静繩縄關関鄉郷稻稲狹狭戶戸淺浅" +
    "莊荘藏蔵氣気輕軽澀渋會会檜桧條条與与樂楽發発灣湾實実寶宝對対峽峡嶽岳帶帯彌弥惠恵收収晝昼曉暁歐欧殘残溫温滿満瀧滝燈灯" +
    "燒焼畫画當当眞真穗穂經経綠緑總総聲声臺台舍舎處処衞衛覺覚觀観證証讀読變変豫予賣売轉転遲遅醫医釋釈險険隱隠雙双雜雑靈霊" +
    "顯顕餘余驅駆體体鹽塩麥麦黃黄點点圓円團団圖図增増壓圧壯壮彥彦橫横檢検歸帰歷歴溪渓濕湿瀉潟爭争獨独禮礼稱称粹粋絕絶繪絵學学" +
    "舊旧吳呉內内峯峰渕淵﨑崎㟢崎鷗鴎岡岡" +
    "东東长長冈岡岛島广広滨浜泽沢边辺濑瀬樱桜龙竜县県泷滝丰豊绳縄鸟鳥门門马馬宫宮汤湯鹤鶴纪紀轮輪别別关関间間车車龟亀户戸卫衛" +
    "爱愛冲沖仓倉叶葉阳陽荣栄发発乐楽历歴驿駅铁鉄乡郷稻稲庄荘藏蔵气気轻軽涩渋会会条条与与湾湾实実宝宝对対峡峡带帯弥弥恵恵欧欧" +
    "残残温温满満灯灯烧焼画画当当穗穂经経绿緑总総声声处処觉覚观観证証读読变変卖売转転迟遅医医释釈险険隐隠双双杂雑灵霊显顕驱駆" +
    "盐塩麦麦黄黄点点圆円团団图図压圧检検归帰溪渓湿湿泻潟争争独独礼礼称称绝絶绘絵学学旧旧吴呉内内峰峰渊淵鸥鴎"
  const VARIANT_MAP = new Map()
  for (let i = 0; i + 1 < VARIANTS.length; i += 2) VARIANT_MAP.set(VARIANTS[i], VARIANTS[i + 1])

  /* ═══ Preferences ═════════════════════════════════════════════ */

  function loadPrefs() {
    try {
      const value = JSON.parse(localStorage.getItem(STORE_KEY) || "{}")
      return value && typeof value === "object" ? value : {}
    } catch {
      return {}
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({
          pins: state.pins,
          tab: state.tab,
          layer: state.layer,
          rainMode: state.rainMode,
          rank: state.rank,
          cityCode: state.cityCode,
        }),
      )
    } catch {
      /* 私密模式或容量不足時不記憶 */
    }
  }

  const prefs = loadPrefs()
  const validTab = (id) => TABS.some(([key]) => key === id)
  const validLayer = (id) => LAYERS.some(([key]) => key === id)

  const state = {
    catalog: null,
    index: new Map(),
    parts: null,
    report: null,
    pins: Array.isArray(prefs.pins) ? prefs.pins.filter((id) => typeof id === "string").slice(0, 40) : [],
    layer: validLayer(prefs.layer) ? prefs.layer : "temp",
    rainMode: prefs.rainMode === "24h" ? "24h" : "1h",
    rank: RANKS.some(([key]) => key === prefs.rank) ? prefs.rank : "wind",
    cityCode: CITIES.some((city) => city.code === prefs.cityCode) ? prefs.cityCode : "130000",
    tab: "quake",
    quakeFilter: "all",
    warnFilter: "all",
    deskOpen: false,
    selected: null,
    query: "",
    mapQuery: "",
    suggestIndex: -1,
    refreshing: false,
    refreshError: null,
    pendingExtra: true,
    loaded: { warning: 0, forecast: 0 },
    lastRefresh: 0,
    nextRefresh: 0,
    paused: false,
    trend: null,
    pendingSelect: null,
    healthOpen: false,
    now: Date.now(),
  }
  state.tab = validTab(prefs.tab) ? prefs.tab : state.pins.length ? "pins" : "station"

  let map = null
  let mapReady = false
  let labelFont = ["Noto Sans Regular"]
  let pulse = null
  let meMarker = null
  let generation = 0
  let refreshTimer = 0
  let toastTimer = 0
  const narrowQuery = window.matchMedia("(max-width: 959px)")
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
  const hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)")

  /* ═══ DOM helpers ═════════════════════════════════════════════ */

  const $ = (id) => document.getElementById(id)

  function h(tag, props, ...kids) {
    const node = document.createElement(tag)
    setProps(node, props)
    for (const kid of kids) append(node, kid)
    return node
  }

  function s(tag, props, ...kids) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag)
    setProps(node, props)
    for (const kid of kids) append(node, kid)
    return node
  }

  function setProps(node, props) {
    if (!props) return
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue
      if (key === "class") node.setAttribute("class", value)
      else if (key === "text") node.textContent = String(value)
      else if (key === "html") node.innerHTML = value
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value)
      else node.setAttribute(key, value === true ? "" : String(value))
    }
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

  const ICONS = {
    star: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
    close: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    search: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg>',
    temp: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 13.5V5a3 3 0 0 1 6 0v8.5a5 5 0 1 1-6 0ZM12 9v8M18 5h2M18 9h1"/><circle cx="12" cy="17.5" r="1.2"/></svg>',
    rain: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15a4.5 4.5 0 0 1 .5-9 6.5 6.5 0 0 1 12.2 1 4.1 4.1 0 0 1 1 8M9 13l-2 5M14 13l-3 8M17 17l-1 3"/></svg>',
    wind: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h8a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3"/></svg>',
    snow: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4"/></svg>',
    quake: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h4l2-6 3 14 3-17 3 13 2-4h3"/></svg>',
  }

  function icon(name) {
    const wrap = document.createElement("template")
    wrap.innerHTML = ICONS[name]
    return wrap.content.firstChild
  }

  /* ═══ Formatting ═════════════════════════════════════════════ */

  const pad = (n) => String(n).padStart(2, "0")
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"]

  function fmt(value, digits = 1) {
    if (value == null || !Number.isFinite(value)) return "—"
    const text = value.toFixed(digits)
    return text === "-0.0" || text === "-0" ? text.slice(1) : text.replace("-", "−")
  }

  function toMs(input) {
    if (typeof input === "number") return input
    if (input instanceof Date) return input.getTime()
    return Date.parse(input)
  }

  function jst(input) {
    const ms = toMs(input)
    if (!Number.isFinite(ms)) return null
    const d = new Date(ms + 9 * HOUR)
    return {
      y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(),
      h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay(),
    }
  }

  function jstStamp(input) {
    const p = jst(input)
    return `${p.y}${pad(p.mo)}${pad(p.d)}${pad(p.h)}${pad(p.mi)}${pad(p.s)}`
  }

  function stampToMs(stamp) {
    const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(stamp)
    if (!m) return Number.NaN
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6])
  }

  function dayKey(input) {
    const p = jst(input)
    return p ? `${p.y}-${pad(p.mo)}-${pad(p.d)}` : ""
  }

  function keyDiff(a, b) {
    const [ya, ma, da] = a.split("-").map(Number)
    const [yb, mb, db] = b.split("-").map(Number)
    return Math.round((Date.UTC(ya, ma - 1, da) - Date.UTC(yb, mb - 1, db)) / 86_400_000)
  }

  function hhmm(input) {
    const p = jst(input)
    return p ? `${pad(p.h)}:${pad(p.mi)}` : "--:--"
  }

  function mdhm(input) {
    const p = jst(input)
    return p ? `${p.mo}/${p.d} ${pad(p.h)}:${pad(p.mi)}` : "時間不明"
  }

  function dayName(key, today = dayKey(state.now)) {
    const diff = keyDiff(key, today)
    if (diff === 0) return "今天"
    if (diff === 1) return "明天"
    if (diff === -1) return "昨天"
    const [y, m, d] = key.split("-").map(Number)
    return `週${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`
  }

  function dayTitle(key, today = dayKey(state.now)) {
    const [y, m, d] = key.split("-").map(Number)
    const week = WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
    const diff = keyDiff(key, today)
    const prefix = diff === 0 ? "今天　" : diff === -1 ? "昨天　" : ""
    return `${prefix}${m} 月 ${d} 日　週${week}`
  }

  function formatAgo(input, now = state.now) {
    const ms = toMs(input)
    if (!Number.isFinite(ms)) return "時間不明"
    const minutes = Math.round((now - ms) / 60000)
    if (Math.abs(minutes) < 1) return "剛剛"
    if (minutes < 0) return mdhm(ms)
    if (minutes < 60) return `${minutes} 分鐘前`
    const hours = Math.round(minutes / 60)
    if (hours < 24) return `${hours} 小時前`
    return `${Math.round(hours / 24)} 天前`
  }

  function ago(input) {
    return h("span", { "data-ago": new Date(toMs(input)).toISOString(), text: formatAgo(input) })
  }

  function fmtKm(km) {
    if (km < 10) return `${km.toFixed(1)} 公里`
    return `${Math.round(km).toLocaleString("en-US")} 公里`
  }

  function errorMessage(error) {
    if (error && error.name === "AbortError") return "連線逾時"
    if (error instanceof Error) return error.message.slice(0, 160)
    return "取資料失敗"
  }

  /* ═══ Search normalisation ═══════════════════════════════════ */

  function canon(text) {
    let out = String(text ?? "").normalize("NFKC").toLowerCase()
    out = out.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
    let mapped = ""
    for (const ch of out) mapped += VARIANT_MAP.get(ch) ?? ch
    return mapped.replace(/[\s・･\-–—'’.]/g, "")
  }

  function regionOf(id) {
    return REGION_LABEL[id] ?? AREAS[AREA_OVERRIDE[id] ?? id.slice(0, 2)] ?? ""
  }

  function buildIndex(catalog) {
    const index = new Map()
    for (const [id, row] of Object.entries(catalog)) {
      const [name, en, kana] = row
      const region = regionOf(id)
      index.set(id, { name: canon(name), en: canon(en), kana: canon(kana), region: canon(region) })
    }
    return index
  }

  function searchStations(query, limit = 12) {
    const needle = canon(query)
    if (!needle || !state.report) return []
    const scored = []
    for (const station of state.report.stations) {
      const key = state.index.get(station.id)
      if (!key) continue
      let score = -1
      if (key.name === needle) score = 100
      else if (key.name.startsWith(needle)) score = 82
      else if (key.en === needle) score = 80
      else if (key.name.includes(needle)) score = 64
      else if (key.en.startsWith(needle) || key.kana.startsWith(needle)) score = 58
      else if (key.kana.includes(needle) || key.en.includes(needle)) score = 46
      else if (key.region.includes(needle)) score = 30
      if (score < 0) continue
      if (station.major) score += 6
      if (station.temp != null) score += 2
      scored.push([score, station])
    }
    scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name, "ja"))
    return scored.slice(0, limit).map((entry) => entry[1])
  }

  /* ═══ Network ════════════════════════════════════════════════ */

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

  async function mapPool(items, limit, task) {
    const results = new Array(items.length)
    let cursor = 0
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor
        cursor += 1
        results[index] = await task(items[index], index)
      }
    })
    await Promise.all(workers)
    return results
  }

  /* ═══ Parsing helpers ════════════════════════════════════════ */

  // [值, 品質旗標]；0 正常、1 準正常、4 資料數不足可用，2 疑問值、3 不適用、5–7 欠測一律不用
  function obs(value) {
    if (!Array.isArray(value)) return null
    const [reading, flag] = value
    if (typeof reading !== "number" || !Number.isFinite(reading)) return null
    if (flag != null && flag !== 0 && flag !== 1 && flag !== 4) return null
    return reading
  }

  function num(value) {
    if (value == null || value === "") return null
    const n = Number(value)
    return Number.isFinite(n) ? n : null
  }

  function windFromCode(code) {
    if (code == null || !Number.isInteger(code) || code < 0 || code > 16) return { label: "風向不明", fromDeg: null }
    if (code === 0) return { label: WIND_LABELS[0], fromDeg: null }
    return { label: WIND_LABELS[code], fromDeg: code === 16 ? 0 : code * 22.5 }
  }

  function downwind(code) {
    const { fromDeg } = windFromCode(code)
    return fromDeg == null ? -1 : (fromDeg + 180) % 360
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

  function kindLevel(name) {
    if (name.includes("特別警報")) return 5
    if (name.includes("危険警報") || name.includes("危險警報")) return 4
    if (name.includes("警報")) return 3
    if (name.includes("注意報")) return 2
    return 0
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

  function slotAt(slots, nowMs) {
    let pick = slots[0] ?? null
    for (const slot of slots) {
      const time = Date.parse(slot.t)
      if (Number.isFinite(time) && time <= nowMs) pick = slot
    }
    return pick
  }

  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180
    const dLat = (lat2 - lat1) * rad
    const dLon = (lon2 - lon1) * rad
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)))
  }

  function nearest(lat, lon, count, accept = () => true, exclude = null) {
    const list = []
    for (const station of state.report?.stations ?? []) {
      if (station.id === exclude || !accept(station)) continue
      list.push({ station, km: distanceKm(lat, lon, station.lat, station.lon) })
    }
    list.sort((a, b) => a.km - b.km)
    return list.slice(0, count)
  }

  /* ═══ Weather glyphs ═════════════════════════════════════════ */

  const CLOUD = '<path d="M9 23h14.5a5.5 5.5 0 0 0 .6-10.97A8 8 0 0 0 8.7 13.6 4.8 4.8 0 0 0 9 23z" fill="#cfc8bd"/>'
  const GLYPH = {
    sun: '<circle cx="16" cy="16" r="6" fill="#f6c453"/><g stroke="#f6c453" stroke-width="2" stroke-linecap="round"><path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M24.8 7.2l-2.1 2.1M9.3 22.7l-2.1 2.1"/></g>',
    cloud: CLOUD,
    rain: `<g transform="translate(0 -4)">${CLOUD}</g><path d="M11.5 23.5l-1.6 4M17 23.5l-1.6 4M22.5 23.5l-1.6 4" stroke="#74b6ff" stroke-width="2.2" stroke-linecap="round"/>`,
    snow: `<g transform="translate(0 -4)">${CLOUD}</g><g fill="#f4efe6"><circle cx="11" cy="25.5" r="1.7"/><circle cx="16.5" cy="27.5" r="1.7"/><circle cx="22" cy="25.5" r="1.7"/></g>`,
    fog: '<g stroke="#cfc8bd" stroke-width="2.4" stroke-linecap="round"><path d="M6 11h20M4 16h18M8 21h20"/></g>',
    unknown: '<circle cx="16" cy="16" r="6" fill="none" stroke="#a39a8d" stroke-width="1.8"/>',
  }

  function wxParts(code, text = "") {
    const c = Number(code)
    if (c === 209 || /^霧/.test(text)) return { primary: "fog", secondary: null }
    const primary = { 1: "sun", 2: "cloud", 3: "rain", 4: "snow" }[Math.floor(c / 100)] ?? "unknown"
    const label = WX_ZH[c] ?? ""
    const rest = label ? label.slice(label.startsWith("多雲") ? 2 : 1) : String(text).replace(/^\S+\s*/, "")
    const has = (zh, ja) => rest.includes(zh) || (ja && rest.includes(ja))
    let secondary = null
    if (primary !== "snow" && has("雪")) secondary = "snow"
    else if (primary !== "rain" && has("雨")) secondary = "rain"
    else if (primary !== "sun" && has("晴")) secondary = "sun"
    else if (primary !== "cloud" && (has("雲") || has("くもり", "曇"))) secondary = "cloud"
    return { primary, secondary }
  }

  function wxText(code, text) {
    return WX_ZH[Number(code)] ?? cleanJa(text) ?? ""
  }

  function cleanJa(text) {
    return String(text ?? "").replace(/[\u3000\s]+/g, " ").trim()
  }

  function glyph(code, text, small = false) {
    const { primary, secondary } = wxParts(code, text)
    let inner = GLYPH[primary]
    if (secondary) {
      inner =
        `<g transform="translate(-1.5 -1.5) scale(.86)">${inner}</g>` +
        `<g transform="translate(16.5 16.5) scale(.5)"><circle cx="16" cy="16" r="15.5" fill="#1a1612"/>${GLYPH[secondary]}</g>`
    }
    return h("span", {
      class: small ? "glyph sm" : "glyph",
      "aria-hidden": "true",
      html: `<svg viewBox="0 0 32 32">${inner}</svg>`,
    })
  }

  /* ═══ Small visual atoms ═════════════════════════════════════ */

  function colorFor(scale, value) {
    if (value == null || !Number.isFinite(value)) return null
    let i = 0
    while (i < scale.steps.length && value >= scale.steps[i]) i += 1
    return scale.colors[i]
  }

  function stepExpr(scale, prop) {
    const expr = ["step", ["get", prop], scale.colors[0]]
    scale.steps.forEach((stop, i) => expr.push(stop, scale.colors[i + 1]))
    return expr
  }

  function qBadge(maxi, small = false) {
    if (!maxi || !INTENSITY[maxi]) {
      return h("span", { class: `qb${small ? " sm" : ""} none`, title: "沒有觀測到震度", text: "—" })
    }
    const [bg, fg] = INTENSITY[maxi]
    const digit = maxi.replace(/[+-]/, "")
    const suffix = INTENSITY_SUFFIX[maxi]
    return h(
      "span",
      { class: `qb${small ? " sm" : ""}`, style: `background:${bg};color:${fg}`, title: `最大震度 ${intensityLabel(maxi)}` },
      h("span", { class: "stack" }, digit, suffix ? h("small", { text: suffix }) : null),
    )
  }

  function intensityLabel(maxi) {
    if (!maxi) return "不明"
    const suffix = INTENSITY_SUFFIX[maxi]
    return suffix ? `${maxi.replace(/[+-]/, "")}${suffix}` : maxi
  }

  function lvTag(level, text, title) {
    return h("span", { class: `lv lv-${level}`, title: title || null }, text)
  }

  function kindTag(name) {
    const level = kindLevel(name)
    const match = /^レベル(\d)/.exec(name)
    const label = name.replace(/^レベル\d/, "")
    return h("span", { class: `lv lv-${level}` }, match ? h("b", { text: match[1] }) : null, label)
  }

  function windArrow(code) {
    const bearing = downwind(code)
    if (bearing < 0) return null
    return h("span", {
      class: "arrow",
      "aria-hidden": "true",
      html: `<svg viewBox="0 0 12 12" style="transform:rotate(${bearing}deg)"><path d="M6 1.2 9.2 7H6.9v3.8H5.1V7H2.8z" fill="currentColor"/></svg>`,
    })
  }

  /* ═══ Loaders ════════════════════════════════════════════════ */

  const snowCache = { stamp: "", values: null }

  function hourStampOf(iso) {
    const ms = toMs(iso)
    return jstStamp(ms - (ms % HOUR))
  }

  function snowOf(id) {
    const amedasAt = state.report?.amedasAt
    if (!amedasAt || snowCache.stamp !== hourStampOf(amedasAt)) return null
    return snowCache.values?.get(id) ?? null
  }

  function snowReady() {
    const amedasAt = state.report?.amedasAt
    return Boolean(amedasAt && snowCache.stamp === hourStampOf(amedasAt))
  }

  function readSnow(raw, stamp) {
    const values = new Map()
    for (const [id, row] of Object.entries(raw)) {
      const depth = obs(row.snow)
      if (depth != null) values.set(id, depth)
    }
    if (values.size > 0) {
      snowCache.stamp = stamp
      snowCache.values = values
    }
  }

  let snowLoading = null
  function ensureSnow() {
    const amedasAt = state.report?.amedasAt
    if (!amedasAt || snowReady() || snowLoading) return
    const stamp = hourStampOf(amedasAt)
    snowLoading = getText(`${AMEDAS_MAP}/${stamp}.json`, 12000)
      .then((text) => {
        readSnow(JSON.parse(text), stamp)
        if (!snowReady()) snowCache.stamp = stamp
      })
      .catch(() => {
        snowCache.stamp = stamp
        snowCache.values = new Map()
      })
      .finally(() => {
        snowLoading = null
        paint()
      })
  }

  async function loadAmedas(prev) {
    try {
      const latest = (await getText(AMEDAS_TIME, 8000)).trim()
      if (prev?.latest === latest && prev.stations.length > 0) return { ...prev, source: { ...prev.source, ok: true } }
      let cursor = new Date(latest)
      if (Number.isNaN(cursor.getTime())) throw new Error("觀測時刻無法讀取")
      let raw = null
      let used = cursor
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          raw = JSON.parse(await getText(`${AMEDAS_MAP}/${jstStamp(cursor)}.json`, 12000))
          used = cursor
          break
        } catch {
          cursor = new Date(cursor.getTime() - 10 * 60 * 1000)
        }
      }
      if (!raw) throw new Error("測站分布圖暫時取不到")
      if (jst(used).mi === 0) readSnow(raw, jstStamp(used))
      const stations = []
      for (const [id, row] of Object.entries(raw)) {
        const meta = state.catalog[id]
        if (!meta) continue
        const [name, en, kana, lat, lon, alt] = meta
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
        stations.push({
          id, name, en, kana, lat, lon, alt,
          region: regionOf(id),
          major: Array.isArray(row.pressure),
          temp: obs(row.temp),
          humidity: obs(row.humidity),
          wind: obs(row.wind),
          windDir: obs(row.windDirection),
          rain10m: obs(row.precipitation10m),
          rain1h: obs(row.precipitation1h),
          rain24h: obs(row.precipitation24h),
          pressure: obs(row.normalPressure) ?? obs(row.pressure),
          sun1h: obs(row.sun1h),
        })
      }
      const at = used.toISOString()
      return {
        latest,
        at,
        stations,
        source: {
          id: "amedas",
          label: "測站",
          ok: stations.length > 0,
          detail: stations.length > 0 ? `アメダス ${hhmm(at)} 觀測，${stations.length.toLocaleString("en-US")} 站` : "這一時刻沒有可定位的測站",
        },
      }
    } catch (error) {
      if (prev?.stations.length) {
        return { ...prev, source: { ...prev.source, ok: false, detail: `更新失敗（${errorMessage(error)}），顯示 ${hhmm(prev.at)} 的資料` } }
      }
      return { latest: null, at: null, stations: [], source: { id: "amedas", label: "測站", ok: false, detail: errorMessage(error) } }
    }
  }

  function toQuake(row) {
    const point = parseCod(row.cod)
    if (!point) return null
    const magnitude = Number(row.mag)
    const prefs = (row.int ?? [])
      .map((item) => ({ name: PREFECTURES[String(item.code ?? "").padStart(2, "0")] ?? `分區 ${item.code}`, maxi: String(item.maxi ?? "") }))
      .filter((item) => item.maxi)
      .sort((a, b) => intensityRank(b.maxi) - intensityRank(a.maxi))
    return {
      id: String(row.eid),
      time: row.at || row.rdt || "",
      name: row.anm || "震源不明",
      nameEn: row.en_anm || "",
      mag: row.mag !== "" && Number.isFinite(magnitude) ? magnitude : null,
      depthKm: point.depthKm,
      maxi: row.maxi || "",
      lat: point.lat,
      lon: point.lon,
      prefs,
    }
  }

  async function loadQuakes(prev) {
    try {
      const rows = JSON.parse(await getText(QUAKE_LIST))
      const best = new Map()
      for (const row of rows) {
        if (!row.eid || !row.ttl) continue
        const current = best.get(row.eid)
        if (!current || quakeScore(row) > quakeScore(current)) best.set(row.eid, row)
      }
      const quakes = [...best.values()]
        .map(toQuake)
        .filter(Boolean)
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
        .slice(0, 60)
      const latest = quakes[0]
      return {
        quakes,
        source: {
          id: "quake",
          label: "地震",
          ok: true,
          detail: latest ? `最新：${latest.name}${latest.mag != null ? ` M${latest.mag.toFixed(1)}` : ""}，${mdhm(latest.time)}` : "目前沒有可定位的地震",
        },
      }
    } catch (error) {
      if (prev?.quakes.length) return { ...prev, source: { ...prev.source, ok: false, detail: `更新失敗（${errorMessage(error)}），顯示上一筆` } }
      return { quakes: [], source: { id: "quake", label: "地震", ok: false, detail: errorMessage(error) } }
    }
  }

  async function loadTsunami(prev) {
    try {
      const rows = JSON.parse(await getText(TSUNAMI_LIST, 8000))
      const tsunami = rows.slice(0, 6).map((row, index) => {
        const texts = [...new Set((row.kind ?? []).map((item) => item.kind || "").filter(Boolean))]
        return {
          id: row.eid || `tsunami-${index}`,
          time: row.at || row.rdt || "",
          name: row.anm || "震源不明",
          mag: row.mag || "",
          level: classifyTsunami(texts),
          summary: texts.slice(0, 2).join("、") || "津波資訊",
        }
      })
      const lead = tsunami[0]
      return {
        tsunami,
        source: { id: "tsunami", label: "海嘯", ok: true, detail: lead ? `最近：${lead.name}，${lead.summary}` : "目前沒有津波公報" },
      }
    } catch (error) {
      if (prev) return { ...prev, source: { ...prev.source, ok: false, detail: `更新失敗（${errorMessage(error)}）` } }
      return { tsunami: [], source: { id: "tsunami", label: "海嘯", ok: false, detail: errorMessage(error) } }
    }
  }

  /* 警報：每個預報區只留最新一份 VPWW53。高頻饋流每 3 分鐘、長期饋流每小時合併一次，
     已讀過的電文不重抓。這樣第一次載入就能看到各區目前的狀態，而不只是最近 10 分鐘發的。 */
  const warnIndex = new Map()
  const warnByOffice = new Map()
  const warnFetched = new Set()
  let warnLongAt = 0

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
        if (!name || name === "解除" || name.endsWith("解除")) continue
        const set = grouped.get(name) ?? new Set()
        for (const area of areas) set.add(area)
        grouped.set(name, set)
      }
    }
    return [...grouped.entries()]
      .map(([name, areas]) => ({ name, level: kindLevel(name), areas: [...areas].slice(0, 12) }))
      .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, "ja"))
      .slice(0, 10)
  }

  function parseWarningXml(xml) {
    const doc = new DOMParser().parseFromString(xml, "text/xml")
    if (doc.querySelector("parsererror")) return null
    const head = doc.getElementsByTagNameNS("*", "Head")[0]
    if (!head) return null
    const headline = localChildren(head, "Headline")[0]
    const infos = localChildren(headline, "Information")
    const sub = infos.find((info) => (info.getAttribute("type") || "").includes("一次細分区域"))
    const pref = infos.find((info) => (info.getAttribute("type") || "").includes("府県予報区等"))
    const kinds = collectKinds(sub)
    const resolved = kinds.length > 0 ? kinds : collectKinds(pref)
    const title = textOf(localChildren(head, "Title")[0]) || "氣象警報・注意報"
    const level = resolved.reduce((max, kind) => Math.max(max, kind.level), 0)
    return {
      title,
      area: title.replace(/気象(特別警報・)?警報・注意報$/, "").trim() || title,
      time: textOf(localChildren(head, "ReportDateTime")[0]),
      headline: textOf(localChildren(headline, "Text")[0]),
      level,
      active: resolved.length > 0,
      kinds: resolved,
    }
  }

  function extractWarningLinks(atom) {
    const links = []
    for (const match of atom.matchAll(WARNING_LINK)) links.push({ url: match[0], stamp: match[1], code: match[2] })
    return links
  }

  async function loadWarnings(now, long) {
    try {
      const settled = await Promise.allSettled([getText(FEED_SHORT, 12000), long ? getText(FEED_LONG, 25000) : Promise.resolve("")])
      const texts = settled.filter((item) => item.status === "fulfilled" && item.value).map((item) => item.value)
      if (long && settled[1].status === "fulfilled") warnLongAt = now
      if (texts.length === 0 && warnIndex.size === 0) throw settled[0].reason ?? new Error("警報饋流暫時取不到")
      for (const text of texts) {
        for (const link of extractWarningLinks(text)) {
          const known = warnIndex.get(link.code)
          if (!known || link.stamp > known.stamp) warnIndex.set(link.code, link)
        }
      }
      const todo = [...warnIndex.values()]
        .filter((link) => !warnFetched.has(link.url))
        .sort((a, b) => (a.stamp < b.stamp ? 1 : -1))
      let stopped = false
      const pool = mapPool(todo, 6, async (link) => {
        if (stopped) return
        try {
          const bulletin = parseWarningXml(await getText(link.url, 8000))
          warnFetched.add(link.url)
          if (!bulletin) return
          const known = warnByOffice.get(link.code)
          if (!known || link.stamp >= known.stamp) warnByOffice.set(link.code, { stamp: link.stamp, bulletin: { code: link.code, url: link.url, ...bulletin } })
        } catch {
          /* 下一輪再試 */
        }
      })
      await Promise.race([pool, new Promise((resolve) => setTimeout(resolve, long ? 22000 : 9000))])
      stopped = true
      const warnings = [...warnByOffice.values()]
        .map((entry) => entry.bulletin)
        .sort((a, b) => b.level - a.level || Date.parse(b.time) - Date.parse(a.time))
      const active = warnings.filter((item) => item.active)
      const pending = [...warnIndex.values()].filter((link) => !warnFetched.has(link.url)).length
      return {
        warnings,
        source: {
          id: "warning",
          label: "警報",
          ok: true,
          detail:
            `${warnings.length} 個預報區有公報，其中 ${active.length} 區仍有警報或注意報` +
            (pending > 0 ? `；另有 ${pending} 份讀取中` : "") +
            (warnLongAt ? "" : "（長期饋流未取得，只含最近發布的）"),
        },
      }
    } catch (error) {
      const warnings = [...warnByOffice.values()].map((entry) => entry.bulletin)
      return { warnings, source: { id: "warning", label: "警報", ok: false, detail: errorMessage(error) } }
    }
  }

  function parseForecast(city, blocks, overviewText, now) {
    const [short, week] = blocks
    const days = new Map()
    const day = (iso) => {
      const key = dayKey(iso)
      if (!days.has(key)) days.set(key, { key, code: "", text: "", wind: "", pop: null, pops: [], min: null, max: null, rel: "" })
      return days.get(key)
    }
    const series = (block, field) => block?.timeSeries?.find((item) => item.areas?.[0]?.[field])
    const tsW = series(short, "weatherCodes")
    const tsP = series(short, "pops")
    const tsT = series(short, "temps")
    const areaW = tsW?.areas?.[0]
    const weatherSlots = (tsW?.timeDefines ?? []).map((t, i) => ({
      t,
      code: String(areaW?.weatherCodes?.[i] ?? ""),
      text: cleanJa(areaW?.weathers?.[i]),
      wind: cleanJa(areaW?.winds?.[i]),
    }))
    for (const slot of weatherSlots) {
      const d = day(slot.t)
      if (!d.code) Object.assign(d, { code: slot.code, text: slot.text, wind: slot.wind })
    }
    const popSlots = (tsP?.timeDefines ?? []).map((t, i) => ({ t, pop: num(tsP.areas[0].pops?.[i]) }))
    for (const slot of popSlots) {
      if (slot.pop == null) continue
      const d = day(slot.t)
      d.pops.push(slot)
      d.pop = Math.max(d.pop ?? 0, slot.pop)
    }
    ;(tsT?.timeDefines ?? []).forEach((t, i) => {
      const value = num(tsT.areas[0].temps?.[i])
      if (value == null) return
      const d = day(t)
      if (jst(t).h >= 9) d.max = value
      else d.min = value
    })
    const today = days.get(dayKey(now))
    if (today && today.min != null && today.min === today.max) today.min = null
    const wW = series(week, "weatherCodes")
    const wT = series(week, "tempsMax") ?? series(week, "tempsMin")
    ;(wW?.timeDefines ?? []).forEach((t, i) => {
      const area = wW.areas[0]
      const d = day(t)
      if (!d.code) d.code = String(area.weatherCodes?.[i] ?? "")
      if (d.pop == null) d.pop = num(area.pops?.[i])
      d.rel = area.reliabilities?.[i] || ""
    })
    ;(wT?.timeDefines ?? []).forEach((t, i) => {
      const area = wT.areas[0]
      const d = day(t)
      if (d.min == null) d.min = num(area.tempsMin?.[i])
      if (d.max == null) d.max = num(area.tempsMax?.[i])
    })
    let overview = ""
    if (overviewText) {
      try {
        overview = String(JSON.parse(overviewText).text ?? "")
          .replace(/[ \t\u3000]+/g, " ")
          .replace(/\n{3,}/g, "\n\n")
          .trim()
          .slice(0, 900)
      } catch {
        overview = ""
      }
    }
    return {
      ...city,
      area: areaW?.area?.name || city.zh,
      time: short?.reportDatetime || "",
      weatherSlots,
      popSlots,
      days: [...days.values()].filter((d) => d.key).sort((a, b) => (a.key < b.key ? -1 : 1)),
      overview,
    }
  }

  async function loadForecasts(now, prev) {
    const previous = new Map((prev?.forecasts ?? []).map((item) => [item.code, item]))
    const results = await Promise.all(
      CITIES.map(async (city) => {
        try {
          const [forecastText, overviewText] = await Promise.all([
            getText(`${FORECAST}/${city.code}.json`, 10000),
            getText(`${OVERVIEW}/${city.code}.json`, 10000).catch(() => ""),
          ])
          return parseForecast(city, JSON.parse(forecastText), overviewText, now)
        } catch {
          return previous.get(city.code) ?? null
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
        detail: forecasts.length > 0 ? `${forecasts.length} / ${CITIES.length} 個代表城市的府縣預報` : "府縣預報暫時取不到",
      },
    }
  }

  /* 單站 24 小時：point/{站號}/{yyyymmdd_hh}.json，每檔 3 小時、10 分鐘一筆。過去的檔案不會變，快取即可。 */
  const pointCache = new Map()

  function blockName(ms) {
    const p = jst(ms)
    return `${p.y}${pad(p.mo)}${pad(p.d)}_${pad(p.h)}`
  }

  function utcClock(time) {
    if (!time || !Number.isFinite(time.hour)) return ""
    return `${pad((time.hour + 9) % 24)}:${pad(time.minute ?? 0)}`
  }

  async function loadTrend(sid, latestIso) {
    const latest = toMs(latestIso)
    const p = jst(latest)
    const blockStart = latest - ((p.h % 3) * HOUR + p.mi * 60000 + p.s * 1000)
    const from = latest - 24 * HOUR
    const blocks = []
    for (let start = blockStart; start + 3 * HOUR > from; start -= 3 * HOUR) blocks.push(start)
    const results = await mapPool(blocks, 4, async (start, i) => {
      const name = blockName(start)
      const key = `${sid}/${name}`
      const cached = pointCache.get(key)
      if (cached && (i > 0 || cached.for === latestIso)) return cached.rows
      try {
        const json = JSON.parse(await getText(`${AMEDAS_POINT}/${sid}/${name}.json`, 10000))
        const rows = Object.entries(json).map(([stamp, row]) => ({
          t: stampToMs(stamp),
          temp: obs(row.temp),
          rain: obs(row.precipitation10m),
          wind: obs(row.wind),
          dir: obs(row.windDirection),
          hum: obs(row.humidity),
          snow: obs(row.snow),
          maxTemp: obs(row.maxTemp),
          maxTempTime: row.maxTempTime,
          minTemp: obs(row.minTemp),
          minTempTime: row.minTempTime,
          gust: obs(row.gust),
          gustTime: row.gustTime,
          gustDir: obs(row.gustDirection),
        }))
        pointCache.set(key, { for: latestIso, rows })
        return rows
      } catch {
        return null
      }
    })
    const rows = results
      .filter(Boolean)
      .flat()
      .filter((row) => Number.isFinite(row.t) && row.t > from && row.t <= latest)
      .sort((a, b) => a.t - b.t)
    const lastDaily = [...rows].reverse().find((row) => row.maxTemp != null || row.minTemp != null || row.gust != null)
    return {
      sid,
      latest: latestIso,
      from,
      to: latest,
      rows,
      daily: lastDaily
        ? {
            max: lastDaily.maxTemp,
            maxAt: utcClock(lastDaily.maxTempTime),
            min: lastDaily.minTemp,
            minAt: utcClock(lastDaily.minTempTime),
            gust: lastDaily.gust,
            gustAt: utcClock(lastDaily.gustTime),
            gustDir: lastDaily.gustDir,
          }
        : null,
      failed: results.every((item) => item == null),
    }
  }

  function ensureTrend() {
    const station = selectedStation()
    const latestIso = state.report?.amedasAt
    if (!station || !latestIso) return
    const current = state.trend
    if (current && current.sid === station.id && current.latest === latestIso && current.status !== "error") return
    const keep = current?.sid === station.id ? current.data : null
    state.trend = { sid: station.id, latest: latestIso, status: "loading", data: keep }
    loadTrend(station.id, latestIso).then((data) => {
      if (state.trend?.sid !== station.id || state.trend.latest !== latestIso) return
      state.trend = { sid: station.id, latest: latestIso, status: data.failed ? "error" : "ok", data }
      if (selectedStation()?.id === station.id) paintPick()
    })
  }

  /* ═══ Report assembly ════════════════════════════════════════ */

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
    const active = warnings.filter((item) => item.active)
    return {
      fetchedAt: new Date(now).toISOString(),
      amedasAt: parts.amedas.at,
      sources: [parts.amedas.source, parts.quakes.source, parts.tsunami.source, parts.warnings.source, parts.forecasts.source],
      stations,
      byId: new Map(stations.map((station) => [station.id, station])),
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
        freezing: stations.filter((station) => station.temp != null && station.temp <= 0).length,
        windy: stations.filter((station) => (station.wind ?? 0) >= 10).length,
        levels: [5, 4, 3, 2].map((level) => active.filter((item) => item.level === level).length),
      },
    }
  }

  const EMPTY_WARNINGS = { warnings: [], source: { id: "warning", label: "警報", ok: true, detail: "警報公報讀取中" } }
  const EMPTY_FORECASTS = { forecasts: [], source: { id: "forecast", label: "預報", ok: true, detail: "城市預報讀取中" } }

  /* ═══ Refresh cycle ══════════════════════════════════════════ */

  async function refresh({ force = false } = {}) {
    if (!state.catalog) return
    const token = ++generation
    clearTimeout(refreshTimer)
    state.refreshing = true
    state.refreshError = null
    paintSync()
    const now = Date.now()
    const prev = state.parts
    try {
      const [amedas, quakes, tsunami] = await Promise.all([
        loadAmedas(force ? null : prev?.amedas),
        loadQuakes(prev?.quakes),
        loadTsunami(prev?.tsunami),
      ])
      if (token !== generation) return
      const needWarn = force || !prev?.warnings || now - state.loaded.warning >= WARNING_EVERY - 5000
      const needCast = force || !prev?.forecasts?.forecasts.length || now - state.loaded.forecast >= FORECAST_EVERY - 5000
      state.parts = {
        amedas,
        quakes,
        tsunami,
        warnings: prev?.warnings ?? EMPTY_WARNINGS,
        forecasts: prev?.forecasts ?? EMPTY_FORECASTS,
      }
      state.pendingExtra = needWarn || needCast
      state.report = assemble(state.parts, now)
      state.refreshing = false
      state.lastRefresh = now
      schedule()
      paint()
      afterReport()
      if (!needWarn && !needCast) return
      const long = !warnLongAt || now - warnLongAt >= (force ? 10 * 60_000 : WARNING_LONG_EVERY)
      const [warnings, forecasts] = await Promise.all([
        needWarn ? loadWarnings(now, long) : state.parts.warnings,
        needCast ? loadForecasts(now, state.parts.forecasts) : state.parts.forecasts,
      ])
      if (token !== generation) return
      if (needWarn) state.loaded.warning = now
      if (needCast && forecasts.source.ok) state.loaded.forecast = now
      state.parts = { ...state.parts, warnings, forecasts }
      state.pendingExtra = false
      state.report = assemble(state.parts, now)
      paint()
    } catch (error) {
      if (token !== generation) return
      state.refreshing = false
      state.pendingExtra = false
      state.refreshError = state.report ? "這次更新沒有成功，畫面仍是上一筆。" : errorMessage(error)
      schedule()
      paint()
    }
  }

  function schedule() {
    clearTimeout(refreshTimer)
    if (document.hidden) {
      state.paused = true
      paintSync()
      return
    }
    state.paused = false
    state.nextRefresh = Date.now() + CYCLE_MS
    refreshTimer = window.setTimeout(() => {
      if (document.hidden) {
        state.paused = true
        paintSync()
        return
      }
      void refresh()
    }, CYCLE_MS)
    restartRing()
  }

  function restartRing() {
    const ring = $("ring-left")
    ring.classList.remove("run")
    void ring.getBoundingClientRect()
    if (!state.paused && !state.refreshing) ring.classList.add("run")
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !state.catalog) return
    if (state.paused || Date.now() - state.lastRefresh >= CYCLE_MS) void refresh()
  })

  function afterReport() {
    const pending = state.pendingSelect
    if (pending && state.report) {
      state.pendingSelect = null
      if (pending.kind === "station") {
        const station = state.report.byId.get(pending.id)
        if (station) focusStation(station, { fly: true })
      } else if (pending.kind === "quake") {
        const quake = state.report.quakes.find((item) => item.id === pending.id)
        if (quake) focusQuake(quake)
      }
    }
    if (state.selected && !selectedPoint()) clearSelection()
    ensureTrend()
    if (state.layer === "snow" || (state.deskOpen && state.tab === "station" && state.rank === "snow")) ensureSnow()
  }

  /* ═══ Selection & navigation ═════════════════════════════════ */

  function selectedStation() {
    if (state.selected?.kind !== "station" || !state.report) return null
    return state.report.byId.get(state.selected.id) ?? null
  }

  function selectedQuake() {
    if (state.selected?.kind !== "quake" || !state.report) return null
    return state.report.quakes.find((quake) => quake.id === state.selected.id) ?? null
  }

  function selectedPoint() {
    return selectedStation() || selectedQuake()
  }

  function focusStation(station, { fly = true } = {}) {
    if (state.layer === "quake") state.layer = "temp"
    if (state.layer === "temp" && station.temp == null && station.rain1h != null) state.layer = "rain"
    selectPoint("station", station.id, fly)
    ensureTrend()
  }

  function focusQuake(quake, { fly = true } = {}) {
    state.layer = "quake"
    selectPoint("quake", quake.id, fly)
  }

  function selectPoint(kind, id, fly) {
    if (mapReady) map.stop()
    state.pendingSelect = null
    state.selected = { kind, id }
    state.deskOpen = false
    state.healthOpen = false
    closeFinder()
    paintDesk()
    paintHeader()
    paintLayers()
    paintLegend()
    paintPick()
    applyLayer()
    syncSelection()
    if (fly) centerSelection()
    else revealPick()
    showPick(fly && mapReady && map.isMoving())
    $("pick").focus({ preventScroll: true })
    writeHash()
  }

  function clearSelection() {
    if (!state.selected) return
    const restoreFocus = $("pick").contains(document.activeElement)
    state.selected = null
    pickMotion?.cancel()
    paintPick()
    paintPlace()
    syncSelection()
    if (restoreFocus) map?.getCanvas().focus({ preventScroll: true })
    writeHash()
  }

  function closeDesk() {
    if (!state.deskOpen) return
    if ($("desk").contains(document.activeElement)) $("desk-toggle").focus({ preventScroll: true })
    state.deskOpen = false
    paintDesk()
    paintPlace()
    writeHash()
  }

  function setTab(id) {
    if (!validTab(id)) return
    const opening = !state.deskOpen
    if (opening) {
      clearSelection()
      closeFinder()
      state.healthOpen = false
      paintHealth()
    }
    state.tab = id
    state.deskOpen = true
    savePrefs()
    if (id === "station" && state.rank === "snow") ensureSnow()
    paintPlace()
    paintTabs()
    paintDesk()
    $("pane").scrollTop = 0
    $(opening ? "desk-close" : "tab-" + id).focus({ preventScroll: true })
    writeHash()
  }

  function setLayer(id) {
    if (!validLayer(id)) return
    if ((id === "quake") !== (state.layer === "quake")) clearSelection()
    state.layer = id
    savePrefs()
    if (id === "snow") ensureSnow()
    paintHeader()
    paintLayers()
    paintLegend()
    applyLayer()
    writeHash()
  }

  function togglePin(id) {
    const index = state.pins.indexOf(id)
    if (index >= 0) state.pins.splice(index, 1)
    else state.pins.push(id)
    savePrefs()
    const station = state.report?.byId.get(id)
    toast(index >= 0 ? `已取消關注 ${station?.name ?? ""}` : `已關注 ${station?.name ?? ""}，在「關注」分頁可快速查看`)
    paint()
  }

  function flyTo(lon, lat, zoom, offset = [0, 0]) {
    if (!mapReady) return
    // MapLibre's reduced-motion flyTo drops the pixel offset when jumping.
    map.easeTo({
      center: [lon, lat],
      zoom: Math.max(map.getZoom(), zoom),
      offset,
      duration: reduceMotion.matches ? 0 : 520,
    })
  }

  function fitJapan() {
    clearSelection()
    closeDesk()
    if (mapReady) map.fitBounds(JAPAN, { padding: mapPadding(), duration: reduceMotion.matches ? 0 : 650 })
  }

  function mapPadding() {
    const short = window.innerHeight < 540
    const margin = narrowQuery.matches ? 20 : 40
    return { top: short ? 64 : 92, bottom: short ? 64 : narrowQuery.matches ? 150 : 100, left: margin, right: margin }
  }

  function toast(message, ms = 3600) {
    const node = $("toast")
    node.textContent = message
    node.hidden = false
    clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      node.hidden = true
    }, ms)
  }

  /* ═══ Deep links ═════════════════════════════════════════════ */

  function writeHash() {
    const params = new URLSearchParams()
    if (state.selected?.kind === "station") params.set("s", state.selected.id)
    else if (state.selected?.kind === "quake") params.set("q", state.selected.id)
    if (state.deskOpen) params.set("t", state.tab)
    if (state.layer !== "temp") params.set("l", state.layer)
    if (state.deskOpen && state.tab === "weather") params.set("c", state.cityCode)
    const next = params.toString()
    if (next !== location.hash.slice(1)) history.replaceState(null, "", next ? `#${next}` : location.pathname + location.search)
  }

  function readHash() {
    const params = new URLSearchParams(location.hash.slice(1))
    const tab = params.get("t")
    const layer = params.get("l")
    const city = params.get("c")
    const sid = params.get("s")
    const qid = params.get("q")
    state.selected = null
    state.pendingSelect = sid ? { kind: "station", id: sid } : qid ? { kind: "quake", id: qid } : null
    state.deskOpen = validTab(tab) && !state.pendingSelect
    if (validLayer(layer)) state.layer = layer
    else if (sid) state.layer = "temp"
    if (validTab(tab)) state.tab = tab
    if (city && CITIES.some((item) => item.code === city)) state.cityCode = city
  }

  window.addEventListener("hashchange", () => {
    readHash()
    if (state.report) afterReport()
    paint()
  })

  /* ═══ Header ═════════════════════════════════════════════════ */

  function tickClock() {
    const now = new Date()
    state.now = now.getTime()
    const p = jst(now)
    const time = $("clock-time")
    time.textContent = `${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`
    time.append(h("small", { text: "JST" }))
    const sub = $("clock-sub")
    const localDiffers = -now.getTimezoneOffset() !== 540
    const local = localDiffers
      ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now)
      : ""
    sub.textContent = `${p.mo}月${p.d}日 週${WEEK[p.wd]}`
    if (local) sub.append(h("span", { class: "local", text: "　本地 " + local }))
  }

  function refreshAgo() {
    for (const node of document.querySelectorAll("[data-ago]")) node.textContent = formatAgo(node.getAttribute("data-ago"))
  }

  function latestFeltQuake(withinMs = 24 * HOUR) {
    return (state.report?.quakes ?? []).find(
      (quake) => intensityRank(quake.maxi) >= intensityRank("1") && state.now - Date.parse(quake.time) < withinMs,
    )
  }

  function activeTsunami() {
    return (state.report?.tsunami ?? []).find(
      (item) => (item.level === "major" || item.level === "warning" || item.level === "advisory") && state.now - Date.parse(item.time) < 24 * HOUR,
    )
  }

  function paintPlace() {
    const point = selectedPoint()
    const city = state.deskOpen && state.tab === "weather" && CITIES.find((item) => item.code === state.cityCode)
    const at = state.report?.amedasAt
    const place = $("place")
    $("place-name").textContent = point?.name || city?.zh || "日本全國"
    place.title = point ? "回到" + point.name : "顯示全日本"
    const observed = $("observed")
    const stale = at && state.now - Date.parse(at) > 40 * 60000
    observed.classList.toggle("stale", Boolean(stale && !city && state.layer !== "quake"))
    if (selectedQuake()) observed.textContent = mdhm(point.time)
    else if (city) observed.textContent = "城市預報"
    else if (state.layer === "quake") observed.textContent = "地震分布"
    else if (!at) observed.textContent = state.report || state.refreshError ? "暫無觀測" : "讀取中"
    else {
      const stamp = state.layer === "snow" ? Math.floor(Date.parse(at) / HOUR) * HOUR : at
      observed.textContent = hhmm(stamp) + (stale ? " 延遲" : " 觀測")
    }
  }

  function paintHeader() {
    const report = state.report
    paintPlace()
    const levels = report?.counts.levels ?? []
    const total = levels.reduce((sum, n) => sum + n, 0)
    const warnings = $("warnings")
    warnings.hidden = total === 0
    warnings.classList.toggle("hot", levels.slice(0, 3).some(Boolean))
    warnings.title = levels.map((n, i) => n ? LEVELS[5 - i].label + " " + n : "").filter(Boolean).join("、")
    warnings.setAttribute("aria-label", warnings.title || "氣象警報")
    $("warning-count").textContent = total
    const box = $("situation")
    clear(box)
    if (!report) {
      box.append(h("span", { class: "sit plain" }, "正在讀取氣象廳公開資料…"))
    } else {
      const tsunami = activeTsunami()
      if (tsunami) {
        const meta = TSUNAMI[tsunami.level]
        box.append(
          h(
            "button",
            { type: "button", class: "sit hot", onclick: () => setTab("quake") },
            h("span", { class: "sit-dot", style: `background:${meta.tone};margin-left:7px` }),
            `${meta.label}　${tsunami.name}`,
            h("span", { class: "when" }, ago(tsunami.time)),
          ),
        )
      } else {
        const ok = report.sources.find((item) => item.id === "tsunami")?.ok
        box.append(h("button", { type: "button", class: "sit plain", onclick: () => setTab("quake") }, ok ? "海嘯：無警報" : "海嘯資訊暫時取不到"))
      }
      const felt = latestFeltQuake()
      if (felt) {
        const hot = intensityRank(felt.maxi) >= intensityRank("4") && state.now - Date.parse(felt.time) < 6 * HOUR
        box.append(
          h(
            "button",
            { type: "button", class: `sit${hot ? " hot" : ""}`, onclick: () => focusQuake(felt) },
            qBadge(felt.maxi, true),
            felt.name,
            felt.mag != null ? h("span", { class: "mag", text: `M${felt.mag.toFixed(1)}` }) : null,
            h("span", { class: "when" }, ago(felt.time)),
          ),
        )
      } else {
        const ok = report.sources.find((item) => item.id === "quake")?.ok
        box.append(h("button", { type: "button", class: "sit plain", onclick: () => setTab("quake") }, ok ? "24 小時內無有感地震" : "地震情報暫時取不到"))
      }
      const parts = [5, 4, 3, 2]
        .map((level, i) => [level, levels[i]])
        .filter(([, count]) => count > 0)
        .map(([level, count]) =>
          h(
            "span",
            { class: "sit-count" },
            h("span", { class: "sit-dot", style: `background:${LEVELS[level].tone}` }),
            LEVELS[level].label,
            h("b", { text: count }),
          ),
        )
      const warnSource = report.sources.find((item) => item.id === "warning")
      box.append(
        h(
          "button",
          { type: "button", class: `sit plain${levels[0] + levels[1] + levels[2] > 0 ? " hot" : ""}`, onclick: () => setTab("warning") },
          parts.length ? parts : state.pendingExtra && !report.warnings.length ? "警報讀取中" : warnSource?.ok === false ? "警報暫時取不到" : "沒有生效中的警報",
        ),
      )
      for (const id of state.pins.slice(0, 3)) {
        const station = report.byId.get(id)
        if (!station) continue
        box.append(
          h(
            "button",
            { type: "button", class: "sit plain", onclick: () => focusStation(station) },
            station.name,
            h("span", { class: "mag", text: station.temp == null ? "—" : `${fmt(station.temp)}°` }),
          ),
        )
      }
    }
    paintAlert()
    paintHealth()
    const error = $("error")
    const missing = report && !report.stations.length && state.layer !== "quake"
    error.textContent = state.refreshError || (missing ? "測站資料暫時取不到，稍後會自動重試。" : "")
    error.hidden = !error.textContent
  }

  function paintAlert() {
    const box = $("alert")
    clear(box)
    const tsunami = activeTsunami()
    const big = (state.report?.quakes ?? []).find(
      (quake) => intensityRank(quake.maxi) >= intensityRank("5-") && state.now - Date.parse(quake.time) < 3 * HOUR,
    )
    if (tsunami) {
      const meta = TSUNAMI[tsunami.level]
      box.className = `alert ${meta.alert}`
      box.append(
        h("b", { text: meta.label }),
        h("span", { text: `${tsunami.name}${tsunami.mag ? ` M${tsunami.mag}` : ""}：${tsunami.summary}` }),
        h("span", { class: "when" }, ago(tsunami.time)),
        h("button", { type: "button", onclick: () => setTab("quake") }, "查看"),
      )
      box.hidden = false
    } else if (big) {
      box.className = "alert quake"
      box.append(
        qBadge(big.maxi, true),
        h("b", { text: `最大震度 ${intensityLabel(big.maxi)}` }),
        h("span", { text: `${big.name}${big.mag != null ? ` M${big.mag.toFixed(1)}` : ""}` }),
        h("span", { class: "when" }, ago(big.time)),
        h("button", { type: "button", onclick: () => focusQuake(big) }, "查看"),
      )
      box.hidden = false
    } else {
      box.hidden = true
    }
  }

  function paintHealth() {
    const report = state.report
    const sources = report?.sources ?? []
    const good = sources.filter((item) => item.ok).length
    const button = $("health")
    button.classList.toggle("bad", sources.length > 0 && good < sources.length)
    $("health-label").textContent = sources.length ? `資料 ${good}/${sources.length}` : "資料"
    button.setAttribute("aria-label", $("health-label").textContent + "，查看來源")
    button.setAttribute("aria-expanded", state.healthOpen ? "true" : "false")
    const panel = $("health-panel")
    panel.hidden = !state.healthOpen
    if (!state.healthOpen) return
    clear(panel)
    panel.append(
      h("h2", { text: "資料來源" }),
      h(
        "ul",
        { class: "src-list" },
        (sources.length ? sources : [{ label: "全部", ok: true, detail: "讀取中" }]).map((item) =>
          h(
            "li",
            { class: item.ok ? "" : "bad" },
            h("span", { class: "health-dot" }),
            h("span", { text: item.label }),
            h("span", { text: item.detail }),
          ),
        ),
      ),
      h(
        "p",
        { class: "legend-note" },
        report ? ["畫面在 ", ago(report.fetchedAt), " 更新；", state.paused ? "分頁在背景時暫停自動更新。" : "每分鐘自動更新，預報每 20 分鐘、警報每 3 分鐘重抓。"] : "尚未更新",
      ),
      h(
        "dl",
        { class: "keys" },
        [
          ["/", "搜尋測站"],
          ["1–5", "切換地圖圖層"],
          ["R", "立即更新"],
          ["Esc", "取消選取"],
        ].map(([key, text]) => [h("dt", {}, h("kbd", { text: key })), h("dd", { text })]),
      ),
    )
  }

  function paintSync() {
    const button = $("refresh")
    button.setAttribute("aria-busy", state.refreshing ? "true" : "false")
    button.disabled = state.refreshing
    button.title = state.paused ? "分頁在背景時暫停自動更新" : "每分鐘自動更新；按這裡立即更新"
    $("refresh-label").textContent = state.refreshing ? "更新中" : state.paused ? "已暫停" : "更新"
    document.querySelector(".sync").classList.toggle("paused", state.paused)
  }

  /* ═══ Desk: extremes & tabs ══════════════════════════════════ */

  function extreme(label, value, unit, station, color) {
    return h(
      "button",
      {
        type: "button",
        class: "extreme",
        disabled: station ? null : true,
        title: station ? `${station.name}（${station.region}）` : null,
        onclick: station ? () => focusStation(station) : null,
      },
      h("span", { class: "k" }, h("i", { style: color ? `background:${color}` : null }), label),
      h("span", { class: "v" }, value, unit ? h("small", { text: unit }) : null),
      h("span", { class: "p", text: station ? station.name : "—" }),
    )
  }

  function paintExtremes() {
    const box = $("extremes")
    const head = $("ext-head")
    clear(box)
    clear(head)
    const report = state.report
    head.append(h("h2", { text: "全國極值" }))
    if (!report?.amedasAt) {
      const failed = state.refreshError || (report && sourceOf("amedas")?.ok === false)
      head.append(h("span", { class: failed ? "stale" : null, text: failed ? "測站資料暫時取不到" : "讀取中" }))
      for (const label of ["最低氣溫", "最高氣溫", "最大風速", "1 小時雨量"]) box.append(extreme(label, "—", "", null))
      return
    }
    const lag = Math.round((state.now - Date.parse(report.amedasAt)) / 60000)
    head.append(
      h("span", { class: lag > 40 ? "stale" : null, title: "アメダス觀測時刻（日本時間）" }, `${hhmm(report.amedasAt)} 觀測`, lag > 40 ? `，延遲 ${lag} 分` : ""),
    )
    const { cold, hot, wind, rain } = report.extremes
    box.append(
      extreme("最低氣溫", fmt(cold?.temp), "°", cold, colorFor(SCALES.temp, cold?.temp)),
      extreme("最高氣溫", fmt(hot?.temp), "°", hot, colorFor(SCALES.temp, hot?.temp)),
      extreme("最大風速", fmt(wind?.wind), "m/s", wind, colorFor(SCALES.wind, wind?.wind)),
      extreme("1 小時雨量", rain ? fmt(rain.rain1h) : "0", "mm", rain, rain ? colorFor(SCALES.rain, rain.rain1h) : null),
    )
  }

  function tabCount(id) {
    const report = state.report
    if (id === "pins" && state.pins.length) return h("span", { class: "n", text: state.pins.length })
    if (id === "warning" && report) {
      const [l5, l4, l3, l2] = report.counts.levels
      if (l5 + l4 + l3 > 0) return h("span", { class: "n hot", text: l5 + l4 + l3 })
      if (l2 > 0) return h("span", { class: "n lv2", text: l2 })
    }
    return null
  }

  function paintTabs() {
    const tabs = $("tabs")
    clear(tabs)
    for (const [id, label] of TABS) {
      const on = state.tab === id
      tabs.append(
        h(
          "button",
          {
            type: "button",
            class: "tab",
            role: "tab",
            id: `tab-${id}`,
            "aria-selected": on ? "true" : "false",
            "aria-controls": "pane",
            tabindex: on ? "0" : "-1",
            onclick: () => setTab(id),
          },
          label,
          tabCount(id),
        ),
      )
    }
    $("pane").setAttribute("aria-labelledby", `tab-${state.tab}`)
  }

  $("tabs").addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    const index = TABS.findIndex(([id]) => id === state.tab)
    const next = TABS[(index + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0]
    setTab(next)
    $(`tab-${next}`)?.focus()
    event.preventDefault()
  })

  /* ═══ Desk panes ═════════════════════════════════════════════ */

  function sourceOf(id) {
    return state.report?.sources.find((item) => item.id === id)
  }

  function empty(...lines) {
    return h("div", { class: "empty" }, lines.map((line) => (line instanceof Node ? line : h("p", { text: line }))))
  }

  function sectionHead(title, aside) {
    return h("div", { class: "section-head" }, h("h3", { text: title }), aside ? h("span", { class: "aside" }, aside) : null)
  }

  function seg(options, current, onPick, label) {
    return h(
      "div",
      { class: "seg", role: "group", "aria-label": label },
      options.map(([id, text]) =>
        h("button", { type: "button", "aria-pressed": current === id ? "true" : "false", onclick: () => onPick(id), text }),
      ),
    )
  }

  function tempChip(value) {
    return h(
      "span",
      { class: "temp-chip" },
      h("i", { style: `background:${colorFor(SCALES.temp, value) ?? "var(--line-2)"}` }),
      value == null ? "—" : fmt(value),
      value == null ? null : h("small", { text: "°" }),
    )
  }

  function windText(station) {
    if (station.wind == null) return null
    const label = windFromCode(station.windDir).label
    return h("span", {}, windArrow(station.windDir), ` ${label} `, h("span", { class: "num", text: fmt(station.wind) }), " m/s")
  }

  function stationMeta(station, { full = false } = {}) {
    const bits = []
    const wind = windText(station)
    if (wind) bits.push(wind)
    if (station.rain1h != null && (full || station.rain1h > 0)) bits.push(h("span", {}, "雨 ", h("span", { class: "num", text: fmt(station.rain1h) }), " mm"))
    if (station.humidity != null && full) bits.push(h("span", {}, "濕度 ", h("span", { class: "num", text: Math.round(station.humidity) }), "%"))
    const snow = snowOf(station.id)
    if (snow != null && snow > 0) bits.push(h("span", {}, "積雪 ", h("span", { class: "num", text: Math.round(snow) }), " cm"))
    if (!bits.length) bits.push(h("span", { text: station.temp == null ? "這站只觀測雨量" : "—" }))
    return h("span", { class: "meta" }, bits)
  }

  function stationRow(station, { rank = null, value = null, meta = null } = {}) {
    const on = station.id === selectedStation()?.id
    return h(
      "button",
      { type: "button", class: `row${on ? " on" : ""}`, onclick: () => focusStation(station) },
      rank != null ? h("span", { class: "rank", text: rank }) : null,
      h(
        "span",
        { class: "main" },
        h("span", { class: "line" }, h("span", { class: "name" }, station.name, h("span", { class: "region", text: station.region }))),
        meta ?? stationMeta(station),
      ),
      value ?? tempChip(station.temp),
    )
  }

  function pinButton(id, name) {
    const on = state.pins.includes(id)
    return h(
      "button",
      {
        type: "button",
        class: "icon-btn",
        "aria-pressed": on ? "true" : "false",
        "aria-label": on ? `取消關注 ${name}` : `關注 ${name}`,
        title: on ? "取消關注" : "關注這個測站",
        onclick: () => togglePin(id),
      },
      icon("star"),
    )
  }

  function quickChips() {
    const report = state.report
    const options = QUICK_PINS.filter((id) => !state.pins.includes(id) && report?.byId.has(id)).slice(0, 8)
    if (!options.length) return null
    return h(
      "div",
      { class: "chips" },
      options.map((id) => {
        const station = report.byId.get(id)
        return h(
          "button",
          { type: "button", class: "chip", onclick: () => togglePin(id), title: `關注 ${station.name}` },
          "＋ ",
          station.name,
          station.temp != null ? h("span", { class: "num", text: `${fmt(station.temp)}°` }) : null,
        )
      }),
    )
  }

  function pinsPane() {
    const report = state.report
    if (!state.pins.length) {
      return h(
        "div",
        { class: "section" },
        h(
          "div",
          { class: "empty" },
          h("p", { text: "把常看的地點加進來，打開就能一眼看到。" }),
          h("p", { text: "點地圖上的測站或搜尋後按 ☆，或先從這些城市開始：" }),
          quickChips(),
        ),
      )
    }
    const rows = state.pins.map((id) => {
      const station = report.byId.get(id)
      if (!station) {
        const meta = state.catalog?.[id]
        return h(
          "li",
          { class: "pin-row" },
          h(
            "div",
            { class: "row" },
            h("span", { class: "main" }, h("span", { class: "name" }, meta?.[0] ?? id), h("span", { class: "meta", text: "這一時刻沒有資料" })),
          ),
          pinButton(id, meta?.[0] ?? id),
        )
      }
      return h("li", { class: "pin-row" }, stationRow(station, { meta: stationMeta(station, { full: true }) }), pinButton(id, station.name))
    })
    return [
      h(
        "div",
        { class: "section" },
        sectionHead("關注的測站", report.amedasAt ? `${hhmm(report.amedasAt)} 觀測` : null),
        h("ul", { class: "rows" }, rows),
      ),
      h("div", { class: "section" }, sectionHead("加入其他城市"), quickChips() ?? h("p", { class: "lead", text: "常用城市都已加入。" })),
    ]
  }

  function quakeRow(quake) {
    const button = h(
      "button",
      { type: "button", class: "row", onclick: () => focusQuake(quake) },
      qBadge(quake.maxi),
      h(
        "span",
        { class: "main" },
        h(
          "span",
          { class: "line" },
          h("span", { class: "name", text: quake.name }),
          h("span", { class: "big", style: "font-size:17px", text: quake.mag == null ? "規模不明" : `M${quake.mag.toFixed(1)}` }),
        ),
        h(
          "span",
          { class: "meta" },
          h("span", { class: "num", text: hhmm(quake.time) }),
          ago(quake.time),
          h("span", { text: quake.depthKm == null ? "深度不明" : quake.depthKm <= 0 ? "極淺" : `深度 ${fmt(quake.depthKm, quake.depthKm < 10 ? 1 : 0)} km` }),
        ),
        quake.prefs.length
          ? h(
              "span",
              { class: "prefs" },
              quake.prefs.slice(0, 4).map((pref) => h("span", {}, qBadge(pref.maxi, true), pref.name)),
              quake.prefs.length > 4 ? h("span", { class: "muted", text: `另 ${quake.prefs.length - 4} 縣` }) : null,
            )
          : null,
      ),
    )
    return h("li", {}, button)
  }

  function quakeDetail(quake) {
    return h(
      "article",
      { class: "quake-detail" },
      h(
        "div",
        { class: "station-top" },
        qBadge(quake.maxi),
        h(
          "div", {},
          h("h2", { id: "pick-title", text: quake.name }),
          h("div", { class: "sub" }, mdhm(quake.time) + " JST　", ago(quake.time)),
        ),
        closePickButton(),
      ),
      h(
        "div", { class: "quake-more" },
        h(
          "dl", {},
          h("dt", { text: "規模" }), h("dd", { class: "num", text: quake.mag == null ? "不明" : "M" + quake.mag.toFixed(1) }),
          h("dt", { text: "深度" }), h("dd", { text: quake.depthKm == null ? "不明" : quake.depthKm <= 0 ? "極淺" : fmt(quake.depthKm, quake.depthKm < 10 ? 1 : 0) + " km" }),
          h("dt", { text: "震央" }), h("dd", { text: "北緯 " + quake.lat.toFixed(1) + "°　東經 " + quake.lon.toFixed(1) + "°" }),
          quake.nameEn ? [h("dt", { text: "英文" }), h("dd", { text: quake.nameEn })] : null,
          h("dt", { text: "最大震度" }), h("dd", { text: intensityLabel(quake.maxi) }),
        ),
        quake.prefs.length ? h("div", { class: "prefs" }, quake.prefs.map((pref) => h("span", {}, qBadge(pref.maxi, true), pref.name))) : null,
      ),
    )
  }

  function quakePane() {
    const report = state.report
    const source = sourceOf("quake")
    const filters = [
      ["all", "全部"],
      ["felt", "有感"],
      ["i3", "震度3+"],
      ["m4", "M4+"],
    ]
    const quakes = report.quakes.filter((quake) => {
      if (state.quakeFilter === "felt") return intensityRank(quake.maxi) >= intensityRank("1")
      if (state.quakeFilter === "i3") return intensityRank(quake.maxi) >= intensityRank("3")
      if (state.quakeFilter === "m4") return (quake.mag ?? 0) >= 4
      return true
    })
    const day = report.quakes.filter((quake) => state.now - Date.parse(quake.time) < 24 * HOUR)
    const felt = day.filter((quake) => intensityRank(quake.maxi) >= intensityRank("1"))
    const strongest = felt.reduce((best, quake) => (intensityRank(quake.maxi) > intensityRank(best?.maxi) ? quake : best), null)
    const tsunami = report.tsunami.filter((item) => state.now - Date.parse(item.time) < 7 * 24 * HOUR)
    const groups = []
    for (const quake of quakes) {
      const key = dayKey(quake.time)
      if (groups.at(-1)?.key !== key) groups.push({ key, items: [] })
      groups.at(-1).items.push(quake)
    }
    return [
      h(
        "div",
        { class: "pane-bar" },
        h(
          "p",
          { class: "lead" },
          source?.ok === false && !report.quakes.length
            ? "地震情報暫時取不到"
            : [
                "24 小時內有感 ",
                h("b", { text: felt.length }),
                " 次",
                strongest ? ["，", h("span", { class: "nowrap", text: `最大震度 ${intensityLabel(strongest.maxi)}` })] : "",
              ],
        ),
        seg(filters, state.quakeFilter, (id) => {
          state.quakeFilter = id
          paintDesk()
        }, "篩選地震"),
      ),
      tsunami.map((item) =>
        h(
          "article",
          { class: "tsunami-card", style: `border-left-color:${TSUNAMI[item.level].tone}` },
          h("span", { class: "lvl", style: `color:${TSUNAMI[item.level].tone}`, text: TSUNAMI[item.level].label }),
          h("h3", { text: `${item.name}${item.mag ? `　M${item.mag}` : ""}` }),
          h("p", {}, `${item.summary}　${mdhm(item.time)}　`, ago(item.time)),
        ),
      ),
      quakes.length === 0
        ? source?.ok === false
          ? empty(`連線失敗（${source.detail}），下一輪更新會自動再試。`)
          : empty("這個篩選下沒有地震。")
        : groups.map((group) => [h("h3", { class: "day", text: dayTitle(group.key) }), h("ul", { class: "rows" }, group.items.map(quakeRow))]),
    ]
  }

  function warningPane() {
    const report = state.report
    const source = sourceOf("warning")
    const active = report.warnings.filter((item) => item.active)
    const shown = state.warnFilter === "warn" ? active.filter((item) => item.level >= 3) : active
    const cleared = report.warnings.length - active.length
    const [l5, l4, l3, l2] = report.counts.levels
    return [
      h(
        "div",
        { class: "pane-bar" },
        h("p", { class: "lead" }, report.warnings.length ? ["目前 ", h("b", { text: active.length }), " 個預報區有警報或注意報"] : source?.detail || "警報讀取中"),
        seg(
          [
            ["all", "全部"],
            ["warn", "警報以上"],
          ],
          state.warnFilter,
          (id) => {
            state.warnFilter = id
            paintDesk()
          },
          "篩選警報",
        ),
      ),
      active.length
        ? h(
            "div",
            { class: "level-summary" },
            [
              [5, l5],
              [4, l4],
              [3, l3],
              [2, l2],
            ].map(([level, count]) => lvTag(count ? level : 0, `${LEVELS[level].label} ${count} 區`)),
          )
        : null,
      !report.warnings.length && state.pendingExtra
        ? empty("警報公報讀取中。第一次會整理各預報區最近一份公報，需要十幾秒。")
        : shown.length === 0
          ? empty(state.warnFilter === "warn" ? "目前沒有警報等級以上的預報區。" : source?.ok === false ? source.detail : "目前沒有生效中的警報或注意報。")
          : shown.map((warning) =>
              h(
                "article",
                { class: "bulletin" },
                h(
                  "div",
                  { class: "bulletin-head" },
                  h("h3", {}, warning.area),
                  h("time", { datetime: warning.time }, `${mdhm(warning.time)}　`, ago(warning.time)),
                ),
                warning.headline ? h("p", { class: "headline", text: warning.headline }) : null,
                h(
                  "ul",
                  { class: "kinds" },
                  warning.kinds.map((kind) => h("li", {}, kindTag(kind.name), kind.areas.length ? h("span", { class: "areas", text: kind.areas.join("、") }) : null)),
                ),
              ),
            ),
      h(
        "p",
        { class: "note" },
        `依各預報區最近一份「気象警報・注意報」公報整理（長期饋流涵蓋最近數日）。${cleared > 0 ? `另有 ${cleared} 區最近的公報是全部解除。` : ""}2026 年 5 月起氣象廳改用警戒等級：注意報為等級 2、警報 3、危險警報 4、特別警報 5。`,
      ),
    ]
  }

  function cityCard(forecast) {
    const on = forecast.code === state.cityCode
    const slot = slotAt(forecast.weatherSlots, state.now) ?? forecast.days[0] ?? {}
    const pop = slotAt(forecast.popSlots, state.now)?.pop
    const today = dayKey(state.now)
    const days = forecast.days.filter((d) => d.key >= today)
    const head = days.find((d) => d.max != null || d.min != null)
    return h(
      "li",
      {},
      h(
        "button",
        {
          type: "button",
          class: `city${on ? " on" : ""}`,
          "aria-pressed": on ? "true" : "false",
          onclick: () => {
            state.cityCode = forecast.code
            paintPlace()
            savePrefs()
            paintDesk()
            writeHash()
            flyTo(forecast.lon, forecast.lat, 6.4)
            requestAnimationFrame(() => $("forecast")?.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" }))
          },
        },
        glyph(slot.code, slot.text, true),
        h("span", { class: "cname" }, forecast.zh, head && head.key !== today ? h("span", { class: "muted", style: "font-size:11px;font-weight:400", text: ` ${dayName(head.key)}` }) : null),
        h(
          "span",
          { class: "ctemp", title: "最高／最低" },
          h("span", { class: "hi", text: head?.max == null ? "—" : `${head.max}°` }),
          head?.min == null ? "" : `${head.min}°`,
        ),
        h(
          "span",
          { class: "cdesc", title: pop != null ? `降水機率 ${pop}%` : null },
          wxText(slot.code, slot.text) || "暫無預報",
          pop != null && pop >= 10 ? h("span", { class: "pop", text: `　${pop}%` }) : null,
        ),
      ),
    )
  }

  function weatherPane() {
    const report = state.report
    const source = sourceOf("forecast")
    const forecasts = report.forecasts
    if (!forecasts.length) return empty(state.pendingExtra ? "城市預報讀取中。" : source?.detail || "城市預報暫時取不到。")
    const selected = forecasts.find((item) => item.code === state.cityCode) ?? forecasts[0]
    const today = dayKey(state.now)
    const days = selected.days.filter((d) => d.key >= today).slice(0, 8)
    const slot = slotAt(selected.weatherSlots, state.now) ?? days[0] ?? {}
    const pops = selected.popSlots.filter((item) => Date.parse(item.t) + 6 * HOUR > state.now).slice(0, 4)
    return [
      h("ul", { class: "cities" }, forecasts.map(cityCard)),
      h(
        "article",
        { class: "forecast", id: "forecast" },
        h(
          "div",
          { class: "forecast-head" },
          h("h3", { text: selected.zh }),
          h("span", { text: `${selected.area}　${selected.time ? `${hhmm(selected.time)} 發表` : ""}` }),
        ),
        h(
          "div",
          { class: "today" },
          glyph(slot.code, slot.text),
          h("span", { class: "wx", text: wxText(slot.code, slot.text) || "—" }),
          h("span", { class: "wx-ja", text: slot.text ? `原文：${slot.text}` : "" }),
          slot.wind ? h("span", { class: "wind", text: `風：${slot.wind}` }) : null,
          pops.length
            ? h(
                "div",
                { class: "pops", title: "6 小時降水機率" },
                pops.map((item) => {
                  const p = jst(item.t)
                  return h(
                    "div",
                    {},
                    h("b", { text: item.pop == null ? "—" : `${item.pop}%` }),
                    `${pad(p.h)}–${pad((p.h + 6) % 24)}時`,
                    h("i", {}, h("span", { style: `width:${item.pop ?? 0}%` })),
                  )
                }),
              )
            : null,
        ),
        days.length
          ? h(
              "div",
              { class: "week", role: "list", "aria-label": "一週預報" },
              days.map((d) => {
                const [y, m, dd] = d.key.split("-").map(Number)
                const wd = new Date(Date.UTC(y, m - 1, dd)).getUTCDay()
                return h(
                  "div",
                  { class: `wday${wd === 0 || wd === 6 ? " weekend" : ""}`, role: "listitem", title: wxText(d.code, d.text) },
                  h("span", { class: "d", text: dayName(d.key) }),
                  h("span", { class: "dt", text: `${m}/${dd}` }),
                  glyph(d.code, d.text, true),
                  h("span", { class: "hi", text: d.max == null ? "—" : `${d.max}°` }),
                  h("span", { class: "lo", text: d.min == null ? "—" : `${d.min}°` }),
                  h("span", { class: "pp", text: d.pop == null ? "—" : `${d.pop}%` }),
                  d.rel ? h("span", { class: "rel", title: "預報信賴度（A 高、C 低）", text: d.rel }) : null,
                )
              }),
            )
          : null,
        selected.overview
          ? h("details", { class: "overview" }, h("summary", { text: "天氣概況（氣象廳原文）" }), h("p", { text: selected.overview }))
          : null,
      ),
      h("p", { class: "note" }, `${source?.detail ?? ""}。高溫橘色、低溫藍色；降水機率為當日最高值；信賴度 A 高、C 低。`),
    ]
  }

  function trendView(station) {
    const trend = state.trend?.sid === station.id ? state.trend : null
    const box = h("div", { class: "trend", id: "trend" })
    const data = trend?.data
    if (!data || !data.rows.length) {
      box.append(
        h("div", { class: "trend-head" }, h("b", { text: "過去 24 小時" })),
        h("div", { class: "loading", text: trend?.status === "loading" || !trend ? "讀取 24 小時趨勢…" : "趨勢資料暫時取不到。" }),
      )
      return box
    }
    const rows = data.rows
    const W = 340
    const L = 30
    const R = 8
    const x = (t) => L + ((t - data.from) / (data.to - data.from)) * (W - L - R)
    const temps = rows.filter((row) => row.temp != null)
    const readout = h("span", { class: "readout" })
    const head = h("div", { class: "trend-head" }, h("b", { text: "過去 24 小時" }), readout)
    box.append(head)

    const ticks = []
    const firstHour = data.from - (data.from % HOUR) + HOUR
    for (let t = firstHour; t <= data.to; t += HOUR) {
      const hour = jst(t).h
      if (hour % 6 === 0) ticks.push({ t, hour, midnight: hour === 0 })
    }
    const cursors = []

    // 氣溫＋雨量
    const H1 = 134
    const tempTop = 8
    const tempH = 72
    const rainTop = 96
    const rainH = 22
    const axisY = 130
    const svg1 = s("svg", { viewBox: `0 0 ${W} ${H1}`, role: "img", "aria-label": `${station.name}過去 24 小時氣溫與雨量` })
    let tMin = 0
    let tMax = 1
    if (temps.length) {
      tMin = Math.floor(Math.min(...temps.map((row) => row.temp)) - 0.5)
      tMax = Math.ceil(Math.max(...temps.map((row) => row.temp)) + 0.5)
      if (tMax - tMin < 4) {
        const mid = (tMax + tMin) / 2
        tMin = Math.floor(mid - 2)
        tMax = Math.ceil(mid + 2)
      }
    }
    const y = (v) => tempTop + ((tMax - v) / (tMax - tMin)) * tempH
    for (const tick of ticks) {
      svg1.append(s("line", { class: tick.midnight ? "midnight" : "grid", x1: x(tick.t), x2: x(tick.t), y1: tempTop, y2: rainTop + rainH }))
      const p = jst(tick.t)
      svg1.append(s("text", { class: "axis", x: x(tick.t), y: axisY, "text-anchor": "middle", text: tick.midnight ? `${p.mo}/${p.d}` : `${tick.hour}時` }))
    }
    if (temps.length) {
      const gid = `tg-${station.id}`
      const grad = s("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: y(tMax), y2: y(tMin) })
      const scale = SCALES.temp
      const stops = [tMax, ...scale.steps.filter((stop) => stop < tMax && stop > tMin).reverse(), tMin]
      for (const value of stops) {
        const offset = ((tMax - value) / (tMax - tMin)) * 100
        grad.append(s("stop", { offset: `${offset}%`, "stop-color": colorFor(scale, value - 0.001) }))
      }
      svg1.append(s("defs", {}, grad))
      for (const value of [tMax, (tMax + tMin) / 2, tMin]) {
        svg1.append(s("line", { class: "grid", x1: L, x2: W - R, y1: y(value), y2: y(value) }))
        svg1.append(s("text", { class: "axis", x: L - 5, y: y(value) + 3.5, "text-anchor": "end", text: `${Number.isInteger(value) ? value : value.toFixed(1)}°` }))
      }
      let d = ""
      let area = ""
      let prev = null
      let segStart = null
      for (const row of temps) {
        const gap = prev && row.t - prev.t > 30 * 60000
        if (!prev || gap) {
          if (prev) area += `L${x(prev.t).toFixed(1)},${(tempTop + tempH).toFixed(1)}L${x(segStart.t).toFixed(1)},${(tempTop + tempH).toFixed(1)}Z`
          d += `M${x(row.t).toFixed(1)},${y(row.temp).toFixed(1)}`
          area += `M${x(row.t).toFixed(1)},${y(row.temp).toFixed(1)}`
          segStart = row
        } else {
          d += `L${x(row.t).toFixed(1)},${y(row.temp).toFixed(1)}`
          area += `L${x(row.t).toFixed(1)},${y(row.temp).toFixed(1)}`
        }
        prev = row
      }
      area += `L${x(prev.t).toFixed(1)},${(tempTop + tempH).toFixed(1)}L${x(segStart.t).toFixed(1)},${(tempTop + tempH).toFixed(1)}Z`
      svg1.append(s("path", { d: area, fill: `url(#${gid})`, opacity: 0.12 }))
      svg1.append(s("path", { d, fill: "none", stroke: `url(#${gid})`, "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }))
      const hi = temps.reduce((a, b) => (b.temp > a.temp ? b : a))
      const lo = temps.reduce((a, b) => (b.temp < a.temp ? b : a))
      for (const [row, color, dy] of [
        [hi, "#ffb38a", -6],
        [lo, "#8cc4ff", 13],
      ]) {
        const cx = x(row.t)
        svg1.append(s("circle", { cx, cy: y(row.temp), r: 2.6, fill: color }))
        svg1.append(
          s("text", {
            class: "axis",
            x: Math.min(W - R - 2, Math.max(L + 2, cx)),
            y: y(row.temp) + dy,
            "text-anchor": cx > W - 40 ? "end" : cx < L + 30 ? "start" : "middle",
            fill: color,
            style: `fill:${color}`,
            text: `${fmt(row.temp)}°`,
          }),
        )
      }
    } else {
      svg1.append(s("text", { class: "axis", x: W / 2, y: tempTop + tempH / 2, "text-anchor": "middle", text: "這站不觀測氣溫" }))
    }
    const rains = rows.filter((row) => row.rain != null)
    const rainMax = Math.max(2, ...rains.map((row) => row.rain))
    const barW = Math.max(1, x(data.from + 10 * 60000) - x(data.from) - 0.6)
    svg1.append(s("line", { class: "grid", x1: L, x2: W - R, y1: rainTop + rainH, y2: rainTop + rainH }))
    svg1.append(s("text", { class: "axis", x: L - 5, y: rainTop + 8, "text-anchor": "end", text: fmt(rainMax, rainMax < 10 ? 1 : 0) }))
    svg1.append(s("text", { class: "axis", x: L - 5, y: rainTop + rainH, "text-anchor": "end", text: "mm" }))
    for (const row of rains) {
      if (row.rain <= 0) continue
      const bh = Math.max(1.5, (row.rain / rainMax) * rainH)
      svg1.append(s("rect", { x: x(row.t) - barW, y: rainTop + rainH - bh, width: barW, height: bh, fill: colorFor(SCALES.rain, row.rain * 6) ?? "#8cc4ff", rx: 0.6 }))
    }
    if (!rains.some((row) => row.rain > 0)) {
      svg1.append(s("text", { class: "axis", x: (L + W - R) / 2, y: rainTop + rainH - 6, "text-anchor": "middle", text: "這 24 小時沒有降雨" }))
    }
    const cursor1 = s("line", { class: "cursor", y1: tempTop, y2: rainTop + rainH, visibility: "hidden" })
    const dot1 = s("circle", { r: 3.2, fill: "#f4efe6", visibility: "hidden" })
    svg1.append(cursor1, dot1)
    cursors.push(cursor1)
    box.append(svg1)

    // 風速
    const winds = rows.filter((row) => row.wind != null)
    let svg2 = null
    let dot2 = null
    let yW = null
    if (winds.length) {
      const H2 = 58
      const top = 12
      const wh = 34
      const wMax = Math.max(5, Math.ceil(Math.max(...winds.map((row) => row.wind))))
      yW = (v) => top + ((wMax - v) / wMax) * wh
      svg2 = s("svg", { viewBox: `0 0 ${W} ${H2}`, role: "img", "aria-label": `${station.name}過去 24 小時風速與風向` })
      for (const tick of ticks) svg2.append(s("line", { class: tick.midnight ? "midnight" : "grid", x1: x(tick.t), x2: x(tick.t), y1: top, y2: top + wh }))
      svg2.append(s("line", { class: "grid", x1: L, x2: W - R, y1: top + wh, y2: top + wh }))
      svg2.append(s("text", { class: "axis", x: L - 5, y: top + 4, "text-anchor": "end", text: wMax }))
      svg2.append(s("text", { class: "axis", x: L - 5, y: top + wh, "text-anchor": "end", text: "m/s" }))
      let d = ""
      let prev = null
      for (const row of winds) {
        d += `${!prev || row.t - prev.t > 30 * 60000 ? "M" : "L"}${x(row.t).toFixed(1)},${yW(row.wind).toFixed(1)}`
        prev = row
      }
      svg2.append(s("path", { d, fill: "none", stroke: "#9fb6d0", "stroke-width": 1.6, "stroke-linejoin": "round" }))
      for (const row of winds) {
        if (jst(row.t).mi !== 0 || jst(row.t).h % 2 !== 0) continue
        const bearing = downwind(row.dir)
        if (bearing < 0) continue
        svg2.append(
          s("path", {
            d: "M0,-5 L3.4,2.6 L0,1 L-3.4,2.6 Z",
            fill: colorFor(SCALES.wind, row.wind) ?? "#d8dde6",
            transform: `translate(${x(row.t).toFixed(1)} 5) rotate(${bearing})`,
          }),
        )
      }
      const cursor2 = s("line", { class: "cursor", y1: top, y2: top + wh, visibility: "hidden" })
      dot2 = s("circle", { r: 3, fill: "#f4efe6", visibility: "hidden" })
      svg2.append(cursor2, dot2)
      cursors.push(cursor2)
      box.append(svg2)
    }
    box.append(
      h(
        "div",
        { class: "legend-inline" },
        temps.length ? h("span", {}, h("i", { style: "background:linear-gradient(90deg,#4aa8ff,#8ddc9b,#f7d154)" }), "氣溫") : null,
        h("span", {}, h("i", { style: "background:#8cc4ff;height:6px;width:6px" }), "10 分鐘雨量"),
        winds.length ? h("span", {}, h("i", { style: "background:#9fb6d0" }), "風速，箭頭為風的去向") : null,
      ),
    )

    const latest = rows.at(-1)
    const describe = (row) => {
      const bits = [hhmm(row.t)]
      if (row.temp != null) bits.push(`${fmt(row.temp)}°C`)
      if (row.rain != null) bits.push(`雨 ${fmt(row.rain)} mm`)
      if (row.wind != null) bits.push(`${windFromCode(row.dir).label} ${fmt(row.wind)} m/s`)
      if (row.hum != null) bits.push(`濕度 ${Math.round(row.hum)}%`)
      return bits.join("　")
    }
    readout.textContent = describe(latest)
    const show = (row) => {
      readout.textContent = describe(row)
      const cx = x(row.t)
      for (const line of cursors) {
        line.setAttribute("x1", cx)
        line.setAttribute("x2", cx)
        line.setAttribute("visibility", "visible")
      }
      if (row.temp != null && temps.length) {
        dot1.setAttribute("cx", cx)
        dot1.setAttribute("cy", y(row.temp))
        dot1.setAttribute("visibility", "visible")
      } else dot1.setAttribute("visibility", "hidden")
      if (dot2 && row.wind != null) {
        dot2.setAttribute("cx", cx)
        dot2.setAttribute("cy", yW(row.wind))
        dot2.setAttribute("visibility", "visible")
      } else dot2?.setAttribute("visibility", "hidden")
    }
    const hide = () => {
      readout.textContent = describe(latest)
      for (const line of cursors) line.setAttribute("visibility", "hidden")
      dot1.setAttribute("visibility", "hidden")
      dot2?.setAttribute("visibility", "hidden")
    }
    const onMove = (event) => {
      const rect = event.currentTarget.getBoundingClientRect()
      const vx = ((event.clientX - rect.left) / rect.width) * W
      const t = data.from + ((vx - L) / (W - L - R)) * (data.to - data.from)
      let lo = 0
      let hi = rows.length - 1
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (rows[mid].t < t) lo = mid
        else hi = mid
      }
      show(Math.abs(rows[lo].t - t) < Math.abs(rows[hi].t - t) ? rows[lo] : rows[hi])
    }
    for (const svg of [svg1, svg2]) {
      if (!svg) continue
      svg.addEventListener("pointermove", onMove)
      svg.addEventListener("pointerdown", onMove)
      svg.addEventListener("pointerleave", hide)
    }
    return box
  }

  function closePickButton() {
    return h("button", {
      type: "button", class: "icon-btn", "aria-label": "關閉詳情", title: "關閉（Esc）", onclick: clearSelection,
    }, icon("close"))
  }

  function nearbyStations(station) {
    const near = nearest(station.lat, station.lon, 5, (item) => item.temp != null || item.rain1h != null, station.id)
    if (!near.length) return null
    return h(
      "nav", { class: "nearby", "aria-label": "附近測站" },
      h("h3", { text: "附近測站" }),
      h("div", { class: "nearby-list" }, near.map(({ station: item, km }) => {
        const temp = item.temp != null
        const value = temp ? fmt(item.temp) + "°" : fmt(item.rain1h) + " mm"
        const color = temp ? colorFor(SCALES.temp, item.temp) : colorFor(SCALES.rain, item.rain1h)
        const wind = item.wind == null ? "" : "　" + windFromCode(item.windDir).label + " " + fmt(item.wind) + " m/s"
        return h(
          "button",
          { type: "button", title: item.region + "・" + item.name + wind, onclick: () => focusStation(item) },
          h("span", { class: "near-name", text: item.name }),
          h("span", { class: "near-data" }, h("b", { class: "num", style: "color:" + color, text: value }), fmtKm(km)),
        )
      })),
    )
  }

  function stationSections() {
    const options = [["now", "即時觀測"], ["trend", "24 小時"], ["nearby", "附近測站"]]
    return seg(options, state.selected.section || "now", (section) => {
      const article = $("station-detail")
      state.selected.section = section
      article.dataset.section = section
      article.querySelectorAll(".seg button").forEach((button, i) => {
        button.setAttribute("aria-pressed", String(options[i][0] === section))
      })
      article.scrollTop = 0
      revealPick()
      if (!reduceMotion.matches) {
        const content = article.querySelector(section === "now" ? ".readings" : "." + section)
        content?.animate([{ opacity: 0.45 }, { opacity: 1 }], { duration: 150, easing: "ease-out" })
      }
    }, "測站資料")
  }

  function stationDetail(station) {
    const trend = state.trend?.sid === station.id ? state.trend.data : null
    const daily = trend?.daily
    const pinned = state.pins.includes(station.id)
    const wind = windFromCode(station.windDir)
    const snow = snowOf(station.id)
    const facts = [
      ["風", station.wind == null ? null : [windArrow(station.windDir), h("span", { class: "dir", text: ` ${wind.label}` }), fmt(station.wind), h("small", { text: "m/s" })], "wide"],
      ["最大瞬間", daily?.gust == null ? null : [fmt(daily.gust), h("small", { text: `m/s ${daily.gustAt}` })]],
      ["1 小時雨", station.rain1h == null ? null : [fmt(station.rain1h), h("small", { text: "mm" })]],
      ["24 小時雨", station.rain24h == null ? null : [fmt(station.rain24h), h("small", { text: "mm" })]],
      ["濕度", station.humidity == null ? null : [String(Math.round(station.humidity)), h("small", { text: "%" })]],
      ["海面氣壓", station.pressure == null ? null : [fmt(station.pressure), h("small", { text: "hPa" })]],
      ["積雪", snow == null ? null : [String(Math.round(snow)), h("small", { text: "cm" })]],
      ["日照", station.sun1h == null ? null : [fmt(station.sun1h), h("small", { text: "小時／1h" })]],
    ].filter(([, value]) => value != null)
    const rainOnly = station.temp == null && station.rain1h != null
    const value = rainOnly ? station.rain1h : station.temp
    const scale = rainOnly ? SCALES.rain : SCALES.temp
    return h(
      "article",
      { class: "station", id: "station-detail", "data-section": state.selected.section || "now" },
      h(
        "div",
        { class: "station-top" },
        h(
          "div",
          {},
          h("h2", { id: "pick-title", text: station.name }),
          h(
            "div",
            { class: "sub" },
            h("span", { text: station.region }),
            h("span", { text: station.en || station.kana }),
            h("span", { text: `海拔 ${Math.round(station.alt)} m` }),
          ),
        ),
        h(
          "div",
          { class: "station-actions" },
          h(
            "button",
            { type: "button", class: "pin", "aria-label": "關注" + station.name, "aria-pressed": pinned ? "true" : "false", onclick: () => togglePin(station.id) },
            icon("star"),
            pinned ? "已關注" : "關注",
          ),
          closePickButton(),
        ),
      ),
      stationSections(),
      h(
        "div", { class: "readings" },
        h(
          "div", { class: "nowline" },
          h(
            "span",
            { class: "t", style: value == null ? null : "color:" + colorFor(scale, value) },
            value == null ? "—" : fmt(value),
            value == null ? null : h("small", { text: scale.unit }),
          ),
          daily && (daily.max != null || daily.min != null)
            ? h(
                "span", { class: "hilo" },
                h("span", {}, "今日最高 ", h("span", { class: "num hi", text: daily.max == null ? "—" : fmt(daily.max) + "°" }), daily.maxAt ? "　" + daily.maxAt : ""),
                h("span", {}, "今日最低 ", h("span", { class: "num lo", text: daily.min == null ? "—" : fmt(daily.min) + "°" }), daily.minAt ? "　" + daily.minAt : ""),
              )
            : rainOnly ? h("span", { class: "hilo" }, "1 小時雨量") : null,
        ),
        facts.length ? h("dl", { class: "facts" }, facts.map(([label, value, cls]) => h("div", { class: cls || null }, h("dt", { text: label }), h("dd", {}, value)))) : null,
        h("div", { class: "reading-time" }, mdhm(state.report.amedasAt) + " JST 觀測"),
      ),
      trendView(station),
      nearbyStations(station),
    )
  }

  function rankingList() {
    const report = state.report
    let rows = []
    let value = null
    if (state.rank === "cold" || state.rank === "hot") {
      rows = report.stations.filter((station) => station.temp != null).sort((a, b) => (state.rank === "cold" ? a.temp - b.temp : b.temp - a.temp))
    } else if (state.rank === "wind") {
      rows = report.stations.filter((station) => station.wind != null).sort((a, b) => b.wind - a.wind)
      value = (station) => h("span", { class: "big" }, fmt(station.wind), h("small", { text: "m/s" }))
    } else if (state.rank === "rain") {
      rows = report.stations.filter((station) => (station.rain1h ?? 0) > 0).sort((a, b) => b.rain1h - a.rain1h || (b.rain24h ?? 0) - (a.rain24h ?? 0))
      value = (station) => h("span", { class: "big" }, fmt(station.rain1h), h("small", { text: "mm" }))
    } else if (state.rank === "snow") {
      rows = snowReady() ? report.stations.filter((station) => (snowOf(station.id) ?? 0) > 0).sort((a, b) => snowOf(b.id) - snowOf(a.id)) : []
      value = (station) => h("span", { class: "big" }, String(Math.round(snowOf(station.id))), h("small", { text: "cm" }))
    }
    rows = rows.slice(0, 10)
    const amedas = sourceOf("amedas")
    const emptyText = !report.stations.length
      ? `測站資料暫時取不到${amedas?.detail ? `（${amedas.detail}）` : ""}，下一輪更新會自動再試。`
      : state.rank === "rain" ? "現在全國沒有測到降雨。" : state.rank === "snow" ? (snowReady() ? "現在沒有測站觀測到積雪。" : "積雪資料讀取中（每小時整點更新）。") : "沒有資料。"
    return h(
      "div",
      { class: "section" },
      h(
        "div",
        { class: "pane-bar" },
        h("h3", { class: "lead", style: "font-weight:500", text: "全國排行" }),
        seg(RANKS, state.rank, (id) => {
          state.rank = id
          savePrefs()
          if (id === "snow") ensureSnow()
          paintDesk()
        }, "排行項目"),
      ),
      rows.length
        ? h(
            "ul",
            { class: "rows" },
            rows.map((station, i) => h("li", {}, stationRow(station, { rank: i + 1, value: value ? value(station) : null }))),
          )
        : empty(emptyText),
    )
  }

  function stationResults(query, matches) {
    if (!query) return rankingList()
    return h(
      "div",
      { class: "section", style: "margin-top:8px" },
      matches.length
        ? h("ul", { class: "rows" }, matches.map((station) => h("li", {}, stationRow(station))))
        : empty(`找不到「${query}」。可以試試日文漢字、假名或英文站名。`),
    )
  }

  function stationPane() {
    const report = state.report
    const query = state.query.trim()
    const matches = query ? searchStations(query, 15) : []
    const input = h("input", {
      id: "station-query",
      type: "search",
      placeholder: "搜尋測站或地區，例如 稚內、廣島、Tokyo",
      "aria-label": "搜尋測站或地區",
      autocomplete: "off",
      enterkeyhint: "search",
      value: state.query,
    })
    const results = h("div", { id: "station-results" }, stationResults(query, matches))
    input.addEventListener("input", () => {
      state.query = input.value
      const next = state.query.trim()
      results.replaceChildren(stationResults(next, next ? searchStations(next, 15) : []))
    })
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        const [first] = searchStations(state.query, 1)
        if (first) focusStation(first)
      }
      if (event.key === "Escape") {
        state.query = ""
        input.value = ""
        results.replaceChildren(stationResults("", []))
      }
    })
    return [
      h("div", { class: "section" }, h("div", { class: "search" }, icon("search"), input)),
      results,
      !report.stations.length
        ? null
        : h("p", { class: "note" }, `${sourceOf("amedas")?.detail ?? ""}。現在有雨 ${report.counts.raining} 站、0°C 以下 ${report.counts.freezing} 站。`),
    ]
  }

  function footnotes() {
    return [
      h(
        "p",
        { class: "note" },
        "資料直接讀自日本氣象廳公開網：アメダス每 10 分鐘、地震與警報隨公報更新。這不是緊急地震速報；避難與防災請以氣象廳和當地政府為準。",
      ),
      h(
        "p",
        { class: "links" },
        h("a", { href: "https://www.jma.go.jp/bosai/warning/", target: "_blank", rel: "noreferrer", text: "氣象廳警報・注意報" }),
        h("a", { href: "https://www.jma.go.jp/bosai/map.html#contents=earthquake_map", target: "_blank", rel: "noreferrer", text: "地震情報" }),
        h("a", { href: "https://www.jma.go.jp/bosai/map.html#contents=amedas", target: "_blank", rel: "noreferrer", text: "アメダス" }),
        h("a", { href: "https://www.jma.go.jp/bosai/map.html#contents=tsunami", target: "_blank", rel: "noreferrer", text: "津波" }),
      ),
    ]
  }

  function paintDesk() {
    $("desk").hidden = !state.deskOpen
    $("desk-toggle").setAttribute("aria-expanded", String(state.deskOpen))
    if (!state.deskOpen) return
    const pane = $("pane")
    const active = document.activeElement
    const keepFocus = active?.id === "station-query"
    const caret = keepFocus ? active.selectionStart : 0
    const scroll = pane.scrollTop
    clear(pane)
    if (!state.report && !state.refreshError) pane.append(empty("正在讀取氣象廳公開資料…"))
    else if (!state.report) pane.append(empty(state.refreshError || "資料暫時取不到。", "請稍後按右上角「更新」再試一次。"))
    else if (state.tab === "pins") append(pane, pinsPane())
    else if (state.tab === "quake") append(pane, quakePane())
    else if (state.tab === "warning") append(pane, warningPane())
    else if (state.tab === "weather") append(pane, weatherPane())
    else append(pane, stationPane())
    append(pane, footnotes())
    if (keepFocus) {
      const input = $("station-query")
      if (input) {
        input.focus()
        input.setSelectionRange(caret, caret)
      }
    }
    pane.scrollTop = scroll
  }

  /* ═══ Map UI ═════════════════════════════════════════════════ */

  function paintLayers() {
    const box = $("layers")
    if (!box.childElementCount) {
      LAYERS.forEach(([id, label], i) => {
        box.append(h("button", {
          type: "button", class: "layer", role: "radio",
          title: `${label}（${i + 1}）`, onclick: () => setLayer(id),
        }, icon(id), h("span", { text: label })))
      })
    }
    LAYERS.forEach(([id], i) => {
      const on = state.layer === id
      const button = box.children[i]
      button.setAttribute("aria-checked", String(on))
      button.tabIndex = on ? 0 : -1
      if (on) box.style.setProperty("--active-layer", i)
    })
  }

  $("layers").addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    const index = LAYERS.findIndex(([id]) => id === state.layer)
    const next = LAYERS[(index + (event.key === "ArrowRight" ? 1 : LAYERS.length - 1)) % LAYERS.length][0]
    setLayer(next)
    $("layers").querySelector('[aria-checked="true"]')?.focus()
    event.preventDefault()
  })

  function bins(scale) {
    const width = narrowQuery.matches ? 18 : 22
    return [
      h("div", { class: "bins" }, scale.colors.map((color) => h("i", { style: `background:${color};width:${width}px` }))),
      h(
        "div",
        { class: "ticks", style: `width:${scale.colors.length * width}px` },
        scale.steps.map((stop, i) => h("span", { style: `left:${(i + 1) * width}px`, text: stop })),
      ),
    ]
  }

  function paintLegend() {
    const box = $("legend")
    clear(box)
    const report = state.report
    const legend = h("div", { class: "legend glass" })
    const stat = (...bits) => h("span", { class: "stat" }, bits)
    if (state.layer === "quake") {
      const week = (report?.quakes ?? []).filter((quake) => state.now - Date.parse(quake.time) < 7 * 24 * HOUR).length
      legend.append(
        h("div", { class: "legend-top" }, h("span", { text: "最大震度" }), report ? stat(`近 7 天 ${week} 次`) : null),
        h("div", { class: "legend-quake" }, ["1", "2", "3", "4", "5-", "5+", "6-", "6+", "7"].map((maxi) => qBadge(maxi, true))),
        h("p", { class: "legend-note", text: "圓越大規模越大，顏色越淡發生越久" }),
      )
    } else {
      const key = state.layer === "rain" && state.rainMode === "24h" ? "rain24" : state.layer
      const scale = SCALES[key]
      let info = null
      if (report && state.layer === "temp" && report.counts.freezing) info = stat(`0°C 以下 ${report.counts.freezing} 站`)
      if (report && state.layer === "rain") info = stat(`有雨 ${report.counts.raining} 站`)
      if (report && state.layer === "wind") info = stat(`10 m/s 以上 ${report.counts.windy} 站`)
      if (state.layer === "snow") {
        const count = snowReady() ? report.stations.filter((station) => (snowOf(station.id) ?? 0) > 0).length : null
        info = stat(count == null ? "讀取中" : `有積雪 ${count} 站`)
      }
      legend.append(
        h(
          "div",
          { class: "legend-top" },
          h("span", { text: `${scale.title}　${scale.unit}` }),
          info,
          state.layer === "rain"
            ? seg(
                [
                  ["1h", "1 小時"],
                  ["24h", "24 小時"],
                ],
                state.rainMode,
                (id) => {
                  state.rainMode = id
                  savePrefs()
                  paintLegend()
                  applyLayer()
                },
                "雨量時段",
              )
            : null,
        ),
        ...bins(scale),
      )
      if (state.layer === "wind") legend.append(h("p", { class: "legend-note", text: "箭頭指向風吹去的方向，只畫 2 m/s 以上" }))
      if (state.layer === "snow") legend.append(h("p", { class: "legend-note", text: "積雪深每小時整點觀測" }))
    }
    box.append(legend)
  }

  // Keep the pointer on the projected coordinate, even when the card is shifted
  // horizontally to fit a corner. Moving the map never moves the controls.
  const PICK_GAP = 28
  let pickAbove = true
  let pickLayout = null
  let pickMotion = null

  function showPick(travelling) {
    pickMotion?.cancel()
    if (reduceMotion.matches) return
    // Scale from the tip independently from the geographic translation.
    pickMotion = $("pick").animate(
      [{ opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1 }],
      { delay: travelling ? 260 : 0, duration: 180, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
    )
  }

  function pickBounds() {
    const width = $("map").clientWidth
    const height = $("map").clientHeight
    const edge = $("legend").offsetLeft
    const top = $("notices").getBoundingClientRect().bottom + 8
    const bottom = Math.min($("layers").getBoundingClientRect().top, $("legend").getBoundingClientRect().top) - 8
    const limit = Math.min(height * 0.62, bottom - top - PICK_GAP - 16)
    const cardHeight = Math.min($("pick").firstElementChild.scrollHeight + 2, Math.floor(limit))
    pickLayout = { width, height, edge, top, bottom, cardHeight, w: $("pick").offsetWidth }
    return pickLayout
  }

  function paintPick() {
    const box = $("pick")
    const station = selectedStation()
    const quake = selectedQuake()
    if (!station && !quake) {
      pickLayout = null
      box.hidden = true
      clear(box)
      return
    }
    const point = station || quake
    const scroll = box.dataset.id === point.id ? box.firstElementChild?.scrollTop ?? 0 : 0
    const focus = document.activeElement
    const keepFocus = box.contains(focus) && focus !== box
    box.dataset.id = point.id
    box.className = station ? "station-pick" : "quake-pick"
    box.replaceChildren(station ? stationDetail(station) : quakeDetail(quake))
    box.hidden = false
    positionPick()
    box.firstElementChild.scrollTop = scroll
    if (keepFocus) {
      const target = focus.classList.contains("pin") ? box.querySelector(".pin") : box
      target?.focus({ preventScroll: true })
    }
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

  function positionPick(event) {
    const box = $("pick")
    if (box.hidden) return
    const point = selectedPoint()
    if (!point) return
    // Layout changes are measured on render/resize, outside the pan loop.
    const { width, height, top, bottom, edge, cardHeight, w } = event?.type === "move" && pickLayout ? pickLayout : pickBounds()
    const p = mapReady ? map.project([point.lon, point.lat]) : null
    const x = p ? p.x : width / 2
    const left = clamp(x - w / 2, edge, width - edge - w)
    let h = cardHeight
    if (p) {
      const above = p.y - top - PICK_GAP
      const below = bottom - p.y - PICK_GAP
      if (pickAbove && above < h && below > above) pickAbove = false
      else if (!pickAbove && below < h && above > below) pickAbove = true
      // During dragging and late data loads, scroll inside the card instead
      // of obscuring the header or the layer controls.
      h = Math.min(h, Math.floor(pickAbove ? above : below))
    }
    h = Math.max(108, h)
    const y = !p ? (height - h) / 2 : pickAbove ? p.y - PICK_GAP - h : p.y + PICK_GAP
    box.firstElementChild.style.maxHeight = h - 2 + "px"
    box.classList.toggle("below", !pickAbove)
    box.classList.toggle("anchored", Boolean(p))
    box.style.visibility = p && (x < 0 || x > width || p.y < 0 || p.y > height) ? "hidden" : ""
    box.style.setProperty("--tip", clamp(x - left, 20, w - 20) + "px")
    box.style.transform = "translate3d(" + Math.round(left) + "px," + Math.round(y) + "px,0)"
  }

  // Searching and shared URLs place the marker below the card. A direct tap
  // keeps the current zoom and only pans by the missing space at an edge.
  function centerSelection() {
    const point = selectedPoint()
    if (!mapReady || !point) return
    const { height, top, bottom, cardHeight } = pickBounds()
    pickAbove = true
    const y = Math.min(bottom - 16, (top + bottom + cardHeight + PICK_GAP) / 2)
    flyTo(point.lon, point.lat, selectedStation() ? 7.4 : 6.2, [0, y - height / 2])
    positionPick()
  }

  function revealPick() {
    const point = selectedPoint()
    if (!mapReady || !point) return
    const { width, edge, top, bottom, cardHeight } = pickBounds()
    const p = map.project([point.lon, point.lat])
    const space = cardHeight + PICK_GAP
    pickAbove = p.y >= top + space || (p.y > bottom - space && p.y >= (top + bottom) / 2)
    const x = clamp(p.x, edge + 20, width - edge - 20)
    const y = pickAbove ? clamp(p.y, top + space, bottom - 16) : clamp(p.y, top + 16, bottom - space)
    if (x !== p.x || y !== p.y) {
      map.panBy([p.x - x, p.y - y], { duration: reduceMotion.matches ? 0 : 220 })
    }
    positionPick()
  }

  /* 地圖搜尋 */
  function suggestions() {
    return state.mapQuery.trim() ? searchStations(state.mapQuery, 8) : []
  }

  function paintSuggest() {
    const list = $("suggest")
    const input = $("map-query")
    clear(list)
    const query = state.mapQuery.trim()
    if (!query || !state.report) {
      list.hidden = true
      input.setAttribute("aria-expanded", "false")
      return
    }
    list.hidden = false
    input.setAttribute("aria-expanded", "true")
    const matches = suggestions()
    if (!matches.length) {
      list.append(h("li", { class: "none", text: state.report.stations.length ? "找不到這個測站或地區" : "測站資料暫時取不到" }))
      return
    }
    matches.forEach((station, i) => {
      list.append(
        h(
          "li",
          { role: "option", "aria-selected": i === state.suggestIndex ? "true" : "false" },
          h(
            "button",
            {
              type: "button",
              tabindex: "-1",
              class: i === state.suggestIndex ? "active" : null,
              onmousedown: (event) => event.preventDefault(),
              onclick: () => focusStation(station),
            },
            h("span", {}, station.name, h("span", { class: "region", text: station.region })),
            h("span", { class: "num", text: station.temp == null ? "" : `${fmt(station.temp)}°` }),
          ),
        ),
      )
    })
  }

  function openFinder() {
    $("finder").classList.add("open")
    const input = $("map-query")
    input.focus()
    input.select()
  }

  function closeFinder() {
    $("finder").classList.remove("open")
    state.mapQuery = ""
    $("map-query").value = ""
    state.suggestIndex = -1
    paintSuggest()
  }

  /* ═══ Map rendering ══════════════════════════════════════════ */

  function collection(features) {
    return { type: "FeatureCollection", features }
  }

  function stationFeatures() {
    const report = state.report
    if (!report) return collection([])
    return collection(
      report.stations.map((station) => {
        const snow = snowOf(station.id)
        return {
          type: "Feature",
          geometry: { type: "Point", coordinates: [station.lon, station.lat] },
          properties: {
            kind: "station",
            id: station.id,
            name: station.name,
            region: station.region,
            major: station.major ? 1 : 0,
            t: station.temp == null ? 0 : 1,
            temp: station.temp ?? 0,
            tl: station.temp == null ? "" : fmt(station.temp).replace("−", "-"),
            r: station.rain1h == null ? 0 : 1,
            rain: station.rain1h ?? 0,
            rl: station.rain1h ? fmt(station.rain1h) : "",
            r24: station.rain24h == null ? 0 : 1,
            rain24: station.rain24h ?? 0,
            r24l: station.rain24h ? fmt(station.rain24h, station.rain24h < 10 ? 1 : 0) : "",
            w: station.wind == null ? 0 : 1,
            wind: station.wind ?? 0,
            wl: station.wind == null ? "" : fmt(station.wind),
            bearing: downwind(station.windDir),
            s: snow == null ? 0 : 1,
            snow: snow ?? 0,
            sl: snow ? String(Math.round(snow)) : "",
          },
        }
      }),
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
          ml: quake.mag == null ? "" : `M${quake.mag.toFixed(1)}`,
          maxi: quake.maxi,
          rank: intensityRank(quake.maxi),
          age: Math.max(0, (state.now - Date.parse(quake.time)) / HOUR),
          time: quake.time,
        },
      })),
    )
  }

  function windArrowImage() {
    const size = 48
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    ctx.translate(size / 2, size / 2)
    ctx.fillStyle = "#ffffff"
    ctx.beginPath()
    ctx.moveTo(0, -18)
    ctx.lineTo(10, -4)
    ctx.lineTo(3, -6)
    ctx.lineTo(3, 16)
    ctx.lineTo(-3, 16)
    ctx.lineTo(-3, -6)
    ctx.lineTo(-10, -4)
    ctx.closePath()
    ctx.fill()
    return ctx.getImageData(0, 0, size, size)
  }

  const RADIUS = ["interpolate", ["linear"], ["zoom"], 4, 2.6, 6, 3.8, 8, 5.6, 10, 8]

  let appliedLayer = null
  function applyLayer() {
    if (!map || !mapReady) return
    const layer = state.layer
    const key = layer === "rain" ? layer + state.rainMode : layer
    if (appliedLayer === key) return
    appliedLayer = key
    const show = (id, on) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none")
    const circles = "stations-circle"
    const labels = "stations-label"
    show(circles, layer === "temp" || layer === "rain" || layer === "snow")
    show("wind-arrow", layer === "wind")
    show(labels, layer !== "quake")
    for (const id of ["quakes-glow", "quakes-core", "quakes-label"]) show(id, layer === "quake")
    map.setLayoutProperty(labels, "text-offset", layer === "wind" ? [0, 1.35] : [0, 0.75])
    if (layer === "temp") {
      map.setFilter(circles, ["==", ["get", "t"], 1])
      map.setPaintProperty(circles, "circle-color", stepExpr(SCALES.temp, "temp"))
      map.setPaintProperty(circles, "circle-radius", RADIUS)
      map.setPaintProperty(circles, "circle-opacity", 0.95)
      map.setLayoutProperty(circles, "circle-sort-key", ["get", "major"])
      map.setFilter(labels, ["==", ["get", "t"], 1])
      map.setLayoutProperty(labels, "text-field", ["get", "tl"])
      map.setLayoutProperty(labels, "symbol-sort-key", ["-", 1, ["get", "major"]])
    } else if (layer === "rain" || layer === "snow") {
      const isSnow = layer === "snow"
      const prop = isSnow ? "snow" : state.rainMode === "24h" ? "rain24" : "rain"
      const has = isSnow ? "s" : state.rainMode === "24h" ? "r24" : "r"
      const label = isSnow ? "sl" : state.rainMode === "24h" ? "r24l" : "rl"
      const scale = isSnow ? SCALES.snow : state.rainMode === "24h" ? SCALES.rain24 : SCALES.rain
      const wet = [">", ["get", prop], 0]
      map.setFilter(circles, ["==", ["get", has], 1])
      map.setPaintProperty(circles, "circle-color", ["case", wet, stepExpr(scale, prop), "#5a534b"])
      map.setPaintProperty(circles, "circle-radius", ["interpolate", ["linear"], ["zoom"], 4, ["case", wet, 3.2, 1.5], 7, ["case", wet, 5.6, 2.4], 10, ["case", wet, 9, 4]])
      map.setPaintProperty(circles, "circle-opacity", ["case", wet, 0.96, 0.55])
      map.setLayoutProperty(circles, "circle-sort-key", ["get", prop])
      map.setFilter(labels, wet)
      map.setLayoutProperty(labels, "text-field", ["get", label])
      map.setLayoutProperty(labels, "symbol-sort-key", ["-", 0, ["get", prop]])
    } else if (layer === "wind") {
      map.setPaintProperty("wind-arrow", "icon-color", stepExpr(SCALES.wind, "wind"))
      map.setFilter(labels, ["all", ["==", ["get", "w"], 1], [">=", ["get", "wind"], 2]])
      map.setLayoutProperty(labels, "text-field", ["get", "wl"])
      map.setLayoutProperty(labels, "symbol-sort-key", ["-", 0, ["get", "wind"]])
    }
  }

  let syncedReport = null
  let syncedSnow = ""

  function syncMap() {
    if (!map || !mapReady) return
    const snowKey = `${snowCache.stamp}:${snowCache.values?.size ?? 0}`
    if (state.report?.stations !== syncedReport?.stations || snowKey !== syncedSnow) {
      map.getSource("stations")?.setData(stationFeatures())
      syncedSnow = snowKey
    }
    if (state.report?.quakes !== syncedReport?.quakes) map.getSource("quakes")?.setData(quakeFeatures())
    syncedReport = state.report
    applyLayer()
    syncSelection()
    syncPulse()
  }

  function syncSelection() {
    if (!map || !mapReady) return
    const station = selectedStation()
    const quake = selectedQuake()
    const point = station ? [station.lon, station.lat] : quake ? [quake.lon, quake.lat] : null
    map
      .getSource("selected")
      ?.setData(point ? collection([{ type: "Feature", geometry: { type: "Point", coordinates: point }, properties: {} }]) : collection([]))
  }

  function syncPulse() {
    const latest = state.report?.quakes[0]
    const fresh = latest && state.now - Date.parse(latest.time) < 6 * HOUR
    if (!map || !mapReady || !fresh) {
      pulse?.remove()
      pulse = null
      return
    }
    if (pulse && pulse._quakeId === latest.id) return
    pulse?.remove()
    const element = h("div", { class: reduceMotion.matches ? "quake-dot" : "quake-pulse", title: `最新地震：${latest.name}` })
    pulse = new maplibregl.Marker({ element, anchor: "center" }).setLngLat([latest.lon, latest.lat]).addTo(map)
    pulse._quakeId = latest.id
  }

  function tipNode(props, layer) {
    const root = h("div", {})
    if (props.kind === "quake") {
      root.append(
        h("p", { class: "tip-title" }, props.name, h("span", { text: hhmm(props.time) })),
        h("p", { class: "tip-meta", text: `${props.ml || "規模不明"}　最大震度 ${intensityLabel(props.maxi)}` }),
      )
      return root
    }
    const station = state.report?.byId.get(String(props.id))
    if (!station) return root
    const bits = []
    if (station.temp != null) bits.push(`${fmt(station.temp)}°C`)
    if (station.wind != null) bits.push(`${windFromCode(station.windDir).label} ${fmt(station.wind)} m/s`)
    if (layer === "rain") bits.unshift(state.rainMode === "24h" ? `24h ${fmt(station.rain24h)} mm` : `1h ${fmt(station.rain1h)} mm`)
    else if (station.rain1h) bits.push(`雨 ${fmt(station.rain1h)} mm`)
    const snow = snowOf(station.id)
    if (layer === "snow" && snow != null) bits.unshift(`積雪 ${Math.round(snow)} cm`)
    root.append(h("p", { class: "tip-title" }, station.name, h("span", { text: station.region })), h("p", { class: "tip-meta", text: bits.join("　") || "這站只觀測雨量" }))
    return root
  }

  function initMap() {
    if (!window.maplibregl) {
      const fallback = $("map-fallback")
      fallback.hidden = false
      fallback.textContent = "地圖程式沒有載入，觀測欄仍可用。"
      return
    }
    maplibregl.setMaxParallelImageRequests?.(16)
    map = new maplibregl.Map({
      container: "map",
      style: MAP_STYLE,
      bounds: JAPAN,
      fitBoundsOptions: { padding: mapPadding() },
      attributionControl: { compact: true },
      minZoom: 3.2,
      maxZoom: 12,
      dragRotate: false,
      pitchWithRotate: false,
      locale: {
        "NavigationControl.ZoomIn": "放大",
        "NavigationControl.ZoomOut": "縮小",
      },
    })
    map.touchZoomRotate.disableRotation()
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right")
    map.on("move", positionPick)
    narrowQuery.addEventListener("change", paintLegend)
    map.on("load", () => {
      const base = map.getStyle().layers.find((layer) => layer.type === "symbol" && Array.isArray(layer.layout?.["text-font"]) && layer.layout["text-font"].every((item) => typeof item === "string"))
      if (base) labelFont = base.layout["text-font"]
      map.addImage("wind-arrow", windArrowImage(), { pixelRatio: 2, sdf: true })
      const empty = collection([])
      map.addSource("stations", { type: "geojson", data: empty })
      map.addSource("quakes", { type: "geojson", data: empty })
      map.addSource("selected", { type: "geojson", data: empty })
      const intensity = [
        "match", ["get", "maxi"],
        "1", INTENSITY["1"][0], "2", INTENSITY["2"][0], "3", INTENSITY["3"][0], "4", INTENSITY["4"][0],
        "5-", INTENSITY["5-"][0], "5+", INTENSITY["5+"][0], "6-", INTENSITY["6-"][0], "6+", INTENSITY["6+"][0], "7", INTENSITY["7"][0],
        "#8a8178",
      ]
      const fade = ["interpolate", ["linear"], ["get", "age"], 0, 1, 24, 0.75, 168, 0.35]
      map.addLayer({
        id: "stations-circle",
        type: "circle",
        source: "stations",
        layout: { "circle-sort-key": ["get", "major"] },
        paint: {
          "circle-color": stepExpr(SCALES.temp, "temp"),
          "circle-radius": RADIUS,
          "circle-opacity": 0.95,
          "circle-stroke-width": 0.8,
          "circle-stroke-color": "rgba(12,10,8,0.7)",
        },
      })
      map.addLayer({
        id: "wind-arrow",
        type: "symbol",
        source: "stations",
        filter: ["all", ["==", ["get", "w"], 1], [">=", ["get", "wind"], 2], [">=", ["get", "bearing"], 0]],
        layout: {
          "icon-image": "wind-arrow",
          "icon-rotate": ["get", "bearing"],
          "icon-rotation-alignment": "map",
          "icon-allow-overlap": false,
          "icon-padding": 0,
          "icon-size": ["interpolate", ["linear"], ["get", "wind"], 2, 0.55, 10, 0.9, 20, 1.2],
          "symbol-sort-key": ["-", 0, ["get", "wind"]],
          visibility: "none",
        },
        paint: { "icon-color": stepExpr(SCALES.wind, "wind"), "icon-halo-color": "rgba(12,10,8,0.8)", "icon-halo-width": 1 },
      })
      map.addLayer({
        id: "stations-label",
        type: "symbol",
        source: "stations",
        minzoom: 6.3,
        layout: {
          "text-field": ["get", "tl"],
          "text-font": labelFont,
          "text-size": ["interpolate", ["linear"], ["zoom"], 6.3, 10.5, 9, 13],
          "text-offset": [0, 0.75],
          "text-anchor": "top",
          "text-padding": 1,
          "text-allow-overlap": false,
          "symbol-sort-key": ["-", 1, ["get", "major"]],
        },
        paint: { "text-color": "#f4efe6", "text-halo-color": "rgba(12,10,8,0.92)", "text-halo-width": 1.5 },
      })
      map.addLayer({
        id: "quakes-glow",
        type: "circle",
        source: "quakes",
        layout: { "circle-sort-key": ["get", "rank"], visibility: "none" },
        paint: {
          "circle-color": intensity,
          "circle-radius": ["interpolate", ["linear"], ["get", "mag"], 0, 7, 3, 12, 5, 22, 7.5, 40],
          "circle-opacity": ["*", 0.26, fade],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": intensity,
          "circle-stroke-opacity": ["*", 0.9, fade],
        },
      })
      map.addLayer({
        id: "quakes-core",
        type: "circle",
        source: "quakes",
        layout: { "circle-sort-key": ["get", "rank"], visibility: "none" },
        paint: { "circle-color": intensity, "circle-radius": 4, "circle-opacity": fade, "circle-stroke-width": 1, "circle-stroke-color": "#16130f" },
      })
      map.addLayer({
        id: "quakes-label",
        type: "symbol",
        source: "quakes",
        minzoom: 5.2,
        layout: {
          "text-field": ["get", "ml"],
          "text-font": labelFont,
          "text-size": 11,
          "text-anchor": "left",
          "text-offset": [0.9, 0],
          "symbol-sort-key": ["-", 0, ["get", "mag"]],
          visibility: "none",
        },
        paint: { "text-color": "#f4efe6", "text-halo-color": "rgba(12,10,8,0.92)", "text-halo-width": 1.4 },
      })
      map.addLayer({
        id: "selected-ring",
        type: "circle",
        source: "selected",
        paint: {
          "circle-radius": 14,
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-width": 2.4,
          "circle-stroke-color": "#e0b15a",
        },
      })
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "sokkou-popup", maxWidth: "280px" })
      let hovered = ""
      const hideTip = () => {
        map.getCanvas().style.cursor = ""
        if (hovered) popup.remove()
        hovered = ""
      }
      map.on("mousemove", (event) => {
        if (!hoverCapable.matches || map.isMoving()) return
        const layers = state.layer === "quake"
          ? ["quakes-core", "quakes-glow", "quakes-label"]
          : [state.layer === "wind" ? "wind-arrow" : "stations-circle", "stations-label"]
        const [feature] = map.queryRenderedFeatures(event.point, { layers })
        if (!feature) return hideTip()
        map.getCanvas().style.cursor = "pointer"
        if (state.selected || state.deskOpen) return
        const key = state.layer + ":" + state.rainMode + ":" + feature.properties.id
        if (hovered === key) return
        hovered = key
        popup.setLngLat(feature.geometry.coordinates).setDOMContent(tipNode(feature.properties, state.layer)).addTo(map)
      })
      map.on("mouseout", hideTip)
      map.on("movestart", hideTip)
      map.on("click", (event) => {
        if (state.deskOpen) closeDesk()
        const pad = hoverCapable.matches ? 4 : 12
        const box = [
          [event.point.x - pad, event.point.y - pad],
          [event.point.x + pad, event.point.y + pad],
        ]
        const layers = state.layer === "quake" ? ["quakes-core", "quakes-glow"] : ["wind-arrow", "stations-circle"]
        const features = map.queryRenderedFeatures(box, { layers: layers.filter((id) => map.getLayoutProperty(id, "visibility") !== "none") })
        if (!features.length) {
          const label = state.layer === "quake" ? "quakes-label" : "stations-label"
          features.push(...map.queryRenderedFeatures(event.point, { layers: [label] }))
        }
        let best = null
        let bestD = Infinity
        for (const feature of features) {
          const [lon, lat] = feature.geometry.coordinates
          const p = map.project([lon, lat])
          const d = (p.x - event.point.x) ** 2 + (p.y - event.point.y) ** 2
          if (d < bestD) {
            best = feature
            bestD = d
          }
        }
        hideTip()
        const id = best?.properties?.id
        if (best?.properties?.kind === "station" && id) {
          const station = state.report?.byId.get(String(id))
          if (station) focusStation(station, { fly: false })
        } else if (best?.properties?.kind === "quake" && id) {
          const quake = state.report?.quakes.find((item) => item.id === String(id))
          if (quake) focusQuake(quake, { fly: false })
        } else if (state.selected) clearSelection()
      })
      mapReady = true
      $("map-fallback").hidden = true
      syncMap()
      map.resize()
      centerSelection()
    })
    map.on("error", (event) => {
      if (!mapReady && /style|Failed to fetch/i.test(String(event?.error?.message ?? ""))) {
        const fallback = $("map-fallback")
        fallback.hidden = false
      }
    })
    window.setTimeout(() => {
      if (!mapReady) $("map-fallback").hidden = false
    }, 12000)
    new ResizeObserver(() => {
      map.resize()
      if (mapReady && selectedPoint()) centerSelection()
    }).observe($("map"))
    const layout = new ResizeObserver(positionPick)
    for (const id of ["pick", "notices", "legend"]) layout.observe($(id))
  }

  function showMe(lat, lon) {
    if (!map || !window.maplibregl) return
    meMarker?.remove()
    meMarker = new maplibregl.Marker({ element: h("div", { class: "me-dot", title: "你的位置" }) }).setLngLat([lon, lat]).addTo(map)
  }

  function locate() {
    const button = $("locate")
    if (!navigator.geolocation) {
      toast("這個瀏覽器不支援定位")
      return
    }
    if (!state.report?.stations.length) {
      toast("測站資料還在讀取，稍後再試")
      return
    }
    button.setAttribute("aria-busy", "true")
    navigator.geolocation.getCurrentPosition(
      (position) => {
        button.removeAttribute("aria-busy")
        const { latitude: lat, longitude: lon } = position.coords
        const [near] = nearest(lat, lon, 1, (station) => station.temp != null)
        if (!near) {
          toast("沒有可用的測站")
          return
        }
        if (near.km > 60) {
          toast(`你不在日本的測站附近，最近的是${near.station.name}，約 ${fmtKm(near.km)}`, 5200)
          return
        }
        showMe(lat, lon)
        focusStation(near.station)
        toast(`離你最近的測站：${near.station.name}，約 ${fmtKm(near.km)}`)
      },
      (error) => {
        button.removeAttribute("aria-busy")
        toast(error.code === 1 ? "沒有定位權限，可在瀏覽器設定中允許" : "暫時無法取得位置")
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  /* ═══ Paint ══════════════════════════════════════════════════ */

  function paint() {
    paintHeader()
    paintSync()
    paintExtremes()
    paintTabs()
    paintDesk()
    paintLayers()
    paintLegend()
    paintPick()
    paintSuggest()
    syncMap()
  }

  /* ═══ Events ═════════════════════════════════════════════════ */

  $("refresh").addEventListener("click", () => void refresh({ force: true }))
  $("fit").addEventListener("click", fitJapan)
  $("place").addEventListener("click", () => selectedPoint() ? centerSelection() : fitJapan())
  $("desk-toggle").addEventListener("click", () => state.deskOpen ? closeDesk() : setTab(state.tab))
  $("skip").addEventListener("click", () => setTab(state.tab))
  $("warnings").addEventListener("click", () => setTab("warning"))
  $("desk-close").addEventListener("click", closeDesk)
  $("locate").addEventListener("click", locate)
  $("finder-toggle").addEventListener("click", openFinder)
  $("finder-close").addEventListener("click", () => {
    closeFinder()
    $("finder-toggle").focus({ preventScroll: true })
  })
  $("health").addEventListener("click", (event) => {
    event.stopPropagation()
    closeFinder()
    closeDesk()
    state.healthOpen = !state.healthOpen
    paintHealth()
  })
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest("#finder") && ($("finder").classList.contains("open") || state.mapQuery)) closeFinder()
    if (state.healthOpen && !event.target.closest("#health-panel, #health")) {
      state.healthOpen = false
      paintHealth()
    }
  })

  const mapQuery = $("map-query")
  mapQuery.addEventListener("focus", () => {
    closeDesk()
    state.healthOpen = false
    paintHealth()
    $("finder").classList.add("open")
  })
  mapQuery.addEventListener("input", () => {
    state.mapQuery = mapQuery.value
    state.suggestIndex = mapQuery.value.trim() ? 0 : -1
    paintSuggest()
  })
  mapQuery.addEventListener("keydown", (event) => {
    if (event.isComposing) return
    const matches = suggestions()
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) return
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      state.suggestIndex = (state.suggestIndex + step + matches.length) % matches.length
      paintSuggest()
    } else if (event.key === "Enter") {
      const pick = matches[Math.max(0, state.suggestIndex)]
      if (pick) {
        event.preventDefault()
        focusStation(pick)
        mapQuery.blur()
      }
    } else if (event.key === "Escape") {
      event.stopPropagation()
      state.mapQuery = ""
      mapQuery.value = ""
      mapQuery.blur()
      closeFinder()
    }
  })
  $("finder").addEventListener("focusout", (event) => {
    if (event.relatedTarget && !$("finder").contains(event.relatedTarget)) closeFinder()
  })

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    const target = event.target
    const typing = target instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
    if (event.key === "Escape") {
      if (state.healthOpen) {
        state.healthOpen = false
        paintHealth()
      } else if (state.deskOpen && !typing) closeDesk()
      else if (!typing) clearSelection()
      return
    }
    if (typing) return
    if (event.key === "/") {
      event.preventDefault()
      openFinder()
    } else if (/^[1-5]$/.test(event.key)) {
      setLayer(LAYERS[Number(event.key) - 1][0])
    } else if (event.key === "r" || event.key === "R") {
      void refresh({ force: true })
    }
  })

  /* ═══ Boot ═══════════════════════════════════════════════════ */

  readHash()
  tickClock()
  window.setInterval(tickClock, 1000)
  window.setInterval(() => {
    state.now = Date.now()
    refreshAgo()
  }, 15000)
  paint()
  try {
    initMap()
  } catch {
    $("map-fallback").hidden = false
  }

  fetch("stations.json")
    .then((response) => {
      if (!response.ok) throw new Error(`測站名錄 HTTP ${response.status}`)
      return response.json()
    })
    .then((catalog) => {
      state.catalog = catalog
      state.index = buildIndex(catalog)
      return refresh()
    })
    .catch((error) => {
      state.refreshError = errorMessage(error)
      paint()
    })
})()
