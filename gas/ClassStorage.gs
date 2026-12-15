// Private roster and class routing. No real IDs/names in GitHub.
const CLASS_HEADERS51_=['登入帳戶','姓名','班別','學號'];
const DRAFT_HEADERS51_=['登入帳戶','最後儲存','目前任務','版本','資料分段數','帳戶索引','作品資料指標','姓名','班別','學號'];
const SUB_HEADERS51_=['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式','作品資料指標','姓名','學號','任務','作品槽','作品索引'];
function normalizeAccount51_(s){return String(s||'').trim();}
function scope51_(){
 const p=PropertiesService.getScriptProperties(),master=p.getProperty('R52_MASTER_ID'),source=p.getProperty('R5_SOURCE_ID'),folder=p.getProperty('R5_FOLDER_ID'),m=JSON.parse(p.getProperty('R52_ROUTES')||'{}');
 if(!master||!source||!folder||master===source||!m['UNMATCHED|Drafts']||Object.values(m).some(id=>!id||id===source||id===master)||new Set(Object.values(m)).size!==Object.keys(m).length)throw Error('STORAGE_NOT_CONFIGURED');
 return {master,source,folder,m};
}
function identity51_(username){
 const cfg=scope51_(),key=normalizeAccount51_(username),cache=CacheService.getScriptCache(),ck='roster52:'+hash_(key);
 let cached;try{cached=JSON.parse(cache.get(ck)||'null');}catch(_){}
 if(cached&&cached.key===key&&cfg.m[cached.bucket+'|Drafts']===cached.id)return cached;
 const sh=SpreadsheetApp.openById(cfg.master).getSheetByName('Roster');if(!sh)throw Error('ROSTER_NOT_CONFIGURED');
 const n=sh.getLastRow();let matches=[];
 if(n>1)matches=sh.getRange(2,1,n-1,4).getDisplayValues().filter(r=>normalizeAccount51_(r[0])===key);
 if(matches.length>1)throw Error('ROSTER_DUPLICATE');
 const r=matches[0],cls=r?String(r[2]).trim().toUpperCase():'',bucket=cls&&Object.prototype.hasOwnProperty.call(cfg.m,cls+'|Drafts')?cls:'UNMATCHED';
 const identity={key,username,name:r?String(r[1]).trim():'未配對',cls,number:r?String(r[3]).trim():'',bucket,id:cfg.m[bucket+'|Drafts']};
 try{cache.put(ck,JSON.stringify(identity),120);}catch(_){}return identity;
}
function classSheet51_(identity,tab,task){
 const cfg=scope51_();if(cfg.m[identity.bucket+'|Drafts']!==identity.id)throw Error('STORAGE_NOT_CONFIGURED');
 const sh=SpreadsheetApp.openById(cfg.m[identity.bucket+'|'+(tab==='Drafts'?'Drafts':task)]).getSheetByName(tab),headers=tab==='Drafts'?DRAFT_HEADERS51_:SUB_HEADERS51_;
 if(!sh||sh.getRange(1,1,1,headers.length).getDisplayValues()[0].join('|')!==headers.join('|'))throw Error('CLASS_SCHEMA');
 return sh;
}
function findKey51_(sh,col,key){const n=sh.getLastRow();if(n<2)return 0;const hits=sh.getRange(2,col,n-1,1).createTextFinder(key).matchEntireCell(true).findAll();if(hits.length>1)throw Error('DUPLICATE_INDEX');return hits.length?hits[0].getRow():0;}
function slotKey51_(account,task,slot){if(![2,4,5].includes(task)||!Number.isInteger(slot)||slot<0||slot>2)throw Error('INVALID_DATA');return hash_(normalizeAccount51_(account)+'|'+task+'|'+slot);}
function retire51_(pointer){const p=pointer5_(pointer);if(!p)return;try{const f=DriveApp.getFileById(p.id),parents=f.getParents(),folder=scope51_().folder;let inside=false;while(parents.hasNext())if(parents.next().getId()===folder)inside=true;if(inside&&!f.isTrashed())f.setTrashed(true);}catch(_){console.warn('R51_OLD_FILE_RETAINED');}}
// For teacher-only setup, run a temporary editor wrapper calling setupClasses51_.
// MASTER and SOURCE must be separate. Creates only new class spreadsheets.
function setupClasses51_(){
 const p=PropertiesService.getScriptProperties(),master=p.getProperty('R52_MASTER_ID'),source=p.getProperty('R5_SOURCE_ID'),folder=p.getProperty('R5_FOLDER_ID');
 if(!master||!source||master===source||!folder||p.getProperty('R52_READY')==='YES')throw Error('SETUP_GUARD');
 const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss||ss.getId()!==master)throw Error('SETUP_GUARD');
 const roster=ss.getSheetByName('Roster');
 if(!roster||roster.getRange(1,1,1,4).getDisplayValues()[0].join('|')!==CLASS_HEADERS51_.join('|'))throw Error('ROSTER_SCHEMA');
 const rows=roster.getLastRow()>1?roster.getRange(2,1,roster.getLastRow()-1,4).getDisplayValues().filter(r=>r.some(Boolean)):[];
 const accounts=rows.map(r=>normalizeAccount51_(r[0]));
 if(!rows.length||new Set(accounts).size!==accounts.length||rows.some(r=>!normalizeAccount51_(r[0])||!r[1].trim()||!r[3].trim()||!/^[1-6][A-Z]{1,3}$/.test(r[2].trim().toUpperCase())))throw Error('ROSTER_SCHEMA');
 const classes=Array.from(new Set(rows.map(r=>r[2].trim().toUpperCase()).concat('UNMATCHED'))).sort();
 const dest=DriveApp.getFolderById(folder),map=JSON.parse(p.getProperty('R52_ROUTES')||'{}'),links=ss.getSheetByName('Databases')||ss.insertSheet('Databases');
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  Object.assign(map,JSON.parse(p.getProperty('R52_ROUTES')||'{}'));
  let created=0;
  for(const c of classes)for(const kind of ['Drafts',2,4,5]){
   const k=c+'|'+kind;if(map[k])continue;if(created>=4)continue;
   const db=SpreadsheetApp.create('藻井 R5.2｜'+c+'｜'+(kind==='Drafts'?'雲端進度':'任務 '+kind)),sh=db.getSheets()[0],h=kind==='Drafts'?DRAFT_HEADERS51_:SUB_HEADERS51_;
   sh.setName(kind==='Drafts'?'Drafts':'Submissions');sh.getRange(1,1,1,h.length).setValues([h]);sh.setFrozenRows(1);
   DriveApp.getFileById(db.getId()).moveTo(dest);map[k]=db.getId();p.setProperty('R52_ROUTES',JSON.stringify(map));created++;
  }
  const list=[['班別','用途','資料庫網址'],...Object.entries(map).map(([k,id])=>{const [c,t]=k.split('|');return [c,t,'https://docs.google.com/spreadsheets/d/'+id+'/edit'];})];
  links.getRange(1,1,list.length,3).setValues(list);links.setFrozenRows(1);
  return {created,total:Object.keys(map).length,expected:classes.length*4,done:classes.every(c=>['Drafts',2,4,5].every(k=>map[c+'|'+k]))};
 }finally{lock.releaseLock();}
}
function ready51_(){if(PropertiesService.getScriptProperties().getProperty('R52_READY')!=='YES')throw Error('MIGRATION_NOT_READY');}

function installSessionCleanup51_(){if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='cleanupSessions51_'))ScriptApp.newTrigger('cleanupSessions51_').timeBased().everyHours(1).create();}
