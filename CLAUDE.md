# 專案交接說明（給 Claude）

## 使用者與溝通
- 一律用**繁體中文**回覆。
- 使用者是易經初學者，不是工程師：解釋時避免術語，有術語就順手說明。
- 主要用**手機**使用這個 App。

## 專案目標
易經卜卦與學習平台：
1. 模擬真實卜卦畫面，手機好操作。
2. 學習易經、學習占卜、多做練習。
3. 能幫別人占卜，並留下紀錄。

## 技術決定
- 純 HTML／CSS／JavaScript，**不用框架、不用建置工具**，雙擊 `index.html` 就能開（`file://` 也要能用，所以不要用 `fetch` 讀資料、不要用 ES module）。
- 資料存在瀏覽器 `localStorage`（鍵名以 `yi.` 開頭），紀錄頁可以匯出、匯入 JSON 備份。
- `sw.js` 提供離線快取；**改了任何檔案就把 `VERSION` 加一**。新增檔案時也要加進 `sw.js` 的 `FILES` 和 `index.html`。
- 檔案結構與新增起卦方法的方式見 `README.md`。

## 易經慣例（已採用）
- 爻值：6 老陰、7 少陽、8 少陰、9 老陽；陣列由初爻到上爻。`bits` 字串 1＝陽、0＝陰，也是由下往上。
- 銅錢：字＝2、背＝3。
- 取辭：朱熹《易學啟蒙》的變爻規則（`js/core.js` 的 `readingFocus`）。
- 經文用字：經文（卦辭、爻辭）用「于」，傳文（象傳）保留「於」；「凶」不用「兇」，「征」不用「徵」。

## 目前進度（第一版）
- 美術素材（2026-12-21 用 Claude in Chrome 請 Gemini 生成）：`img/bg.webp` 易經背景（宣紙、八卦、太極、雲紋），`img/coin-front.webp`／`img/coin-back.webp` 寫實乾隆通寶正反面（已去背）。
- 擲錢動畫：按住按鈕或桌布＝播放 `img/shake.mp4`（Gemini Veo 生成的真人雙手合掌搖錢，循環）；放開＝播放 `img/toss.mp4`（撒出、空中翻轉、俯拍落下），快落地時淡出，換成立體銅錢（有厚度、銅邊材質 `img/coin-edge.webp`）落在 3D 桌布上顯示真正的隨機結果。影片無法播放或離線時，自動改用純立體動畫。字＝乾隆通寶面、背＝滿文面。影片原檔在使用者的下載資料夾 `yi-toss-gemini.mp4`。
- `sw.js` 刻意不快取 .mp4（iPhone 播放影片需要分段讀取，從快取讀會失敗）。
- 起卦頁有問題分類（`js/data/questions.js`）。
- 字體：全站用霞鶩文楷 TC（`fonts/`，只收錄 App 用到的字）。
- 起卦頁已拿掉「自己／幫別人」，只問是否為練習；紀錄篩選改為全部／正式／練習（舊紀錄的對方稱呼仍會顯示）。
- 完成：三枚銅錢法（模擬／實體輸入）、結果頁、學習三分頁、五種練習測驗、紀錄與備份、PWA。
- 預留但未實作：大衍筮法（蓍草）、梅花易數（`js/methods/upcoming.js`，`available: false`）。
- 經文是從簡體轉繁體後人工校對的，可能還有少數錯字；使用者回報時直接修正 `js/data/hexagrams.js`。
- 尚未收錄〈彖傳〉、〈文言傳〉。
- 白話解釋：`js/data/plain.js` 有 64 卦卦辭、大象、每一爻的白話與生活例子（Claude 撰寫的意譯，非逐字翻譯）。學習頁、結果頁、練習答題後都會顯示。使用者看不懂古文，新增經文相關功能時都要附白話。

## 待辦／想法
- 背景與銅錢已完成；之後可再請 Gemini 做卦象插畫等素材（透過 Claude in Chrome）。需要在使用者自己電腦上的 Claude Code 工作階段進行。
- 學會後實作蓍草法、梅花易數。

## Git
- GitHub：`aa38aa38-oss/I-Ching`。第一版在分支 `claude/compassionate-turing-ta3k5p`，尚未合併到 `main`。
- GitHub Pages 已開啟（2026-12-21）：<https://aa38aa38-oss.github.io/I-Ching/>，來源是分支 `claude/compassionate-turing-ta3k5p` 的根目錄。推上這個分支就會自動更新網站。
- **每次更新完成後，自行提交並推上 GitHub**（使用者的指示，不用再問），等 GitHub Pages 更新完成後，在回覆裡附上網址 <https://aa38aa38-oss.github.io/I-Ching/>。
- 本地資料夾：`C:\Users\aa37a\Downloads\I-Ching`。同步方式見 `本地同步說明.md`。
