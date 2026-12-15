const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),zlib=require('node:zlib');
const read=p=>fs.readFileSync(p,'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('base64url');
const props={R52_MASTER_ID:'stage',R52_ROUTES:JSON.stringify({'UNMATCHED|Drafts':'unknown', '2A|Drafts':'classA'}),R5_SOURCE_ID:'fake-source',R5_FOLDER_ID:'private-folder'};
const propertyService={getProperty:k=>props[k]??null,setProperty:(k,v)=>props[k]=v};
const files=new Map();let seq=0;const blob=b=>({bytes:Buffer.from(b),getDataAsString(){return this.bytes.toString('utf8')}});
const context=vm.createContext({hash_:hash,PropertiesService:{getScriptProperties:()=>propertyService},Utilities:{
 getUuid:()=>String(++seq),newBlob:s=>blob(s),gzip:b=>blob(zlib.gzipSync(b.bytes)),ungzip:b=>blob(zlib.gunzipSync(b.bytes)),
 base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),computeDigest:(_,s)=>crypto.createHash('sha256').update(s).digest(),DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1}
},DriveApp:{getFolderById:folder=>({createFile(b){const id='fakefile000'+(++seq);const f={folder,trashed:false,b,getId:()=>id,getBlob(){return this.b},getParents(){let count=0;return {hasNext:()=>count===0,next:()=>{count++;return {getId:()=>this.folder}}}},isTrashed(){return this.trashed}};files.set(id,f);return f}}),getFileById:id=>files.get(id)}});
vm.runInContext(read('gas/ClassStorage.gs')+'\n'+read('gas/Storage.gs')+'\n'+read('teacher/TeacherGallery.gs')+'\n'+read('teacher/R5Migration.gs'),context);
const run=code=>vm.runInContext(code,context);
context.raw=JSON.stringify({version:1,student:'FICTITIOUS 測試🌸',png:'abc'.repeat(20000)});
context.ptr=run('createBlob5_(raw)');
assert.equal(run('readBlob5_(ptr,12000000)'),context.raw);
assert.equal(run('galleryReadStored5_([ptr],12000000)'),context.raw);
assert.equal(run('readStored5_(r5Chunks_(raw),12000000)'),context.raw);
assert.equal(run('galleryReadStored5_(r5Chunks_(raw),12000000)'),context.raw);
assert.throws(()=>run('readBlob5_(ptr,5)'),/STORAGE_POINTER/);
const f=files.get(run('pointer5_(ptr).id'));f.folder='other';
assert.throws(()=>run('readBlob5_(ptr,12000000)'),/STORAGE_POINTER/);
assert.throws(()=>run('galleryReadStored5_([ptr],12000000)'),/指定資料夾/);
f.folder='private-folder';const orig=f.b;f.b=blob(zlib.gzipSync(Buffer.from(context.raw.replace('FICTITIOUS','CORRUPTION'))));
assert.throws(()=>run('readBlob5_(ptr,12000000)'),/STORAGE_INTEGRITY/);
f.b=orig;props.R52_MASTER_ID='fake-source';assert.throws(()=>run('createBlob5_(raw)'),/STORAGE_NOT_CONFIGURED/);props.R52_MASTER_ID='stage';
assert.equal(run('r5Chunks_("x".repeat(39999)+"🌸").join("").length'),40003);
assert.throws(()=>run('r5Config_("ROLLBACK")'),/R5_CONFIG/);
console.log('R5 synthetic gzip, SHA-256, legacy chunks, destination guard and gallery read tests passed');
