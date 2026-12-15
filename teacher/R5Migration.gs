// Teacher-only, standalone staging project. Requires TeacherGallery.gs in same project.
// Never writes the configured original. Run on fictitious data first.
// Separate explicit entry points: migrate, audit, rollback export, rollback audit.
const R5_TABLES_=[
 {name:'Submissions',header:['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式'],count:9,key:2,max:3000000},
 {name:'Drafts',header:['登入帳戶','最後儲存','目前任務','版本','資料分段數','帳戶索引'],count:4,key:5,max:12000000}
];
function r5MigrateNext(){return r5Batch_('MIGRATE');}
function r5AuditNext(){return r5Batch_('AUDIT');}
function r5RollbackNext(){return r5Batch_('ROLLBACK');}
function r5RollbackAuditNext(){return r5Batch_('ROLLBACK_AUDIT');}
function r5MigrationStatus(){const p=PropertiesService.getScriptProperties();return ['MIGRATE','AUDIT','ROLLBACK','ROLLBACK_AUDIT'].map(mode=>({mode,status:JSON.parse(p.getProperty('R5_CURSOR_'+mode)||'null')}));}
function r5Config_(mode){
 const p=PropertiesService.getScriptProperties(),original=p.getProperty('R5_SOURCE_ID'),stage=p.getProperty('R5_DEST_ID'),folder=p.getProperty('R5_FOLDER_ID'),rollback=p.getProperty('R5_ROLLBACK_ID');
 const back=mode.startsWith('ROLLBACK'),audit=mode.endsWith('AUDIT');
 if(!original||!stage||!folder||original===stage||(back&&(!rollback||rollback===original||rollback===stage)))throw Error('R5_CONFIG');
 const source=back?stage:original,dest=back?rollback:stage;
 // Run ONLY from the new target spreadsheet-bound script, not from production.
 const active=SpreadsheetApp.getActiveSpreadsheet();
 if(!active||active.getId()!==dest)throw Error('R5_WRONG_ACTIVE_SHEET');
 if(p.getProperty('R5_ALLOW_COPY')!=='YES')throw Error('R5_COPY_NOT_ENABLED');
 return {p,source,dest,folder,back,audit};
}
function r5Sheet_(ss,t,create){
 let sh=ss.getSheetByName(t.name);
 if(!sh&&create){sh=ss.insertSheet(t.name);sh.getRange(1,1,1,t.header.length).setValues([t.header]);sh.setFrozenRows(1);}
 if(!sh||!t.header.every((v,i)=>sh.getRange(1,i+1).getDisplayValue()===v))throw Error('R5_SCHEMA_'+t.name);
 return sh;
}
function r5Record_(sh,t,row){
 const h=t.header.length,m=sh.getRange(row,1,1,h).getValues()[0],n=Number(m[t.count]);
 if(!m[t.key]||!Number.isInteger(n)||n<1||n>sh.getMaxColumns()-h||n>301)throw Error('R5_ROW_SCHEMA');
 const raw=galleryReadStored5_(sh.getRange(row,h+1,1,n).getValues()[0],t.max);
 JSON.parse(raw);
 return {m,raw,digest:galleryHash5_(raw)};
}
function r5KeyRow_(sh,t,key){const n=sh.getLastRow()-1;if(n<1)return 0;const hits=sh.getRange(2,t.key+1,n,1).createTextFinder(String(key)).matchEntireCell(true).findAll();if(hits.length>1)throw Error('R5_DUPLICATE_KEY');return hits.length?hits[0].getRow():0;}
function r5Same_(a,b,t){return a.digest===b.digest&&a.m.every((v,i)=>i===t.count||(t.name==='Submissions'&&i===10)||String(v)===String(b.m[i]));}
function r5Chunks_(raw){const a=[];for(let i=0;i<raw.length;){let end=Math.min(i+40000,raw.length);if(end<raw.length&&/[\uD800-\uDBFF]/.test(raw[end-1]))end--;a.push('~'+raw.slice(i,end));i=end;}return a;}
function r5Write_(cfg,sh,t,r){
 const m=r.m.slice();let cells;
 if(cfg.back){cells=r5Chunks_(r.raw);if(t.name==='Submissions')m[10]='JSON+SVG+PNG v1';}
 else {const file=DriveApp.getFolderById(cfg.folder).createFile(Utilities.gzip(Utilities.newBlob(r.raw,'application/json','payload.json'),'zaojing-r5-'+Utilities.getUuid()+'.json.gz'));cells=['@drive5:'+file.getId()+':'+r.digest+':'+r.raw.length];if(galleryReadStored5_(cells,t.max)!==r.raw)throw Error('R5_VERIFY_BLOB');if(t.name==='Submissions')m[10]='JSON+SVG+PNG gzip R5';}
 m[t.count]=cells.length;const values=m.concat(cells);
 // Prevent formula injection when transferring values returned by getValues.
 for(let i=0;i<m.length;i++)if(typeof values[i]==='string'&&/^[=+\-@\t\r\n]/.test(values[i]))values[i]="'"+values[i];
 if(sh.getMaxColumns()<values.length)sh.insertColumnsAfter(sh.getMaxColumns(),values.length-sh.getMaxColumns());
 const row=sh.getLastRow()+1;sh.getRange(row,1,1,values.length).setValues([values]);SpreadsheetApp.flush();
 if(!r5Same_(r,r5Record_(sh,t,row),t))throw Error('R5_VERIFY_ROW');
}
function r5Batch_(mode){
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const cfg=r5Config_(mode),src=SpreadsheetApp.openById(cfg.source),dst=SpreadsheetApp.openById(cfg.dest),key='R5_CURSOR_'+mode;
  let c=JSON.parse(cfg.p.getProperty(key)||'null');
  const counts=R5_TABLES_.map(t=>r5Sheet_(src,t,false).getLastRow());
  if(!c)c={source:cfg.source,dest:cfg.dest,counts,table:0,row:2,checked:0,done:false};
  if(c.source!==cfg.source||c.dest!==cfg.dest||String(c.counts)!==String(counts))throw Error('R5_SOURCE_CHANGED_RESET_CURSOR_AFTER_REVIEW');
  if(c.done)return c;
  let budget=3;
  while(c.table<R5_TABLES_.length&&budget>0){
   const t=R5_TABLES_[c.table],s=r5Sheet_(src,t,false),d=r5Sheet_(dst,t,!cfg.audit);
   if(c.row>counts[c.table]){
    if(d.getLastRow()!==counts[c.table])throw Error('R5_TARGET_COUNT_MISMATCH');
    c.table++;c.row=2;continue;
   }
   const r=r5Record_(s,t,c.row),target=r5KeyRow_(d,t,r.m[t.key]);
   if(target){if(!r5Same_(r,r5Record_(d,t,target),t))throw Error('R5_TARGET_CONFLICT');}
   else{if(cfg.audit)throw Error('R5_TARGET_MISSING');r5Write_(cfg,d,t,r);}
   c.row++;c.checked++;budget--;cfg.p.setProperty(key,JSON.stringify(c));
  }
  c.done=c.table>=R5_TABLES_.length;cfg.p.setProperty(key,JSON.stringify(c));return c;
 }finally{lock.releaseLock();}
}
