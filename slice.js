// 印刷準備の計算：STLを読み、層に切り、ノズルの通り道を作る（単位mm、Zが上）。多角形の計算は clipper-lib（BSL-1.0）
window.Slice=(()=>{
const S=1000,W=.45,FIL=1.75,DENS=1.24;
const C=()=>ClipperLib;
function parse(buf){const d=new DataView(buf),n=buf.byteLength>=84?d.getUint32(80,true):-1;
 if(n>0&&buf.byteLength>=84+n*50&&buf.byteLength<84+n*50+4096){const o=new Float32Array(n*9);for(let i=0;i<n;i++)for(let j=0;j<9;j++)o[i*9+j]=d.getFloat32(84+i*50+12+j*4,true);return ok(o)}
 const t=new TextDecoder().decode(buf),v=[];if(!/^\s*solid/i.test(t))throw Error('STLファイルではないようです。');const re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;let m;while(m=re.exec(t))v.push(+m[1],+m[2],+m[3]);if(!v.length||v.length%9)throw Error('STLの中身が読めませんでした。');return ok(new Float32Array(v))}
const ok=o=>{for(const v of o)if(!isFinite(v))throw Error('STLの中身がこわれているようです。');return o};
function box(p){const a=[9e9,9e9,9e9],b=[-9e9,-9e9,-9e9];for(let i=0;i<p.length;i++){const k=i%3;if(p[i]<a[k])a[k]=p[i];if(p[i]>b[k])b[k]=p[i]}return[a,b]}
// ---- 層の輪郭 ----
function weld(p){const id=new Map(),n=p.length/3,ix=new Uint32Array(n),P=[];for(let i=0;i<n;i++){const k=Math.round(p[i*3]*1e4)+','+Math.round(p[i*3+1]*1e4)+','+Math.round(p[i*3+2]*1e4);let q=id.get(k);if(q===undefined){q=P.length/3;id.set(k,q);P.push(p[i*3],p[i*3+1],p[i*3+2])}ix[i]=q}return{P,ix}}
function contour(w,tris,z){const {P,ix}=w,nx=new Map(),pt=new Map();const N=P.length/3;
 const cut=(a,b)=>{if(a>b)[a,b]=[b,a];const k=a*N+b;if(!pt.has(k)){const u=(z-P[a*3+2])/(P[b*3+2]-P[a*3+2]);pt.set(k,{X:Math.round((P[a*3]+(P[b*3]-P[a*3])*u)*S),Y:Math.round((P[a*3+1]+(P[b*3+1]-P[a*3+1])*u)*S)})}return k};
 for(const t of tris){const v=[ix[t*3],ix[t*3+1],ix[t*3+2]],up=v.map(q=>P[q*3+2]>z);let a=-1,b=-1;for(let j=0;j<3;j++){const k=(j+1)%3;if(up[j]&&!up[k])a=cut(v[j],v[k]);else if(!up[j]&&up[k])b=cut(v[j],v[k])}if(a<0||b<0||a===b)continue;(nx.get(b)||nx.set(b,[]).get(b)).push(a)}
 const L=[];for(const [k] of nx){while((nx.get(k)||[]).length){const o=[];let q=k,g=0;while(g++<1e6){const m=nx.get(q);if(!m||!m.length)break;o.push(pt.get(q));q=m.pop();if(q===k)break}if(o.length>2)L.push(o)}}
 return C().Clipper.CleanPolygons(C().Clipper.SimplifyPolygons(L,C().PolyFillType.pftEvenOdd),8).filter(q=>q.length>2)}
// ---- 多角形の計算 ----
const off=(p,d,j)=>{if(!p.length)return[];const o=new(C().ClipperOffset)(2,20),r=[];o.AddPaths(p,j?C().JoinType.jtRound:C().JoinType.jtMiter,C().EndType.etClosedPolygon);o.Execute(r,d*S);return r};
const bool=(t,a,b)=>{if(!a.length)return t==='uni'?b:[];if(!b.length)return t==='int'?[]:a;const c=new(C().Clipper)(),r=[],K=C().ClipType,F=C().PolyFillType.pftNonZero;c.AddPaths(a,0,true);c.AddPaths(b,1,true);c.Execute(t==='int'?K.ctIntersection:t==='dif'?K.ctDifference:K.ctUnion,r,F,F);return r};
const area=p=>Math.abs(p.reduce((s,q)=>s+C().Clipper.Area(q),0))/S/S;
function hatch(p,deg,gap,zig){const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),R=[];if(!p.length)return R;const E=[];let lo=9e9,hi=-9e9;for(const q of p){const r=q.map(v=>[(v.X*c+v.Y*s)/S,(-v.X*s+v.Y*c)/S]);for(let i=0;i<r.length;i++){const u=r[i],v=r[(i+1)%r.length];if(u[1]<lo)lo=u[1];if(u[1]>hi)hi=u[1];if(u[1]!==v[1])E.push(u[1]<v[1]?[u,v]:[v,u])}}
 const f=Math.ceil(lo/gap),n=Math.floor(hi/gap),B=[];for(let i=f;i<=n;i++)B.push([]);for(const [u,v] of E)for(let i=Math.max(f,Math.ceil(u[1]/gap));i*gap<v[1];i++)if(i*gap>=u[1])B[i-f].push(u[0]+(v[0]-u[0])*(i*gap-u[1])/(v[1]-u[1]));
 B.forEach((x,k)=>{x.sort((m,n)=>m-n);const y=(k+f)*gap,L=[];for(let i=0;i+1<x.length;i+=2)if(x[i+1]-x[i]>.3)L.push([x[i],x[i+1]]);if(k%2)L.reverse();for(const [m,n] of L){const [g,h]=k%2?[n,m]:[m,n];R.push([g*c-y*s,g*s+y*c,h*c-y*s,h*s+y*c])}});
 if(!zig)return R;const O=[];for(const l of R){const t=O[O.length-1];if(t&&Math.hypot(t[t.length-2]-l[0],t[t.length-1]-l[1])<gap*1.6)t.push(...l);else O.push([...l])}return O}
const flat=q=>{const o=[];for(const v of q)o.push(v.X/S,v.Y/S);o.push(o[0],o[1]);return o};
// ---- 本体 ----
const SPD={outer:40,inner:60,skin:60,infill:80,support:70,skirt:30};
async function run(tri,o,tick){const [a,b]=box(tri),n=Math.max(1,Math.round((b[2]-a[2])/o.layer)),h=o.layer,w=weld(tri),B=Array.from({length:n},()=>[]);
 for(let t=0;t<tri.length/9;t++){const z=[tri[t*9+2],tri[t*9+5],tri[t*9+8]];for(let i=Math.max(0,Math.floor((Math.min(...z)-a[2])/h)-1);i<=Math.min(n-1,Math.ceil((Math.max(...z)-a[2])/h));i++)B[i].push(t)}
 let last=performance.now();const rest=async p=>{if(performance.now()-last>60){tick&&tick(p);await new Promise(r=>setTimeout(r));last=performance.now()}};
 const A=[];for(let i=0;i<n;i++){A.push(contour(w,B[i],a[2]+(i+.5)*h+1e-5));await rest(i/n*.4)}
 // 支え：下の層からはみ出す所を、上から下へためていく
 const sup=Array.from({length:n},()=>[]);let over=0;{let c=[];for(let i=n-1;i>0;i--){const v=off(off(bool('dif',A[i],off(A[i-1],h*1.2+.05)),-.35),.75);if(v.length)over+=area(v);if(o.support){c=bool('dif',bool('uni',c,v),off(A[i-1],.6));if(i>1)sup[i-1]=c.length?off(off(c,-.3),.3):[]}await rest(.4+(n-i)/n*.15)}if(o.support&&n>1)sup[0]=sup[1]&&sup[1].length?bool('dif',sup[1],off(A[0],.6)):[]}
 const Ls=[];let len=0,t=0,ex=0;
 for(let i=0;i<n;i++){const P=[],add=(k,p)=>P.push({t:k,p});const ar=A[i];
  if(i===0){const g=bool('uni',ar,sup[0]||[]);if(o.brim)for(let k=8;k>=1;k--)for(const q of off(g,(k-.5)*W,1))add('skirt',flat(q));else for(const d of [6,5.5])for(const q of off(g,d,1))if(C().Clipper.Orientation(q))add('skirt',flat(q))}
  for(let k=o.walls-1;k>=0;k--)for(const q of off(ar,-(k+.5)*W))add(k?'inner':'outer',flat(q));
  const inn=off(ar,-(o.walls*W)+.08);
  if(inn.length){let full=i<o.bottom||i>=n-o.top||o.infill>=100?inn:null;if(!full){let c=A[i+1];for(let k=2;k<=o.top;k++)c=bool('int',c,A[i+k]);for(let k=1;k<=o.bottom;k++)c=bool('int',c,A[i-k]);full=off(off(bool('dif',inn,c),-.2),.6);full=full.length?bool('int',full,inn):[]}
   for(const l of hatch(full,i%2?135:45,W,1))add('skin',l);
   if(full!==inn&&o.infill>0){const r=full.length?bool('dif',inn,full):inn,g=2*W/(o.infill/100);for(const d of [45,135])for(const l of hatch(r,d,g))add('infill',l)}}
  if(o.support&&sup[i]&&sup[i].length)for(const l of hatch(sup[i],0,i?2.4:1.2,1))add('support',l);
  let x=null,y=null;for(const q of P){const p=q.p;if(x!==null)t+=Math.hypot(p[0]-x,p[1]-y)/150+.04;let l=0;for(let j=2;j<p.length;j+=2)l+=Math.hypot(p[j]-p[j-2],p[j+1]-p[j-1]);q.l=l;len+=l;ex+=l*W*h;t+=l/(i?SPD[q.t]:20)*1.25;x=p[p.length-2];y=p[p.length-1]}t+=.6;
  Ls.push({z:(i+1)*h,paths:P});await rest(.55+i/n*.45)}
 const cm3=ex/1000;return{layers:Ls,h,time:t+240,vol:ex,grams:cm3*DENS,meters:ex/(Math.PI*FIL*FIL/4)/1000,over,box:[a,b]}}
// ---- 見た目：樹脂の線を、角の丸い帯で作る。segは1本ごとの場所（ノズルを動かすため）----
const COL={outer:[.93,.42,.12],inner:[.95,.75,.2],skin:[.25,.6,.88],infill:[.8,.25,.3],support:[.45,.72,.45],skirt:[.55,.58,.62]};
function mesh(r,col){const T=THREE;let n=0;for(const l of r.layers)for(const p of l.paths)n+=p.p.length/2-1;const pos=new Float32Array(n*24),nor=new Float32Array(n*24),cl=new Float32Array(n*24),ix=new Uint32Array(n*18),seg=new Float32Array(n*4),at=[],F=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6];let k=0;
 r.layers.forEach((l,li)=>{at.push(k);for(const q of l.paths){const p=q.p,c=typeof col==='function'?col(q.t):COL[q.t];for(let j=2;j<p.length;j+=2){const x0=p[j-2],y0=p[j-1],x1=p[j],y1=p[j+1],L=Math.hypot(x1-x0,y1-y0)||1,ux=(x1-x0)/L,uy=(y1-y0)/L,e=W*.35,a=W/2;
  for(let m=0;m<8;m++){const s=m%4<2?1:-1,top=m%4===1||m%4===2,b=(k*8+m)*3,E=m<4?-e:e,X=m<4?x0:x1,Y=m<4?y0:y1,w=top?a*.62:a;pos[b]=X+ux*E-uy*s*w;pos[b+1]=Y+uy*E+ux*s*w;pos[b+2]=l.z-(top?0:r.h);const nz=top?.85:0,nh=top?.53:1;nor[b]=-uy*s*nh;nor[b+1]=ux*s*nh;nor[b+2]=nz;cl[b]=c[0];cl[b+1]=c[1];cl[b+2]=c[2]}
  for(let m=0;m<18;m++)ix[k*18+m]=k*8+F[m];seg.set([x0,y0,x1,y1],k*4);k++}}});at.push(k);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(cl,3));g.setIndex(new T.BufferAttribute(ix,1));return{g,seg,at,n}}
