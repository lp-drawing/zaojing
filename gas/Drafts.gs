// R3: one latest draft per authenticated account; separate from formal submissions.
function draftRow_(sh,key){return findKey51_(sh,6,key);}
function loadDraft(token,ref){
 const started=Date.now();
 try{
  ready51_();const s=requireSession_(token,ref),who=identity51_(s.username),sh=classSheet51_(who,'Drafts');
  const get=()=>locked_(()=>{const row=draftRow_(sh,hash_(who.key));if(!row)return null;const m=sh.getRange(row,1,1,6).getValues()[0],n=Number(m[4]);if(!Number.isInteger(n)||n<1||n>sh.getMaxColumns()-6)throw Error('DRAFT_SCHEMA');return {revision:Number(m[3]),savedAt:new Date(m[1]).getTime(),cells:sh.getRange(row,7,1,n).getValues()[0]};});
  let data=get();if(!data)return {ok:true,revision:0};
  let raw;try{raw=readStored5_(data.cells,12000000);}catch(e){const newer=get();if(!newer||newer.revision===data.revision)throw e;data=newer;raw=readStored5_(data.cells,12000000);}
  diagLog_('LOAD','OK',ref,{elapsedMs:Date.now()-started},false);return {ok:true,revision:data.revision,savedAt:data.savedAt,raw};
 }catch(e){diagFailure_('LOAD',e,ref,started,'');return {ok:false,code:e.message==='SESSION_EXPIRED'?'SESSION_EXPIRED':'LOAD_FAILED',message:'未能讀取雲端進度，請重試。'};}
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
 try{ready51_();requireSession_(token,ref);if(typeof raw!=='string'||raw.length>12000000||!Number.isInteger(revision)||revision<0)throw Error('INVALID_DRAFT');const d=JSON.parse(raw);if(d.version!==1||!['observe','practice','geometry','motifs','color'].includes(d.page)||!d.personal||!d.project||!Array.isArray(d.project.layers)||!Array.isArray(d.project.stamps)||d.project.layers.length>4||d.project.stamps.length>40||!validDraftSlots38_(d.slots38))throw Error('INVALID_DRAFT');
 const digest=hash_(raw),who=identity51_(requireSession_(token,ref).username),sh=classSheet51_(who,'Drafts');
 const before=locked_(()=>{const session=requireSession_(token,ref);return draftState5_(who,sh);});
 if(before.pointer&&before.pointer.digest===digest&&(before.revision===revision||before.revision===revision+1))return {ok:true,revision:before.revision,savedAt:before.savedAt};
 if(before.revision!==revision)return draftConflict5_();
 // Upload outside the shared script lock; only the index transaction is locked.
 const pointer=createBlob5_(raw);
 const result=locked_(()=>{const s=requireSession_(token,ref),state=draftState5_(who,sh);
  if(state.pointer&&state.pointer.digest===digest&&(state.revision===revision||state.revision===revision+1))return {ok:true,revision:state.revision,savedAt:state.savedAt};
  if(state.revision!==revision)return draftConflict5_();
  const now=new Date(),width=10;
  const values=[safeCell_(s.username,128),now,d.page,revision+1,1,state.key,pointer,safeCell_(who.name,100),safeCell_(who.cls,20),safeCell_(who.number,12)];
  sh.getRange(state.row||sh.getLastRow()+1,1,1,width).setValues([values]);SpreadsheetApp.flush();
  return {ok:true,revision:revision+1,savedAt:now.getTime(),old:state.rawPointer,committed:true};});
 if(result.committed)retire51_(result.old);else retire51_(pointer);delete result.old;delete result.committed;diagLog_('SAVE',result.ok?'OK':'CONFLICT',ref,{elapsedMs:Date.now()-started,task:diagChoice_(task,['observe','practice','geometry','motifs','color'])},false);return result;

 }catch(e){diagFailure_('SAVE',e,ref,started,task);return {ok:false,code:e.message==='SESSION_EXPIRED'?'SESSION_EXPIRED':e.message==='INVALID_DRAFT'?'INVALID_DRAFT':'SAVE_FAILED',message:e.message==='INVALID_DRAFT'?'進度格式不符或超過容量，請通知老師。':'雲端儲存未成功，請重試。'};}
}

function draftConflict5_(){return {ok:false,code:'CONFLICT',message:'另一部裝置已更新進度，請保留本頁並通知老師。'};}
function draftState5_(who,sh){const key=hash_(who.key),row=draftRow_(sh,key);
 if(!row)return {sh,key,row:0,revision:0,count:0,pointer:null};
 const m=sh.getRange(row,1,1,7).getValues()[0],count=Number(m[4]),revision=Number(m[3]);
 if(!Number.isInteger(count)||count<1||count>sh.getMaxColumns()-6||!Number.isInteger(revision)||revision<0)throw Error('DRAFT_SCHEMA');
 return {sh,key,row,count,revision,savedAt:new Date(m[1]).getTime(),rawPointer:m[6],pointer:count===1?pointer5_(m[6]):null};
}
