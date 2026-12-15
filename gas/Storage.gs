// R5.0 isolated staging storage. No real IDs belong in source control.
const DRIVE_FORMAT5_='JSON+SVG+PNG gzip R5';
function storageConfig5_(){
 const p=PropertiesService.getScriptProperties(),db=p.getProperty('DB_ID'),dest=p.getProperty('R5_DEST_ID'),source=p.getProperty('R5_SOURCE_ID'),folder=p.getProperty('R5_FOLDER_ID');
 if(!db||!dest||db!==dest||!source||source===dest||!folder)throw Error('STORAGE_NOT_CONFIGURED');
 return {dest,source,folder};
}
function pointer5_(s){const m=typeof s==='string'&&s.match(/^@drive5:([A-Za-z0-9_-]{10,}):([A-Za-z0-9_-]{43}):(\d{1,8})$/);return m?{id:m[1],digest:m[2],length:Number(m[3])}:null;}
function createBlob5_(raw){
 const cfg=storageConfig5_(),digest=hash_(raw),name='zaojing-r5-'+Utilities.getUuid()+'.json.gz';
 const blob=Utilities.gzip(Utilities.newBlob(raw,'application/json','payload.json'),name);
 const file=DriveApp.getFolderById(cfg.folder).createFile(blob);
 return '@drive5:'+file.getId()+':'+digest+':'+raw.length;
}
function readBlob5_(pointer,max){
 const p=pointer5_(pointer);if(!p||p.length<1||p.length>max)throw Error('STORAGE_POINTER');
 const cfg=storageConfig5_(),file=DriveApp.getFileById(p.id),parents=file.getParents();let inside=false;
 while(parents.hasNext())if(parents.next().getId()===cfg.folder)inside=true;
 if(!inside||file.isTrashed())throw Error('STORAGE_POINTER');
 const raw=Utilities.ungzip(file.getBlob()).getDataAsString('UTF-8');
 if(raw.length!==p.length||hash_(raw)!==p.digest)throw Error('STORAGE_INTEGRITY');
 return raw;
}
function readStored5_(cells,max){
 if(cells.length===1&&pointer5_(cells[0]))return readBlob5_(cells[0],max);
 const raw=cells.map(v=>{if(typeof v!=='string'||v[0]!=='~')throw Error('STORAGE_SCHEMA');return v.slice(1);}).join('');
 if(!raw||raw.length>max)throw Error('STORAGE_SCHEMA');return raw;
}
// Files are immutable. Do not delete old blobs on the request path: a reader may
// still hold the previous pointer. Review orphan/obsolete blobs during maintenance.
