// 立体の計算。作業の履歴（features）を頭から順に作り直す。長さはmm、上がZ。
// 使っている部品：replicad（MIT）、OpenCascade（LGPL-2.1）。どちらも改造せず読み込むだけ。
(()=>{
let R=null,cache=[];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],tup=v=>[v.x,v.y,v.z],
 r6=v=>Math.round(v*1e6)/1e6;
async function load(){
 const B='https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/';
 const [r,m]=await Promise.all([import('https://cdn.jsdelivr.net/npm/replicad@1.2.2/dist/replicad.js'),import(B+'replicad_single.js')]);
 r.setOC(await m.default({locateFile:()=>B+'replicad_single.wasm'}));R=r}
// ---- スケッチの中の「囲まれた所」 ----
const pts=e=>e.t==='rect'?[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]]:[...Array(24)].map((_,i)=>[e.x+e.r*Math.cos(i*Math.PI/12),e.y+e.r*Math.sin(i*Math.PI/12)]);
const area=e=>e.t==='rect'?e.w*e.h:Math.PI*e.r*e.r;
const inside=(e,[x,y])=>e.t==='rect'?x>=e.x-1e-6&&x<=e.x+e.w+1e-6&&y>=e.y-1e-6&&y<=e.y+e.h+1e-6:Math.hypot(x-e.x,y-e.y)<=e.r+1e-6;
const holds=(a,b)=>a!==b&&area(a)>area(b)&&pts(b).every(p=>inside(a,p));
function regions(ents){const par=ents.map(b=>{let k=-1;ents.forEach((a,i)=>{if(holds(a,b)&&(k<0||area(a)<area(ents[k])))k=i});return k});
 return ents.map((e,i)=>({i,par:par[i],kids:par.flatMap((p,j)=>p===i?[j]:[])}))}
const draw=e=>e.t==='rect'?R.drawRectangle(e.w,e.h).translate(e.x+e.w/2,e.y+e.h/2):R.drawCircle(e.r).translate(e.x,e.y);
function profile(ents,pick){const rg=regions(ents),out=[];
 const sub=(d,i)=>{for(const k of rg[i].kids)d=pick.includes(k)?sub(d,k):d.cut(draw(ents[k]));return d};
 for(const i of pick)if(rg[i]&&!pick.includes(rg[i].par))out.push(sub(draw(ents[i]),i));return out}
// ---- 面の位置：形の大きさが変わっても付いていくように、割合で覚える ----
const span=(b,n)=>{const [lo,hi]=b.boundingBox.bounds,v=[0,1,2].map(i=>[lo[i]*n[i],hi[i]*n[i]]);return[v.reduce((s,q)=>s+Math.min(...q),0),v.reduce((s,q)=>s+Math.max(...q),0)]};
const frac=(b,p,n)=>{const [a,z]=span(b,n);return z-a<1e-6?0:(dot(p,n)-a)/(z-a)};
const place=(b,p,n,f)=>{if(f==null||!b)return p;const [a,z]=span(b,n);return add(p,n,a+f*(z-a)-dot(p,n)).map(r6)};
function planeOf(f,body){const p=f.plane;return{...p,o:place(body,p.o,p.n,p.f)}}
const mid=e=>tup(e.pointAt(.5));
const rel=(b,p)=>{const [lo,hi]=b.boundingBox.bounds;return p.map((v,i)=>(v-lo[i])/((hi[i]-lo[i])||1))};
function realEdges(b){const n={};for(const f of b.faces)for(const e of f.edges)n[e.hashCode]=(n[e.hashCode]||0)+1;return b.edges.filter(e=>n[e.hashCode]>1)}
function findEdges(b,rels){const L=realEdges(b).map(e=>({e,m:rel(b,mid(e))}));
 return[...new Set(rels.map(q=>{let k=null,d=.2;for(const o of L){const t=Math.hypot(...o.m.map((v,i)=>v-q[i]));if(t<d){d=t;k=o.e}}if(!k)throw Error('丸める角が見つかりません。角を選び直してください。');return k}))]}
