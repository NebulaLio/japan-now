import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  classifyTsunami,
  dedupeQuakes,
  downwindBearing,
  extractWarningLinks,
  intensityRank,
  parseCod,
  severityFromNames,
  slotIndex,
  windFromCode,
} from "./parse"

describe("parseCod", () => {
  it("reads latitude, longitude, and depth in kilometers", () => {
    assert.deepEqual(parseCod("+43.3+147.1-50000/"), {
      lat: 43.3,
      lon: 147.1,
      depthKm: 50,
    })
  })

  it("allows a point without depth", () => {
    assert.equal(parseCod("+35.4+139.5/")?.depthKm, null)
  })

  it("rejects malformed coordinates", () => {
    assert.equal(parseCod("not-a-point"), null)
  })
})

describe("wind", () => {
  it("maps the sixteen-point code and calm air", () => {
    assert.deepEqual(windFromCode(0), { label: "無風", fromDeg: null })
    assert.deepEqual(windFromCode(16), { label: "北", fromDeg: 0 })
    assert.deepEqual(windFromCode(4), { label: "東", fromDeg: 90 })
    assert.deepEqual(windFromCode(12), { label: "西", fromDeg: 270 })
  })

  it("points the arrow downwind", () => {
    assert.equal(downwindBearing(12), 90)
    assert.equal(downwindBearing(0), -1)
  })
})

describe("quakes", () => {
  it("keeps the more complete report for one event", () => {
    const rows = dedupeQuakes([
      { eid: "a", ttl: "震度速報", ser: 1, cod: "", maxi: "3" },
      { eid: "a", ttl: "震源・震度情報", ser: 1, cod: "+35+139-10000/", maxi: "3" },
    ])
    assert.equal(rows.length, 1)
    assert.equal(rows[0]?.ttl, "震源・震度情報")
  })

  it("orders seismic intensity", () => {
    assert.ok(intensityRank("5+") > intensityRank("5-"))
    assert.ok(intensityRank("7") > intensityRank("1"))
  })
})

describe("warnings and tsunami", () => {
  it("ranks special warnings above advisories", () => {
    assert.equal(severityFromNames(["波浪注意報", "暴風特別警報"]), "special")
    assert.equal(severityFromNames(["大雨警報"]), "warning")
    assert.equal(severityFromNames([]), "cleared")
  })

  it("does not treat a cancelled major warning as active", () => {
    assert.equal(classifyTsunami(["大津波警報解除", "津波注意報"]), "advisory")
    assert.equal(classifyTsunami(["津波予報（若干の海面変動）"]), "minor")
  })

  it("keeps the newest official warning document per area", () => {
    const atom = `
      https://www.data.jma.go.jp/developer/xml/data/20261201100000_0_VPWW53_130000.xml
      https://www.data.jma.go.jp/developer/xml/data/20261201120000_0_VPWW53_130000.xml
      https://example.test/20261201190000_0_VPWW53_130000.xml
      https://www.data.jma.go.jp/developer/xml/data/20261201110000_0_VPWW54_130000.xml
    `
    const links = extractWarningLinks(atom)
    assert.equal(links.length, 1)
    assert.equal(links[0]?.stamp, "20261201120000")
    assert.equal(links[0]?.code, "130000")
  })
})

describe("slotIndex", () => {
  it("selects the latest forecast slot that has already started", () => {
    const times = [
      "2026-12-01T17:00:00+09:00",
      "2026-12-02T00:00:00+09:00",
      "2026-12-03T00:00:00+09:00",
    ]
    const now = Date.parse("2026-12-02T03:00:00+09:00")
    assert.equal(slotIndex(times, now), 1)
  })
})
