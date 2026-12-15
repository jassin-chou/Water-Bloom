# Water Bloom POC

可愛的喝水提醒 POC。使用者可以設定每日飲水目標、建立自己的水杯、用喝進去的水灌溉植物，並蒐集花朵與獎牌。

## Current Features

- 手機版喝水提醒與植物養成介面，可安裝成 PWA（加到主畫面），離線時也能開啟。
- 自訂水杯名稱、圖示與容量；水杯可以編輯、排序（前 6 個出現在首頁）、刪除。
- 首頁快速記錄喝水，也可以直接輸入自訂 ml；每筆紀錄 5 秒內可「復原」。
- 今日紀錄與月曆紀錄都可以刪除（已經拿去灌溉的水不能刪）。
- 喝下的水會累積成可灌溉水量，植物會經過 種子 → 發芽 → 花苞 → 開花 四個階段。
- 首頁「近 7 天」長條圖、今日還差多少、目前連續達標天數。
- 月曆頁用日期格可視化每日喝水量，支援選日期與時間補記錄；本月達標天數、一鍵回到今天。
- 補記錄的歷史水量也會進入可灌溉水量，並同步到 Firestore/memory store。
- 植物收藏（點卡片看詳細、重複種出會顯示次數）、獎牌解鎖與達成彈窗、獎牌獲得日期。
- 連續達標會用全部日期計算（補記錄的過去日期也算），並區分「目前連續」與「最佳連續」。
- 補水提醒：可開關、設定間隔與勿擾時段；今天已達標不再提醒；有系統通知權限時用系統通知，否則在 App 內提醒。
- 資料管理：匯出/匯入 JSON 備份、清除所有資料重新開始。
- 離線保護：同步失敗會先存在本機並自動重試；如果離線期間伺服器資料也被改過，會讓使用者選擇保留哪一份。
- 單筆與單日水量安全保護線：單筆 1000 ml、單日 6000 ml。

## Run

```powershell
npm start
```

如果 `node` 沒有在 PATH，也可以直接跑：

```powershell
.\start.ps1
```

預設網址：

```text
http://127.0.0.1:3030
```

## GitHub Pages（純前端版）

`public/` 可以直接放上 GitHub Pages。Pages 沒有 Node 伺服器，App 會自動偵測到 `api/status` 不存在，改用「瀏覽器儲存」模式：

- 資料存在該瀏覽器的 localStorage，不會同步到 Firestore，也不會跨裝置。
- 換裝置或清除瀏覽器資料前，請到「設定 → 資料管理」匯出備份，之後再匯入。
- 本機跑 `npm start` 時，同一份前端會照常連到伺服器與 Firestore。

部署方式（不需要 GitHub Actions）：

1. 把程式推到 `main`。
2. 到 GitHub repo 的 Settings → Pages，Source 選 **Deploy from a branch**，分支選 `main`、資料夾選 `/ (root)`。
3. 網址會是 `https://<帳號>.github.io/<repo>/`，根目錄的 `index.html` 會自動轉到 `public/`。

根目錄的 `.nojekyll` 讓 GitHub 不經過 Jekyll，直接發佈檔案。

所有資源都用相對路徑，所以放在子路徑底下也能運作，也能離線開啟（service worker）。

## Firestore Setup

此專案使用 server-side Firebase Admin service account 透過 Firestore REST API 寫入資料。把 Firebase Admin SDK service account JSON 放在：

```text
config/firebase-service-account.local.json
```

這個檔案已在 `.gitignore`，不要提交。沒有 local service account 時會自動使用 memory mode，方便 demo。

檢查狀態：

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3030/api/status"
```

`storageMode: firestore` 代表已接上 Firestore。

API：

```text
GET  /api/status
GET  /api/app/state?userId=main
POST /api/app/state?userId=main          { state }
POST /api/app/record?userId=main         { record, state }
POST /api/app/record/delete?userId=main  { recordId, state }
POST /api/app/reset?userId=main
GET  /api/app/records?userId=main[&date=YYYY-MM-DD]
```

不同使用者可以用網址參數區分，例如 `http://127.0.0.1:3030/?userId=alice`。

主要資料位置：

```text
users/main/appData/waterBloomState
users/main/waterRecords/{recordId}
```

## Hydration Basis

快速測量題目採用下列公開資料做 POC 估算基準：

- National Academies / Institute of Medicine：成人每日 total water AI，19-30 歲男性 3.7 L、女性 2.7 L；其中飲品約占 81%，所以 POC 以飲品目標約 3.0 L / 2.2 L 作為基準。
- CDC：炎熱氣候、活動量增加、發燒、腹瀉或嘔吐時，身體需要更多水分。
- Eat for Health：孕期與哺乳期的水分需求較高，哺乳需補足乳汁流失的水分。
- National Academies 與 Cleveland Clinic：短時間大量飲水可能超過腎臟排水能力，POC 以每筆 1000 ml 做提醒與阻擋。

此 POC 不是醫療建議；如果有腎臟、心臟、懷孕高風險、低鈉風險或醫師限制水分的情況，應以醫療專業建議為準。
