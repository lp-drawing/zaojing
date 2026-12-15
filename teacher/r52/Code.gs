// Independent teacher-only project. Never deploy as the student web app.
const TG_DRAFT=['登入帳戶','最後儲存','目前任務','版本','資料分段數','帳戶索引','作品資料指標','姓名','班別','學號'];
const TG_SUB=['提交時間','登入帳戶','提交編號','班別','枱號','主題','構圖','排列方式','紋樣數量','資料分段數','資料格式','作品資料指標','姓名','學號','任務','作品槽','作品索引'];
function tgConfig_(){
 const p=PropertiesService.getScriptProperties(),email=(p.getProperty('TEACHER_EMAIL')||'').trim().toLowerCase();
 const active=Session.getActiveUser().getEmail().toLowerCase(),effective=Session.getEffectiveUser().getEmail().toLowerCase();
 if(!email||active!==email||effective!==email)throw Error('只限已設定的教師帳戶');
 const master=p.getProperty('R52_MASTER_ID'),folder=p.getProperty('R5_FOLDER_ID');
 if(!master||!folder)throw Error('請設定主試算表及作品資料夾 ID');
 return {master,folder};
}
function doGet(){try{tgConfig_();return HtmlService.createHtmlOutputFromFile('Gallery').setTitle('藻井 R5.2｜教師圖庫');}catch(e){return HtmlService.createHtmlOutput('未獲授權或尚未設定教師圖庫。');}}
function tgRows_(sh,headers){
 if(!sh||sh.getRange(1,1,1,headers.length).getDisplayValues()[0].join('|')!==headers.join('|'))throw Error('資料表格式不符');
 const n=sh.getLastRow()-1;return n>0?sh.getRange(2,1,n,headers.length).getDisplayValues():[];
}
function tgParent_(id,folder){const f=DriveApp.getFileById(id),p=f.getParents();let ok=false;while(p.hasNext())if(p.next().getId()===folder)ok=true;if(!ok||f.isTrashed())throw Error('檔案不在指定資料夾');return f;}
function tgIndex_(){
 const c=tgConfig_(),ss=SpreadsheetApp.openById(c.master);
 const roster=tgRows_(ss.getSheetByName('Roster'),['登入帳戶','姓名','班別','學號']).filter(r=>r[0]).map(r=>({account:r[0].trim(),name:r[1],cls:r[2].trim().toUpperCase(),number:r[3]}));
 if(new Set(roster.map(r=>r.account)).size!==roster.length)throw Error('名冊帳戶重複');
 const routes=new Map(),ids=new Set();
 for(const r of tgRows_(ss.getSheetByName('Databases'),['班別','用途','資料庫網址'])){
  const cls=r[0].trim(),kind=r[1],m=r[2].match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)\/edit(?:[?#].*)?$/);
  if(!/^(UNMATCHED|[1-6][A-Z]{1,3})$/.test(cls)||!['Drafts','2','4','5'].includes(kind)||!m||m[1]===c.master||routes.has(cls+'|'+kind)||ids.has(m[1]))throw Error('資料庫索引有誤');
  routes.set(cls+'|'+kind,m[1]);ids.add(m[1]);
 }
 return {c,roster,routes};
}
function galleryClasses(){const x=tgIndex_();return [...new Set([...x.routes.keys()].map(k=>k.split('|')[0]))].sort((a,b)=>a==='UNMATCHED'?1:b==='UNMATCHED'?-1:a.localeCompare(b));}
function tgSheet_(x,cls,kind){
 const id=x.routes.get(cls+'|'+kind);if(!id)throw Error('找不到指定班別及任務');
 tgParent_(id,x.c.folder);return SpreadsheetApp.openById(id).getSheetByName(kind==='Drafts'?'Drafts':'Submissions');
}
function galleryList(cls,task,mode){
 const x=tgIndex_();task=Number(task);
 if(![2,3,4,5].includes(task)||!['formal','draft'].includes(mode)||task===3&&mode==='formal')throw Error('無效任務');
 const draft=mode==='draft',kind=draft?'Drafts':String(task),sh=tgSheet_(x,cls,kind),headers=draft?TG_DRAFT:TG_SUB;
 const rows=tgRows_(sh,headers).map((v,i)=>draft?{row:i+2,account:v[0],time:v[1],id:v[5],revision:v[3],page:v[2],name:v[7],cls:v[8],number:v[9]}:{row:i+2,account:v[1],time:v[0],id:v[2],cls:v[3],desk:v[4],theme:v[5],name:v[12],number:v[13],slot:Number(v[15]),task:Number(v[14]),key:v[16]}).filter(r=>r.id);
 if(!draft&&rows.some(r=>r.task!==task||![1,2,3].includes(r.slot)))throw Error('提交任務或作品槽不符');
 const accounts=new Set(rows.map(r=>r.account)),roster=x.roster.filter(r=>r.cls===cls);
 rows.sort((a,b)=>a.number.localeCompare(b.number,'zh-Hant',{numeric:true})||a.account.localeCompare(b.account,'zh-Hant',{numeric:true})||(a.slot||0)-(b.slot||0));
 return {rows,missing:draft||cls==='UNMATCHED'?[]:roster.filter(r=>!accounts.has(r.account)),rosterCount:roster.length,accountCount:accounts.size};
}
function tgRecord_(x,cls,task,mode,item){
 const draft=mode==='draft';
 if(![2,3,4,5].includes(task)||!['formal','draft'].includes(mode)||!draft&&task===3)throw Error('無效任務');
 const sh=tgSheet_(x,cls,draft?'Drafts':String(task)),h=draft?TG_DRAFT:TG_SUB;
 if(sh.getRange(1,1,1,h.length).getDisplayValues()[0].join('|')!==h.join('|'))throw Error('資料表格式不符');
 if(!item||!Number.isInteger(item.row)||item.row<2||item.row>sh.getLastRow())throw Error('紀錄已變更，請重新整理');
 const v=sh.getRange(item.row,1,1,h.length).getDisplayValues()[0];
 if(draft?(v[5]!==item.id||v[3]!==item.revision):(v[2]!==item.id||Number(v[14])!==task))throw Error('紀錄已變更，請重新整理');
 if(draft?Number(v[4])!==1:Number(v[9])!==1||v[10]!=='JSON+SVG+PNG gzip R5')throw Error('不支援此資料格式');
 const pointer=galleryPointer5_(v[draft?6:11]);if(!pointer)throw Error('作品指標有誤');
 const max=draft?12000000:3000000;if(pointer.length<1||pointer.length>max)throw Error('作品超過容量');
 const raw=Utilities.ungzip(tgParent_(pointer.id,x.c.folder).getBlob()).getDataAsString('UTF-8');
 if(raw.length!==pointer.length||galleryHash5_(raw)!==pointer.digest)throw Error('作品完整性驗證失敗');
 return {v,obj:JSON.parse(raw)};
}
function tgPng_(p){return typeof p==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(p)?p:'';}
function galleryRead(cls,task,mode,item){
 const x=tgIndex_();task=Number(task);const {v,obj}=tgRecord_(x,cls,task,mode,item);
 if(mode==='formal')return [{slot:Number(v[15]),label:'作品 '+v[15],png:tgPng_(obj.png),note:obj.png?'':'沒有原始 PNG'}];
 if(task===2||task===3)return zaojingDraftPreview_(obj).works.filter(w=>w.task===task);
 const key=task===4?'motifs':'color',slots=obj.slots38||{},idx=Number.isInteger(slots.index?.[key])?slots.index[key]:0,bank=slots.banks?.[key]||[],out=[];
 for(let i=0;i<3;i++){
  const p=i===idx?obj.project:bank[i];if(!p)continue;
  if(task===5){const png=tgPng_(p.paint?.image);if(png)out.push({slot:i+1,label:'作品 '+(i+1),png,note:'上色草稿，非正式提交'});}
  else if(Array.isArray(p.stamps)&&p.stamps.length)out.push({slot:i+1,label:'作品 '+(i+1),note:'已儲存 '+p.stamps.length+' 個紋樣；原存檔未包含獨立預覽圖，請在學生端查看。'});
 }
 return out;
}
function galleryZip(cls,task,items,part){
 const x=tgIndex_();task=Number(task);if(![2,4,5].includes(task)||!Array.isArray(items)||items.length<1||items.length>5||!Number.isInteger(part)||part<1)throw Error('每批最多五份正式作品');
 const blobs=[],skipped=[];
 for(const item of items){try{const {v,obj}=tgRecord_(x,cls,task,'formal',item),png=tgPng_(obj.png);if(!png)throw Error('沒有 PNG');
 const name=[cls,'任務0'+task,v[13]||v[4],v[12]==='未配對'?v[1]:v[12],v[1],'作品'+v[15]].map(galleryFilename_).join('_')+'.png';
 blobs.push(Utilities.newBlob(Utilities.base64Decode(png.split(',')[1]),'image/png',name));
 }catch(e){skipped.push({account:item.account||'',reason:e.message});}}
 const name='藻井_'+galleryFilename_(cls)+'_任務0'+task+'_'+part+'.zip';
 return {name,base64:blobs.length?Utilities.base64Encode(Utilities.zip(blobs,name).getBytes()):'',skipped};
}

function galleryFilename_(value){
  return String(value||'未填').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/\s+/g,'_').slice(0,100)||'未填';
}

