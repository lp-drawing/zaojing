const fs=require('fs'),vm=require('vm'),assert=require('assert');
const rawParts=Array.from({length:5},(_,i)=>{const file=fs.readFileSync('gas/TaskCode'+(i+1)+'.html','utf8');return file.slice(file.indexOf('>')+1,file.indexOf('</script>'));});
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
const index=fs.readFileSync('gas/Index.html','utf8');
assert.deepEqual(JSON.parse(index.match(/var specs=(\[\[.*?\]\]);/)[1]),rawParts.map(x=>[x.length,hash(x)]));
let code=rawParts.join('');
assert(index.includes('code.length!=='+code.length+"||hash(code)!=='"+hash(code)+"'"));
new vm.Script(code);
const router=fs.readFileSync('gas/Router.gs','utf8');
for(const [,name] of index.matchAll(/include_\('([^']+)'\)/g)){assert(router.includes("'"+name+"'"));assert(fs.existsSync('gas/'+name+'.html'));}

let a=code.indexOf(' function edgeBoundary40'),z=code.indexOf(' const edgeChoice40=',a);eval(code.slice(a,z));
let file=fs.readFileSync('gas/MotifReference.html','utf8'),ref=JSON.parse(file.slice(file.indexOf('['),file.lastIndexOf(']')+1));
assert.equal(ref.length,50);assert.equal(new Set(ref.map(r=>r.id)).size,50);
const mapSource=code.match(/themeMap22=(\{[^;]+\});/)[1],themeMap=vm.runInNewContext('('+mapSource+')');
const visibleIds=new Set(ref.map(x=>x.id));assert.equal(visibleIds.size,50);
for(const [theme,ids] of Object.entries(themeMap)){assert(ids.length>=5&&ids.length<=10,theme);assert.equal(new Set(ids).size,ids.length);for(const id of ids)assert(visibleIds.has(id));}
let motifData=Object.fromEntries(ref.map(r=>[r.id,r])),f;const frameFor2=()=>f,rad=a=>a*Math.PI/180,scaleOf=s=>s.scale,coverage=s=>s.coverage,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rect=(x,y,w,h,a)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const overlap=(a,b)=>{for(const p of [a,b])for(let j=0;j<4;j++){const dx=p[(j+1)%4][0]-p[j][0],dy=p[(j+1)%4][1]-p[j][1],v=q=>q.map(([x,y])=>dy*x-dx*y),x=v(a),y=v(b);if(Math.max(...x)<=Math.min(...y)+.00001||Math.max(...y)<=Math.min(...x)+.00001)return false;}return true};
let count=0,overlapCount=0;
for(const m of ref.filter(r=>r.tile))for(const sides of [4,8])for(const angle of [0,22.5,45])for(const r of [20,55,100,175,250])for(const edgeOffset of [-50,-8,8,50])for(const scale of [25,100,175])for(const frac of [30,100]){
 const vertexFactor=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+180/sides+i*360/sides);return Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))/Math.cos(Math.PI/sides)}));
 if(r*vertexFactor>270)continue;
 f={r,a:angle,l:{type:sides===4?'square':'oct'}};
 const ed=polygonEdgeLayout40({k:m.id,scale,coverage:frac,edgeOffset});assert(ed,JSON.stringify({m:m.id,sides,angle,r,edgeOffset,scale,frac}));assert(Math.abs(ed.h/ed.unit-(m.tileHeight||40)/48)<1e-8);
 const boxes=[],h=ed.R*Math.tan(Math.PI/sides);
 for(let j=0;j<sides;j++){const t=rad(angle+j*360/sides);boxes.push(rect(...rot(0,-ed.R,t),ed.w,ed.h,t));if(ed.corner)boxes.push(rect(...rot(h,-ed.R,t),ed.unit,ed.h,t+Math.PI/sides));}
 for(const box of boxes)for(const [x,y] of box){assert(Math.max(Math.abs(x),Math.abs(y))<=296.01,'canvas');const signed=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+i*360/sides);return Math.cos(a)*x+Math.sin(a)*y}));assert(edgeOffset<0?signed<=r-7.9:signed>=r+1.9,'side');}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)if(overlap(boxes[i],boxes[j]))overlapCount++;
 count++;
}
console.log({count,overlapCount});assert.equal(overlapCount,0);

