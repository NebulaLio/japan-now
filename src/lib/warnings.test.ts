import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { parseWarningXml } from "./warnings"

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<Report xmlns="http://xml.kishou.go.jp/jmaxml1/">
  <Head xmlns="http://xml.kishou.go.jp/jmaxml1/informationBasis1/">
    <Title>東京都気象警報・注意報</Title>
    <ReportDateTime>2026-12-02T01:10:00+09:00</ReportDateTime>
    <Headline>
      <Text>伊豆諸島北部、伊豆諸島南部では、高波に注意してください。</Text>
      <Information type="気象警報・注意報（府県予報区等）">
        <Item>
          <Kind><Name>波浪注意報</Name><Code>16</Code></Kind>
          <Areas><Area><Name>東京都</Name><Code>130000</Code></Area></Areas>
        </Item>
      </Information>
      <Information type="気象警報・注意報（一次細分区域等）">
        <Item>
          <Kind><Name>解除</Name><Code>00</Code></Kind>
          <Areas><Area><Name>東京地方</Name><Code>130010</Code></Area></Areas>
        </Item>
        <Item>
          <Kind><Name>波浪注意報</Name><Code>16</Code></Kind>
          <Areas>
            <Area><Name>伊豆諸島北部</Name><Code>130020</Code></Area>
            <Area><Name>伊豆諸島南部</Name><Code>130030</Code></Area>
          </Areas>
        </Item>
      </Information>
    </Headline>
  </Head>
</Report>`

describe("parseWarningXml", () => {
  it("keeps active advisories and drops cancelled areas", () => {
    const parsed = parseWarningXml(SAMPLE)
    assert.ok(parsed)
    assert.equal(parsed?.severity, "advisory")
    assert.equal(parsed?.title, "東京都気象警報・注意報")
    assert.deepEqual(parsed?.kinds, [
      { name: "波浪注意報", areas: ["伊豆諸島北部", "伊豆諸島南部"] },
    ])
  })

  it("returns null for documents that are not bulletins", () => {
    assert.equal(parseWarningXml("<not-a-report />"), null)
  })
})
