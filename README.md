# 測候 · 日本即時觀測

在一張地圖上查看全日本的氣溫、雨量、風和積雪。點進測站能回看過去 24 小時，切到城市預報則能查看未來一週。

**[全國地圖](https://nebulalio.github.io/japan-now/)** · [東京測站](https://nebulalio.github.io/japan-now/#s=44132) · [雨量圖](https://nebulalio.github.io/japan-now/#l=rain) · [東京一週預報](https://nebulalio.github.io/japan-now/#t=weather&c=130000)

![測候全國地圖，用色點表示各地氣溫，左側列出全國極值與近期地震](readme-assets/map.webp)

> 圖片是操作示例，數字與警報狀態停留在截圖當時。本站只供觀察，無法提供緊急地震速報。防災與避難請以[日本氣象廳](https://www.jma.go.jp/bosai/)及當地政府的最新公告為準。

## 東京剛下過雨嗎？出門還要帶傘嗎？

按 `/` 搜尋 `東京` 或 `Tokyo`，選取測站看實測值。再切到「天氣」選東京，看接下來幾個時段的降水機率。

| [東京測站 · 過去 24 小時](https://nebulalio.github.io/japan-now/#s=44132) | [城市預報 · 今天到一週](https://nebulalio.github.io/japan-now/#t=weather&c=130000) |
| --- | --- |
| ![東京測站的氣溫、雨量、風速走勢與附近測站](readme-assets/tokyo.webp) | ![十二座城市的天氣概況及東京分時降水機率、一週預報](readme-assets/forecast.webp) |
| 沿著走勢圖移動游標，逐筆讀取每 10 分鐘的觀測。雨量以毫米顯示，箭頭指向風吹去的方向。 | 先看每 6 小時的降水機率，再看每天的高低溫和預報信賴度（A 高、C 低）。下方可展開氣象廳日文原文。 |

### 地圖與觀測欄

- **找地點**　可輸入「廣島」「鹿兒島」「さっぽろ」或縣名。允許定位後，按「附近」可跳到最近的測站。「關注」清單保存在目前瀏覽器。
- **換圖層**　按 `1` 至 `5` 依序切換氣溫、雨量、風、積雪、地震。雨量可切換 1 小時或 24 小時累積。放大地圖就能直接比較鄰近各站數值。
- **讀地震和警報**　[地震圖層](https://nebulalio.github.io/japan-now/#l=quake)的圓越大代表規模越大，越淡代表發生時間越久。展開事件看各縣震度。「警報」分頁按預報區整理最新公報。
- **分享畫面**　選好圖層、測站或地震後複製網址。例如 `#s=44132` 指向東京，`#q=地震編號` 對應特定事件。按 `Esc` 取消選取，`R` 重新抓取資料。

<details>
<summary><strong>資料來源、更新頻率與缺測處理</strong></summary>

瀏覽器直接向日本氣象廳的公開服務取得資料。右上角的「資料」按鈕可查看各來源的更新狀態。

| 來源 | 自動更新方式 |
| --- | --- |
| AMeDAS 全國觀測 | 每分鐘檢查最新時刻，有新資料才下載。觀測間隔為 10 分鐘。 |
| AMeDAS 單站 | 選取測站時取得過去 24 小時資料，已讀取的歷史時段會快取。 |
| 地震、海嘯公報 | 每分鐘檢查一次。 |
| 防災情報 XML | 高頻資料每 3 分鐘檢查，長期資料每小時檢查。 |
| 府縣天氣預報 | 每 20 分鐘檢查一次。 |

標為疑問、不適用或缺測的數值不列入全國極值。積雪深使用最近整點資料。分頁切到背景時暫停自動更新，回到前景時補抓。

</details>

## 同站收錄 · NebulaStudio 日語辭典

[開啟日語辭典](https://nebulalio.github.io/japan-now/dictionary/)，試著輸入 `benkyou`。在「勉強」的詞條裡聽日語發音、看音調圖，對照中日文意思的差異。點「學習室」練習活用和例句，或點星號收進這台裝置的單字本。

![搜尋 benkyou 後的勉強詞條，含假名、朗讀、中英解釋與例句](readme-assets/dictionary.webp)

辭典收錄 **214,522 個詞條、21,170 則例句**，另有五十音、526 項文法和 6 篇有聲讀物。點喇叭即可聽 Google Aoede 日語女聲朗讀。詳見[辭典說明與離線使用方式](docs/dictionary/README.md)。

## 本機預覽

線上版使用 [docs/](docs/)。從倉庫根目錄啟動 HTTP 伺服器，再開啟 [測候](http://127.0.0.1:4731/)或[辭典](http://127.0.0.1:4731/dictionary/)。直接雙擊 HTML 可能會被瀏覽器擋下資料請求。

```bash
python -m http.server 4731 --bind 127.0.0.1 --directory docs
```

<details>
<summary><strong>開發另一套 Next.js 介面</strong></summary>

[src/](src/) 保留較早的 Next.js 介面。上面的測候截圖來自靜態版，修改線上地圖及觀測欄請看 [docs/app.js](docs/app.js) 和 [docs/styles.css](docs/styles.css)。

```bash
npm ci
npm run dev
```

開啟 [127.0.0.1:4179](http://127.0.0.1:4179/)。另開終端機執行 `npm test` 和 `npm run lint` 檢查 Next.js 專案。

</details>
