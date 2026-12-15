const HEADERS_=['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式'];
function setupDatabase_(){const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw new Error('請從指定 Google Sheet 開啟 Apps Script。');const cfg=storageConfig5_();if(ss.getId()!==cfg.dest)throw Error('STAGING_ONLY');const sh=ss.getActiveSheet();locked_(()=>{if(sh.getLastRow()&& !HEADERS_.every((v,i)=>sh.getRange(1,i+1).getDisplayValue()===v))throw new Error('請選取空白工作表。');if(sh.getMaxColumns()<HEADERS_.length)sh.insertColumnsAfter(sh.getMaxColumns(),HEADERS_.length-sh.getMaxColumns());sh.getRange(1,1,1,HEADERS_.length).setValues([HEADERS_]).setFontWeight('bold');sh.setFrozenRows(1);sh.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');PropertiesService.getScriptProperties().setProperties({DB_ID:ss.getId(),DB_TAB:String(sh.getSheetId())});});}
function database_(){storageConfig5_();const p=PropertiesService.getScriptProperties(),id=p.getProperty('DB_ID'),tab=p.getProperty('DB_TAB');if(!id||tab===null)throw new Error('DATABASE_NOT_CONFIGURED');const sh=SpreadsheetApp.openById(id).getSheets().find(s=>String(s.getSheetId())===tab);if(!sh)throw Error('DATABASE_NOT_CONFIGURED');const header=sh.getRange(1,1,1,HEADERS_.length).getDisplayValues()[0];if(!HEADERS_.every((v,i)=>header[i]===v))throw new Error('DATABASE_NOT_CONFIGURED');return sh;}
function safeCell_(v,n){const s=typeof v==='string'?v.trim().slice(0,n):'';return /^[=+\-@\t\r\n]/.test(s)?"'"+s:s;}
function chunks_(s){const a=[];for(let i=0;i<s.length;){let e=Math.min(i+40000,s.length);if(e<s.length&&/[\uD800-\uDBFF]/.test(s.charAt(e-1)))e--;a.push('~'+s.slice(i,e));i=e;}return a;}
function submitDesign(token,payload,ref,task){
 const started=Date.now();
 try{
  requireSession_(token,ref);
  if(!payload||! /^[a-f0-9-]{36}$/i.test(payload.requestId||'')||!payload.project||!Array.isArray(payload.project.layers)||!Array.isArray(payload.project.stamps)||payload.project.layers.length>4||payload.project.stamps.length>40||typeof payload.svg!=='string'||!/^<svg[\s>]/.test(payload.svg))throw new Error('INVALID_DATA');
  const png=payload.png||'';if(typeof png!=='string'||(png&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png)))throw new Error('INVALID_DATA');
  const raw=JSON.stringify({version:1,project:payload.project,svg:payload.svg,png});if(raw.length>3000000)throw new Error('PAYLOAD_TOO_LARGE');
  const existing=locked_(()=>findSubmission5_(payload.requestId,requireSession_(token,ref).username));
  if(existing)return existing;
  const pointer=createBlob5_(raw);
  return locked_(()=>{const session=requireSession_(token,ref),duplicate=findSubmission5_(payload.requestId,session.username);if(duplicate)return duplicate;
   const sh=database_(),m=payload.meta||{};if(sh.getMaxColumns()<12)sh.insertColumnsAfter(sh.getMaxColumns(),12-sh.getMaxColumns());
   sh.getRange(1,12).setValue('作品資料指標');
   const row=[new Date(),safeCell_(session.username,128),payload.requestId,safeCell_(m.className,40),safeCell_(m.table,40),safeCell_(m.theme,120),safeCell_(m.preset,80),safeCell_(m.method,80),Math.max(0,Math.min(40,Number(m.motifCount)||0)),1,DRIVE_FORMAT5_,pointer];
   sh.getRange(sh.getLastRow()+1,1,1,row.length).setValues([row]);SpreadsheetApp.flush();return {ok:true,receipt:payload.requestId};});

 }catch(e){diagFailure_('SUBMIT',e,ref,started,task);const messages={SESSION_EXPIRED:'登入已逾時，請重新登入。',DATABASE_NOT_CONFIGURED:'教師尚未設定工作表。',INVALID_DATA:'作品格式不正確。',PAYLOAD_TOO_LARGE:'作品太大，請縮小底圖後重試。'};return {ok:false,code:Object.prototype.hasOwnProperty.call(messages,e.message)?e.message:'SAVE_FAILED',message:messages[e.message]||'儲存未完成，請重試。'};}
}

function findSubmission5_(id,username){const sh=database_(),last=sh.getLastRow();if(last<2)return null;const hit=sh.getRange(2,3,last-1,1).createTextFinder(id).matchEntireCell(true).findNext();if(!hit)return null;if(sh.getRange(hit.getRow(),2).getDisplayValue()!==username)throw Error('INVALID_DATA');return {ok:true,receipt:id,duplicate:true};}