// R3.6: continuous corner paths and optional same-size independent ornaments.
const built22=50,mode=s=>s.arrangement||'edge';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const close=(a,b)=>assert(dist(a,b)<1e-7,JSON.stringify({a,b}));
function noCross(points){
 const p=points.filter((x,i)=>!i||dist(x,points[i-1])>1e-8);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<p.length-1;i++)for(let j=i+2;j<p.length-1;j++){
  const [a,b,c,d]=[p[i],p[i+1],p[j],p[j+1]];
  assert(!(cross(a,b,c)*cross(a,b,d)<-1e-12&&cross(c,d,a)*cross(c,d,b)<-1e-12),'crossing');
 }
}
for(const rev of [true,false]){const p=fretUnit41(rev);close(p[0],[0,.8]);close(p.at(-1),[1,.8]);noCross(p);}
let cornerChecks=0;
for(const k of [2,18,19])for(const sides of [4,8])for(const angle of [0,22.5,45])for(const r of [55,115,175])for(const edgeOffset of [-25,25])for(const scale of [30,100,180]){
 f={r,a:angle,l:{type:sides===4?'square':'oct'}};
 const ed=polygonEdgeLayout40({k,scale,coverage:100,edgeOffset});assert(ed);
 const a=2*Math.PI/sides,worldNext=([x,y])=>[...rot(x,y-ed.R,a)].map((v,i)=>v+(i?ed.R:0));
 const p=fretSide41(ed,k);
 close(p.at(-2),worldNext(p[0]));
 noCross(p);
 for(const y of [-ed.h*.49,ed.h*.49]){const line=railSide41(ed,y);close(line[1],worldNext(line[0]));}
 if(k===19)for(const d of [-1,1].map(x=>x*Math.min(ed.h,ed.unit)*.018)){
  const line=offsetFret41(p,d);assert(line.every(v=>v.every(Number.isFinite)));close(line.at(-2),worldNext(line[0]));noCross(line);
 }
 const size=Math.min(ed.unit,ed.h)*.90,sideHalf=ed.R*Math.tan(Math.PI/sides);
 const boxes=[];
 for(let j=0;j<sides;j++){const t=rad(angle+j*360/sides);boxes.push(rect(...rot(0,-ed.R,t),ed.w,ed.h,t));boxes.push(rect(...rot(sideHalf,-ed.R,t),size,size,t+Math.PI/sides));}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert(!overlap(boxes[i],boxes[j]),'decor overlap');
 cornerChecks++;
}
assert.equal(cornerMode41({k:2}),'same');
assert.equal(cornerMode41({k:2,edgeCornerMode:'seam'}),'seam');
assert.equal(cornerMode41({k:0,edgeCornerMode:'seam'}),'same');
assert.equal(cornerMode41({k:2,edgeCornerMode:'decor'}),'decor');
assert.equal(cornerMotif41({k:2,edgeCornerMotif:-1}),null);
assert.equal(cornerMotif41({k:2,edgeCornerMotif:18}),null);
assert.deepEqual(cornerKinds41({k:2,edgeCornerMode:'decor',edgeCornerMotif:0,coverage:100}),[0]);
assert.deepEqual(cornerKinds41({k:2,edgeCornerMode:'decor',edgeCornerMotif:0,coverage:50}),[]);
console.log({cornerChecks});

