# Patient Patient

一個介紹 **priority queue（優先佇列）** 的急診室小遊戲，英文課科普報告用。
**Not first come, first served — most urgent, first served.**

網頁版用 [p5.js](https://p5js.org/)（Processing 的網頁版）寫成，同學用手機或筆電瀏覽器就能玩。

## 遊戲流程（約 3 分鐘）

| 階段 | 時間 | 內容 |
| --- | --- | --- |
| Round 1 — Normal Queue | 50 秒 | 病人照到達順序排隊，不能插隊（拖曳會被擋下）；醫生有空時雙擊最前面的病人 |
| Round 2 — You Are the Priority Queue | 50 秒 | 同一批病人，玩家可以拖曳病人重新排序，把最急的拖到最前面再雙擊；拖曳次數會記錄下來 |
| Round 3 — Four Computers | 約 25 秒（2 倍速） | 換電腦來排序：四種做法（Lazy / Tidy / Picky / Smart）同時處理同一批病人 |
| 結果 | — | 三段對照表、病人變多時的步驟數比較，成績自動送出 |

## 在自己電腦上執行

直接用瀏覽器開 `index.html` 就能玩（需要網路來載入 p5.js）。
改了程式之後重新整理網頁即可。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 標題畫面與載入順序 |
| `stats.html` | 全班統計頁（報告時投影用） |
| `js/config.js` | **所有可調的數字**：回合長度、醫生速度、耐心、到達間隔、亂數種子、成績要送到哪裡 |
| `js/patient.js` | 病人清單（固定亂數種子）、病人與畫法 |
| `js/queues.js` | 排隊做法：Hand（玩家拖曳排序，Round 2）、Lazy（普通 queue）、Tidy（排好序的串列）、Picky（叫號時再找）、Smart（heap） |
| `js/er.js` | 一間急診室：醫生、候診區、統計數字 |
| `js/main.js` | 遊戲流程、各畫面、雙擊與拖曳判定 |
| `js/recorder.js` | 送出成績 |
| `processing_v1/` | 舊的 Processing 版本（拖曳排隊），留作參考 |

## 成績要存在哪裡

`js/config.js` 裡設定：

- **Google 表單（實驗當天用這個）**：任何人不用登入都能送出。
  1. 建一個 Google 表單，只放一題「詳答」，題目名稱例如 `result`。
  2. 表單的「回覆」→ 連結到試算表；試算表共用設為「知道連結的任何人：檢視者」。
  3. 用「取得預先填入的連結」找出那一題的 `entry.數字`。
  4. 填進 `CONFIG.GOOGLE_FORM`：`url` 是表單網址把結尾 `viewform` 改成 `formResponse`，`entry` 是 `entry.數字`。
  5. 試算表網址 `/d/` 和 `/edit` 中間那段填進 `CONFIG.GOOGLE_SHEET.id`，`stats.html` 就能讀到全班成績。
- **Claude 網頁內建資料庫**：`GOOGLE_FORM.url` 留空時使用。只有登入 Claude 且有寫入權限的人能送出，適合組內測試。
- 兩個都沒有：遊戲照常能玩，只是不存成績。

## 放上網（GitHub Pages）

repo 推上 GitHub 後：Settings → Pages → Branch 選 `main`、資料夾選 `/ (root)` → Save。
幾分鐘後網址會是 `https://<帳號>.github.io/<repo 名稱>/`，把它做成 QR code 放進投影片。
統計頁是同一個網址後面加 `stats.html`。

## 兩人協作（GitHub Desktop）

1. **每次開始前**：Current branch 切到 `main` → Fetch origin → Pull origin。
2. **開新分支做事**：Branch → New branch，名稱寫要做的事，例如 `tune-timing`、`new-patient-art`。
3. **小步提交**：改完一小段就 Commit，訊息寫清楚改了什麼。
4. **推上去開 PR**：Publish branch → Create Pull Request，請對方看過再 Merge 進 `main`。
5. **避免衝突**：兩人盡量不要同時改同一個檔案；要調數字只改 `js/config.js`，並事先說一聲。

`.gitattributes` 已經把換行格式統一成 LF，Windows 和 Mac 一起改也不會出現整個檔案都變動的假差異。
