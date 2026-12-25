// スケッチの計算：線と円弧の集まりから、囲まれた所を見つける。長さはmm。
// 形（ents）は、rect{x,y,w,h}・circle{x,y,r}・poly{x,y,r,n,a,m}・slot{x1,y1,x2,y2,w}・path{p:[[x,y,ふくらみ]…],open}・text{x,y,h,s,f,g}
window.Sk=(()=>{
const PI=Math.PI,TAU=PI*2,T=1e-4,hyp=Math.hypot,mod=(a,b)=>((a%b)+b)%b;
// ---- 線（a→b）と円弧（中心c・半径r・始まりa0・回る角da） ----
const mkA=(c,r,a0,da)=>({c,r,a0,da,a:[c[0]+r*Math.cos(a0),c[1]+r*Math.sin(a0)],b:[c[0]+r*Math.cos(a0+da),c[1]+r*Math.sin(a0+da)]});
const mkL=(a,b)=>({a:[a[0],a[1]],b:[b[0],b[1]]});
// ふくらみk＝tan(回る角/4)。正なら左回り
function bul(a,b,k){if(!k||Math.abs(k)<1e-9)return mkL(a,b);const da=4*Math.atan(k),X=b[0]-a[0],Y=b[1]-a[1],d=hyp(X,Y)||1e-9,r=d/2/Math.abs(Math.sin(da/2)),h=d/2/Math.tan(da/2),c=[(a[0]+b[0])/2-Y/d*h,(a[1]+b[1])/2+X/d*h];return{c,r,a0:Math.atan2(a[1]-c[1],a[0]-c[0]),da,a:[a[0],a[1]],b:[b[0],b[1]]}}
const kOf=c=>c.r?Math.tan(c.da/4):0;
const at=(c,u)=>c.r?[c.c[0]+c.r*Math.cos(c.a0+c.da*u),c.c[1]+c.r*Math.sin(c.a0+c.da*u)]:[c.a[0]+(c.b[0]-c.a[0])*u,c.a[1]+(c.b[1]-c.a[1])*u];
const len=c=>c.r?Math.abs(c.da)*c.r:hyp(c.b[0]-c.a[0],c.b[1]-c.a[1]);
const part=(c,u,v)=>c.r?mkA(c.c,c.r,c.a0+c.da*u,c.da*(v-u)):mkL(at(c,u),at(c,v));
const rev=c=>c.r?{c:c.c,r:c.r,a0:c.a0+c.da,da:-c.da,a:c.b,b:c.a}:{a:c.b,b:c.a};
// 3点を通る円弧（aからbまで、mを通る）
function arc3(a,m,b){const ax=a[0],ay=a[1],bx=m[0],by=m[1],cx=b[0],cy=b[1],D=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));if(Math.abs(D)<1e-6)return null;const A=ax*ax+ay*ay,B=bx*bx+by*by,C=cx*cx+cy*cy,c=[(A*(by-cy)+B*(cy-ay)+C*(ay-by))/D,(A*(cx-bx)+B*(ax-cx)+C*(bx-ax))/D],r=hyp(ax-c[0],ay-c[1]),a0=Math.atan2(ay-c[1],ax-c[0]),p=mod(Math.atan2(by-c[1],bx-c[0])-a0,TAU),q=mod(Math.atan2(cy-c[1],cx-c[0])-a0,TAU);return{c,r,a0,da:p<q?q:q-TAU,a:[ax,ay],b:[cx,cy]}}
// 点pが線の上にあるなら0〜1、なければ-1
function on(c,p,t=T){if(!c.r){const X=c.b[0]-c.a[0],Y=c.b[1]-c.a[1],L=hyp(X,Y);if(L<1e-9)return-1;const u=((p[0]-c.a[0])*X+(p[1]-c.a[1])*Y)/L/L;if(Math.abs((p[0]-c.a[0])*Y-(p[1]-c.a[1])*X)/L>t||u<-t/L||u>1+t/L)return-1;return Math.max(0,Math.min(1,u))}
 if(Math.abs(hyp(p[0]-c.c[0],p[1]-c.c[1])-c.r)>t)return-1;const s=mod((Math.atan2(p[1]-c.c[1],p[0]-c.c[0])-c.a0)*Math.sign(c.da),TAU),D=Math.abs(c.da),e=t/c.r;return s<=D+e?Math.min(1,s/D):TAU-s<e?0:-1}