// R3.7: identical fret cells in the square grid; taper only lotus petals,
// preserving their aspect ratio and staying in the chosen region.
let newCornerChecks=0;
for(const k of [2,18,19,4])for(const sides of k===4?[4,8]:[4])for(const angle of [0,22.5,45])for(const r of [55,115,175,225])for(const edgeOffset of [-25,25])for(const scale of [30,100,175]){
 const vf=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+180/sides+i*360/sides);return Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))/Math.cos(Math.PI/sides)}));
 if(r*vf>270)continue;
 f={r,a:angle,l:{type:sides===4?'square':'oct'}};
 const ed=polygonEdgeLayout40({k,scale,coverage:100,edgeOffset});assert(ed);
 const boxes=[],half=ed.R*Math.tan(Math.PI/sides);
 for(let j=0;j<sides;j++){const t=rad(angle+j*360/sides);
   if(k!==4){const g=fretGrid37(ed);assert(Math.abs(g.h/g.unit-ed.h/ed.unit)<1e-9);
     for(let n=1;n<=ed.n+1;n++)boxes.push(rect(...rot(-half+n*g.pitch,-ed.R,t),g.unit,g.h,t));
   }else {
     for(let n=0;n<ed.n;n++){const taper=ed.n>=3&&(n===0||n===ed.n-1)?.94:1;
       boxes.push(rect(...rot(-ed.w/2+(n+.5)*ed.unit,-ed.R+(1-taper)*ed.h/2,t),ed.unit*taper,ed.h*taper,t));}
     const c=petalCorner37(ed),bisector=t+Math.PI/sides,[x,y]=rot(half,-ed.R,t),[dx,dy]=rot(0,-c.shift,bisector);
     boxes.push(rect(x+dx,y+dy,ed.unit*c.scale,ed.h*c.scale,bisector));
   }
 }
 for(const box of boxes)for(const [x,y] of box){assert(Math.max(Math.abs(x),Math.abs(y))<=296.01,'canvas');const signed=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+i*360/sides);return Math.cos(a)*x+Math.sin(a)*y}));assert(edgeOffset<0?signed<=r-7.9:signed>=r+1.9,'side');}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert(!overlap(boxes[i],boxes[j]),'corner overlap');
 newCornerChecks++;
}
assert.equal(ref.filter(m=>m.category===5).length,10);
assert.equal(themeMap['帝王威儀／皇權象徵'].includes(36),true);
assert.equal(themeMap['清淨與莊嚴'].includes(35),true);
assert(code.includes('stroke:preStroke37(l)'));
assert(code.includes('obj.motifReferenceVersion===2?32'));
console.log({newCornerChecks});

// R3.8: exactly 10 in each of 5 visible categories.
const counts=Array(6).fill(0);
for(const m of ref)counts[m.category||(m.num<=5?1:m.num<=13?2:m.num<=18?3:4)]++;

assert.deepEqual(counts.slice(1),[10,10,10,10,10]);
assert(ref.some(m=>m.name==='祥雲紋'));
assert.equal(cornerMode41({k:27}),'aligned');assert.equal(cornerMode41({k:28}),'aligned');assert.equal(cornerMode41({k:28,edgeCornerMode:'same'}),'same');
let bandChecks=0,alignChecks=0;
for(const k of [2,4,27,28,34])for(const sides of [4,8])for(const r of [55,125,200])for(const angle of [0,22.5])for(const stroke of [12,20,36]){
 const vf=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+180/sides+i*360/sides);return Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))/Math.cos(Math.PI/sides)}));if(r*vf>270)continue;
 f={r,a:angle,l:{type:sides===4?'square':'oct',stroke}};
 const ed=polygonEdgeLayout40({k,scale:100,coverage:100,edgeOffset:0,edgeOnBand38:true});assert(ed);assert(Math.abs(ed.R-r)<1e-8);assert(Math.hypot(ed.unit,ed.h)/2<=stroke/2-1+1e-8);bandChecks++;
 if(k===27||k===28){const c=chainLayout38(ed,k),centers=[];for(let j=0;j<sides;j++)for(let n=1;n<=ed.n+1;n++)centers.push(rot(-c.half+n*c.pitch,-ed.R,rad(angle+j*360/sides)));for(let i=0;i<centers.length;i++){const a=centers[i],b=centers[(i+1)%centers.length];assert(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-c.pitch)<1e-7);}alignChecks++;}
}
const drafts=fs.readFileSync('gas/Drafts.gs','utf8'),valid=vm.runInNewContext(drafts.slice(drafts.indexOf('function validDraftSlots38_'),drafts.indexOf('function saveDraft'))+'; validDraftSlots38_');
assert(valid(undefined));
const slot={index:{practice:0,motifs:1,color:2},banks:{practice:[null,{layers:[{},{},{}]},null],motifs:[{layers:[{}],stamps:[]},null,null],color:[{paint:{base:'data',image:'data'}},null,null]}};
assert(valid(slot));assert(!valid({...slot,index:{...slot.index,color:0}}));
assert(!valid({index:slot.index,banks:{...slot.banks,motifs:[{layers:[{}],stamps:Array(41).fill({})},null,null]}}));
assert(code.includes('workSlots38={practice:[null,null,null],motifs:[null,null,null],color:[null,null,null]}'));
assert(code.includes("usePre38.textContent='使用這份構圖到任務四 →'"));
console.log({bandChecks,alignChecks,categories:counts.slice(1)});

