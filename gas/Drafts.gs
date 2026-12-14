// R3: one latest draft per authenticated account; separate from formal submissions.
function draftSheet_(){
 const ss=database_().getParent();let sh=ss.getSheetByName('Drafts');
 if(!sh){sh=ss.insertSheet('Drafts');sh.getRange(1,1,1,6).setValues([['登入帳戶','最後儲存','目前任務','版本','資料分段數','帳戶索引']]);sh.setFrozenRows(1);sh.getRange('B:B').setNumberFormat('yyyy-mm-dd hh:mm:ss');}
 if(sh.getRange(1,6).getValue()!=='帳戶索引')throw Error('DRAFT_SCHEMA');
 return sh;
}
function draftRow_(sh,key){const n=sh.getLastRow();if(n<2)return 0;const hit=sh.getRange(2,6,n-1,1).createTextFinder(key).matchEntireCell(true).findNext();return hit?hit.getRow():0;}
function loadDraft(token,ref){
 const started=Date.now();
 try{return locked_(()=>{const s=requireSession_(token,ref),sh=draftSheet_(),row=draftRow_(sh,hash_(s.username));if(!row)return {ok:true,revision:0};const m=sh.getRange(row,1,1,6).getValues()[0],n=Number(m[4]);if(!Number.isInteger(n)||n<1||n>sh.getMaxColumns()-6)throw Error('DRAFT_SCHEMA');const raw=sh.getRange(row,7,1,n).getValues()[0].map(v=>{if(typeof v!=='string'||v[0]!=='~')throw Error('DRAFT_SCHEMA');return v.slice(1);}).join('');return {ok:true,revision:Number(m[3]),savedAt:new Date(m[1]).getTime(),raw};});}catch(e){diagFailure_('LOAD',e,ref,started,'');return {ok:false,code:e.message==='SESSION_EXPIRED'?'SESSION_EXPIRED':'LOAD_FAILED',message:'未能讀取雲端進度，請重試。'};}
}
// Keep the legacy active-work payload and validate optional inactive work slots.
function validDraftSlots38_(s){
 if(s==null)return true;
 if(!s.index||!s.banks)return false;
 for(const task of ['practice','motifs','color']){
   const i=s.index[task],b=s.banks[task];
   if(!Number.isInteger(i)||i<0||i>2||!Array.isArray(b)||b.length!==3||b[i]!==null)return false;
   for(const v of b){
     if(v===null)continue;
     if(!v||typeof v!=='object'||Array.isArray(v))return false;
     if(task==='practice'&&(!Array.isArray(v.layers)||v.layers.length<3||v.layers.length>4))return false;
     if(task==='motifs'&&(!Array.isArray(v.layers)||v.layers.length<1||v.layers.length>4||!Array.isArray(v.stamps)||v.stamps.length>40))return false;
     if(task==='color'&&v.paint!==null&&(!v.paint||typeof v.paint.base!=='string'||typeof v.paint.image!=='string'))return false;
   }
 }
 return true;
}
function saveDraft(token,raw,revision,ref,task){
 const started=Date.now();
 try{requireSession_(token,ref);if(typeof raw!=='string'||raw.length>12000000||!Number.isInteger(revision)||revision<0)throw Error('INVALID_DRAFT');const d=JSON.parse(raw);if(d.version!==1||!['observe','practice','geometry','motifs','color'].includes(d.page)||!d.personal||!d.project||!Array.isArray(d.project.layers)||!Array.isArray(d.project.stamps)||d.project.layers.length>4||d.project.stamps.length>40||!validDraftSlots38_(d.slots38))throw Error('INVALID_DRAFT');
 return locked_(()=>{const s=requireSession_(token,ref),sh=draftSheet_(),key=hash_(s.username),row=draftRow_(sh,key),old=row?Number(sh.getRange(row,4).getValue()):0;if(old!==revision)return {ok:false,code:'CONFLICT',message:'另一部裝置已更新進度，請保留本頁並通知老師。'};const pieces=chunks_(raw),prev=row?Number(sh.getRange(row,5).getValue()):0,width=6+Math.max(pieces.length,prev);if(sh.getMaxColumns()<width)sh.insertColumnsAfter(sh.getMaxColumns(),width-sh.getMaxColumns());const now=new Date(),values=[safeCell_(s.username,128),now,d.page,old+1,pieces.length,key,...pieces];while(values.length<width)values.push('');sh.getRange(row||sh.getLastRow()+1,1,1,width).setValues([values]);SpreadsheetApp.flush();return {ok:true,revision:old+1,savedAt:now.getTime()};});
 }catch(e){diagFailure_('SAVE',e,ref,started,task);return {ok:false,code:e.message==='SESSION_EXPIRED'?'SESSION_EXPIRED':e.message==='INVALID_DRAFT'?'INVALID_DRAFT':'SAVE_FAILED',message:e.message==='INVALID_DRAFT'?'進度格式不符或超過容量，請通知老師。':'雲端儲存未成功，請重試。'};}
}
