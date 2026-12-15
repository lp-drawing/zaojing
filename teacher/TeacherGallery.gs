// Install ONLY in the Apps Script project opened from the teacher's private spreadsheet.
// Do not add this file to the student web-app project or deploy it as a web app.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('藻井作品').addItem('教師作品圖庫','openZaojingGallery').addItem('任務二、三｜雲端草稿','openZaojingDraftGallery').addToUi();
}
function openZaojingGallery() {
  const html = HtmlService.createHtmlOutput(`<!doctype html><html lang="zh-Hant"><head><base target="_top"><style>
  *{box-sizing:border-box}body{font:15px system-ui,sans-serif;margin:0;color:#234b43;background:#f6f4ed;padding:18px}h2{margin:0 0 12px}button,select{font:inherit;padding:8px;border:1px solid #aabbb4;border-radius:6px;background:white;color:#234b43}button{cursor:pointer}header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.card{background:white;border:1px solid #d4dcd6;border-radius:10px;padding:12px}.card h3{margin:5px 0}.card p{margin:5px 0;font-size:13px;overflow-wrap:anywhere}.card img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;cursor:zoom-in}.card a{display:inline-block;margin-top:8px;color:#234b43}.preview{position:fixed;inset:0;background:#000c;display:none;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}.preview img{max-width:95%;max-height:95%;object-fit:contain;background:#fff}.muted{color:#64776f}</style></head><body>
  <h2>藻井藝術｜教師作品圖庫</h2><header><label>班別 <select id="cls"></select></label><label>枱號 <select id="desk"></select></label><label>任務 <select id="task"><option value="">全部</option><option value="2">02 個人構圖</option><option value="4">04 紋樣設計</option><option value="5">05 個人上色</option></select></label><button id="zip" style="background:#234b43;color:white">批量下載 ZIP</button><button id="refresh">重新整理</button><button id="prev">上一頁</button><button id="next">下一頁</button><span id="count"></span></header><p id="msg" role="status">載入中…</p><div id="zipLinks" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"></div><div id="grid" class="grid"></div><div id="preview" class="preview"><img alt="作品放大"></div>
  <script>
  var data=[],page=0,epoch=0,zipBusy=false;var $=id=>document.getElementById(id);var size=8;
  function fail(e){$('msg').textContent=e.message||String(e);}
  function opts(id,values){var el=$(id),old=el.value;el.replaceChildren(new Option('全部',''));Array.from(new Set(values.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'zh-Hant',{numeric:true})).forEach(v=>el.add(new Option(v,v)));if(Array.from(el.options).some(o=>o.value===old))el.value=old;}
  function load(){ $('msg').textContent='載入紀錄中…';google.script.run.withFailureHandler(fail).withSuccessHandler(function(rows){data=rows;opts('cls',data.map(r=>r.cls));opts('desk',data.map(r=>r.desk));page=0;render();}).zaojingGalleryList(); }
  function filtered(){return data.filter(r=>(!$('cls').value||r.cls===$('cls').value)&&(!$('desk').value||r.desk===$('desk').value)&&(!$('task').value||String(r.task)===$('task').value));}
  function render(){var generation=++epoch;var rows=filtered();$('zip').disabled=zipBusy||!rows.length;page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$('count').textContent=rows.length+' 份作品｜第 '+(page+1)+' / '+Math.max(1,Math.ceil(rows.length/size))+' 頁';$('prev').disabled=page===0;$('next').disabled=(page+1)*size>=rows.length;$('msg').textContent=rows.length?'點擊圖片可放大。':'沒有符合條件的作品。';$('grid').replaceChildren();var batch=rows.slice(page*size,(page+1)*size);
  batch.forEach(function(r){var card=document.createElement('article');card.className='card';var img=document.createElement('img');img.alt='作品載入中';var title=document.createElement('h3');title.textContent=(r.cls||'未填班別')+'｜任務'+r.task+(r.desk?'｜'+r.desk+' 號枱':'');var p=document.createElement('p');p.textContent=[r.theme,r.preset,r.method,r.motifs+' 款紋樣'].filter(Boolean).join('・');var who=document.createElement('p');who.className='muted';who.textContent=[r.name,r.account,r.slot?'作品 '+r.slot:'',r.time].filter(Boolean).join('｜');var status=document.createElement('p');status.textContent='載入圖片…';card.append(img,title,p,who,status);$('grid').append(card);
  google.script.run.withFailureHandler(function(e){if(epoch===generation)status.textContent=e.message||String(e);}).withSuccessHandler(function(png){if(epoch!==generation)return;if(!png){status.textContent='沒有可用 PNG';return;}img.src=png;img.alt=title.textContent;img.onclick=function(){$('preview').querySelector('img').src=png;$('preview').style.display='flex';};var a=document.createElement('a');a.href=png;a.download=('藻井_'+r.cls+'_'+r.desk+'_'+r.id+'.png').replace(/[^\\w\\u4e00-\\u9fff.-]/g,'_');a.textContent='下載 PNG';status.replaceChildren(a);}).zaojingGalleryImage(r.row,r.id);
  });}
  $('cls').onchange=$('desk').onchange=$('task').onchange=function(){page=0;render();};$('zip').onclick=async function(){
    if(zipBusy)return;var rows=filtered();if(!rows.length)return;
    if(!confirm('下載目前篩選的 '+rows.length+' 份作品？包含所有頁面。'))return;
    zipBusy=true;$('zip').disabled=true;$('zipLinks').querySelectorAll('a').forEach(a=>URL.revokeObjectURL(a.href));$('zipLinks').replaceChildren();
    var label=$('cls').value||'全部班別',task=$('task').value||'全部任務',desk=$('desk').value||'全部枱號';
    try{
      var batches=[];for(var i=0;i<rows.length;i+=10)batches.push(rows.slice(i,i+10).map(r=>({row:r.row,id:r.id})));
      var skipped=0;
      for(var j=0;j<batches.length;j++){
        $('msg').textContent='正在製作 ZIP '+(j+1)+' / '+batches.length+'…';
        var result=await new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).zaojingGalleryZip(batches[j],label,task,desk,j+1,batches.length));
        skipped+=result.skipped.length;
        if(result.base64){var binary=atob(result.base64),bytes=new Uint8Array(binary.length);for(var k=0;k<binary.length;k++)bytes[k]=binary.charCodeAt(k);var url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=result.name;a.textContent='下載 '+result.name;a.style.cssText='display:inline-block;padding:8px;border:1px solid #aabbb4;border-radius:6px;color:#234b43;background:white';$('zipLinks').append(a);if(batches.length===1)a.click();}
      }
      $('msg').textContent='ZIP 已製作，共 '+batches.length+' 批；略過 '+skipped+' 份沒有可用 PNG 的作品。請點擊上方 ZIP 連結下載各批次。';
    }catch(e){fail(e);}finally{zipBusy=false;$('zip').disabled=!filtered().length;}
  };
  $('refresh').onclick=load;$('prev').onclick=function(){page--;render();};$('next').onclick=function(){page++;render();};$('preview').onclick=function(){this.style.display='none';};document.addEventListener('keydown',e=>{if(e.key==='Escape')$('preview').style.display='none';});load();
  </script></body></html>`).setWidth(1050).setHeight(680);
  SpreadsheetApp.getUi().showModalDialog(html,'教師作品圖庫');
}
function zaojingGallerySheet_() {
  const s=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Submissions');
  if(!s)throw new Error('找不到 Submissions 工作表');
  return s;
}
function zaojingGalleryList() {
  const s=zaojingGallerySheet_(),n=s.getLastRow()-1;
  if(n<=0)return [];
  const modern=s.getMaxColumns()>=17&&s.getRange(1,17).getDisplayValue()==='作品索引';
  return s.getRange(2,1,n,modern?17:9).getDisplayValues().map((v,i)=>({row:i+2,time:v[0],account:v[1],id:v[2],cls:v[3],desk:v[4],theme:v[5],preset:v[6],method:v[7],motifs:v[8],name:modern?v[12]:'',slot:modern?v[15]:'',task:modern?Number(v[14]):/^任務五[｜|]/.test(v[5])?5:4})).filter(r=>r.id).reverse();
}
function zaojingGalleryImage(row,id) {
  const s=zaojingGallerySheet_();
  if(!Number.isInteger(row)||row<2||row>s.getLastRow())throw new Error('無效紀錄');
  const meta=s.getRange(row,3,1,9).getValues()[0];
  if(String(meta[0])!==String(id))throw new Error('紀錄已移動，請重新整理');
  const n=Number(meta[7]);
  if(!Number.isInteger(n)||n<1||n>s.getMaxColumns()-11)throw new Error('資料分段數有誤');
  if(!['JSON+SVG+PNG v1','JSON+SVG+PNG gzip R5'].includes(meta[8]))throw new Error('不支援的資料格式');
  const cells=s.getRange(row,12,1,n).getValues()[0];
  if(meta[8]==='JSON+SVG+PNG gzip R5'&&(n!==1||!galleryPointer5_(cells[0])))throw Error('作品指標有誤');
  const raw=galleryReadStored5_(cells,3000000);
  const obj=JSON.parse(raw);
  return typeof obj.png==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(obj.png)?obj.png:'';
}