// R3.9: convert only a cloned colouring band into a dark boundary + white interior.
// Both paths retain the same geometry and joins; the original design remains unchanged.
const outline39=vm.runInNewContext(code.slice(code.indexOf(' function outlineBand39('),code.indexOf(' function cleanBoard('))+';outlineBand39');
class SvgStub39 {
 constructor(attrs){this.attrs={...attrs};}
 getAttribute(k){return this.attrs[k]??null;}
 setAttribute(k,v){this.attrs[k]=String(v);}
 removeAttribute(k){delete this.attrs[k];}
 cloneNode(){return new SvgStub39(this.attrs);}
}
for(const w of [8,12,20,36]) {
 const original=new SvgStub39({'stroke-width':w,stroke:'#eaf1e8',fill:'none','stroke-linejoin':'miter','data-band38':'1',points:'0,-50 50,0 0,50 -50,0'});
 const inner=original.cloneNode(),children=[inner];
 inner.parentNode={insertBefore:(e,b)=>children.splice(children.indexOf(b),0,e)};
 outline39(inner);
 assert.equal(children.length,2);
 assert.equal(children[0].attrs.stroke,'#252525');
 assert.equal(Number(children[0].attrs['stroke-width']),w);
 assert.equal(children[0].attrs['data-band38'],undefined);
 assert.equal(inner.attrs.stroke,'#fff');
 assert.equal(Number(inner.attrs['stroke-width']),w-3);
 assert.equal(inner.attrs.points,children[0].attrs.points);
 assert.equal(inner.attrs['stroke-linejoin'],'miter');
 assert.equal(original.attrs.stroke,'#eaf1e8');
}
console.log('R3.9: closed colouring bands preserve original geometry and design');