// 2本の交わる点（端がのっている所も数える）
function isect(A,B){const P=[],add=p=>{if(on(A,p)>=0&&on(B,p)>=0&&!P.some(q=>hyp(q[0]-p[0],q[1]-p[1])<T*2))P.push(p)};for(const p of[A.a,A.b])add(p);for(const p of[B.a,B.b])add(p);
 if(!A.r&&!B.r){const a=[A.b[0]-A.a[0],A.b[1]-A.a[1]],b=[B.b[0]-B.a[0],B.b[1]-B.a[1]],d=a[0]*b[1]-a[1]*b[0];if(Math.abs(d)>1e-9*hyp(...a)*hyp(...b)){const u=((B.a[0]-A.a[0])*b[1]-(B.a[1]-A.a[1])*b[0])/d;add(at(A,u))}}
 else if(A.r&&B.r){const X=B.c[0]-A.c[0],Y=B.c[1]-A.c[1],d=hyp(X,Y);if(d>1e-7&&d<A.r+B.r+T&&d>Math.abs(A.r-B.r)-T){const a=(d*d+A.r*A.r-B.r*B.r)/2/d,h=Math.sqrt(Math.max(0,A.r*A.r-a*a)),m=[A.c[0]+X/d*a,A.c[1]+Y/d*a];if(h<Math.sqrt(T*A.r)*.2)add([A.c[0]+X/d*A.r*(a<0?-1:1),A.c[1]+Y/d*A.r*(a<0?-1:1)]);else{add([m[0]-Y/d*h,m[1]+X/d*h]);add([m[0]+Y/d*h,m[1]-X/d*h])}}}
 else{const L=A.r?B:A,C=A.r?A:B,X=L.b[0]-L.a[0],Y=L.b[1]-L.a[1],l=hyp(X,Y);if(l>1e-9){const u=((C.c[0]-L.a[0])*X+(C.c[1]-L.a[1])*Y)/l,h=((C.c[0]-L.a[0])*Y-(C.c[1]-L.a[1])*X)/l,q=C.r*C.r-h*h;const f=s=>[L.a[0]+X/l*s,L.a[1]+Y/l*s];if(Math.abs(Math.abs(h)-C.r)<T){const p=f(u),k=hyp(p[0]-C.c[0],p[1]-C.c[1])/C.r;add([C.c[0]+(p[0]-C.c[0])/k,C.c[1]+(p[1]-C.c[1])/k])}else if(q>0){const s=Math.sqrt(q);add(f(u-s));add(f(u+s))}}}
 return P}
// ---- 形 → 線の集まり ----
const verts=e=>{const m=e.m?PI/e.n:0,R=e.m?e.r/Math.cos(PI/e.n):e.r;return[...Array(e.n)].map((_,i)=>[e.x+R*Math.cos((e.a||0)+m+i*TAU/e.n),e.y+R*Math.sin((e.a||0)+m+i*TAU/e.n)])};
function curves(e){if(e.t==='rect'){const p=[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]];return p.map((a,i)=>mkL(a,p[(i+1)%4]))}
 if(e.t==='circle')return[mkA([e.x,e.y],e.r,0,PI),mkA([e.x,e.y],e.r,PI,PI)];
 if(e.t==='poly'){const p=verts(e);return p.map((a,i)=>mkL(a,p[(i+1)%p.length]))}
 if(e.t==='slot'){const X=e.x2-e.x1,Y=e.y2-e.y1,L=hyp(X,Y)||1e-9,h=e.w/2,n=[-Y/L*h,X/L*h],q=Math.atan2(Y,X),a=[e.x1,e.y1],b=[e.x2,e.y2];return[mkL([a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]]),mkA(b,h,q-PI/2,PI),mkL([b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]),mkA(a,h,q+PI/2,PI)]}
 if(e.t==='path'){const o=[];for(let i=0;i<e.p.length-(e.open?1:0);i++)o.push(bul(e.p[i],e.p[(i+1)%e.p.length],e.p[i][2]));return o}
 return[]}
