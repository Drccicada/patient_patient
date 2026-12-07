# Patient Patient 🏥

> **Not first come, first served — most urgent, first served.**

用急診室來學 **priority queue（優先佇列）** 的互動教具，英文課科普報告用。
手機或筆電的瀏覽器就能玩，不需要安裝任何東西。網頁版用 [p5.js](https://p5js.org/)（Processing 的網頁版）寫成。

**▶ 開始玩：** `https://<帳號>.github.io/patient_patient/`（開啟 GitHub Pages 後把這行換成真的網址）

---

## 六個關卡

每個關卡只講一個觀念，彼此獨立，可以從選單直接進任何一關。
左上角 **‹ Menu** 隨時可以離開；遊戲關卡右上角有 **Pause**，其他關卡右上角是 **Reset**。
鍵盤：`Esc` 回選單、`P` 暫停（遊戲關卡）、`空白鍵` 或 `→` 下一步（第 6 關）。

| 關卡 | 觀念 | 玩家做什麼 |
| --- | --- | --- |
| **1 · Queue** | 先進先出（FIFO）：從後面進、從前面出 | 按 enqueue / dequeue，看隊伍和虛擬碼哪一行亮起；點中間的病人會被擋下（No cutting in line!） |
| **2 · Queue vs Priority Queue** | 普通 queue 看誰先到，priority queue 看誰最急 | 同一批病人排在兩條隊伍裡，自己加入 Minor / Serious / Critical 病人，按 Call next 比較兩邊送誰進去 |
| **3 · Be the Priority Queue** | 自己當 priority queue | 3 分鐘小遊戲：新病人坐最後面，醫生永遠看第一位，玩家拖曳病人把最急的排到前面。不計分，只顯示 Saved / Lost / Left。可選困難模式 |
| **4 · Complete Binary Tree** | 完全二元樹：一層一層、由左到右填滿，沒有空位，所以可以用一個串列存 | 加入、移除病人；點一位病人看他的 parent 和 children 在串列的哪個位置 |
| **5 · Max Heap** | Max heap 的規則：parent 一定比 children 急，所以最急的在最上面 | 小謎題：紅線代表違反規則，點比 parent 更急的病人把他換上去，直到沒有紅線 |
| **6 · Push & Pop** | priority queue 的 push 和 pop 怎麼運作 | 選 push 或 pop，然後按 Next step 一步一步走；右邊虛擬碼會亮起正在執行的那一行，下方有一句白話說明。也可以按 Auto 自動播放 |

第 5、6 關的數字是緊急程度（9 最急）：7–9 紅色、4–6 黃色、1–3 綠色。

---

## 在自己電腦上執行

直接用瀏覽器開 `index.html` 就能玩（需要網路載入 p5.js）。
改了程式後存檔、重新整理網頁即可（沒變就按 Ctrl+F5）。畫面空白時按 F12 看 Console 的錯誤訊息。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 關卡選單、載入順序 |
| `js/config.js` | **所有可調的數字**：遊戲長度、醫生速度、耐心、到達間隔、救護車、困難模式、自動播放速度 |
| `js/main.js` | 關卡管理：選單、上方列、暫停、滑鼠與觸控 |
| `js/ui.js` | 共用的畫圖工具：按鈕、虛擬碼框、說明框、圓形病人、樹的排版 |
| `js/patient.js` | 第 3 關的病人清單（固定亂數種子）和病人的畫法 |
| `js/er.js` | 第 3 關的急診室：醫生、候診隊伍、拖曳 |
| `js/levels/1_queue.js` … `6_pushpop.js` | 每個關卡一個檔案 |
| `processing_v1/` | 最早的 Processing 版本，已經沒有在用 |

### 想改東西時看哪裡

| 想改什麼 | 改哪裡 |
| --- | --- |
| 第 3 關的時間、難度 | `js/config.js` |
| 某一關的說明文字、虛擬碼、按鈕 | `js/levels/` 裡那一關的檔案（虛擬碼在檔案最上面的 `CODE`） |
| 關卡名稱和選單上的一句話 | 那一關檔案裡的 `title` 和 `concept` |
| 新增一關 | 在 `js/levels/` 加一個檔案（照抄現有關卡的結構，最後 `LEVELS.push({...})`），再到 `index.html` 最下面加一行 `<script>` |

### 第 3 關常調的數字（`js/config.js`）

| 設定 | 目前 | 說明 |
| --- | --- | --- |
| `GAME_SEC` | 180 | 一局的秒數 |
| `DOCTOR_SEC` | 4 | 醫生看一位病人的秒數 |
| `PATIENCE` | 15 / 30 / 45 | 紅 / 黃 / 綠能等幾秒 |
| `ARRIVE_EARLY` / `ARRIVE_LATE` | 4.6 / 4.0 | 病人到達間隔（前 20 秒 / 之後） |
| `AMBULANCE` | 第 35 秒起每 45 秒、4 人、2 紅 | 救護車一次送來的病人 |
| `HARD` | 3.8 / 3.4 / 3.5 / 18 | 困難模式：到達間隔、醫生秒數、黃色病人幾秒後變紅色 |

## 放上網（GitHub Pages）

Settings → Pages → Branch 選 `main`、資料夾選 `/ (root)` → Save。
幾分鐘後網址會是 `https://<帳號>.github.io/<repo 名稱>/`，做成 QR code 放進投影片。

## 兩人協作（GitHub Desktop）

1. **每次開始前**：Current branch 切到 `main` → Fetch origin → Pull origin。
2. **開新分支做事**：Branch → New branch，名稱寫要做的事。
3. **小步提交**：改完一小段就 Commit，訊息寫清楚改了什麼。
4. **推上去開 PR**：Publish branch → Create Pull Request，請對方看過再 Merge 進 `main`。
5. **避免衝突**：每關一個檔案，兩人盡量各改各的關卡。

`.gitattributes` 已經把換行格式統一成 LF，Windows 和 Mac 一起改也不會出現整個檔案都變動的假差異。
