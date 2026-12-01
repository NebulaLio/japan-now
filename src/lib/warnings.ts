import { XMLParser } from "fast-xml-parser"

import { kindRank, severityFromNames } from "./parse"
import type { Severity, WarningKind } from "./types"

type XmlNode = {
  Name?: string | number
  Code?: string | number
}

type XmlItem = {
  Kind?: XmlNode | XmlNode[]
  Areas?: { Area?: XmlNode | XmlNode[] }
}

type XmlInfo = {
  "@type"?: string
  Item?: XmlItem | XmlItem[]
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  removeNSPrefix: true,
  isArray: (name) => ["Information", "Item", "Kind", "Area"].includes(name),
})

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value == null) return []
  return Array.isArray(value) ? value : [value]
}

function collectKinds(info: XmlInfo | undefined): WarningKind[] {
  if (!info) return []
  const grouped = new Map<string, Set<string>>()
  for (const item of asArray(info.Item)) {
    const areas = asArray(item.Areas?.Area)
      .map((area) => String(area.Name ?? "").trim())
      .filter(Boolean)
    for (const kind of asArray(item.Kind)) {
      const name = String(kind.Name ?? "").trim()
      if (!name || name === "解除") continue
      const set = grouped.get(name) ?? new Set<string>()
      for (const area of areas) set.add(area)
      grouped.set(name, set)
    }
  }
  return [...grouped.entries()]
    .map(([name, areas]) => ({ name, areas: [...areas].slice(0, 8) }))
    .sort((a, b) => kindRank(a.name) - kindRank(b.name) || a.name.localeCompare(b.name, "ja"))
    .slice(0, 8)
}

export function parseWarningXml(xml: string): {
  title: string
  time: string
  headline: string
  severity: Severity
  kinds: WarningKind[]
} | null {
  let doc: {
    Report?: {
      Head?: {
        Title?: string
        ReportDateTime?: string
        Headline?: { Text?: string; Information?: XmlInfo[] }
      }
    }
  }
  try {
    doc = parser.parse(xml)
  } catch {
    return null
  }
  const head = doc.Report?.Head
  if (!head) return null
  const infos = asArray(head.Headline?.Information)
  const subareas = infos.find((info) => info["@type"]?.includes("一次細分区域"))
  const prefecture = infos.find((info) => info["@type"]?.includes("府県予報区等"))
  const kinds = collectKinds(subareas)
  const resolved = kinds.length > 0 ? kinds : collectKinds(prefecture)
  return {
    title: String(head.Title ?? "氣象警報・注意報").trim(),
    time: String(head.ReportDateTime ?? ""),
    headline: String(head.Headline?.Text ?? "").replace(/\s+/g, " ").trim(),
    severity: severityFromNames(resolved.map((kind) => kind.name)),
    kinds: resolved,
  }
}
