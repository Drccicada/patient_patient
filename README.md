# Patient Patient 🏥

> **Not first come, first served — most urgent, first served.**

一個介紹 **priority queue（優先佇列）** 的急診室小遊戲，是英文課科普報告的課堂實驗。
玩家當急診室的護理師，決定哪位病人先看醫生。用手機或筆電瀏覽器就能玩，一輪約 3 分鐘。

**▶ 開始玩：** `https://<帳號>.github.io/patient_patient/`（開啟 GitHub Pages 後把這行換成真的網址）
**📊 全班結果：** 同一個網址後面加 `stats.html`

網頁版用 [p5.js](https://p5js.org/)（Processing 的網頁版）寫成，不需要安裝任何東西。

---

## 怎麼玩

| 操作 | 電腦 | 手機 |
| --- | --- | --- |
| 把最前面的病人送去看醫生（醫生顯示 **FREE** 時） | 雙擊 | 點兩下 |
| 改變排隊順序（只有 Round 2 可以） | 拖曳 | 按住拖曳 |

病人的卡片顏色代表緊急程度，頭上的條是剩下的耐心：

| 顏色 | 等級 | 能等多久 | 等不到會怎樣 |
| --- | --- | --- | --- |
| 🟥 紅 | Critical | 15 秒 | **Lost**（倒下） |
| 🟨 黃 | Serious | 30 秒 | Left（離開） |
| 🟩 綠 | Minor | 45 秒 | Left（離開） |

## 分數

Round 1、2 都有分數，**排行榜看 Round 2 的分數**（同分時拖曳次數少的排前面）。

| 事件 | 分數 |
| --- | --- |
| 送紅 / 黃 / 綠病人看醫生 | +30 / +20 / +10 |
| 紅色病人倒下（Lost） | **−80** |
| 黃、綠病人等不到離開（Left） | −10 |
| 醫生有空卻沒人被送進去 | 每秒 −2 |

每回合第 35 秒會有 **救護車**一次送來 5 位病人，其中 2 位紅色混在中間和後面，考驗玩家能不能快速重新排序。

## 難度

開場可以選 **Normal** 或 **Hard**，三個回合都套用同一個難度：

| | Normal | Hard |
| --- | --- | --- |
| 病人到達間隔（前 20 秒 / 之後） | 3.0 / 2.2 秒 | 2.5 / 1.9 秒 |
| 醫生看一位病人 | 6 秒 | 5 秒 |
| 病情惡化 | 無 | 黃色病人等 13 秒會變紅色（卡片顯示 "Getting worse!"），玩家要重新排序 |

**實驗數據建議以 Normal 為主**，Hard 給想挑戰的同學玩，兩種模式的排行榜分開。
Hard 的惡化在 Round 3 也會發生：Tidy 要把變紅的病人往前移、Smart 讓它在金字塔裡往上爬，都會算進步驟數。

## 三個回合

三個回合用的是**同一批病人**（固定亂數種子），所以結果可以直接比較。

| 回合 | 時間 | 玩家做什麼 | 想讓玩家感受到的 |
| --- | --- | --- | --- |
| **Round 1 — Normal Queue** | 50 秒 | 只能照到達順序看診，拖曳會被擋下（"No cutting in line!"） | 普通 queue 先來先看，紅色病人等不到 |
| **Round 2 — You Are the Priority Queue** | 50 秒 | 自己拖曳病人，把最急的排到最前面，再雙擊送去看醫生 | 照緊急程度排序就能救回紅色病人，但自己排很累 |
| **Round 3 — Four Computers** | 約 25 秒（2 倍速） | 觀看四台電腦用不同方法排序同一批病人 | 電腦也要「排」，方法不同，花的步驟就不同 |
| **結果** | — | 看對照表與圖表，成績自動送出；顯示「你拖了 N 次，Smart 做了 M 步」 | 病人越多，heap 省下的步驟越多 |

## Round 3 的四種做法

| 名稱 | 做法 | 是 priority queue 嗎 |
| --- | --- | --- |
| **Lazy** | 普通 queue，先來先看 | ❌ 會失去紅色病人 |
| **Tidy** | 新病人一進來就插到正確位置，隊伍永遠排好 | ✅ 進來時比較多步 |
| **Picky** | 隨便坐，叫號時才把所有人看一遍找最急的 | ✅ 叫號時比較多步 |
| **Smart** | **Heap**，畫成金字塔，最急的永遠在最上面，進出都只走一條路徑 | ✅ 人多時最省步驟 |

「Steps」計算每種做法的比較與移動次數。只有七、八個人候診時，三種正確做法差不多；
結果頁的圖表顯示 1,000 位病人時 Smart 比其他做法少約 12 倍的步驟。

---

## 在自己電腦上執行

直接用瀏覽器開 `index.html` 就能玩（需要網路載入 p5.js）。改了程式後重新整理網頁即可。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 標題畫面與載入順序 |
| `stats.html` | 全班統計頁（報告時投影用） |
| `js/config.js` | **所有可調的數字**：回合長度、醫生速度、耐心、到達間隔、亂數種子、成績送到哪裡 |
| `js/patient.js` | 病人清單（固定亂數種子）、病人的畫法 |
| `js/queues.js` | 排隊做法：Hand（玩家拖曳）、Lazy、Tidy、Picky、Smart（heap） |
| `js/er.js` | 一間急診室：醫生、候診區、拖曳、統計數字 |
| `js/main.js` | 遊戲流程、各畫面、雙擊與拖曳判定 |
| `js/recorder.js` | 送出成績 |
| `processing_v1/` | 舊的 Processing 版本，留作參考 |

### 常調的數字（`js/config.js`）

| 設定 | 目前 | 說明 |
| --- | --- | --- |
| `ROUND_SEC` | 50 | Round 1、2 的秒數 |
| `DOCTOR_SEC` | 6 | 醫生看一位病人的秒數 |
| `PATIENCE` | 15 / 30 / 45 | 紅 / 黃 / 綠能等幾秒；Round 2 太難就把紅色調到 18–20 |
| `ARRIVE_EARLY` / `ARRIVE_LATE` | 3.0 / 2.2 | 病人到達間隔（前 20 秒 / 之後） |
| `AMBULANCE` | 35 秒、5 人、2 紅 | 救護車病人潮的時間、人數、紅色人數 |
| `SCORE` | 見上方分數表 | 各事件的分數 |
| `HARD` | 2.5 / 1.9 / 5 / 13 | 困難模式的到達間隔、醫生秒數、黃色惡化秒數 |
| `SEED` | 2026 | 換一個數字就換一批病人 |

## 成績要存在哪裡

每位玩家送出一筆：暱稱、難度（`mode`）、兩回合的分數（`r1_score`、`r2_score`）與 saved / lost / left / 紅色平均等待 / 醫生閒置秒數、Round 2 拖曳次數（`r2_moves`）、Round 3 各做法步驟數。

`stats.html` 會顯示全班平均（分數、失去的紅色病人、紅色等待時間）、Normal 與 Hard 各自的前十名排行榜，以及每位玩家的明細。

在 `js/config.js` 設定：

- **Google 表單（實驗當天用這個）**：任何人不用登入都能送出。
  1. 建一個 Google 表單，只放一題「詳答」，題目名稱例如 `result`。
  2. 表單的「回覆」→ 連結到試算表；試算表共用設為「知道連結的任何人：檢視者」。
  3. 用「取得預先填入的連結」找出那一題的 `entry.數字`。
  4. 填進 `CONFIG.GOOGLE_FORM`：`url` 是表單網址把結尾 `viewform` 改成 `formResponse`，`entry` 是 `entry.數字`。
  5. 試算表網址 `/d/` 和 `/edit` 中間那段填進 `CONFIG.GOOGLE_SHEET.id`，`stats.html` 就能讀到全班成績。
- **Claude 網頁內建資料庫**：`GOOGLE_FORM.url` 留空時使用。只有登入 Claude 且有寫入權限的人能送出，適合組內測試。
- 兩個都沒有：遊戲照常能玩，只是不存成績。

## 實驗前檢查清單（實驗日：12/14 週一）

- [ ] Google 表單建好，`js/config.js` 填好 `GOOGLE_FORM` 和 `GOOGLE_SHEET`
- [ ] GitHub Pages 開好，README 最上面的網址換成真的
- [ ] 組員各用手機玩一輪，確認試算表有收到成績、`stats.html` 有顯示
- [ ] 確認 Round 2 一般人拖得過來（太難就調 `PATIENCE`）
- [ ] 網址做成 QR code 放進投影片
- [ ] 實驗前清空試算表裡的測試資料

## 放上網（GitHub Pages）

Settings → Pages → Branch 選 `main`、資料夾選 `/ (root)` → Save。
幾分鐘後網址會是 `https://<帳號>.github.io/<repo 名稱>/`。

## 兩人協作（GitHub Desktop）

1. **每次開始前**：Current branch 切到 `main` → Fetch origin → Pull origin。
2. **開新分支做事**：Branch → New branch，名稱寫要做的事，例如 `tune-timing`、`new-patient-art`。
3. **小步提交**：改完一小段就 Commit，訊息寫清楚改了什麼。
4. **推上去開 PR**：Publish branch → Create Pull Request，請對方看過再 Merge 進 `main`。
5. **避免衝突**：兩人盡量不要同時改同一個檔案；要調數字只改 `js/config.js`，並事先說一聲。

`.gitattributes` 已經把換行格式統一成 LF，Windows 和 Mac 一起改也不會出現整個檔案都變動的假差異。
