# R5.1 分班資料庫測試／上線指引
**不要直接覆蓋正式 R4.4 或原試算表。** 先用虛構名冊、虛構舊資料測試。R5.0 的 R5_TEST.md 與 teacher/R5Migration.gs 僅適用舊測試版，不適用本分支。

## 儲存
- 新 Master 只存 Roster（登入帳戶｜姓名｜班別｜學號）及 Classes（班別及試算表連結）。
- 每班獨立 Submissions 及 Drafts；預設 2A–2D、UNMATCHED，名冊其他合規班別也會建立。名冊以精確登入帳戶查找（相當於 exact-match XLOOKUP，不跨檔公式，不信任學生自填班別），姓名、學號、班別寫入相應欄。未配對獨立收錄；名冊以純文字填寫，保留學號前導零。切換班別或更改帳戶前須暫停寫入並遷移既有索引，不能只改名冊；暫無自動跨班搬移。
- Drafts 每帳戶一筆完整進度，保留任務二、四、五各三槽。Submissions 每帳戶 × 任務 × 槽最多九筆。同槽提交覆蓋；不同槽獨立。任務二可正式提交，任務三仍以草稿預覽。
- 每個有效索引指向一份私人 Drive gzip 檔。更新後將被取代的檔案移至垃圾桶；未確認的寫入不刪除其檔案，可能留下少量孤立檔。不要清空垃圾桶直到確認復原。沒有公開連結或學生名冊上載 GitHub。
- 自動儲存分散 45–60 秒，任務切換不額外觸發雲端寫入。下課請按立即儲存並等到「雲端儲存成功」；正式提交等編號。尚未成功的作品留在原頁，先下載 PNG，不要關閉。傳輸仍為完整 JSON，不是增量。
- 登入驗證及工作階段建立不再寫/掃試算表、不再掃全部 session；限流保留，OTP 呼叫不變。成功與錯誤記到 Apps Script 執行/Cloud Logging，而非作品表。安裝清理過期 session 觸發器。

## 操作（教師帳戶）
1. 建立全新的私人 Master Google Sheet 與私人 Drive 資料夾。確認既有 R4.4 資料庫 ID，測試階段用另建的虛構舊資料庫（兩張有原標頭的 Submissions/Drafts），不要動正式資料。Master 建 Roster 並填精確的帳戶、姓名、班別、學號。 
2. 在 Master 的擴充功能 → Apps Script 建立獨立專案，複製本分支 gas/ 所有 .gs 和 .html 與 appsscript.json，設定 Script Properties：R51_MASTER_ID（新 Master）、R5_SOURCE_ID（舊資料庫）、R5_FOLDER_ID（新私人資料夾）。不使用 DB_ID/DB_TAB/R5_DEST_ID；不複製現有 session。
3. 在編輯器暫加下列 wrapper，**只於尚未部署時作管理用途**，每次執行後查看 Execution log。若 setup 部分失敗，不要重跑或刪除之前建立的資料，先查看 Classes。
```js
function setupR51(){console.log(setupClasses51_());installSessionCleanup51_();}
function migrateR51(){console.log(migrateClasses51_(false));}
function auditR51(){console.log(migrateClasses51_(true));}
function activateR51(){activateClasses51_();}
```
4. Run setupR51 並授權；查 Classes 連結及私人分享設定。所有試算表均是新建立，舊來源唯讀。名冊需先確認無重複帳戶。
5. 舊版需停止寫入才遷移，執行 migrateR51 多次直到 done=true。保留所有舊草稿（每帳戶一筆），舊正式提交因無作品槽資料，按帳戶、任務取最近三筆，依時間排序分槽；其他歷史提交原樣留在舊試算表，不刪除。舊來源 metadata 變更時停止。執行 auditR51 直到 done=true 且 verified=true，完整內容逐筆校驗與計數；確認後才執行 activateR51。刪除四個公開 wrapper 再部署。若有問題不要自行重設 cursor 或把 R51_READY 改 YES。
6. 測試部署需用新的 URL，不覆蓋舊版部署；使用獲授權的校內測試帳戶，驗證開啟、OTP、讀取、三槽上傳、覆蓋、手動儲存、同時多機，並確認學校政策許可 Drive/Sheets 授權。保留原 R4.4 舊資料及網址。正式切換須先確認新資料遷移與測試，告知學生只用新 /exec 連結；不得同時寫舊與新。要回復 R4.4，先停止 R5.1；原資料完整但 R5.1 新寫入需要另行匯出還原工具。目前不支援自動回填至 R4.4，請勿直接切回造成新作品不可見。
7. 教師每班試算表可從擴充功能→Apps Script 加入 teacher/TeacherGallery.gs，設定 R5_FOLDER_ID 同上述；不要部署教師圖庫為 Web App，不要開放到學生。舊圖庫不兼容新資料格式，使用更新版。
8. Apps Script 左側「執行項目」查 doGet、login、loadDraft、saveDraft、submitDesign；截取失敗狀態與錯誤類型，不要提供 OTP、token 或作品內容。如果出現 Google Drive 無法開啟頁面而無 doGet，先檢查學校帳戶／正確 /exec 網址／部署存取權。分班儲存無法排除 Google 同時執行配額或學校 OTP 服務錯誤。

## 測試
本地模擬通過 55 次草稿更新（一筆有效進度）、165 次提交（三任務 × 三槽共九筆）、分班與名冊匹配、未配對、過期版本及重複提交等。另有原幾何、登入診斷、教師圖庫及 gzip 完整性測試。未在真實 GAS、Drive 或課堂進行壓測，完整遷移尚未實際執行。
