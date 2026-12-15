const HEADERS_=['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式'];
function safeCell_(v,n){const s=typeof v==='string'?v.trim().slice(0,n):'';return /^[=+\-@\t\r\n]/.test(s)?"'"+s:s;}
function chunks_(s){const a=[];for(let i=0;i<s.length;){let e=Math.min(i+40000,s.length);if(e<s.length&&/[\uD800-\uDBFF]/.test(s.charAt(e-1)))e--;a.push('~'+s.slice(i,e));i=e;}return a;}
function submitDesign(token,payload,ref,task,slot){
 const started=Date.now();
 try{
  ready51_();const session=requireSession_(token,ref),who=identity51_(session.username),taskNo={practice:2,motifs:4,color:5}[task],key=slotKey51_(who.key,taskNo,slot),sh=classSheet51_(who,'Submissions',taskNo);
  if(!payload||! /^[a-f0-9-]{36}$/i.test(payload.requestId||'')||!payload.project||!Array.isArray(payload.project.layers)||!Array.isArray(payload.project.stamps)||payload.project.layers.length>4||payload.project.stamps.length>40||typeof payload.svg!=='string'||!/^<svg[\s>]/.test(payload.svg))throw new Error('INVALID_DATA');
  const png=payload.png||'';if(typeof png!=='string'||(png&&!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png)))throw new Error('INVALID_DATA');
  const raw=JSON.stringify({version:1,project:payload.project,svg:payload.svg,png});if(raw.length>3000000)throw new Error('PAYLOAD_TOO_LARGE');
  const existing=locked_(()=>findSubmission51_(sh,key,payload.requestId));
  if(existing)return existing;
  const pointer=createBlob5_(raw);
  const result=locked_(()=>{requireSession_(token,ref);const existing=findSubmission51_(sh,key,payload.requestId);if(existing)return existing;
   const m=payload.meta||{},oldRow=findKey51_(sh,17,key),old=oldRow?sh.getRange(oldRow,12).getValue():'';
   const row=[new Date(),safeCell_(session.username,128),payload.requestId,safeCell_(who.cls||"未配對",40),safeCell_(m.table,40),safeCell_(m.theme,120),safeCell_(m.preset,80),safeCell_(m.method,80),Math.max(0,Math.min(40,Number(m.motifCount)||0)),1,DRIVE_FORMAT5_,pointer,safeCell_(who.name,100),safeCell_(who.number,12),taskNo,slot+1,key];
   sh.getRange(oldRow||sh.getLastRow()+1,1,1,row.length).setValues([row]);SpreadsheetApp.flush();return {ok:true,receipt:payload.requestId,old,committed:true};});
  if(result.committed)retire51_(result.old);else retire51_(pointer);delete result.old;delete result.committed;diagLog_('SUBMIT','OK',ref,{elapsedMs:Date.now()-started,task:diagChoice_(task,['practice','motifs','color'])},false);return result;

 }catch(e){diagFailure_('SUBMIT',e,ref,started,task);const messages={SESSION_EXPIRED:'登入已逾時，請重新登入。',DATABASE_NOT_CONFIGURED:'教師尚未設定工作表。',INVALID_DATA:'作品格式不正確。',PAYLOAD_TOO_LARGE:'作品太大，請縮小底圖後重試。'};return {ok:false,code:Object.prototype.hasOwnProperty.call(messages,e.message)?e.message:'SAVE_FAILED',message:messages[e.message]||'儲存未完成，請重試。'};}
}

function findSubmission51_(sh,key,id){const row=findKey51_(sh,17,key);return row&&sh.getRange(row,3).getValue()===id?{ok:true,receipt:id,duplicate:true}:null;}