const steps=c=>c.r?Math.max(2,Math.ceil(Math.abs(c.da)/Math.min(.21,Math.max(.035,2*Math.acos(Math.max(.5,1-.02/c.r)))))):1;
const poly=(L,shut=1)=>{const o=[];for(const c of L){const n=steps(c);for(let i=0;i<n;i++)o.push(at(c,i/n))}if(!shut&&L.length)o.push(L[L.length-1].b);return o};
// 文字の輪郭（g は、中心からの距離を高さの1/1000で表した数）
const loops=e=>e.g.map(q=>{const o=[],k=e.h/1000,c=Math.cos(e.a||0),s=Math.sin(e.a||0);for(let i=0;i<q.length;i+=2){const x=q[i]*k,y=q[i+1]*k;o.push([e.x+x*c-y*s,e.y+x*s+y*c])}return o});
const areaP=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
const inP=(p,[x,y])=>{let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
const outline=e=>e.t==='text'?loops(e).map(p=>[...p,p[0]]):[(p=>e.open||!p.length?p:[...p,p[0]])(poly(curves(e),!e.open))];
const closed=e=>e.t!=='text'&&!(e.t==='path'&&e.open);
function bounds(e){const a=[9e9,9e9],b=[-9e9,-9e9];for(const p of outline(e))for(const q of p)for(const k of[0,1]){if(q[k]<a[k])a[k]=q[k];if(q[k]>b[k])b[k]=q[k]}return[a[0],a[1],b[0],b[1]]}
// 囲まれた所の中にある1点
function inner(P){let best=null,w=-1;const y0=Math.min(...P[0].map(p=>p[1])),y1=Math.max(...P[0].map(p=>p[1]));for(const f of[.5,.37,.63,.21,.79,.09,.91]){const y=y0+(y1-y0)*f+1e-7,X=[];for(const p of P)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y))X.push((b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>w){w=X[i+1]-X[i];best=[(X[i]+X[i+1])/2,y]}if(w>(y1-y0)*.4)break}return best||P[0][0]}
// ---- 線を交点で分けて、つながりを調べる ----
function graph(ents){const C=[];ents.forEach((e,i)=>curves(e).forEach((c,s)=>{if(len(c)>T*3)C.push({c,e:i,s,U:[0,1],b:box(c)})}));
 for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const A=C[i],B=C[j];if(A.b[0]>B.b[2]+T||B.b[0]>A.b[2]+T||A.b[1]>B.b[3]+T||B.b[1]>A.b[3]+T)continue;for(const p of isect(A.c,B.c)){A.U.push(on(A.c,p));B.U.push(on(B.c,p))}}
 const N=[],H=new Map(),G=.01,node=p=>{const a=Math.floor(p[0]/G),b=Math.floor(p[1]/G);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const n of H.get((a+i)+','+(b+j))||[])if(hyp(N[n][0]-p[0],N[n][1]-p[1])<T*4)return n;const k=a+','+b;(H.get(k)||H.set(k,[]).get(k)).push(N.length);return N.push(p)-1};
 let D=[];const by=new Map();for(const q of C){const L=len(q.c),U=q.U.sort((a,b)=>a-b).filter((u,i,a)=>!i||(u-a[i-1])*L>T*2);if((1-U[U.length-1])*L<T*2)U[U.length-1]=1;for(let i=0;i+1<U.length;i++){const c=part(q.c,U[i],U[i+1]),u=node(c.a),v=node(c.b);if(u===v&&len(c)<T*8)continue;const k=Math.min(u,v)+'_'+Math.max(u,v),m=at(c,.5),old=(by.get(k)||[]).find(d=>{const w=at(d.c,.5);return hyp(w[0]-m[0],w[1]-m[1])<T*8});if(old){old.src.push({e:q.e,s:q.s,d:old.u===u?1:-1});continue}const d={u,v,c,src:[{e:q.e,s:q.s,d:1}]};D.push(d);(by.get(k)||by.set(k,[]).get(k)).push(d)}}
 // 行き止まりの線は、囲むのに関係ないので外す
 for(let ch=true;ch;){const g=new Array(N.length).fill(0);for(const d of D){g[d.u]++;g[d.v]++}const L=D.filter(d=>g[d.u]>1&&g[d.v]>1);ch=L.length<D.length;D=L}
 const out=N.map(()=>[]);D.forEach((d,i)=>{out[d.u].push(i*2);out[d.v].push(i*2+1)});const cv=h=>h&1?rev(D[h>>1].c):D[h>>1].c;
 for(const o of out){if(o.length<2)continue;const p=Math.min(...o.map(h=>len(D[h>>1].c)))*.2,a=new Map();for(const h of o){const c=cv(h);a.set(h,mod(c.r?c.a0+Math.sign(c.da)*(PI/2+Math.asin(Math.min(1,p/2/c.r))):Math.atan2(c.b[1]-c.a[1],c.b[0]-c.a[0]),TAU))}o.sort((x,y)=>a.get(x)-a.get(y))}
 const pos=new Map();out.forEach(o=>o.forEach((h,i)=>pos.set(h,i)));const head=h=>h&1?D[h>>1].u:D[h>>1].v;
 return{D,out,pos,head,cv}}