// R4.0: position repeats beyond the physical thickness of the selected frame,
// not merely beyond its centreline. Test minimum requested offset, thick
// outermost frames, rotations, and mitered vertices.
let physicalEdgeChecks=0;
for(const m of ref.filter(x=>x.tile))for(const sides of [4,8])for(const angle of [0,22.5,45])for(const stroke of [8,20,36])for(const edgeOffset of [-2,2,30]){
 const vf=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+180/sides+i*360/sides);return Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))/Math.cos(Math.PI/sides)}));
 for(const rawR of [65,150/vf,270/vf]){
  const r=edgeOffset>0?Math.min(rawR,274/vf-stroke/2):rawR;
  f={r,a:angle,l:{type:sides===4?'square':'oct',stroke}};
  const ed=polygonEdgeLayout40({k:m.id,scale:100,coverage:100,edgeOffset});assert(ed,JSON.stringify({m:m.id,sides,angle,r,stroke,edgeOffset}));
  const half=ed.R*Math.tan(Math.PI/sides),boxes=[];
  for(let j=0;j<sides;j++){
   const t=rad(angle+j*360/sides);
   boxes.push(rect(...rot(0,-ed.R,t),ed.w,ed.h,t));
   boxes.push(rect(...rot(half,-ed.R,t),ed.unit,ed.h,t+Math.PI/sides));
   if(m.id===4){const c=petalCorner37(ed),[x,y]=rot(half,-ed.R,t),[dx,dy]=rot(0,-c.shift,t+Math.PI/sides);boxes.push(rect(x+dx,y+dy,ed.unit*c.scale,ed.h*c.scale,t+Math.PI/sides));}
  }
  for(const box of boxes)for(const [x,y] of box){
    assert(Math.max(Math.abs(x),Math.abs(y))<=(edgeOffset>0?298.51:296.01),'canvas');
    const signed=Math.max(...Array.from({length:sides},(_,i)=>{const a=rad(angle-90+i*360/sides);return Math.cos(a)*x+Math.sin(a)*y}));
    assert(edgeOffset>0?signed>=r+stroke/2+1.49:signed<=r-stroke/2-1.49,'physical boundary clearance');
  }
  physicalEdgeChecks++;
 }
}
const ringSource=rawParts[1].slice(rawParts[1].indexOf('function ringSide6('),rawParts[1].indexOf('const updateRot6='));
let ringChecks40=0;
for(const stroke of [8,20,36])for(const r of [45,120,270])for(const side of ['inside','outside'])for(const angle of [0,30,90,135])for(const gap of [0,4,50]){
 const frame={r,l:{type:'circle',stroke}},data={w:54,h:82},s={k:4,ringSide:side,ringGap:gap,ringCount:12,angle};
 const context={ringLayout2:null,ringFrameFor:()=>frame,dim2:()=>data,motifData,clamp,rad};
 vm.runInNewContext(ringSource,context);
 const rg=context.ringLayout2(s);assert(rg);
 const u=Math.abs(Math.sin(rad(angle))),v=Math.abs(Math.cos(rad(angle))),hw=rg.w/2,hh=rg.h/2;
 const near=Math.hypot(Math.max(0,rg.R*u-hw),Math.max(0,rg.R*v-hh)),far=Math.hypot(rg.R*u+hw,rg.R*v+hh);
 assert(side==='outside'?near>=r+stroke/2+1.49:far<=r-stroke/2-1.49,'physical ring boundary');assert(far<=297.01);
 ringChecks40++;
}
console.log({physicalEdgeChecks,ringChecks40});
const frameSource=rawParts[1].slice(rawParts[1].indexOf('function extent8('),rawParts[1].indexOf('function normalize8('));
for(const [type,angle] of [['square',0],['square',45],['diamond',0],['diamond',45],['oct',22.5],['circle',0]]){
 const l={type,angle,size:185,stroke:36},context={layers:[l],stamps:[],mode,rad,frameScale2:null,ringSide6:s=>s.ringSide};
 vm.runInNewContext(frameSource,context);
 l.size=context.limit8(l);
 assert.equal(context.frameScale2(),1);
 context.stamps=[type==='circle'?{arrangement:'ring',ringFrame:0,ringSide:'outside'}:{arrangement:'edge',frame:0,edgeOffset:2}];
 const k=context.frameScale2(),a=rad(angle),v=type==='diamond'?Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))):context.extent8(l),sv=type==='diamond'?v*Math.SQRT2:v;
 assert(k>0&&k<=1);assert(l.size*1.45*v*k+sv*l.stroke/2<=274.00001);
}
console.log('R4.0: thick exterior frame fitting preserves scale ratios');

