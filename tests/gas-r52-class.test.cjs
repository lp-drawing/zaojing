const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const h=s=>crypto.createHash('sha256').update(s).digest('base64url');
const props={R52_MASTER_ID:'master',R5_SOURCE_ID:'legacy',R5_FOLDER_ID:'folder',R52_ROUTES:JSON.stringify(Object.fromEntries(['2A','2B','UNMATCHED'].flatMap((c,i)=>['Drafts',2,4,5].map(t=>[c+'|'+t,['a','b','u'][i]+(t==='Drafts'?'':t)])))),R52_READY:'YES'};
class Sheet{
 constructor(rows){this.rows=rows.map(r=>r.slice())}
 getLastRow(){return this.rows.length}
 getMaxColumns(){return 30}
 getRange(row,col,n=1,w=1){const sh=this;const values=()=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>sh.rows[row+i-1]?.[col+j-1]??''));
 const display=()=>values().map(r=>r.map(String));
 return {getValues:values,getDisplayValues:display,getValue:()=>values()[0][0],getDisplayValue:()=>display()[0][0],setValues(arr){arr.forEach((r,i)=>r.forEach((v,j)=>{sh.rows[row+i-1]??=[];sh.rows[row+i-1][col+j-1]=v}));return this},createTextFinder(key){return {matchEntireCell(){return this},findAll(){return values().flatMap((v,i)=>String(v[0])===key?[{getRow:()=>row+i}]:[])}}}};
 }
}
const dbs={},files=new Map();let seq=0;const cache=new Map();
const ctx=vm.createContext({hash_:h,locked_:f=>f(),requireSession_:token=>({username:token}),diagFailure_:()=>{},diagLog_:()=>{},diagChoice_:v=>v,console,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>props[k]=v})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
 SpreadsheetApp:{openById:id=>({getSheetByName:n=>dbs[id][n]}),flush:()=>{}},
 createBlob5_:raw=>{const id='file000000'+(++seq),p='@drive5:'+id+':'+h(raw)+':'+raw.length;files.set(id,{raw,trashed:false});return p},
 pointer5_:p=>{const m=String(p).match(/^@drive5:([^:]+):([^:]+):(\d+)$/);return m?{id:m[1],digest:m[2],length:+m[3]}:null},
 readStored5_:cells=>{const f=files.get(cells[0].split(':')[1]);if(f.trashed)throw Error('trashed');return f.raw},
 DriveApp:{getFileById:id=>({getParents:()=>{let x=0;return {hasNext:()=>x===0,next:()=>{x++;return {getId:()=>'folder'}}}},isTrashed:()=>files.get(id).trashed,setTrashed:v=>files.get(id).trashed=v})}
});
vm.runInContext(['ClassStorage.gs','Drafts.gs','Database.gs'].map(f=>fs.readFileSync('gas/'+f,'utf8')).join('\n')+"\nconst DRIVE_FORMAT5_='JSON+SVG+PNG gzip R5';",ctx);
const headers=vm.runInContext('[CLASS_HEADERS51_,SUB_HEADERS51_,DRAFT_HEADERS51_]',ctx);
dbs.master={Roster:new Sheet([headers[0],['fake-a','測試甲','2A','01'],['fake-b','測試乙','2B','02']])};
for(const id of ['a','b','u']){dbs[id]={Drafts:new Sheet([headers[2]])};for(const t of [2,4,5])dbs[id+t]={Submissions:new Sheet([headers[1]])};}
const draft=i=>JSON.stringify({version:1,page:'practice',personal:{i},project:{layers:[],stamps:[]}});
let rev=0;for(let i=0;i<55;i++){let r=ctx.saveDraft('fake-a',draft(i),rev,'','practice');assert(r.ok);rev=r.revision}
assert.equal(dbs.a.Drafts.rows.length,2);assert.equal([...files.values()].filter(f=>!f.trashed).length,1);
assert.equal(ctx.loadDraft('fake-a','').raw,draft(54));assert.equal(ctx.saveDraft('fake-a',draft(54),rev,'','practice').revision,rev);assert.equal(ctx.saveDraft('fake-a',draft(100),0,'','practice').code,'CONFLICT');
assert.equal(ctx.saveDraft('fake-b',draft(1),0,'','practice').ok,true);assert.equal(dbs.b.Drafts.rows[1][7],'測試乙');
assert(ctx.saveDraft('unknown',draft(3),0,'','practice').ok);assert.equal(dbs.u.Drafts.rows[1][7],'未配對');
const payload=()=>({requestId:crypto.randomUUID(),project:{layers:[],stamps:[]},svg:'<svg></svg>',png:'',meta:{className:'spoofed'}});
for(const task of ['practice','motifs','color'])for(let i=0;i<55;i++)assert(ctx.submitDesign('fake-a',payload(),'',''+task,i%3).ok);
for(const t of [2,4,5]){assert.equal(dbs['a'+t].Submissions.rows.length,4);assert(dbs['a'+t].Submissions.rows.slice(1).every(r=>r[3]==='2A'&&r[12]==='測試甲'&&r[14]===t));}
assert.equal([...files.values()].filter(f=>!f.trashed).length,12);
const p=payload();assert(ctx.submitDesign('fake-a',p,'','color',1).ok);assert(ctx.submitDesign('fake-a',p,'','color',1).duplicate);assert.equal(dbs.a5.Submissions.rows.length,4);
assert(!ctx.submitDesign('fake-a',payload(),'','color',3).ok);
props.R52_READY='NO';assert(!ctx.saveDraft('fake-a',draft(99),rev,'','practice').ok);
console.log('R5.2 synthetic class routing, roster matching, 55 saves, 165 submissions, 9-slot limit, stale revision, duplicate receipt and activation guard passed');
