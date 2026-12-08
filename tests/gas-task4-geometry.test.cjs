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

let a=code.indexOf(' function polygonEdgeLayout40'),z=code.indexOf(' const edgeChoice40=',a);eval(code.slice(a,z));
let file=fs.readFileSync('gas/MotifReference.html','utf8'),ref=JSON.parse(file.slice(file.indexOf('['),file.lastIndexOf(']')+1));
assert.equal(ref.length,30);assert.equal(new Set(ref.map(r=>r.id)).size,30);
const mapSource=code.match(/themeMap22=(\{[^;]+\});/)[1],themeMap=vm.runInNewContext('('+mapSource+')');
const visibleIds=new Set([...ref.map(x=>x.id),11,14]);assert.equal(visibleIds.size,32);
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
