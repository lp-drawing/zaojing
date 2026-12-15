// Editor-only migration helpers, never callable by google.script.run.
// Original is read-only. Run only with old writes frozen and R52_READY not YES.
function migrateClasses51_(audit=false){
 const cfg=scope51_(),p=PropertiesService.getScriptProperties(),active=SpreadsheetApp.getActiveSpreadsheet();
 if(!active||active.getId()!==cfg.master||p.getProperty('R52_READY')==='YES')throw Error('MIGRATION_GUARD');
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const old=backupReader52_(cfg),d=old.getSheetByName('Drafts'),s=old.getSheetByName('Submissions');
  if(!d||!s||d.getRange(1,6).getValue()!=='帳戶索引'||s.getRange(1,11).getValue()!=='資料格式')throw Error('SOURCE_SCHEMA');
  const ds=d.getLastRow()>1?d.getRange(2,1,d.getLastRow()-1,6).getValues():[],ss=s.getLastRow()>1?s.getRange(2,1,s.getLastRow()-1,11).getValues():[];
  const drafts=ds.map((m,i)=>({type:'Drafts',row:i+2,m,key:normalizeAccount51_(m[0])})).filter(r=>r.key);
  if(new Set(drafts.map(r=>r.key)).size!==drafts.length)throw Error('SOURCE_DUPLICATE_ACCOUNT');
  const groups=new Map();
  ss.forEach((m,i)=>{if(!m[1]||!m[2])return;const task=/^任務二[｜|]/.test(String(m[5]))?2:/^任務五[｜|]/.test(String(m[5]))?5:4,key=normalizeAccount51_(m[1])+'|'+task;const a=groups.get(key)||[];a.push({type:'Submissions',row:i+2,m,task,key});groups.set(key,a);});
  const subs=[];for(const a of groups.values())a.sort((x,y)=>new Date(y.m[0])-new Date(x.m[0])||y.row-x.row).slice(0,3).reverse().forEach((r,i)=>{r.slot=i;subs.push(r);});
  const plan=drafts.concat(subs),signature=hash_(JSON.stringify([ds,ss])),k=audit?'R52_AUDIT':'R52_MIGRATION';
  let c=JSON.parse(p.getProperty(k)||'null')||{pos:0,signature,total:plan.length,archived:ss.filter(m=>m[2]).length-subs.length};
  if(c.signature!==signature||c.total!==plan.length)throw Error('SOURCE_CHANGED');
  if(audit){const m=JSON.parse(p.getProperty('R52_MIGRATION')||'null');if(!m||m.pos!==m.total||m.signature!==signature)throw Error('MIGRATION_NOT_COMPLETE');}
  for(let i=0,start=Date.now();i<12&&c.pos<plan.length&&(i===0||Date.now()-start<140000);i++){
   const r=plan[c.pos],draft=r.type==='Drafts',m=r.m,who=identity51_(m[draft?0:1]),target=classSheet51_(who,r.type,r.task),n=Number(m[draft?4:9]),src=draft?d:s,h=draft?6:11;
   if(!Number.isInteger(n)||n<1||n>301||n>src.getMaxColumns()-h)throw Error('SOURCE_SCHEMA');
   const raw=readStored5_(src.getRange(r.row,h+1,1,n).getValues()[0],draft?12000000:3000000);JSON.parse(raw);
   const key=draft?hash_(who.key):slotKey51_(who.key,r.task,r.slot),row=findKey51_(target,draft?6:17,key),pointerCol=draft?7:12;
   const expected=draft?[safeCell_(normalizeAccount51_(m[0]),128),m[1],m[2],m[3],1,key,null,safeCell_(who.name,100),safeCell_(who.cls,20),safeCell_(who.number,12)]:[...m.slice(0,9),1,DRIVE_FORMAT5_,null,safeCell_(who.name,100),safeCell_(who.number,12),r.task,r.slot+1,key];
   if(!draft&&who.cls)expected[3]=safeCell_(who.cls,20);
   if(row){
    const current=target.getRange(row,1,1,expected.length).getValues()[0];
    if(readBlob5_(current[pointerCol-1],draft?12000000:3000000)!==raw||String(current[draft?3:2])!==String(m[draft?3:2]))throw Error('TARGET_CONFLICT');
   }else{
    if(audit)throw Error('TARGET_MISSING');
    const ptr=createBlob5_(raw);if(readBlob5_(ptr,draft?12000000:3000000)!==raw)throw Error('VERIFY_BLOB');
    expected[pointerCol-1]=ptr;
    // Escape metadata strings from existing sheet; do not modify payload pointer.
    for(let j=0;j<expected.length;j++)if(j!==pointerCol-1&&typeof expected[j]==='string'&&/^[=+\-@\t\r\n]/.test(expected[j]))expected[j]="'"+expected[j];
    target.getRange(target.getLastRow()+1,1,1,expected.length).setValues([expected]);SpreadsheetApp.flush();
   }
   c.pos++;p.setProperty(k,JSON.stringify(c));
  }
  const done=c.pos===c.total;
  if(done&&audit){
   let actualD=0,actualS=0;for(const [k,id] of Object.entries(cfg.m)){const db=SpreadsheetApp.openById(id);if(k.endsWith('|Drafts'))actualD+=db.getSheetByName('Drafts').getLastRow()-1;else actualS+=db.getSheetByName('Submissions').getLastRow()-1;}
   if(actualD!==drafts.length||actualS!==subs.length)throw Error('COUNT_MISMATCH');
   c.verified=true;p.setProperty(k,JSON.stringify(c));
  }
  return {...c,done,drafts:drafts.length,submissions:subs.length};
 }finally{lock.releaseLock();}
}
// Explicit admin activation after audit, separate from migration.
function activateClasses51_(){const p=PropertiesService.getScriptProperties(),m=JSON.parse(p.getProperty('R52_MIGRATION')||'null'),a=JSON.parse(p.getProperty('R52_AUDIT')||'null');if(!m||!a||m.pos!==m.total||a.pos!==a.total||a.verified!==true||m.signature!==a.signature)throw Error('AUDIT_REQUIRED');p.setProperty('R52_READY','YES');}

