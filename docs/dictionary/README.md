# NebulaStudio 日語辭典

[開啟日語辭典](https://nebulalio.github.io/japan-now/dictionary/) · [返回日本即時觀測](https://nebulalio.github.io/japan-now/)

用日文、假名、羅馬拼音、中文或英文查詞。輸入 `benkyou` 找到「勉強」，點喇叭聽發音，點星號存進單字本。單字本、最近查詢和閱讀進度保存在目前使用的瀏覽器。

收錄 214,522 個詞條和 21,170 則不重複例句，另有五十音、學習室、526 項文法和 6 篇有聲讀物。詞條和例句都已配上 Google Cloud Text-to-Speech 的 Chirp 3 HD Aoede 日語女聲。部分活用形沒有獨立錄音。詞庫、例句及作品的來源與授權請見頁尾「資料與授權」。

## 線上朗讀

首次開啟會載入約 24 MB 的壓縮資料。常用發音和有聲讀物由本站提供，其餘錄音在點選時從[同一倉庫的語音分支](https://github.com/NebulaLio/japan-now/tree/dictionary-audio)載入。若只有部分詞條無法播放，請確認網路可連到 `raw.githubusercontent.com`。

## 離線使用

1. 下載並解壓縮[網站主分支](https://github.com/NebulaLio/japan-now/archive/refs/heads/main.zip)和[本版擴充語音包](https://github.com/NebulaLio/japan-now/archive/f60de9c04bc47932562bd6626d7638b22fe90fc8.zip)。
2. 將解壓縮後的 `Google-Aoede` 資料夾放進主分支的 `docs/dictionary/`，讓它與 `index.html`、`data`、`audio`、`reading` 並列。擴充語音解壓縮後約需 1.84 GB。
3. 直接用瀏覽器開啟 `docs/dictionary/index.html`。從本機檔案開啟時，辭典會讀取旁邊的語音包。