const box=c=>{const a=[Math.min(c.a[0],c.b[0]),Math.min(c.a[1],c.b[1]),Math.max(c.a[0],c.b[0]),Math.max(c.a[1],c.b[1])];if(c.r)for(const[x,y]of[[1,0],[0,1],[-1,0],[0,-1]]){const p=[c.c[0]+x*c.r,c.c[1]+y*c.r];if(on(c,p)>=0){a[0]=Math.min(a[0],p[0]);a[1]=Math.min(a[1],p[1]);a[2]=Math.max(a[2],p[0]);a[3]=Math.max(a[3],p[1])}}return a};
// 使ってよい線（ok）だけをたどって、輪にする
function trace(g,ok){const seen=new Set(),L=[];for(let i=0;i<g.D.length*2;i++){if(!ok(i)||seen.has(i))continue;const l=[];let h=i,n=0;while(!seen.has(h)&&n++<1e5){seen.add(h);l.push(h);const o=g.out[g.head(h)],p=g.pos.get(h^1);let k=1;while(k<=o.length&&!ok(o[mod(p-k,o.length)]))k++;if(k>o.length)break;h=o[mod(p-k,o.length)]}const P=poly(l.map(g.cv));L.push({l,P,A:areaP(P)})}return L}
function nest(L){const O=L.filter(q=>q.A>1e-7).map(q=>({o:q,h:[]}));for(const q of L)if(q.A<-1e-7){let b=null;for(const r of O){if(b&&r.o.A>b.o.A||r.o.A<=-q.A+1e-7||r.o.l.some(h=>q.l.includes(h^1)))continue;const p=q.P.find(p=>!r.o.P.some(a=>hyp(a[0]-p[0],a[1]-p[1])<T*20))||q.P[0];if(inP(r.o.P,p))b=r}if(b)b.h.push(q)}return O}
const memo=new Map();
// 囲まれた所の一覧。key は、外側が1つの形だけでできていれば、その番号
function regions(ents){const k=JSON.stringify(ents);if(memo.has(k))return memo.get(k);const g=graph(ents),R=[],ar=ents.map(e=>closed(e)?areaP(poly(curves(e))):0);
 for(const r of nest(trace(g,()=>true))){const S=new Set(r.o.l.flatMap(h=>g.D[h>>1].src.map(s=>s.e))),one=[...S].find(e=>ar[e]&&r.o.l.every(h=>g.D[h>>1].src.some(s=>s.e===e&&((s.d>0)===!(h&1))===(ar[e]>0)))&&Math.abs(Math.abs(ar[e])-r.o.A)<1e-3+r.o.A*1e-4);
  const key=one!=null?one:'r:'+[...new Set(r.o.l.flatMap(h=>g.D[h>>1].src.map(s=>s.e+'.'+s.s+((s.d>0)===!(h&1)?'+':'-'))))].sort().join();const P=[r.o.P,...r.h.map(h=>h.P)];
  R.push({key,P,area:r.o.A+r.h.reduce((s,h)=>s+h.A,0),ip:inner(P),hs:[...r.o.l,...r.h.flatMap(h=>h.l)],g})}
 ents.forEach((e,i)=>{if(e.t!=='text')return;const Q=loops(e).map(P=>({P,A:areaP(P)})),O=Q.filter(q=>q.A>0).map(q=>({P:[q.P],A:q.A}));for(const q of Q)if(q.A<0){let b=null;for(const o of O)if((!b||o.A<b.A)&&o.A>-q.A&&inP(o.P[0],q.P[0]))b=o;if(b)b.P.push(q.P)}if(O.length)R.push({key:i,text:O.map(o=>o.P),P:O[0].P,area:Q.reduce((s,q)=>s+q.A,0),ip:inner(O[0].P)})});
 if(memo.size>40)memo.clear();memo.set(k,R);return R}
const holds=(a,b)=>{const A=poly(curves(a)),B=poly(curves(b));return Math.abs(areaP(A))>Math.abs(areaP(B))&&B.every(p=>inP(A,p)||curves(a).some(c=>on(c,p,1e-3)>=0))};
// 前に選んだ所を、今の形の中から見つける
function find(ents,pick){const R=regions(ents),o=new Set(),set=k=>new Set(String(k).slice(2).split(','));for(const k of pick){const i=R.findIndex(r=>r.key===k);if(i>=0){o.add(i);continue}
  if(typeof k==='number'){const e=ents[k];if(!e||!closed(e))continue;const A=poly(curves(e)),kid=ents.filter((q,j)=>j!==k&&closed(q)&&!pick.includes(j)&&holds(e,q)).map(q=>poly(curves(q)));R.forEach((r,j)=>{if(!r.text&&inP(A,r.ip)&&!kid.some(q=>inP(q,r.ip)))o.add(j)});continue}
  const S=set(k);let b=-1,d=.45;R.forEach((r,j)=>{if(r.text)return;const Q=typeof r.key==='number'?new Set(curves(ents[r.key]).map((_,s)=>r.key+'.'+s+(areaP(poly(curves(ents[r.key])))>0?'+':'-'))):set(r.key),n=[...S].filter(x=>Q.has(x)).length,v=n/(S.size+Q.size-n);if(v>d){d=v;b=j}});if(b>=0)o.add(b)}return[...o]}
