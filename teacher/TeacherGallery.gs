// Install ONLY in the Apps Script project opened from the teacher's private spreadsheet.
// Do not add this file to the student web-app project or deploy it as a web app.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('藻井作品').addItem('教師作品圖庫','openZaojingGallery').addToUi();
}
function openZaojingGallery() {
  const html = HtmlService.createHtmlOutput(`<!doctype html><html lang="zh-Hant"><head><base target="_top"><style>
  *{box-sizing:border-box}body{font:15px system-ui,sans-serif;margin:0;color:#234b43;background:#f6f4ed;padding:18px}h2{margin:0 0 12px}button,select{font:inherit;padding:8px;border:1px solid #aabbb4;border-radius:6px;background:white;color:#234b43}button{cursor:pointer}header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.card{background:white;border:1px solid #d4dcd6;border-radius:10px;padding:12px}.card h3{margin:5px 0}.card p{margin:5px 0;font-size:13px;overflow-wrap:anywhere}.card img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;cursor:zoom-in}.card a{display:inline-block;margin-top:8px;color:#234b43}.preview{position:fixed;inset:0;background:#000c;display:none;align-items:center;justify-content:center;padding:24px;cursor:zoom-out}.preview img{max-width:95%;max-height:95%;object-fit:contain;background:#fff}.muted{color:#64776f}</style></head><body>
  <h2>藻井藝術｜教師作品圖庫</h2><header><label>班別 <select id="cls"></select></label><label>枱號 <select id="desk"></select></label><button id="refresh">重新整理</button><button id="prev">上一頁</button><button id="next">下一頁</button><span id="count"></span></header><p id="msg" role="status">載入中…</p><div id="grid" class="grid"></div><div id="preview" class="preview"><img alt="作品放大"></div>
  <script>
  var data=[],page=0,epoch=0;var $=id=>document.getElementById(id);var size=8;
  function fail(e){$('msg').textContent=e.message||String(e);}
  function opts(id,values){var el=$(id),old=el.value;el.replaceChildren(new Option('全部',''));Array.from(new Set(values.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'zh-Hant',{numeric:true})).forEach(v=>el.add(new Option(v,v)));if(Array.from(el.options).some(o=>o.value===old))el.value=old;}
  function load(){ $('msg').textContent='載入紀錄中…';google.script.run.withFailureHandler(fail).withSuccessHandler(function(rows){data=rows;opts('cls',data.map(r=>r.cls));opts('desk',data.map(r=>r.desk));page=0;render();}).zaojingGalleryList(); }
  function render(){var generation=++epoch;var rows=data.filter(r=>(!$('cls').value||r.cls===$('cls').value)&&(!$('desk').value||r.desk===$('desk').value));page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$('count').textContent=rows.length+' 份作品｜第 '+(page+1)+' / '+Math.max(1,Math.ceil(rows.length/size))+' 頁';$('prev').disabled=page===0;$('next').disabled=(page+1)*size>=rows.length;$('msg').textContent=rows.length?'點擊圖片可放大。':'沒有符合條件的作品。';$('grid').replaceChildren();var batch=rows.slice(page*size,(page+1)*size);
  batch.forEach(function(r){var card=document.createElement('article');card.className='card';var img=document.createElement('img');img.alt='作品載入中';var title=document.createElement('h3');title.textContent=(r.cls||'未填班別')+'｜'+(r.desk?r.desk+' 號枱':'未填枱號');var p=document.createElement('p');p.textContent=[r.theme,r.preset,r.method,r.motifs+' 款紋樣'].filter(Boolean).join('・');var who=document.createElement('p');who.className='muted';who.textContent=r.account+'｜'+r.time;var status=document.createElement('p');status.textContent='載入圖片…';card.append(img,title,p,who,status);$('grid').append(card);
  google.script.run.withFailureHandler(function(e){if(epoch===generation)status.textContent=e.message||String(e);}).withSuccessHandler(function(png){if(epoch!==generation)return;if(!png){status.textContent='沒有可用 PNG';return;}img.src=png;img.alt=title.textContent;img.onclick=function(){$('preview').querySelector('img').src=png;$('preview').style.display='flex';};var a=document.createElement('a');a.href=png;a.download=('藻井_'+r.cls+'_'+r.desk+'_'+r.id+'.png').replace(/[^\\w\\u4e00-\\u9fff.-]/g,'_');a.textContent='下載 PNG';status.replaceChildren(a);}).zaojingGalleryImage(r.row,r.id);
  });}
  $('cls').onchange=$('desk').onchange=function(){page=0;render();};$('refresh').onclick=load;$('prev').onclick=function(){page--;render();};$('next').onclick=function(){page++;render();};$('preview').onclick=function(){this.style.display='none';};document.addEventListener('keydown',e=>{if(e.key==='Escape')$('preview').style.display='none';});load();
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
  return s.getRange(2,1,n,9).getDisplayValues().map((v,i)=>({row:i+2,time:v[0],account:v[1],id:v[2],cls:v[3],desk:v[4],theme:v[5],preset:v[6],method:v[7],motifs:v[8]})).filter(r=>r.id).reverse();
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