// R4.1: same-size rotated regions are found in one step; dissimilar shapes
// and the canvas background are excluded. Current colours define new hand-drawn
// closed boundaries, while the source region map still protects original ink.
const paintSource41=rawParts[1].slice(rawParts[1].indexOf('function describeRegions41('),rawParts[1].indexOf('function dominantSeed41('));
const {describeRegions41,similarRegion41,floodCurrent41}=vm.runInNewContext(paintSource41+';({describeRegions41,similarRegion41,floodCurrent41})');
{
 const W=240,H=160,map=new Int32Array(W*H),groups=[[],[],[],[],[],[],[]];
 const shapes=[
  [30,30,0,(x,y)=>x*x/144+y*y/36<=1],
  [85,30,Math.PI/4,(x,y)=>x*x/144+y*y/36<=1],
  [140,30,Math.PI/2,(x,y)=>x*x/144+y*y/36<=1],
  [30,90,0,(x,y)=>x*x+y*y<=64],
  [85,90,0,(x,y)=>Math.max(Math.abs(x),Math.abs(y))<=7],
  [0,90,0,(x,y)=>x*x+y*y<=64]];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<shapes.length;k++){
  const [cx,cy,a,test]=shapes[k],dx=x-cx,dy=y-cy;
  if(test(dx*Math.cos(a)+dy*Math.sin(a),-dx*Math.sin(a)+dy*Math.cos(a))){const i=y*W+x;map[i]=k+1;groups[k+1].push(i);break;}
 }
 const d=describeRegions41(map,groups,W,H);
 assert(similarRegion41(d[1],d[2]));assert(similarRegion41(d[1],d[3]));
 assert(!similarRegion41(d[1],d[4]));assert(!similarRegion41(d[4],d[5]));assert(!similarRegion41(d[4],d[6]));
}
{
 const W=80,H=80,map=new Int32Array(W*H).fill(1),data=new Uint8ClampedArray(W*H*4).fill(255);
 // Closed freehand rectangle within one original region, with a dark ink border.
 for(let y=20;y<=60;y++)for(let x=20;x<=60;x++){if(x<23||x>57||y<23||y>57){const j=(y*W+x)*4;data[j]=data[j+1]=data[j+2]=30;}}
 let seed=40*W+40,pixels=floodCurrent41(data,map,W,H,seed,1);assert.equal(pixels.length,35*35);
 assert(!pixels.includes(0));assert(!pixels.includes(20*W+40));
 for(const i of pixels){data[i*4]=180;data[i*4+1]=55;data[i*4+2]=40;}
 pixels=floodCurrent41(data,map,W,H,seed,1);assert.equal(pixels.length,35*35,'recolour hand-drawn interior');
 // A separate protected original region cannot be crossed even if current colour matches.
 map[40*W+40]=-1;assert.equal(floodCurrent41(data,map,W,H,seed,1).length,0);
}
console.log('R4.1: rotated region matching and hand-drawn flood boundary tests passed');
{
 const W=80,H=80,N=W*H,map=new Int32Array(N).fill(1),groups=[[],[],[]],base=new Uint8ClampedArray(N*4).fill(255),pixels=base.slice();
 for(let i=0;i<N;i++){if(i%W>=65)map[i]=2;groups[map[i]].push(i);}
 for(let y=20;y<=60;y++)for(let x=20;x<=60;x++)if(x<23||x>57||y<23||y>57){const at=(y*W+x)*4;pixels[at]=pixels[at+1]=pixels[at+2]=30;}
 const seed=40*W+40,outline=20*W+40,other=40*W+70;
 let current=pixels.slice(),input={value:'#b43728'},undo={disabled:true};
 const context={canvas:{width:W,height:H},ctx:{getImageData:()=>({data:current.slice()}),putImageData:im=>{current=im.data.slice();}},paintBase:{data:base},regionMap7:map,regionPixels7:groups,selectedSeeds41:new Map(),regions7:()=>true,paintHistory:[],clamp,$:id=>id==='paintColor'?input:undo,clearSelection7:()=>context.selectedSeeds41.clear(),paintMessage:()=>{}};
 const source=rawParts[1].slice(rawParts[1].indexOf('function floodCurrent41('),rawParts[1].indexOf('fillAt=function(p){const id=regionAt7(p)'));
 vm.runInNewContext(source,context);
 context.selectedSeeds41.set(1,seed);context.applyRegions7([1,2]);
 const rgb=i=>Array.from(current.slice(i*4,i*4+3));
 assert.deepEqual(rgb(seed),[180,55,40]);assert.deepEqual(rgb(other),[180,55,40]);assert.deepEqual(rgb(outline),[30,30,30]);assert.deepEqual(rgb(0),[255,255,255]);assert.equal(context.paintHistory.length,1);
 context.selectedSeeds41.set(1,seed);context.applyRegions7([1,2],true);
 assert.deepEqual(rgb(seed),[255,255,255]);assert.deepEqual(rgb(other),[255,255,255]);assert.deepEqual(rgb(outline),[30,30,30]);assert.equal(context.paintHistory.length,2);
 assert.deepEqual(Array.from(context.paintHistory[1].data.slice(seed*4,seed*4+3)),[180,55,40]);
}
console.log('R4.1: batch fills and clears preserve hand-drawn outline, use one undo snapshot');