// 選んだ所を合体して、外側の輪と穴の輪（線と円弧）にする
function union(ents,idx){const R=regions(ents),L=idx.map(i=>R[i]).filter(Boolean),t=L.filter(r=>r.text).flatMap(r=>r.text),n=L.filter(r=>!r.text);if(!n.length)return{L:[],t};const g=n[0].g,H=new Set(n.flatMap(r=>r.hs));for(const h of[...H])if(H.has(h)&&H.has(h^1)){H.delete(h);H.delete(h^1)}
 return{L:nest(trace(g,h=>H.has(h))).map(r=>({o:tidy(r.o.l.map(g.cv)),h:r.h.map(h=>tidy(h.l.map(g.cv)))})),t}}
// 同じ直線・同じ円の続きは、1本にまとめる
function tidy(L){L=L.slice();const join=(a,b)=>{if(a.r&&b.r){if(hyp(a.c[0]-b.c[0],a.c[1]-b.c[1])<T*4&&Math.abs(a.r-b.r)<T*4&&a.da*b.da>0&&Math.abs(a.da+b.da)<TAU+1e-6)return{...a,da:a.da+b.da,b:b.b};return null}if(a.r||b.r)return null;const X=b.b[0]-a.a[0],Y=b.b[1]-a.a[1],l=hyp(X,Y),d=(a.b[0]-a.a[0])*X+(a.b[1]-a.a[1])*Y;return l>T&&Math.abs((a.b[0]-a.a[0])*Y-(a.b[1]-a.a[1])*X)/l<T*4&&d>0&&d<l*l?mkL(a.a,b.b):null};
 for(let i=0;L.length>1&&i<L.length;){const j=(i+1)%L.length,q=join(L[i],L[j]);if(q){L[i]=q;L.splice(j,1);if(j<i)i--}else i++}
 // 線のつなぎ目の、とても小さなずれをそろえる
 for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];if(a!==b){const p=a.r&&!b.r?b.a:a.b;L[i]={...a,b:p};if(a!==b)L[(i+1)%L.length]={...L[(i+1)%L.length],a:p}}}return L}
// ---- 形を変える ----
const toPath=e=>e.t==='path'?{...e,p:e.p.map(q=>[...q])}:{t:'path',p:curves(e).map(c=>[c.a[0],c.a[1],kOf(c)]),...(e.k!=null?{k:e.k}:{})};
const R6=v=>Math.round(v*1e6)/1e6;
// 線の長さを変える。となりの線が同じ向きなら、そこで長さを受けとめる
function setLen(e,s,L){const n=e.p.length,p=e.p.map(q=>[...q]),a=p[s],b=p[(s+1)%n],X=b[0]-a[0],Y=b[1]-a[1],l=hyp(X,Y);if(l<1e-9||!(L>0))return e;const dx=X/l*(L-l),dy=Y/l*(L-l);let K=e.open?n-1-s:1;for(let k=1;k<n-(e.open?s+1:0);k++){const i=(s+k)%n,q=e.p[i],r=e.p[(i+1)%n],U=r[0]-q[0],V=r[1]-q[1],m=hyp(U,V)||1;if((i+1)%n===s)break;if(!q[2]&&Math.abs(U*Y-V*X)/m/l<.02){K=k;break}}
 for(let k=1;k<=K;k++){const i=(s+k)%n;p[i][0]=R6(p[i][0]+dx);p[i][1]=R6(p[i][1]+dy)}return{...e,p}}
// 角iを、半径rの丸みにする（直線どうしの角だけ）
function round(e,i,r){e=toPath(e);const n=e.p.length,j=(i-1+n)%n;if(e.open&&(i===0||i===n-1)||e.p[j][2]||e.p[i][2])return null;const v=e.p[i],a=e.p[j],b=e.p[(i+1)%n],A=hyp(a[0]-v[0],a[1]-v[1]),B=hyp(b[0]-v[0],b[1]-v[1]),u=[(a[0]-v[0])/A,(a[1]-v[1])/A],w=[(b[0]-v[0])/B,(b[1]-v[1])/B],f=Math.acos(Math.max(-1,Math.min(1,u[0]*w[0]+u[1]*w[1])));if(f>PI-.02||f<.02)return null;const d=r/Math.tan(f/2);if(d>A+1e-6||d>B+1e-6)return null;const p=e.p.map(q=>[...q]),k=Math.tan((PI-f)/4)*(-u[0]*w[1]+u[1]*w[0]>0?1:-1);p.splice(i,1,[v[0]+u[0]*d,v[1]+u[1]*d,k],[v[0]+w[0]*d,v[1]+w[1]*d,0]);
 return{...e,p:p.filter((q,m)=>{const z=p[(m+1)%p.length];return e.open&&m===p.length-1||hyp(q[0]-z[0],q[1]-z[1])>1e-6||q[2]})}}
