// 立体の計算。作業の履歴（features）を頭から順に作り直す。長さはmm、上がZ。スケッチの計算は cad-sketch.js
// 使っている部品：replicad（MIT）、OpenCascade（LGPL-2.1）。どちらも改造せず読み込むだけ。
(()=>{
let R=null,CA={},cache=[];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],tup=v=>[v.x,v.y,v.z],
 r6=v=>Math.round(v*1e6)/1e6;
async function load(){
 const B='https://cdn.jsdelivr.net/npm/replicad-opencascadejs@1.2.1/dist/';
 const [r,m]=await Promise.all([import('https://cdn.jsdelivr.net/npm/replicad@1.2.2/dist/replicad.js'),import(B+'replicad_single.js')]);
 r.setOC(await m.default({locateFile:()=>B+'replicad_single.wasm'}));R=r}
// ---- スケッチで選んだ所 → 平らな面 ----
const wireL=(L,p)=>{if(L.length===1&&L[0].r)return R.drawCircle(L[0].r).translate(L[0].c[0],L[0].c[1]).sketchOnPlane(p()).wire;let d=R.draw(L[0].a);for(const c of L)d=c.r?d.threePointsArcTo(c.b,Sk.at(c,.5)):d.lineTo(c.b);return d.close().sketchOnPlane(p()).wire};
const wireP=(P,p)=>{let d=R.draw(P[0]);for(let i=1;i<P.length;i++)d=d.lineTo(P[i]);return d.close().sketchOnPlane(p()).wire};
const face=(o,h)=>{const f=R.makeFace(o);return h.length?R.addHolesInFace(f,h):f};
function profile(ents,pick,pl){const u=Sk.union(ents,Sk.find(ents,pick)),p=()=>new R.Plane(pl.o,pl.x,pl.n);return[...u.L.map(l=>face(wireL(l.o,p),l.h.map(h=>wireL(h,p)))),...u.t.map(P=>face(wireP(P[0],p),P.slice(1).map(h=>wireP(h,p))))]}
const bb=s=>s.boundingBox.bounds,apart=(a,b)=>[0,1,2].some(k=>a[1][k]<b[0][k]-1e-4||b[1][k]<a[0][k]-1e-4);
// いくつもの立体を、1回の計算にまとめて足す・引く。重なる物は、別の組に分ける
function many(body,L,op){if(op==='int'){const t=L.length>1?R.makeCompound(L):L[0];return body.intersect(t)}const G=[];for(const s of L){const b=bb(s),g=G.find(g=>g.every(q=>apart(q.b,b)));g?g.push({s,b}):G.push([{s,b}])}for(const g of G){const t=g.length>1?R.makeCompound(g.map(q=>q.s)):g[0].s;body=!body?t:op==='cut'?body.cut(t):body.fuse(t)}return body}
// ---- 面の位置：形の大きさが変わっても付いていくように、割合で覚える ----
const span=(b,n)=>{const [lo,hi]=bb(b),v=[0,1,2].map(i=>[lo[i]*n[i],hi[i]*n[i]]);return[v.reduce((s,q)=>s+Math.min(...q),0),v.reduce((s,q)=>s+Math.max(...q),0)]};
const frac=(b,p,n)=>{const [a,z]=span(b,n);return z-a<1e-6?0:(dot(p,n)-a)/(z-a)};
const place=(b,p,n,f)=>{if(f==null||!b)return p;const [a,z]=span(b,n);return add(p,n,a+f*(z-a)-dot(p,n)).map(r6)};
function planeOf(p,body,planes){if(p.pl)return planes[p.pl]?{...planes[p.pl],pl:p.pl}:p;return{...p,o:place(body,p.o,p.n,p.f)}}
const mid=e=>tup(e.pointAt(.5));
const relB=([lo,hi],p)=>p.map((v,i)=>(v-lo[i])/((hi[i]-lo[i])||1)),rel=(b,p)=>relB(bb(b),p);
function realEdges(b){const n={};for(const f of b.faces)for(const e of f.edges)n[e.hashCode]=(n[e.hashCode]||0)+1;return b.edges.filter(e=>n[e.hashCode]>1)}
function findEdges(b,rels){const x=bb(b),L=realEdges(b).map(e=>({e,m:relB(x,mid(e))}));
 return[...new Set(rels.map(q=>{let k=null,d=.2;for(const o of L){const t=Math.hypot(...o.m.map((v,i)=>v-q[i]));if(t<d){d=t;k=o.e}}if(!k)throw Error('選んだ角が見つかりません。角を選び直してください。');return k}))]}
// 平らな面は、向きと真ん中の位置で覚える
const flat=f=>f.geomType==='PLANE'?tup(f.normalAt()).map(r6):null;
function findFace(b,q){let k=null,d=.35;const x=bb(b);for(const f of b.faces){const n=flat(f);if(!n||dot(n,q.n)<.99)continue;const t=Math.hypot(...relB(x,tup(f.center)).map((v,i)=>v-q.c[i]));if(t<d){d=t;k=f}}if(!k)throw Error('選んだ面が見つかりません。面を選び直してください。');return k}
const sideX=n=>Math.abs(n[2])>.99?[1,0,0]:(v=>{const l=Math.hypot(...v);return v.map(q=>q/l)})(cross([0,0,1],n));
// ---- 穴の形 ----
function drill(f,p,h){const n=f.n,D=f.dia/2;if(!f.ct||f.ct==='s')return R.makeCylinder(D,h,p,n.map(v=>-v));const H=f.d2/2;if(!(H>D))throw Error('広い方の直径を、穴の直径より大きくしてください。');
 const q=f.ct==='b'?[[0,1],[H,1],[H,-f.h2],[D,-f.h2],[D,-h],[0,-h]]:[[0,1],[H+1,1],[D,D-H],[D,-h],[0,-h]];if(f.ct==='b'?!(f.h2>0&&f.h2<h):H-D>=h)throw Error('広い所が、穴より深くなっています。');
 const x=sideX(n),z=cross(x,n);let d=R.draw(q[0]);for(const v of q.slice(1))d=d.lineTo(v);return R.revolution(R.makeFace(d.close().sketchOnPlane(new R.Plane(p,x,z)).wire),p,n,360)}
// くり返しの向き・ミラーの面
const AX={X:[1,0,0],Y:[0,1,0],Z:[0,0,1]};
const midPl=(k,body)=>{const i='xyz'.indexOf(k[1]),n=[0,0,0],o=[0,0,0];n[i]=1;if(k[0]==='m'){const[a,z]=bb(body);o[i]=(a[i]+z[i])/2}return{o,n}};
function copies(f,T,body,mv){if(!T.length)throw Error('くり返す作業を選んでください。');const L={cut:[],join:[]};for(const t of T)for(const m of mv)L[t.op==='cut'?'cut':'join'].push(m(t.s.clone()));return{b:[['join',L.join],['cut',L.cut]].reduce((b,[op,l])=>l.length?many(b,l,op):b,body),t:[...L.join.map(s=>({s,op:'join'})),...L.cut.map(s=>({s,op:'cut'}))]}}
// ---- 1つの作業を行う ----
function step(f,body,planes,all,tools){const use=ids=>(ids||[]).flatMap(i=>tools[i]||[]);
 if(f.type==='sketch'){planes[f.id]=planeOf(f.plane,body,planes);return body}
 if(f.type==='plane'){const p=planeOf(f.plane,body,planes);planes[f.id]={o:add(p.o,p.n,f.d||0).map(r6),x:p.x,n:p.n};return body}
 if(f.type==='extrude'||f.type==='revolve'||f.type==='loft'){const get=(sk,pick)=>{const s=all.find(q=>q.id===sk),p=planes[sk];if(!s||!p)throw Error('元のスケッチがありません。');const F=profile(s.ents,pick,p);if(!F.length)throw Error('元になる形が選ばれていません。');return{s,p,F}};let L;
  if(f.type==='extrude'){const{p,F}=get(f.sk,f.pick);let d=f.d,z=0;if(f.thr){if(!body)throw Error('「すべて」は、切り取る相手の立体があるときに使います。');const[a,b]=span(body,p.n),k=dot(p.o,p.n);d=f.sym?2*Math.max(Math.abs(a-k),Math.abs(b-k))+2:f.d<0?Math.min(-.1,a-k-1):Math.max(.1,b-k+1)}else if(!d)throw Error('長さに0は使えません。');if(f.sym){d=Math.abs(d);z=-d/2}
   L=F.map(q=>R.basicFaceExtrusion(z?q.translate(...p.n.map(v=>v*z)):q,new R.Vector(p.n.map(v=>v*d))))}
  if(f.type==='revolve'){const{s,p,F}=get(f.sk,f.pick),a=axis(s.ents,f.ax);if(!a)throw Error('回す軸がありません。軸にする線を選んでください。');const[A,B]=a,y=cross(p.n,p.x),W=q=>add(add(p.o,p.x,q[0]),y,q[1]),l=Math.hypot(B[0]-A[0],B[1]-A[1]);let lo=0,hi=0;for(const i of Sk.find(s.ents,f.pick)){const r=Sk.regions(s.ents)[i];for(const P of r.text?r.text.flat():r.P)for(const q of P){const v=((B[0]-A[0])*(q[1]-A[1])-(B[1]-A[1])*(q[0]-A[0]))/l;lo=Math.min(lo,v);hi=Math.max(hi,v)}}if(lo<-1e-3&&hi>1e-3)throw Error('形が、回す軸をまたいでいます。軸の片側だけに描いてください。');const g=Math.max(-360,Math.min(360,f.ang||360)),D=[p.x[0]*(B[0]-A[0])+y[0]*(B[1]-A[1]),p.x[1]*(B[0]-A[0])+y[1]*(B[1]-A[1]),p.x[2]*(B[0]-A[0])+y[2]*(B[1]-A[1])];L=F.map(q=>R.revolution(q,W(A),D.map(v=>v/l),g))}
  if(f.type==='loft'){const a=get(f.sk,f.pick),b=get(f.sk2,f.pick2);if(a.F.length!==1||b.F.length!==1)throw Error('ロフトは、1つの形から1つの形へつなぎます。');const o=R.loft([a.F[0].clone().outerWire(),b.F[0].clone().outerWire()],{ruled:true}),I=[a.F[0].clone().innerWires(),b.F[0].clone().innerWires()];if(I[0].length!==I[1].length)throw Error('中の穴の数が、2つの形でちがいます。');L=[I[0].reduce((s,w,i)=>s.cut(R.loft([w,I[1][i]],{ruled:true})),o)]}
  if(!body){if(f.op==='cut'||f.op==='int')throw Error('相手の立体がありません。');const b=many(null,L,'join');tools[f.id]=[{s:b,op:'join'}];return solid(b)}
  tools[f.id]=L.map(s=>({s,op:f.op==='cut'?'cut':'join'}));return solid(many(body,L,f.op))}
 if(!body)throw Error('先に立体を作ってください。');
 if(f.type==='hole'){const p=place(body,f.p,f.n,f.f),[a,z]=span(body,f.n),h=f.depth==null?z-a+1:f.depth;
  if(!(f.dia>0&&h>0))throw Error('穴の大きさを確かめてください。');const s=drill(f,p,h);tools[f.id]=[{s,op:'cut'}];return solid(body.cut(s))}
 if(f.type==='fillet'||f.type==='chamfer'){const w=f.type==='fillet'?'丸められ':'面取りでき';if(!f.edges.length)throw Error('角を選んでください。');const L=findEdges(body,f.edges),v0=R.measureVolume(body);
  let s;try{s=f.type==='fillet'?body.fillet(f.r,e=>e.inList(L)):body.chamfer(f.r,e=>e.inList(L))}catch(e){throw Error(`この大きさでは${w}ません。小さくしてみてください。`)}
  const v=R.measureVolume(s);if(!(v>0)||Math.abs(v-v0)<1e-9)throw Error(`この大きさでは${w}ません。小さくしてみてください。`);return s}
 if(f.type==='shell'){if(!f.faces.length)throw Error('開ける面を選んでください。');if(!(f.t>0))throw Error('厚みを確かめてください。');const L=f.faces.map(q=>findFace(body,q)),v0=R.measureVolume(body);let s;try{s=body.shell(f.t,q=>q.inList(L))}catch(e){throw Error('この厚みでは、くり抜けません。薄くしてみてください。')}const v=R.measureVolume(s);if(!(v>0)||v>=v0-1e-6)throw Error('この厚みでは、くり抜けません。薄くしてみてください。');return s}
 if(f.type==='press'){if(!f.face)throw Error('動かす面を選んでください。');if(!f.d)throw Error('長さに0は使えません。');const q=findFace(body,f.face),n=flat(q),s=R.basicFaceExtrusion(q,new R.Vector(n.map(v=>v*f.d)));return solid(f.d>0?body.fuse(s):body.cut(s))}
 if(f.type==='rpat'){const u=AX[f.a],v=AX[f.b],n=Math.min(60,f.n1|0),m=Math.min(60,f.n2|0),M=[];if(n<1||m<1||n*m<2)throw Error('数を2以上にしてください。');if(n*m>400)throw Error('数が多すぎます。400個までにしてください。');for(let i=0;i<n;i++)for(let j=0;j<m;j++)if(i||j){const d=[0,1,2].map(k=>u[k]*f.s1*i+v[k]*f.s2*j);M.push(s=>s.translate(...d))}const r=copies(f,use(f.src),body,M);tools[f.id]=r.t;return solid(r.b)}
 if(f.type==='cpat'){const n=Math.min(200,f.n|0);if(n<2)throw Error('数を2以上にしてください。');const g=f.ang||360,k=Math.abs(g)>=360?g/n:g/(n-1),o=f.ax?place(body,f.ax.o,f.ax.n,f.ax.f):[0,0,0],d=f.ax?f.ax.n:[0,0,1],M=[];for(let i=1;i<n;i++)M.push(s=>s.rotate(k*i,o,d));const r=copies(f,use(f.src),body,M);tools[f.id]=r.t;return solid(r.b)}
 if(f.type==='mirror'){const p=midPl(f.pl,body),m=s=>s.mirror(new R.Plane(p.o,sideX(p.n),p.n));if(f.all){const s=m(body.clone());tools[f.id]=[];return solid(body.fuse(s))}const r=copies(f,use(f.src),body,[m]);tools[f.id]=r.t;return solid(r.b)}
 return body}
// 回す軸：'y'縦の線・'x'横の線（どちらも原点を通る）、[形の番号, 線の番号]
function axis(ents,a){if(a==='x')return[[0,0],[1,0]];if(a==='y')return[[0,0],[0,1]];const e=a&&ents[a[0]],c=e&&Sk.curves(e)[a[1]];return c&&!c.r?[c.a,c.b]:null}
const solid=b=>{if(!(R.measureVolume(b)>1e-6))throw Error('立体が全部なくなってしまいます。大きさを確かめてください。');return b};
// 変わった所から後ろだけ計算し直す
// key を変えると、別の作業（お手本など）として覚えておく
function build(feats,key='a'){cache=CA[key]||(CA[key]=[]);let body=null,planes={},tools={};const errs={};let ok=true;
 feats.forEach((f,i)=>{const k=JSON.stringify(f),c=cache[i];
  if(ok&&c&&c.k===k){body=c.body;planes={...c.planes};tools={...c.tools};if(c.err)errs[f.id]=c.err;return}
  ok=false;cache.length=i;let err=null;planes={...planes};tools={...tools};
  try{body=step(f,body,planes,feats,tools)}catch(e){err=e&&e.message&&/[ぁ-ん]/.test(e.message)?e.message:'この形は計算できませんでした。数字を変えてみてください。';if(!(e&&e.message&&/[ぁ-ん]/.test(e.message)))last=e}
  if(err)errs[f.id]=err;cache[i]={k,body,planes,tools,err}});
 return{body,planes,errs}}
let last=null;
// ---- 計測・断面 ----
const sub=(b,q)=>q.t==='v'?R.makeVertex(q.p):(q.t==='f'?b.faces:b.edges).find(s=>s.hashCode===q.h);
const size=(b,q)=>{const s=sub(b,q);return q.t==='f'?R.measureArea(s):R.measureLength(s)},dist=(b,p,q)=>R.measureDistanceBetween(sub(b,p),sub(b,q));
// a軸の位置vで切って、片側だけ残す
function half(b,a,v,flip){const i='xyz'.indexOf(a),n=[0,0,0],o=[0,0,0],[lo,hi]=bb(b),s=Math.max(...hi.map((h,k)=>h-lo[k]))*2+20;n[i]=flip?1:-1;o[i]=v;const c=lo.map((l,k)=>(l+hi[k])/2);c[i]=v;const x=sideX(n);return b.clone().intersect(R.basicFaceExtrusion(R.makeFace(R.drawRectangle(s,s).sketchOnPlane(new R.Plane(c,x,n)).wire),new R.Vector(n.map(q=>q*s))))}
function view(body,tol=.05){if(!body)return null;const m=body.mesh({tolerance:tol,angularTolerance:.2}),e=body.meshEdges({tolerance:tol,angularTolerance:.2});
 const x=bb(body),F={},E={},n={};for(const f of body.faces){F[f.hashCode]=f;for(const q of f.edges){const h=q.hashCode;n[h]=(n[h]||0)+1;E[h]=q}}
 return{pos:m.vertices,nor:m.normals,idx:m.triangles,vol:R.measureVolume(body),area:R.measureArea(body),box:x,
  faces:m.faceGroups.map(g=>{const f=F[g.faceId],n=f?flat(f):null;return{h:g.faceId,start:g.start,count:g.count,n,c:n?relB(x,tup(f.center)).map(r6):null,k:f?f.geomType:''}}),
  edges:e.edgeGroups.filter(g=>n[g.edgeId]>1).map(g=>({h:g.edgeId,pts:e.lines.slice(g.start*3,(g.start+g.count)*3),k:E[g.edgeId].geomType,rel:relB(x,mid(E[g.edgeId])).map(r6)}))}}
// 通りぬけている穴の数（点・線・面・輪の数の関係から）
function holes(b){const oc=R.getOC(),n=t=>[...R.iterTopo(b.wrapped,t)].length,E=b.edges.filter(e=>{try{return!oc.BRep_Tool.Degenerated(e.wrapped)}catch(x){return true}}).length,F=b.faces.length;return n('shell')-(n('vertex')-E+F-(b.wires.length-F))/2}
window.Kernel={load,build,view,holes,vol:b=>R.measureVolume(b),axis,sideX,midPl,size,dist,half,frac,cross,dot,add,span,get ready(){return!!R},get R(){return R},get last(){return last},clear(){CA={}},
 stl:b=>b.blobSTL({binary:true,tolerance:.02,angularTolerance:.1}),step:b=>b.blobSTEP()};
})();