const hm=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+'分':Math.floor(m/60)+'時間'+(m%60?m%60+'分':'')};
// 置き方 m={q:向き,s:大きさ,x,y} を当てて、台の上にのせた三角形を返す
function place(tri,m){const [a,b]=box(tri),c=a.map((v,i)=>(v+b[i])/2),q=new THREE.Quaternion(...m.q),v=new THREE.Vector3(),o=new Float32Array(tri.length);let z=9e9,x0=9e9,x1=-9e9,y0=9e9,y1=-9e9;for(let i=0;i<tri.length;i+=3){v.set(tri[i]-c[0],tri[i+1]-c[1],tri[i+2]-c[2]).multiplyScalar(m.s).applyQuaternion(q);o[i]=v.x;o[i+1]=v.y;o[i+2]=v.z;if(v.z<z)z=v.z;if(v.x<x0)x0=v.x;if(v.x>x1)x1=v.x;if(v.y<y0)y0=v.y;if(v.y>y1)y1=v.y}const dx=m.x-(x0+x1)/2,dy=m.y-(y0+y1)/2;for(let i=0;i<o.length;i+=3){o[i]+=dx;o[i+1]+=dy;o[i+2]-=z}return o}
return{parse,box,run,place,mesh,area,contour,weld,hm,COL,W}})();