// 外側（＋）・内側（−）へ、同じ幅だけはなした形
function offset(e,d){if(e.t==='rect')return e.w+2*d>0&&e.h+2*d>0?{t:'rect',x:R6(e.x-d),y:R6(e.y-d),w:R6(e.w+2*d),h:R6(e.h+2*d)}:null;if(e.t==='circle')return e.r+d>0?{...e,r:R6(e.r+d)}:null;if(e.t==='poly'){const k=e.m?d:d/Math.cos(PI/e.n);return e.r+k>0?{...e,r:e.r+k}:null}if(e.t==='slot')return e.w+2*d>0?{...e,w:R6(e.w+2*d)}:null;if(e.t!=='path')return null;
 const C=curves(e),n=C.length,sg=e.open?1:Math.sign(areaP(poly(C)))||1,O=C.map(c=>{const k=d*sg;if(c.r){const r=c.r+(c.da>0?k:-k);return r>1e-6?mkA(c.c,r,c.a0,c.da):null}const X=c.b[0]-c.a[0],Y=c.b[1]-c.a[1],l=hyp(X,Y);return mkL([c.a[0]+Y/l*k,c.a[1]-X/l*k],[c.b[0]+Y/l*k,c.b[1]-X/l*k])});if(O.some(o=>!o))return null;
 const J=[];for(let i=0;i<(e.open?n-1:n);i++){const a=O[i],b=O[(i+1)%n],v=C[i].b;if(hyp(a.b[0]-b.a[0],a.b[1]-b.a[1])<1e-5){J[i]=a.b;continue}const A=a.r?mkA(a.c,a.r,0,TAU):mkL(at(a,-1e3),at(a,1e3)),B=b.r?mkA(b.c,b.r,0,TAU):mkL(at(b,-1e3),at(b,1e3)),P=isect(A,B).sort((p,q)=>hyp(p[0]-v[0],p[1]-v[1])-hyp(q[0]-v[0],q[1]-v[1]));if(!P.length)return null;J[i]=P[0]}
 const p=[];for(let i=0;i<n;i++){const a=i?J[i-1]:e.open?O[0].a:J[n-1],b=e.open&&i===n-1?O[i].b:J[i],o=O[i];if(o.r){const s=mod((Math.atan2(b[1]-o.c[1],b[0]-o.c[0])-Math.atan2(a[1]-o.c[1],a[0]-o.c[0]))*Math.sign(o.da),TAU);if(s>Math.abs(o.da)+PI/2)return null;p.push([a[0],a[1],Math.tan(s*Math.sign(o.da)/4)])}else{if((b[0]-a[0])*(o.b[0]-o.a[0])+(b[1]-a[1])*(o.b[1]-o.a[1])<=0)return null;p.push([a[0],a[1],0])}if(e.open&&i===n-1)p.push([b[0],b[1],0])}
 return{t:'path',p:p.map(q=>[R6(q[0]),R6(q[1]),q[2]]),...(e.open?{open:1}:{})}}
// ---- トリム：交点から交点までの1区切りを消す ----
function piece(ents,p,r){let b=null,d=r;ents.forEach((e,i)=>{if(e.t==='text')return;const C=e.t==='circle'?[mkA([e.x,e.y],e.r,0,TAU)]:curves(e);C.forEach((c,s)=>{const v=near(c,p);if(v.d<d){d=v.d;b={e:i,s,c,u:v.u}}})});if(!b)return null;const U=[],full=b.c.r&&Math.abs(b.c.da)>TAU-1e-6;ents.forEach((e,i)=>curves(e).forEach((c,s)=>{if(i===b.e&&(s===b.s||full))return;for(const q of isect(b.c,c)){const u=on(b.c,q);if(u>=0)U.push(u)}}));const l=len(b.c),W=[...new Set(U)].sort((a,b)=>a-b).filter((u,i,a)=>!i||(u-a[i-1])*l>T*4);
 if(full){if(W.length<2)return{...b,all:1,c:b.c};let i=W.findIndex(u=>u>b.u);const hi=i<0?W[0]+1:W[i],lo=i<=0?W[W.length-1]-(i<0?0:1):W[i-1];return{...b,u0:lo,u1:hi,full:1,c:mkA(b.c.c,b.c.r,b.c.a0+b.c.da*lo,b.c.da*(hi-lo))}}
 const lo=Math.max(0,...W.filter(u=>u<=b.u)),hi=Math.min(1,...W.filter(u=>u>b.u));return{...b,u0:lo,u1:hi,c:part(b.c,lo,hi)}}