// ---- 1つの作業を行う ----
function step(f,body,planes,all){
 if(f.type==='sketch'){planes[f.id]=planeOf(f,body);return body}
 if(f.type==='extrude'){const sk=all.find(s=>s.id===f.sk),pl=planes[f.sk];if(!sk||!pl)throw Error('元のスケッチがありません。');
  if(!f.d)throw Error('長さに0は使えません。');
  const P=()=>new R.Plane(pl.o,pl.x,pl.n);let t=null;
  for(const d of profile(sk.ents,f.pick)){const s=d.sketchOnPlane(P()).extrude(f.d);t=t?t.fuse(s):s}
  if(!t)throw Error('押し出す形が選ばれていません。');
  if(!body){if(f.op==='cut')throw Error('切り取る相手の立体がありません。');return t}
  return f.op==='cut'?solid(body.cut(t)):body.fuse(t)}
 if(!body)throw Error('先に立体を作ってください。');
 if(f.type==='hole'){const p=place(body,f.p,f.n,f.f),[a,z]=span(body,f.n);const h=f.depth==null?z-a+1:f.depth;
  if(!(f.dia>0&&h>0))throw Error('穴の大きさを確かめてください。');
  return solid(body.cut(R.makeCylinder(f.dia/2,h,p,f.n.map(v=>-v))))}
 if(f.type==='fillet'){if(!f.edges.length)throw Error('丸める角を選んでください。');const L=findEdges(body,f.edges);
  let s;try{s=body.fillet(f.r,e=>e.inList(L))}catch(e){throw Error('この半径では丸められません。小さくしてみてください。')}
  const v=R.measureVolume(s);if(!(v>0))throw Error('この半径では丸められません。小さくしてみてください。');return s}
 return body}
const solid=b=>{if(!(R.measureVolume(b)>1e-6))throw Error('立体が全部なくなってしまいます。大きさを確かめてください。');return b};
// 変わった所から後ろだけ計算し直す
function build(feats){let body=null,planes={};const errs={};let ok=true;
 feats.forEach((f,i)=>{const k=JSON.stringify(f),c=cache[i];
  if(ok&&c&&c.k===k){body=c.body;planes={...c.planes};if(c.err)errs[f.id]=c.err;return}
  ok=false;cache.length=i;let err=null;planes={...planes};
  try{body=step(f,body,planes,feats)}catch(e){err=e&&e.message&&/[ぁ-ん]/.test(e.message)?e.message:'この形は計算できませんでした。数字を変えてみてください。'}
  if(err)errs[f.id]=err;cache[i]={k,body,planes,err}});
 return{body,planes,errs}}
function view(body){if(!body)return null;const m=body.mesh({tolerance:.05,angularTolerance:.2}),e=body.meshEdges({tolerance:.05,angularTolerance:.2});
 const F={};for(const f of body.faces)F[f.hashCode]=f;const E={};for(const x of realEdges(body))E[x.hashCode]=x;
 return{pos:m.vertices,nor:m.normals,idx:m.triangles,vol:R.measureVolume(body),box:body.boundingBox.bounds,
  faces:m.faceGroups.map(g=>{const f=F[g.faceId];return{start:g.start,count:g.count,n:f&&f.geomType==='PLANE'?tup(f.normalAt()).map(r6):null}}),
  edges:e.edgeGroups.filter(g=>E[g.edgeId]).map(g=>({pts:e.lines.slice(g.start*3,(g.start+g.count)*3),rel:rel(body,mid(E[g.edgeId])).map(r6)}))}}
window.Kernel={load,build,view,regions,frac,cross,dot,add,get ready(){return!!R},get R(){return R},
 stl:b=>b.blobSTL({binary:true,tolerance:.02,angularTolerance:.1}),step:b=>b.blobSTEP()};
})();