// Read the independently verified R4.4 rescue backup. Never opens the original spreadsheet.
function backupReader52_(cfg){
 const id=PropertiesService.getScriptProperties().getProperty('R52_BACKUP_FOLDER_ID');
 if(!id||id===cfg.folder)throw Error('BACKUP_GUARD');
 const folder=DriveApp.getFolderById(id);
 function file(name){const it=folder.getFilesByName(name);if(!it.hasNext())throw Error('BACKUP_MISSING');const f=it.next();if(it.hasNext())throw Error('BACKUP_DUPLICATE');return f;}
 file('COMPLETE.txt');
 const manifest=JSON.parse(file('manifest.json').getBlob().getDataAsString('UTF-8'));
 if(manifest.sourceId!==cfg.source||!Array.isArray(manifest.sheets))throw Error('BACKUP_MANIFEST');
 const cache=new Map();
 function block(sheet,r,c){
  const name='S'+sheet.id+'_R'+r+'_C'+c+'.json.gz';
  if(cache.has(name))return cache.get(name);
  const b=JSON.parse(Utilities.ungzip(file(name).getBlob()).getDataAsString('UTF-8'));
  if(b.sheet!==sheet.name&&String(b.sheet)!==String(sheet.id))throw Error('BACKUP_BLOCK_SHEET');
  if(b.row!==r||b.col!==c||!Array.isArray(b.values)||b.values.length!==Math.min(10,sheet.rows-r+1)||b.values.some(v=>!Array.isArray(v)||v.length!==Math.min(8,sheet.cols-c+1)))throw Error('BACKUP_BLOCK_SHAPE');
  // Cache only narrow metadata blocks; avoid retaining large payload blocks.
  if(c===1&&cache.size<30)cache.set(name,b.values);
  return b.values;
 }
 function sheet(name){
  const matches=manifest.sheets.filter(s=>s.name===name);if(matches.length!==1)throw Error('BACKUP_MANIFEST');
  const s=matches[0];if(!Number.isInteger(s.rows)||!Number.isInteger(s.cols)||s.rows<1||s.cols<1)throw Error('BACKUP_MANIFEST');
  return {getLastRow:()=>s.rows,getMaxColumns:()=>s.cols,getRange(row,col,n=1,w=1){
   if(row<1||col<1||row+n-1>s.rows||col+w-1>s.cols)throw Error('BACKUP_RANGE');
   function values(){
    const out=Array.from({length:n},()=>Array(w));
    for(let r=1+Math.floor((row-1)/10)*10;r<row+n;r+=10)for(let c=1+Math.floor((col-1)/8)*8;c<col+w;c+=8){
     const b=block(s,r,c);
     for(let i=Math.max(row,r);i<Math.min(row+n,r+b.length);i++)for(let j=Math.max(col,c);j<Math.min(col+w,c+b[i-r].length);j++){
      const v=b[i-r][j-c];out[i-row][j-col]=v&&typeof v==='object'&&typeof v.date==='string'?new Date(v.date):v;
     }
    }return out;
   }
   return {getValues:values,getValue:()=>values()[0][0]};
  }};
 }
 return {getSheetByName:sheet};
}