function trim(ents,q){const L=ents.slice(),e=L[q.e],o=[];if(!q.all){if(q.full){const c=[e.x,e.y],w=(1-(q.u1-q.u0))*TAU,a=q.u1*TAU,A=mkA(c,e.r,a,w/2),B=mkA(c,e.r,a+w/2,w/2);o.push({t:'path',open:1,p:[[...A.a,kOf(A)],[...B.a,kOf(B)],[...B.b,0]]})}
  else{const C=curves(e),n=C.length,cut=(u,v)=>{const c=part(C[q.s],u,v);return len(c)>T*4?[c]:[]},A=cut(0,q.u0),B=cut(q.u1,1),mk=S=>{if(S.length)o.push({t:'path',open:1,p:[...S.map(c=>[c.a[0],c.a[1],kOf(c)]),[...S[S.length-1].b,0]]})};if(closed(e))mk([...B,...C.slice(q.s+1),...C.slice(0,q.s),...A]);else{mk([...C.slice(0,q.s),...A]);mk([...B,...C.slice(q.s+1)])}}}
 if(o[0]&&e.k!=null)o[0].k=e.k;L.splice(q.e,1,...o);return join(L)}
// 端どうしが重なる開いた線を、1本につなぐ
function join(ents){const L=ents.slice(),same=(a,b)=>hyp(a[0]-b[0],a[1]-b[1])<T*10,flip=e=>{const c=curves(e).reverse().map(rev);return{...e,p:[...c.map(q=>[q.a[0],q.a[1],kOf(q)]),[...c[c.length-1].b,0]]}};
 for(let ch=true;ch;){ch=false;const P=L.map((e,i)=>({e,i})).filter(q=>q.e.t==='path'&&q.e.open),end=[];for(const{e,i}of P){end.push({i,k:0,p:e.p[0]},{i,k:1,p:e.p[e.p.length-1]})}
  for(const a of end){const m=end.filter(b=>same(a.p,b.p));if(m.length!==2)continue;const[x,y]=m;if(x.i===y.i){const e=L[x.i];if(e.p.length<3)continue;L[x.i]={t:'path',p:e.p.slice(0,-1),...(e.k!=null?{k:e.k}:{})};ch=true;break}
   let A=L[x.i],B=L[y.i];if(x.k===0)A=flip(A);if(y.k===1)B=flip(B);const lo=Math.min(x.i,y.i),hi=Math.max(x.i,y.i),k=L[lo].k??L[hi].k;L[lo]={t:'path',open:1,p:[...A.p.slice(0,-1),...B.p],...(k!=null?{k}:{})};L.splice(hi,1);ch=true;break}}
 return L}
