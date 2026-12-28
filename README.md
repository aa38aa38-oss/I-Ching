# 易學・卜卦與學習

用手機就能開的易經卜卦與學習平台。純 HTML／CSS／JavaScript，不需要安裝任何東西。

## 功能

- **卜卦**：三枚銅錢法，在畫面上擲幣（有翻轉動畫），六爻即時排出來。
  - 可選「自占」或「幫別人占」，也可以標記為「練習」。
  - 結果顯示本卦、變爻、之卦，以及卦辭、大象、爻辭、小象。
  - 依朱熹《易學啟蒙》的變爻取辭原則，自動標出這次應該先讀的經文。
  - 每一卦都可以寫「我的解讀」和「後續應驗」。
- **課程**：看圖學 64 卦與 384 爻，點圖找線索、拆卦、爬六爻、小考與複習。
- **卦意考試**：64 卦的意思搭配 14 種問事主題，有選擇題、填空題、連連看，也有每一卦名字的由來。
- **學習**：入門名詞解釋、銅錢法步驟、八卦表、六十四卦瀏覽與搜尋。
- **練習**：認八卦、認卦名、銅錢判讀、找之卦、爻辭出處，五種小測驗，會記錄成績。
- **紀錄**：所有占卜紀錄存在本機瀏覽器，可篩選、匯出備份、匯入。

## 怎麼打開

- **電腦**：直接雙擊 `index.html`。
- **手機**：開啟 GitHub Pages 之後，用手機瀏覽器打開網址，再選「加入主畫面」，就能像 App 一樣使用，沒有網路也能卜卦。

## 檔案結構

```
index.html              頁面骨架與底部選單
css/style.css           所有樣式（含銅錢動畫）
js/data/hexagrams.js    六十四卦經文
js/data/basics.js       八卦、名詞解釋、讀卦原則
js/core.js              卦象運算（本卦、之卦、變爻、取辭）
js/methods/             起卦方法，一個方法一個檔案
  index.js              方法登記處
  coins.js              三枚銅錢法
js/app.js               畫面與流程
sw.js, manifest.webmanifest   離線使用與「加入主畫面」
```

## 加入新的起卦方法

在 `js/methods/` 新增一個檔案，用 `registerMethod({ id, name, desc, available: true, mount, unmount })` 登記，
完成時呼叫 `onComplete(values)`，其中 `values` 是由初爻到上爻的六個數字（6 老陰、7 少陽、8 少陰、9 老陽）。
結果頁、紀錄和取辭原則會自動沿用。最後在 `index.html` 和 `sw.js` 加上這個檔案。

## 經文來源

卦辭、爻辭與象傳為公有領域的《周易》古籍原文。
本專案從 npm 套件 `iching-shifa` 內的簡體文字擷取，轉為繁體，再逐卦人工校對。如果發現錯字，歡迎修正 `js/data/hexagrams.js`。

## 字體

全站使用霞鶩文楷 TC（`fonts/`，SIL OFL 授權）。為了讓檔案變小，字體檔只收錄 App 裡出現的字（約 1300 字）。使用者自己輸入的字如果不在裡面，那幾個字會用手機內建字體顯示。

新增文字後如果有字顯示成別的字體，要重新精簡字體檔：從 Google Fonts 的 GitHub（`google/fonts` 的 `ofl/lxgwwenkaitc/`）下載 `LXGWWenKaiTC-Regular.ttf` 和 `LXGWWenKaiTC-Bold.ttf`，收集 `index.html`、`js/` 和 `css/` 裡出現的所有字，用 fontTools 的 `pyftsubset --flavor=woff` 重新產生 `fonts/` 裡的兩個檔案，再把 `sw.js` 的 `VERSION` 加一。