function galleryFilename_(value){
  return String(value||'未填').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').replace(/\s+/g,'_').slice(0,100)||'未填';
}
function zaojingGalleryZip(items,cls,task,desk,part,total){
  if(!Array.isArray(items)||items.length<1||items.length>10)throw Error('每批最多十份作品');
  const sh=zaojingGallerySheet_(),blobs=[],skipped=[];
  for(const item of items){
    if(!item||!Number.isInteger(item.row)||item.row<2||item.row>sh.getLastRow())throw Error('紀錄已移動，請重新整理');
    const v=sh.getRange(item.row,1,1,9).getDisplayValues()[0];
    if(v[2]!==String(item.id))throw Error('紀錄已移動，請重新整理');
    const modern=sh.getMaxColumns()>=17&&sh.getRange(1,17).getDisplayValue()==='作品索引',t=modern?Number(sh.getRange(item.row,15).getValue()):/^任務五[｜|]/.test(v[5])?5:4;
    if((cls!=='全部班別'&&v[3]!==cls)||(task!=='全部任務'&&String(t)!==task)||(desk!=='全部枱號'&&v[4]!==desk))throw Error('篩選紀錄已變更，請重新整理');
    let png;try{png=zaojingGalleryImage(item.row,item.id);}catch(e){skipped.push(v[2]);continue;}
    if(!png){skipped.push(v[2]);continue;}
    const person=t===5?(v[5].split('｜')[1]||v[1]):(v[4]?'枱'+v[4]:v[1]);
    const name=galleryFilename_(v[3])+'_任務0'+t+'_'+galleryFilename_(person)+'_'+galleryFilename_(v[2])+'.png';
    blobs.push(Utilities.newBlob(Utilities.base64Decode(png.split(',')[1]),'image/png',name));
  }
  const name='藻井_'+galleryFilename_(cls)+'_'+galleryFilename_(task==='全部任務'?task:'任務0'+task)+'_'+galleryFilename_(desk)+(total>1?'_'+part+'-'+total:'')+'.zip';
  if(!blobs.length)return {name,base64:'',skipped};
  const zip=Utilities.zip(blobs,name);
  return {name,base64:Utilities.base64Encode(zip.getBytes()),skipped};
}