// 点pにいちばん近い所
function near(c,p){let u;if(c.r){const s=mod((Math.atan2(p[1]-c.c[1],p[0]-c.c[0])-c.a0)*Math.sign(c.da),TAU),D=Math.abs(c.da);u=s<=D?s/D:s-D<TAU-s?1:0}else{const X=c.b[0]-c.a[0],Y=c.b[1]-c.a[1],L=X*X+Y*Y;u=L?Math.max(0,Math.min(1,((p[0]-c.a[0])*X+(p[1]-c.a[1])*Y)/L)):0}const q=at(c,u);return{u,q,d:hyp(q[0]-p[0],q[1]-p[1])}}
const move=(e,x,y)=>{const f=v=>R6(v);if(e.t==='path')return{...e,p:e.p.map(q=>[f(q[0]+x),f(q[1]+y),q[2]||0])};if(e.t==='slot')return{...e,x1:f(e.x1+x),y1:f(e.y1+y),x2:f(e.x2+x),y2:f(e.y2+y)};return{...e,x:f(e.x+x),y:f(e.y+y)}};
// ---- 文字を、線の輪郭にする（パソコンに入っている書体を使う） ----
const FONT={g:['ゴシック','"BIZ UDPGothic","Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif'],r:['丸ゴシック','"HG丸ｺﾞｼｯｸM-PRO","Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI",sans-serif'],m:['明朝','"BIZ UDPMincho","Yu Mincho","Hiragino Mincho ProN",serif'],e:['英字（太い）','"Arial Black","Segoe UI Black",Impact,"BIZ UDPGothic",sans-serif']};
function text(s,f='g'){s=String(s||'').replace(/\s+$/,'');if(!s.trim())return null;const Z=180,pad=12,c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),F=`700 ${Z}px ${(FONT[f]||FONT.g)[1]}`;x.font=F;const jp=/[^\u0000-\u024f]/.test(s),m=x.measureText(jp?'国':'H'),H=m.actualBoundingBoxAscent+(jp?m.actualBoundingBoxDescent:0),w=Math.min(6000,Math.ceil(x.measureText(s).width)+pad*2),h=Math.ceil(Z*1.5);c.width=w;c.height=h;x.font=F;x.textBaseline='alphabetic';x.fillText(s,pad,Z*1.12);const d=x.getImageData(0,0,w,h).data,V=(i,j)=>d[(j*w+i)*4+3]/255;
 const P=new Map(),nx=new Map(),pt=(i,j,k)=>{const q=(j*w+i)*2+k;if(!P.has(q)){const a=V(i,j),b=k?V(i,j+1):V(i+1,j),u=(.5-a)/(b-a);P.set(q,k?[i,j+u]:[i+u,j])}return q};
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=V(i,j)>.5,b=V(i+1,j)>.5,e=V(i+1,j+1)>.5,g=V(i,j+1)>.5,k=a+b*2+e*4+g*8;if(!k||k===15)continue;const t=()=>pt(i,j,0),r=()=>pt(i+1,j,1),o=()=>pt(i,j+1,0),l=()=>pt(i,j,1),S=(p,q)=>nx.set(p,q);
  // 中身を左に見て進む向き
  switch(k){case 1:S(t(),l());break;case 2:S(r(),t());break;case 3:S(r(),l());break;case 4:S(o(),r());break;case 6:S(o(),t());break;case 7:S(o(),l());break;case 8:S(l(),o());break;case 9:S(t(),o());break;case 11:S(r(),o());break;case 12:S(l(),r());break;case 13:S(t(),r());break;case 14:S(l(),t());break;
   default:{const mid=(V(i,j)+V(i+1,j)+V(i+1,j+1)+V(i,j+1))/4>.5;if(k===5){if(mid){S(t(),r());S(o(),l())}else{S(t(),l());S(o(),r())}}else{if(mid){S(l(),t());S(r(),o())}else{S(r(),t());S(l(),o())}}}}}
 const Q=[],ord=[...nx.keys()];for(const s0 of ord){if(!nx.has(s0))continue;const o=[];let k=s0;while(nx.has(k)){o.push(P.get(k));const n=nx.get(k);nx.delete(k);k=n}if(o.length>7)Q.push(o)}
 const slim=(p,e)=>{let a=0,b=0,m=-1;for(let i=0;i<p.length;i++){const q=hyp(p[i][0]-p[0][0],p[i][1]-p[0][1]);if(q>m){m=q;b=i}}const f=q=>{const k=[q[0]],go=(i,j)=>{const A=q[i],B=q[j],X=B[0]-A[0],Y=B[1]-A[1],L=hyp(X,Y)||1e-9;let D=e,n=-1;for(let z=i+1;z<j;z++){const v=Math.abs((q[z][0]-A[0])*Y-(q[z][1]-A[1])*X)/L;if(v>D){D=v;n=z}}if(n>0){go(i,n);go(n,j)}else k.push(B)};go(0,q.length-1);return k};return[...f(p.slice(0,b+1)).slice(0,-1),...f([...p.slice(b),p[0]]).slice(0,-1)]};
 const G=Q.map(o=>slim(o,.34)).filter(o=>o.length>2&&Math.abs(areaP(o))>4);if(!G.length)return null;const A=[9e9,9e9],B=[-9e9,-9e9];for(const o of G)for(const p of o)for(const k of[0,1]){A[k]=Math.min(A[k],p[k]);B[k]=Math.max(B[k],p[k])}const k=1000/H,cx=(A[0]+B[0])/2,cy=(A[1]+B[1])/2;let g=G.map(o=>o.flatMap(p=>[Math.round((p[0]-cx)*k),Math.round((cy-p[1])*k)]));
 // 外側の輪が左回りになるようにそろえる
 const big=g.reduce((a,q)=>{const s=areaP(q.reduce((r,v,i)=>(i%2?r[r.length-1].push(v):r.push([v]),r),[]));return Math.abs(s)>Math.abs(a)?s:a},0);if(big<0)g=g.map(q=>{const o=[];for(let i=q.length-2;i>=0;i-=2)o.push(q[i],q[i+1]);return o});return g}
return{curves,regions,find,union,outline,bounds,poly,at,len,part,rev,near,on,isect,arc3,bul,kOf,mkA,mkL,verts,toPath,setLen,round,offset,piece,trim,join,move,text,FONT,loops,closed,inP,areaP,inner,holds}})();
