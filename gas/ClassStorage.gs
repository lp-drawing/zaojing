// Private roster and class routing. No real IDs/names in GitHub.
const CLASS_HEADERS51_=['登入帳戶','姓名','班別','學號'];
const DRAFT_HEADERS51_=['登入帳戶','最後儲存','目前任務','版本','資料分段數','帳戶索引','作品資料指標','姓名','班別','學號'];
const SUB_HEADERS51_=['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式','作品資料指標','姓名','學號','任務','作品槽','作品索引'];
function normalizeAccount51_(s){return String(s||'').trim();}
function scope51_(){
 const p=PropertiesService.getScriptProperties(),master=p.getProperty('R51_MASTER_ID'),source=p.getProperty('R5_SOURCE_ID'),folder=p.getProperty('R5_FOLDER_ID'),m=JSON.parse(p.getProperty('R51_CLASSES')||'{}');
 if(!master||!source||!folder||master===source||!m.UNMATCHED||Object.values(m).some(id=>!id||id===source||id===master)||new Set(Object.values(m)).size!==Object.keys(m).length)throw Error('STORAGE_NOT_CONFIGURED');
 return {master,source,folder,m};
}
function identity51_(username){
 const cfg=scope51_(),key=normalizeAccount51_(username),cache=CacheService.getScriptCache(),ck='roster51:'+hash_(key);
 let cached;try{cached=JSON.parse(cache.get(ck)||'null');}catch(_){}
 if(cached&&cached.key===key&&cfg.m[cached.bucket]===cached.id)return cached;
 const sh=SpreadsheetApp.openById(cfg.master).getSheetByName('Roster');if(!sh)throw Error('ROSTER_NOT_CONFIGURED');
 const n=sh.getLastRow();let matches=[];
 if(n>1)matches=sh.getRange(2,1,n-1,4).getDisplayValues().filter(r=>normalizeAccount51_(r[0])===key);
 if(matches.length>1)throw Error('ROSTER_DUPLICATE');
 const r=matches[0],cls=r?String(r[2]).trim().toUpperCase():'',bucket=cls&&Object.prototype.hasOwnProperty.call(cfg.m,cls)?cls:'UNMATCHED';
 const identity={key,username,name:r?String(r[1]).trim():'未配對',cls,number:r?String(r[3]).trim():'',bucket,id:cfg.m[bucket]};
 try{cache.put(ck,JSON.stringify(identity),120);}catch(_){}return identity;
}
function classSheet51_(identity,tab){
 const cfg=scope51_();if(cfg.m[identity.bucket]!==identity.id)throw Error('STORAGE_NOT_CONFIGURED');
 const sh=SpreadsheetApp.openById(identity.id).getSheetByName(tab),headers=tab==='Drafts'?DRAFT_HEADERS51_:SUB_HEADERS51_;
 if(!sh||sh.getRange(1,1,1,headers.length).getDisplayValues()[0].join('|')!==headers.join('|'))throw Error('CLASS_SCHEMA');
 return sh;
}
function findKey51_(sh,col,key){const n=sh.getLastRow();if(n<2)return 0;const hits=sh.getRange(2,col,n-1,1).createTextFinder(key).matchEntireCell(true).findAll();if(hits.length>1)throw Error('DUPLICATE_INDEX');return hits.length?hits[0].getRow():0;}
function slotKey51_(account,task,slot){if(![2,4,5].includes(task)||!Number.isInteger(slot)||slot<0||slot>2)throw Error('INVALID_DATA');return hash_(normalizeAccount51_(account)+'|'+task+'|'+slot);}
function retire51_(pointer){const p=pointer5_(pointer);if(!p)return;try{const f=DriveApp.getFileById(p.id),parents=f.getParents(),folder=scope51_().folder;let inside=false;while(parents.hasNext())if(parents.next().getId()===folder)inside=true;if(inside&&!f.isTrashed())f.setTrashed(true);}catch(_){console.warn('R51_OLD_FILE_RETAINED');}}
// For teacher-only setup, run a temporary editor wrapper calling setupClasses51_.
// MASTER and SOURCE must be separate. Creates only new class spreadsheets.
function setupClasses51_(){
 const p=PropertiesService.getScriptProperties(),master=p.getProperty('R51_MASTER_ID'),source=p.getProperty('R5_SOURCE_ID'),folder=p.getProperty('R5_FOLDER_ID');
 if(!master||!source||master===source||!folder||p.getProperty('R51_CLASSES'))throw Error('SETUP_GUARD');
 const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss||ss.getId()!==master)throw Error('SETUP_GUARD');
 const roster=ss.getSheetByName('Roster')||ss.insertSheet('Roster');
 if(!roster.getLastRow()){roster.getRange(1,1,1,4).setValues([CLASS_HEADERS51_]);roster.setFrozenRows(1);}
 if(roster.getRange(1,1,1,4).getDisplayValues()[0].join('|')!==CLASS_HEADERS51_.join('|'))throw Error('ROSTER_SCHEMA');
 const classes=Array.from(new Set(['2A','2B','2C','2D','UNMATCHED'].concat(roster.getLastRow()>1?roster.getRange(2,3,roster.getLastRow()-1,1).getDisplayValues().flat().map(v=>v.trim().toUpperCase()).filter(v=>/^[1-6][A-Z]{1,3}$/.test(v)):[])));
 const dest=DriveApp.getFolderById(folder),map={};const links=ss.getSheetByName('Classes')||ss.insertSheet('Classes');
 if(links.getLastRow())throw Error('SETUP_GUARD');
 links.appendRow(['班別','資料庫網址']);
 for(const c of classes){
  const db=SpreadsheetApp.create('藻井 R5.1｜'+(c==='UNMATCHED'?'未配對':c)),sub=db.getSheets()[0];sub.setName('Submissions');
  const draft=db.insertSheet('Drafts');for(const [sh,h] of [[sub,SUB_HEADERS51_],[draft,DRAFT_HEADERS51_]]){sh.getRange(1,1,1,h.length).setValues([h]);sh.setFrozenRows(1);}
  DriveApp.getFileById(db.getId()).moveTo(dest);map[c]=db.getId();links.appendRow([c,db.getUrl()]);
 }
 p.setProperty('R51_CLASSES',JSON.stringify(map));return map;
}
function ready51_(){if(PropertiesService.getScriptProperties().getProperty('R51_READY')!=='YES')throw Error('MIGRATION_NOT_READY');}

function installSessionCleanup51_(){if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='cleanupSessions51_'))ScriptApp.newTrigger('cleanupSessions51_').timeBased().everyHours(1).create();}