function zaojingDraftPreview_(d){
 if(!d||d.version!==1||!d.personal||!d.project)throw Error('草稿格式不符');
 const st=d.personal.student||{},clean=(s,n)=>typeof s==='string'?s.slice(0,n):'';
 const student={name:clean(st.name,40),className:clean(st.className,12),number:clean(st.number,6)},works=[];
 const slots=d.slots38||{},index=Number.isInteger(slots.index?.practice)&&slots.index.practice>=0&&slots.index.practice<3?slots.index.practice:0;
 const bank=Array.isArray(slots.banks?.practice)?slots.banks.practice:[];
 for(let i=0;i<3;i++){
  const p=i===index?d.personal:bank[i];if(!p||!Array.isArray(p.layers))continue;
  // Exclude untouched, unlabelled initial defaults (not evidence of a student's work).
  if(i===index&&!p.touched&&!student.name&&!student.className&&!student.number&&d.page!=='practice')continue;
  if(i!==index&&!p.touched)continue;
  const svg=zaojingDraftSvg_(p.layers,true);if(!svg)continue;
  works.push({task:2,slot:i+1,label:'02 個人構圖｜作品 '+(i+1),note:p.touched?'已儲存構圖':'未記錄構圖調整',svg});
 }
 const names={squarecircle:'外方內圓',diamond:'方菱構圖',octagon:'八角天穹',round:'圓形花境'};
 const presets={
 squarecircle:{nested:[['square',178],['circle',112],['square',49],['circle',25]],layered:[['square',178],['circle',139],['circle',90],['circle',42]]},
 diamond:{nested:[['square',178],['diamond',143],['square',65],['circle',29]],layered:[['square',178],['diamond',150],['diamond',105],['circle',43]]},
 octagon:{nested:[['square',178],['oct',132],['diamond',79],['circle',30]],layered:[['square',178],['oct',145],['oct',93],['circle',40]]},
 round:{nested:[['circle',178],['oct',123],['circle',77],['diamond',39]],layered:[['circle',178],['circle',135],['circle',90],['circle',42]]}};
 const idx=Number.isInteger(slots.index?.motifs)&&slots.index.motifs>=0&&slots.index.motifs<3?slots.index.motifs:0,mb=Array.isArray(slots.banks?.motifs)?slots.banks.motifs:[],seen=new Set();
 for(let i=0;i<3;i++){
  const p=i===idx?d.project:mb[i],v=p?.preset26;
  if(!v||!Object.prototype.hasOwnProperty.call(presets,v.id)||!['nested','layered'].includes(v.method))continue;
  const k=v.id+':'+v.method;if(seen.has(k))continue;seen.add(k);
  const layers=presets[v.id][v.method].map(([type,size])=>({type,size,angle:0}));
  const svg=zaojingDraftSvg_(layers,false);
  works.push({task:3,slot:i+1,label:'03 '+names[v.id]+'｜'+(v.method==='nested'?'套疊':'層疊'),note:'按存檔中保留的構圖選擇重建（任務四作品槽 '+(i+1)+'）',svg});
 }
 return {student,works};
}
function zaojingDraftSvg_(layers,personal){
 if(!Array.isArray(layers)||layers.length<3||layers.length>4)return '';
 const colors=['#263f37','#96713d','#426c60','#a05041'],types=['square','diamond','oct','circle'];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),f=n=>Number(n.toFixed(3));
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="white"/>';
 for(let i=0;i<layers.length;i++){
  const l=layers[i];if(!l||!types.includes(l.type)||!Number.isFinite(l.size)||!Number.isFinite(l.angle))return '';
  const r=clamp(l.size,20,240)*1.45,angle=f(clamp(l.angle,0,360)),w=personal?clamp(Number.isFinite(l.stroke)?l.stroke:2.3,1,36):2.3;
  const stroke=personal&&w>=8?'#eaf1e8':colors[i];
  function shape(rad){const attr=' fill="none" stroke="'+stroke+'" stroke-width="'+f(w)+'" stroke-linejoin="'+(personal?'miter':'round')+'"/>';
   if(l.type==='square')return '<rect x="'+f(-rad)+'" y="'+f(-rad)+'" width="'+f(rad*2)+'" height="'+f(rad*2)+'"'+attr;
   if(l.type==='circle')return '<circle cx="0" cy="0" r="'+f(rad)+'"'+attr;
   const pts=l.type==='diamond'?[[0,-rad],[rad,0],[0,rad],[-rad,0]]:Array.from({length:8},(_,j)=>{const a=(j*45+22.5)*Math.PI/180;return [rad*Math.cos(a)/Math.cos(Math.PI/8),rad*Math.sin(a)/Math.cos(Math.PI/8)];});
   return '<polygon points="'+pts.map(p=>p.map(f).join(',')).join(' ')+'"'+attr;
  }
  svg+='<g transform="translate(300 300) rotate('+angle+')">'+shape(r)+(personal?'':shape(Math.max(3,r-6)))+'</g>';
 }
 return svg+'</svg>';
}

function galleryPointer5_(s){const m=typeof s==='string'&&s.match(/^@drive5:([A-Za-z0-9_-]{10,}):([A-Za-z0-9_-]{43}):(\d{1,8})$/);return m?{id:m[1],digest:m[2],length:Number(m[3])}:null;}
function galleryHash5_(raw){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,raw,Utilities.Charset.UTF_8)).replace(/=+$/,'');}
