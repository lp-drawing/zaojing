// Install ONLY in the Apps Script project opened from the teacher's private spreadsheet.
// Do not add this file to the student web-app project or deploy it as a web app.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('藻井作品').addItem('教師作品圖庫','openZaojingGallery').addToUi();
}
function openZaojingGallery() {
  const html = HtmlService.createHtmlOutput(`<!doctype html><html lang="zh-Hant"><head><base target="_top"><style>
  *{box-sizing:border-box}body{font:15px system-ui,sans-serif;margin:0;color:#234b43;background:#f6f4ed;padding:18px}h2{margin:0 0 12px}button,select{font:inherit;padding:8px;border:1px solid #aabbb4;border-radius:6px;background:white;color:#234b43}button{cursor:pointer}header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.card{background:white;border:1px solid #d4dcd6;border-radius:10px;padding:12px}.card h3{margin:5px 0}.card p{margin:5px 0;font-size:13px;overflow-wrap:anywhere}.card img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;cursor:zoom-in}.card a{display:inline-block;margin-top:8px;color:#234b43}.preview{position:fixed;inset:0;background:#000c;display:none;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}.preview img{max-width:95%;max-height:95%;object-fit:contain;background:#fff}.muted{color:#64776f}</style></head><body>
  <h2>藻井藝術｜教師作品圖庫</h2><header><label>班別 <select id="cls"></select></label><label>枱號 <select id="desk"></select></label><label>任務 <select id="task"><option value="">全部</option><option value="4">04 紋樣設計</option><option value="5">05 個人上色</option></select></label><button id="zip" style="background:#234b43;color:white">批量下載 ZIP</button><button id="refresh">重新整理</button><button id="prev">上一頁</button><button id="next">下一頁</button><span id="count"></span></header><p id="msg" role="status">載入中…</p><div id="zipLinks" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"></div><div id="grid" class="grid"></div><div id="preview" class="preview"><img alt="作品放大"></div>
  <script>
  var data=[],page=0,epoch=0,zipBusy=false;var $=id=>document.getElementById(id);var size=8;
  function fail(e){$('msg').textContent=e.message||String(e);}
  function opts(id,values){var el=$(id),old=el.value;el.replaceChildren(new Option('全部',''));Array.from(new Set(values.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'zh-Hant',{numeric:true})).forEach(v=>el.add(new Option(v,v)));if(Array.from(el.options).some(o=>o.value===old))el.value=old;}
  function load(){ $('msg').textContent='載入紀錄中…';google.script.run.withFailureHandler(fail).withSuccessHandler(function(rows){data=rows;opts('cls',data.map(r=>r.cls));opts('desk',data.map(r=>r.desk));page=0;render();}).zaojingGalleryList(); }
  function filtered(){return data.filter(r=>(!$('cls').value||r.cls===$('cls').value)&&(!$('desk').value||r.desk===$('desk').value)&&(!$('task').value||String(r.task)===$('task').value));}
  function render(){var generation=++epoch;var rows=filtered();$('zip').disabled=zipBusy||!rows.length;page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$('count').textContent=rows.length+' 份作品｜第 '+(page+1)+' / '+Math.max(1,Math.ceil(rows.length/size))+' 頁';$('prev').disabled=page===0;$('next').disabled=(page+1)*size>=rows.length;$('msg').textContent=rows.length?'點擊圖片可放大。':'沒有符合條件的作品。';$('grid').replaceChildren();var batch=rows.slice(page*size,(page+1)*size);
  batch.forEach(function(r){var card=document.createElement('article');card.className='card';var img=document.createElement('img');img.alt='作品載入中';var title=document.createElement('h3');title.textContent=(r.cls||'未填班別')+'｜任務'+r.task+(r.desk?'｜'+r.desk+' 號枱':'');var p=document.createElement('p');p.textContent=[r.theme,r.preset,r.method,r.motifs+' 款紋樣'].filter(Boolean).join('・');var who=document.createElement('p');who.className='muted';who.textContent=r.account+'｜'+r.time;var status=document.createElement('p');status.textContent='載入圖片…';card.append(img,title,p,who,status);$('grid').append(card);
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
  return s.getRange(2,1,n,9).getDisplayValues().map((v,i)=>({row:i+2,time:v[0],account:v[1],id:v[2],cls:v[3],desk:v[4],theme:v[5],preset:v[6],method:v[7],motifs:v[8],task:/^任務五[｜|]/.test(v[5])?5:4})).filter(r=>r.id).reverse();
}
function zaojingGalleryImage(row,id) {
  const s=zaojingGallerySheet_();
  if(!Number.isInteger(row)||row<2||row>s.getLastRow())throw new Error('無效紀錄');
  const meta=s.getRange(row,3,1,9).getValues()[0];
  if(String(meta[0])!==String(id))throw new Error('紀錄已移動，請重新整理');
  const n=Number(meta[7]);
  if(!Number.isInteger(n)||n<1||n>s.getMaxColumns()-11)throw new Error('資料分段數有誤');
  if(meta[8]!=='JSON+SVG+PNG v1')throw new Error('不支援的資料格式');
  const cells=s.getRange(row,12,1,n).getValues()[0];
  const raw=cells.map(v=>{if(typeof v!=='string'||!v.startsWith('~'))throw new Error('作品資料不完整');return v.slice(1);}).join('');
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
    const t=/^任務五[｜|]/.test(v[5])?5:4;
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
