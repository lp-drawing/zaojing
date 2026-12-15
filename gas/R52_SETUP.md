# R5.2 分班及分任務測試與復原流程
**正式 apps-script 分支／R4.4 部署及舊資料庫不動。先建立私人獨立測試專案，不修改原 Apps Script。並非已上線。**

## 新儲存
- Master 的 Roster：登入帳戶｜姓名｜班別｜學號。全部用純文字、精確匹配；沒有配對的帳戶獨立收錄。Databases 列出每班四張獨立試算表：雲端進度 Drafts、任務 02、04、05 的正式 Submissions。任務 03 可從 Drafts 教師圖庫預覽（不是另一次正式提交）。JSON/SVG/PNG 以 gzip 檔放在私人 Drive，不直接填在儲存格。
- 每學生只有一筆雲端進度索引，含所有三槽；各任務正式提交最多三筆，各槽覆蓋。成功寫入才退休舊檔。不要清空垃圾桶。寫入結果不確定時保留檔案，以便復原。登入、記錄不觸及試算表；OTP／限流不變；修正 session 服務暫失敗被誤判過期。仍有短暫的共用索引/限流鎖，不能保證所有併發登入成功。
- 學生名冊不放 GitHub，不開公開分享。班別/帳戶更正須停止寫入後另行搬移索引，否則舊作品不會自動移班。
- 以 verified rescue archive 為資料來源：manifest.json、COMPLETE.txt、S{sheetId}_R{row}_C{col}.json.gz，10 列 × 8 欄。舊版直接分段資料還原；原檔完全不開啟或寫入。舊提交未標槽，按帳戶和任務取最晚三筆（原 R4.4 無標記的提交視為任務四，任務五主題有前綴）；其餘歷史仍保存於備份及原檔，不刪除。若備份之後仍有學生寫入，**必須補做備份並核對後才切換**。

## 步驟
1. 在學校帳戶確認 Roster 已填全部名冊，無重複帳戶，班別例如 2A。建立一個全新的私人 Drive 資料夾「藻井 R5.2 資料」，與 rescue backup 資料夾分開；複製兩者網址上的 ID，只在 Apps Script 私下設定。
2. 在新 Master 選擴充功能 → Apps Script，建立與 R4.4 獨立的專案，複製本分支 gas/ 所有 .gs/.html/appsscript.json（不是只更新四個不同檔案；新專案需要全部）。測試時仍不部署。
3. Script Properties 設定 R52_MASTER_ID（新 Master）、R5_SOURCE_ID（manifest 中原來源 ID）、R5_FOLDER_ID（新私人資料夾）、R52_BACKUP_FOLDER_ID（已核對的救援備份資料夾）。不要搬舊 session、DB_ID、R51_ 變數；不要手動設 R52_READY。
4. 暫時加入管理 wrapper（只在未部署、教師專案使用）。先執行 setupR52，逐次建立最多 4 個新試算表，直至 done:true。核對 Databases 的所有連結、分享權限及預期班別。
```js
function setupR52(){console.log(setupClasses51_());installSessionCleanup51_();}
function migrateR52(){console.log(migrateClasses51_(false));}
function auditR52(){console.log(migrateClasses51_(true));}
function activateR52(){activateClasses51_();}
```
5. 舊版最後寫入截止後執行 migrateR52 多次，直至 done:true。每次最多 12 筆並有時間上限，斷點保存在 Script Properties；出錯不重設進度、不刪除任何舊資料。archive 計數為留在原備份的歷史提交數，非丟失。再執行 auditR52 直到 done:true、verified:true，核對各指標內容與來源、筆數。核對無誤後才 activateR52。任何備份格式錯誤或遷移衝突都先停止並回報錯誤；不做實資料猜測修復。
6. 移除四個公開 wrapper 後，以**新網址**部署測試；舊版保持原狀。用獲授權的測試帳戶驗證 OTP、名冊、草稿、三槽、覆蓋、提交回執及多機同時操作。教師圖庫可在各分庫加入 teacher/TeacherGallery.gs，以私人 R5_FOLDER_ID 讀取。任務三在 Drafts 預覽。新舊版本不可同時寫入；舊 QR 不會自動改。正式切換需確認最後備份及實測。若回舊版，新版新增作品需先另行救援，不會自動回填。
7. 登入或儲存失敗查新的 Apps Script 執行項目，記錄診斷碼與時間即可，不要分享學生 OTP、session 或作品內容。Google 開啟檔案頁面錯誤仍需驗證部署網址、校方帳戶與權限。

## 測試限制
本地模擬檔案 gzip、完整性、55 次存檔、165 次提交、分班分任務、名冊、衝突、重複提交、救援分段跨區讀取與日期還原均通過。尚未在真實學校 Google Drive/GAS 讀取救援資料或測試多人同時登入；真實遷移及啟用仍未執行。R51_SETUP、R5_TEST、teacher/R5Migration.gs 是舊測試資料，不用於 R5.2。