// R4.2: cyclic paths follow clockwise geometry, not scan order; rows
// preserve the phase of an anchor anywhere in the row.
const spaceSource42=rawParts[1].slice(rawParts[1].indexOf('function spacedRegions42('),rawParts[1].indexOf('function selectSimilar42('));
const {spacedRegions42}=vm.runInNewContext(spaceSource42+';({spacedRegions42})');
const spaced42=(coords,anchor,step)=>spacedRegions42(coords.map((_,i)=>i+1).reverse(),[null,...coords.map(([cx,cy])=>({cx,cy}))],anchor,step);
for(const count of [8,9,12,24]){
 const coords=Array.from({length:count},(_,i)=>[150+80*Math.cos(i*2*Math.PI/count),70+80*Math.sin(i*2*Math.PI/count)]);
 for(let anchor=1;anchor<=count;anchor++)for(const step of [1,2,3]){
  const r=spaced42(coords,anchor,step);assert(r.loop);assert.equal(r.total,count);
  assert.deepEqual(Array.from(r.ids),Array.from({length:Math.ceil(count/step)},(_,i)=>(anchor-1+i*step)%count+1));
 }
}
const square42=[[0,0],[10,0],[20,0],[30,0],[30,10],[30,20],[30,30],[20,30],[10,30],[0,30],[0,20],[0,10]];
assert.deepEqual(Array.from(spaced42(square42,3,3).ids),[3,6,9,12]);
for(const [dx,dy] of [[1,0],[0,1],[2,3],[-2,3]]){
 const coords=Array.from({length:8},(_,i)=>[i*dx*20,i*dy*20]);
 for(const step of [1,2,3])for(let anchor=1;anchor<=8;anchor++){
  const r=spaced42(coords,anchor,step);assert(!r.loop);
  assert.deepEqual(Array.from(r.ids).sort((a,b)=>a-b),Array.from({length:8},(_,i)=>i+1).filter(i=>(i-anchor)%step===0));
 }
}
assert.deepEqual(Array.from(spaced42([[30,30]],1,3).ids),[1]);
console.log('R4.2: circular, polygonal and straight-row interval phases passed');

// R4.3: personal composition is accessible even before either observation is correct.
{
 const source=rawParts[2].slice(rawParts[2].indexOf('const sw12=switchPage;'),rawParts[2].indexOf('preNav12.onclick='));
 for(const checked of [[false,false],[true,false],[true,true]]){
  const nodes=Object.fromEntries(['observe','design','colorPage','navObserve','navDesign'].map(id=>[id,{hidden:false,classList:{remove(){}}}]));
  const env={obsChecked8:checked,PRESTUDY10:false,switchPage:p=>{env.step7=p;},step7:'observe',practice12:{hidden:true},preActive12:false,preNav12:{classList:{add(){},remove(){}}},preDraw12(){},window:{scrollTo(){}},$:id=>nodes[id]};
  vm.runInNewContext(source,env);env.switchPage('practice');
  assert.equal(env.step7,'practice');assert.equal(env.practice12.hidden,false);assert.equal(env.preActive12,true);assert(nodes.observe.hidden);
  assert.deepEqual(checked,env.obsChecked8);
  env.switchPage('observe');assert.equal(env.step7,'observe');assert(env.practice12.hidden);
 }
 assert(rawParts[1].includes('nextObs8.disabled=false;'));
 assert(rawParts[2].includes("switchPage(obj.page==='practice'?'practice':'observe');"));
}
console.log('R4.3: task 02 opens and restores independently of task 01');
