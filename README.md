# Water Bloom POC

可愛的喝水提醒 POC。使用者可以設定每日飲水目標、建立自己的水杯、用喝進去的水灌溉植物，並蒐集花朵與獎牌。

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

此 POC 不是醫療建議；如果有腎臟、心臟、懷孕高風險、低鈉風險或醫師限制水分的情況，應以醫療專業建議為準。