// R4.4 teacher-only: read existing drafts without changing the student web app,
// promoting them to submissions, writing to Sheets or taking the student script lock.
function openZaojingDraftGallery(){
 const html=HtmlService.createHtmlOutput(`<!doctype html><html lang="zh-Hant"><head><base target="_top"><style>
 *{box-sizing:border-box}body{font:14px system-ui,sans-serif;color:#234b43;background:#f6f4ed;margin:0;padding:16px}h2{margin:0 0 6px}p{margin:6px 0}header{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}input,select,button{font:inherit;border:1px solid #aabbb4;border-radius:6px;padding:8px;background:white;color:#234b43}button{cursor:pointer}button:disabled{opacity:.5;cursor:default}.student{background:white;border:1px solid #d4dcd6;border-radius:10px;padding:12px;margin:10px 0}.student h3{margin:0 0 4px;font-size:16px}.muted{color:#64776f}.works{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin-top:10px}.work{border:1px solid #d4dcd6;border-radius:8px;padding:8px;overflow-wrap:anywhere}.work img{width:100%;aspect-ratio:1;object-fit:contain;cursor:zoom-in;background:white}.work strong{display:block;margin-top:5px}.preview{position:fixed;inset:0;background:#000c;display:none;justify-content:center;align-items:center;padding:24px;cursor:zoom-out}.preview img{max-height:95%;max-width:95%;background:white}.warning{background:#fff1d9;padding:10px;border-radius:6px}
 </style></head><body><h2>任務二、三｜雲端草稿</h2><p class="warning">只讀取學生最新雲端進度，並非正式繳交。任務二按已儲存的作品槽還原；任務三按仍保留的構圖選擇重建。已被覆蓋或未成功儲存的作品不能復原。</p>
 <header><label>帳戶搜尋 <input id="search" placeholder="輸入登入帳戶"></label><label>任務 <select id="task"><option value="">二及三</option><option value="2">02 個人構圖</option><option value="3">03 幾何構圖</option></select></label><button id="refresh">重新整理</button><button id="prev">上一頁</button><button id="next">下一頁</button><span id="count"></span></header>
 <p id="msg" role="status">載入學生紀錄…</p><div id="list"></div><div id="preview" class="preview"><img alt="放大草稿"></div>
 <script>
 const $=id=>document.getElementById(id);let rows=[],page=0,epoch=0;const size=6;
 function rpc(name,...args){return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[name](...args));}
 function fail(e){$('msg').textContent=e.message||String(e);}
 function svgUrl(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);}
 function filtered(){const q=$('search').value.trim().toLowerCase();return rows.filter(r=>!q||r.account.toLowerCase().includes(q));}
 function addText(parent,tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;parent.append(e);return e;}
 async function load(){const g=++epoch;$('msg').textContent='載入學生紀錄…';$('list').replaceChildren();try{const result=await rpc('zaojingDraftGalleryList');if(g!==epoch)return;rows=result;page=0;render();}catch(e){if(g===epoch)fail(e);}}
 async function render(){const g=++epoch,all=filtered(),pages=Math.max(1,Math.ceil(all.length/size));page=Math.max(0,Math.min(page,pages-1));$('count').textContent=all.length+' 個帳戶｜第 '+(page+1)+' / '+pages+' 頁';$('prev').disabled=page===0;$('next').disabled=page+1>=pages;$('list').replaceChildren();$('msg').textContent=all.length?'正在讀取本頁草稿…':'沒有符合條件的帳戶。';const batch=all.slice(page*size,(page+1)*size),task=$('task').value;
 const targets=batch.map(r=>{const card=document.createElement('article');card.className='student';$('list').append(card);addText(card,'h3',[r.cls,r.number,r.name,r.account].filter(Boolean).join('｜'));addText(card,'p','最後儲存：'+r.time+'｜任務：'+r.page,'muted');const status=addText(card,'p','讀取中…');return {r,card,status};});
 // At most two concurrent reads; avoid loading every student's multi-megabyte draft.
 let next=0,finished=0,errors=0,works=0;
 async function worker(){while(g===epoch&&next<targets.length){const {r,card,status}=targets[next++];try{const d=await rpc('zaojingDraftGalleryRead',r.row,r.key);if(g!==epoch)return;const person=[d.student.className,d.student.number,d.student.name].filter(Boolean).join(' ');if(person&&!r.name)card.querySelector('h3').textContent=person+'｜'+r.account;const list=d.works.filter(w=>!task||String(w.task)===task);status.textContent=list.length?'':'沒有可還原的此任務草稿。';if(list.length){const grid=document.createElement('div');grid.className='works';card.append(grid);for(const w of list){const box=document.createElement('div');box.className='work';grid.append(box);const img=document.createElement('img');img.src=svgUrl(w.svg);img.alt=w.label;box.append(img);img.onclick=()=>{$('preview').querySelector('img').src=img.src;$('preview').style.display='flex';};addText(box,'strong',w.label);if(w.note)addText(box,'p',w.note,'muted');const button=document.createElement('button');button.textContent='下載預覽 PNG';box.append(button);button.onclick=()=>{const c=document.createElement('canvas');c.width=1000;c.height=1100;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,1100);ctx.drawImage(img,0,0,1000,1000);ctx.fillStyle='#234b43';ctx.font='24px sans-serif';ctx.fillText(w.label+'（雲端草稿）',20,1040,960);ctx.fillText(person||r.account,20,1075,960);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='藻井_草稿_任務'+w.task+'_'+(person||r.account)+'_'+w.slot+'.png';a.click();};}works+=list.length;}}catch(e){if(g!==epoch)return;errors++;status.textContent='草稿讀取失敗：'+(e.message||String(e));}finally{if(g===epoch){finished++;$('msg').textContent='本頁 '+finished+' / '+batch.length+' 個帳戶｜'+works+' 份草稿'+(errors?'｜'+errors+' 個讀取失敗':'');}}}}
 await Promise.all([worker(),worker()]);}
 $('search').oninput=()=>{page=0;render();};$('task').onchange=()=>{page=0;render();};$('refresh').onclick=load;$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};$('preview').onclick=function(){this.style.display='none';};document.addEventListener('keydown',e=>{if(e.key==='Escape')$('preview').style.display='none';});load();
 </script></body></html>`).setWidth(1100).setHeight(720);
 SpreadsheetApp.getUi().showModalDialog(html,'任務二、三｜雲端草稿');
}
function zaojingDraftGallerySheet_(){
 const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Drafts');
 if(!sh)throw Error('找不到 Drafts 工作表。請在原本儲存學生作品的試算表開啟圖庫。');
 if(sh.getRange(1,6).getDisplayValue()!=='帳戶索引')throw Error('Drafts 工作表格式不符。');
 return sh;
}
function zaojingDraftGalleryList(){
 const sh=zaojingDraftGallerySheet_(),n=sh.getLastRow()-1;
 if(n<=0)return [];
 const labels={observe:'01 建築觀察',practice:'02 個人構圖',geometry:'03 幾何構圖',motifs:'04 紋樣設計',color:'05 個人上色'};
 const modern=sh.getMaxColumns()>=10&&sh.getRange(1,8).getDisplayValue()==='姓名';
 return sh.getRange(2,1,n,modern?10:6).getDisplayValues().map((r,i)=>({row:i+2,account:r[0],time:r[1],page:labels[r[2]]||'其他',key:r[5],name:modern?r[7]:'',cls:modern?r[8]:'',number:modern?r[9]:''})).filter(r=>r.account&&r.key).sort((a,b)=>a.account.localeCompare(b.account,'zh-Hant',{numeric:true}));
}
function zaojingDraftGalleryRead(row,key){
 const sh=zaojingDraftGallerySheet_();
 if(!Number.isInteger(row)||row<2||row>sh.getLastRow()||typeof key!=='string')throw Error('無效草稿紀錄');
 const m=sh.getRange(row,1,1,6).getValues()[0],n=Number(m[4]);
 if(String(m[5])!==key)throw Error('紀錄已移動，請重新整理');
 if(!Number.isInteger(n)||n<1||n>sh.getMaxColumns()-6||n>301)throw Error('草稿資料分段數有誤');
 const all=sh.getRange(row,1,1,6+n).getValues()[0];
 if(String(all[5])!==key||Number(all[4])!==n)throw Error('草稿正在更新，請重新整理');
 const raw=galleryReadStored5_(all.slice(6),12000000);
 if(raw.length>12000000)throw Error('草稿超過容量');
 return zaojingDraftPreview_(JSON.parse(raw));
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
function galleryReadStored5_(cells,max){
 const p=cells.length===1&&galleryPointer5_(cells[0]);let raw;
 if(p){
  const folder=PropertiesService.getScriptProperties().getProperty('R5_FOLDER_ID');
  if(!folder||p.length<1||p.length>max)throw Error('作品指標有誤');
  const file=DriveApp.getFileById(p.id),parents=file.getParents();let inside=false;
  while(parents.hasNext())if(parents.next().getId()===folder)inside=true;
  if(!inside||file.isTrashed())throw Error('作品檔案不在指定資料夾');
  raw=Utilities.ungzip(file.getBlob()).getDataAsString('UTF-8');
  if(raw.length!==p.length||galleryHash5_(raw)!==p.digest)throw Error('作品完整性驗證失敗');
 }else raw=cells.map(v=>{if(typeof v!=='string'||v[0]!=='~')throw Error('作品資料不完整');return v.slice(1);}).join('');
 if(!raw||raw.length>max)throw Error('作品超過容量');return raw;
}
