// レーザー加工の計算：板と速さ・切り幅・部品の切り離し・時間・箱の展開図・SVGとDXF。長さはmm、板の左下が原点で、Yは奥が＋
// 多角形の計算は clipper-lib（BSL-1.0）
window.Lz=(()=>{
const S=1000,PI=Math.PI,hyp=Math.hypot,C=()=>ClipperLib;
// ---- 板。v＝加工機の強さ（W）ごとの切る速さ mm/s（出力90%）：[3mm速い, 3mmきれい, 5mm速い, 5mmきれい] ----
const MAT={
 ply:{n:'シナ合板',ts:[3,4,5.5],v:{40:[6,4,3,2],60:[15,12,10,8],80:[20,18,15,10],100:[25,22,20,18]},e:.62,d:.75,s:.22,k:[.2,.25],c:'#e6c993',x:'木の薄い板を貼り合わせた板です。表面がきれいで、箱や名札に向きます。'},
 mdf:{n:'MDF',ts:[2.5,3,5.5],v:{40:[9,7,5,3.5],60:[15,12,10,8],80:[20,15,13,10],100:[23,18,15,13]},e:.55,d:.8,s:.2,k:[.2,.25],c:'#b98a58',x:'木の粉を固めた板です。反りにくく、寸法が正確です。水には弱いです。'},
 acr:{n:'アクリル（透明）',ts:[2,3,5],v:{40:[15,10,8,5],60:[20,15,10,7],80:[25,20,12,8],100:[30,25,15,10]},e:.4,d:.6,s:.2,k:[.2,.25],c:'#dcefee',x:'切り口が、透き通ってきれいに仕上がります。彫った所は白くなります。'},
 card:{n:'段ボール',ts:[3,5],v:{40:[51,40,34,27],60:[76,60,51,40],80:[102,80,68,54],100:[127,100,85,67]},e:.15,d:1.2,s:.08,k:[.3,.3],c:'#c79a63',x:'安くて速く切れるので、形を確かめる試作に向きます。火がつきやすいので、目を離しません。'}};
const NG=[['塩ビ（PVC）','塩素のガスが出ます。体に悪く、機械もさびます。'],['ABS・ポリカーボネート','溶けたり、黒くこげたりして、悪いガスが出ます。'],['発泡スチロール','すぐに火がつきます。'],['ガラス繊維・炭素繊維の板','燃え残った細かい粉が、体に悪いです。'],['金属','この種類の加工機では、切れません。'],['何でできているか分からない板','調べて分かるまで、使いません。']];
const WS=[40,60,80,100],PMAX=90,VMAX=500;
const mat=D=>MAT[D.mat]||MAT.ply;
// 厚みtのときの、切れる速さ（k=0：ぎりぎり、1：きれいに切れる）
const lim=(D,k)=>{const a=mat(D).v[D.pw],r=a[k],q=a[k+2];return r*Math.pow(D.t/3,-Math.log(r/q)/Math.log(5/3))};
const kerfOf=D=>{const[a,b]=mat(D).k;return Math.round((a+(b-a)*Math.max(0,Math.min(1,(D.t-4)/1.2)))*100)/100};// その機械の、本当の切り幅
const nice=v=>v<10?Math.round(v*2)/2:v<100?Math.round(v):Math.round(v/5)*5;
// おすすめの設定：切る・線を彫る・面を彫る（g＝線の間隔）
function rec(D){const m=mat(D),W=D.pw;return{cut:{v:nice(lim(D,1)),p:90,n:1},line:{v:55,p:Math.max(8,Math.min(90,Math.round(m.s*55/W*100)))},fill:{v:300,p:Math.max(8,Math.min(90,Math.round(m.e*300*.1/W*100))),g:.1}}}
const setOf=D=>{const r=rec(D),o=D.set||{};return{cut:{...r.cut,...o.cut},line:{...r.line,...o.line},fill:{...r.fill,...o.fill}}};
// 切れるか・こげるか。q：1以上なら下まで切れる。b：1がちょうどよく、大きいほどこげる
function judge(D,s=setOf(D).cut){const f=s.p/90/s.v,q=lim(D,0)*f*(1+.85*(s.n-1)),b=lim(D,1)*f*Math.sqrt(s.n);return{q,b,ok:q>=.995,part:q>=.88&&q<.995,depth:Math.min(D.t,D.t*q*.97),burn:b>3?2:b>1.6?1:0}}
// 彫りの深さ（mm）と、色のこさ（0〜1）
function engrave(D,k){const s=setOf(D)[k],m=mat(D),e=k==='fill'?s.p/100*D.pw/(s.v*s.g):s.p/100*D.pw/s.v,r=k==='fill'?m.e:m.s,x=e/r;return{x,depth:Math.min(D.t,(k==='fill'?m.d*e:.35*x)),dark:Math.max(.12,Math.min(1,.62*Math.sqrt(x)))}}
// ---- 形 ----
const segs=r=>Math.max(16,Math.min(180,Math.ceil(PI/Math.acos(Math.max(.2,1-.012/Math.max(.02,r))))));
const arc=(cx,cy,rx,ry,a,b,n)=>{const o=[];for(let i=0;i<=n;i++){const t=a+(b-a)*i/n;o.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)])}return o};
// 1つの物の形を、板の上の線にする。c：1＝閉じている
function shape(q){const w=q.w,h=q.h,L=[],X=w/2,Y=h/2;
 if(q.k==='rect'||q.k==='img'){const r=Math.min(q.r||0,X-.01,Y-.01);if(r>.05){const n=Math.ceil(segs(r)/4);L.push({c:1,p:[...arc(X-r,Y-r,r,r,0,PI/2,n),...arc(-X+r,Y-r,r,r,PI/2,PI,n),...arc(-X+r,-Y+r,r,r,PI,PI*1.5,n),...arc(X-r,-Y+r,r,r,PI*1.5,PI*2,n)]})}else L.push({c:1,p:[[-X,-Y],[X,-Y],[X,Y],[-X,Y]]})}
 else if(q.k==='ell')L.push({c:1,p:arc(0,0,X,Y,0,PI*2,segs(Math.max(X,Y))).slice(0,-1)});
 else if(q.k==='poly'){const n=q.n||6,P=[];for(let i=0;i<n;i++){const a=PI/2+i*2*PI/n;P.push([Math.cos(a),Math.sin(a)]);if(q.st){const b=a+PI/n;P.push([Math.cos(b)*q.st,Math.sin(b)*q.st])}}const B=bounds([{p:P}]),kx=w/(B[2]-B[0]),ky=h/(B[3]-B[1]),mx=(B[0]+B[2])/2,my=(B[1]+B[3])/2;L.push({c:1,p:P.map(p=>[(p[0]-mx)*kx,(p[1]-my)*ky])})}
 else for(const s of q.ps||[]){const kx=w/q.w0,ky=h/q.h0;L.push({c:s.c,p:s.p.map(p=>[p[0]*kx,p[1]*ky])})}
 const a=(q.a||0)*PI/180,c=Math.cos(a),s=Math.sin(a);for(const l of L)l.p=l.p.map(([x,y])=>[q.x+x*c-y*s,q.y+x*s+y*c]);return L}
function bounds(L){const b=[1e9,1e9,-1e9,-1e9];for(const l of L)for(const[x,y]of l.p||l){if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}return b}
// 線の集まりを、まん中が原点の1つの物にする
function item(ps,o={}){const b=bounds(ps),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,w=Math.max(.01,b[2]-b[0]),h=Math.max(.01,b[3]-b[1]);return{k:'path',x,y,w,h,w0:w,h0:h,a:0,ps:ps.map(s=>({c:s.c,p:s.p.map(p=>[R3(p[0]-x),R3(p[1]-y)])})),...o}}
const R3=v=>Math.round(v*1000)/1000;
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2};
const inP=(p,[x,y])=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(a[1]>y!==b[1]>y&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
const len=(p,c)=>{let s=0;for(let i=1;i<p.length;i++)s+=hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return c&&p.length?s+hyp(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1]):s};
// ---- clipper ----
const up=p=>p.map(q=>({X:Math.round(q[0]*S),Y:Math.round(q[1]*S)})),dn=p=>p.map(q=>[q.X/S,q.Y/S]);
const off=(ps,d,j)=>{const o=new(C().ClipperOffset)(3,15),r=[];o.AddPaths(ps,j?C().JoinType.jtRound:C().JoinType.jtMiter,C().EndType.etClosedPolygon);o.Execute(r,d*S);return r};
const bool=(t,a,b,tree)=>{const c=new(C().Clipper)(),r=tree?new(C().PolyTree)():[],F=C().PolyFillType.pftNonZero;if(a.length)c.AddPaths(a,0,true);if(b.length)c.AddPaths(b,1,true);c.Execute(t==='dif'?C().ClipType.ctDifference:t==='int'?C().ClipType.ctIntersection:C().ClipType.ctUnion,r,F,F);return r};
// 中にいくつ入れ子になっているか（0＝いちばん外側）
function nest(L){const B=L.map(l=>bounds([l]));return L.map((l,i)=>{if(!l.c)return 0;let d=0;const p=l.p[0];L.forEach((m,j)=>{if(j===i||!m.c)return;const b=B[j],a=B[i];if(b[0]>a[0]+.001||b[1]>a[1]+.001||b[2]<a[2]-.001||b[3]<a[3]-.001)return;if(inP(m.p,p)&&Math.abs(area(m.p))>Math.abs(area(l.p)))d++});return d})}
// 切り幅の分だけ、外の線は外へ、穴の線は内へずらす
function comp(L,k){const N=nest(L),o=[];L.forEach((l,i)=>{if(!l.c||!k)return o.push({...l,d:N[i],i});for(const q of off([up(l.p)],N[i]%2?-k/2:k/2))if(q.length>2)o.push({c:1,p:dn(q),d:N[i],i})});return o}
// 進む順番：1つの部品ごとに、中の穴から先に切る。次は、いちばん近い部品へ
function order(L){const roots=L.filter(l=>!l.c||!(l.d%99)),done=new Set(),out=[];let at=[0,0];const near=A=>{let b=-1,d=1e9;A.forEach((l,i)=>{const q=hyp(l.p[0][0]-at[0],l.p[0][1]-at[1]);if(q<d){d=q;b=i}});return A.splice(b,1)[0]};
 const go=l=>{out.push(l);done.add(l);at=l.c?l.p[0]:l.p[l.p.length-1]},R=[...roots];while(R.length){const r=near(R),kid=r.c?L.filter(l=>l!==r&&!roots.includes(l)&&!done.has(l)&&inP(r.p,l.p[0])):[];kid.sort((a,b)=>b.d-a.d);while(kid.length){const m=kid[0].d,g=kid.filter(q=>q.d===m);while(g.length){const x=near(g);go(x);kid.splice(kid.indexOf(x),1)}}go(r)}for(const l of L)if(!done.has(l))go(l);return out}
// 切り離される部品。cuts＝光が通る線、kf＝本当の切り幅
function parts(bw,bh,cuts,kf,raw){const o=new(C().ClipperOffset)(2,15);for(const l of cuts)o.AddPath(up(l.p),C().JoinType.jtRound,l.c?C().EndType.etClosedLine:C().EndType.etOpenRound);const st=[];o.Execute(st,kf/2*S);
 const T=bool('dif',[up([[0,0],[bw,0],[bw,bh],[0,bh]])],st,true),out=[],P=raw.filter(l=>l.c);
 const walk=n=>{for(const c of n.Childs()){if(!c.IsHole()){const p=dn(C().Clipper.CleanPolygon(c.Contour(),4)),hs=c.Childs().map(h=>dn(C().Clipper.CleanPolygon(h.Contour(),4))).filter(h=>h.length>2);if(p.length>2){const A=Math.abs(area(p))-hs.reduce((s,h)=>s+Math.abs(area(h)),0),b=bounds([{p}]),edge=b[0]<.01||b[1]<.01||b[2]>bw-.01||b[3]>bh-.01;if(A>.5){const ip=inner(p,hs);out.push({p,hs,A,b,edge,ip,dep:P.filter(l=>inP(l.p,ip)).length})}}}walk(c)}};walk(T);
 for(const q of out)q.kind=q.dep%2?'part':q.dep?'slug':'frame';return out}
// 形の中の点を1つ見つける（まん中に近い、横に長い所）
function inner(p,hs=[]){const b=bounds([{p}]);let best=p[0],bw=-1;for(let i=1;i<12;i++){const y=b[1]+(b[3]-b[1])*((i*5%12)+.013)/12,X=[];for(const l of[p,...hs])for(let a=0,j=l.length-1;a<l.length;j=a++){const u=l[a],v=l[j];if(u[1]>y!==v[1]>y)X.push((v[0]-u[0])*(y-u[1])/(v[1]-u[1])+u[0])}X.sort((m,n)=>m-n);for(let k=0;k+1<X.length;k+=2)if(X[k+1]-X[k]>bw){bw=X[k+1]-X[k];best=[(X[k]+X[k+1])/2,y]}}return best}
// ---- 仕事にまとめる：面を彫る → 線を彫る → 切る ----
const one=(l,v)=>{let c=0;const n=l.p.length;for(let i=l.c?0:1;i<n-(l.c?0:1);i++){const a=l.p[(i+n-1)%n],b=l.p[i],e=l.p[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],u=e[0]-b[0],w=e[1]-b[1];if(x*u+y*w<.94*hyp(x,y)*hyp(u,w))c++}return len(l.p,l.c)/v+c*v/1500};// 角では、いちど止まる
// 進み方の一覧。a〜b＝始まりと終わりの時刻（秒）
function steps(J){const L=[];let t=0,at=[0,0];const add=(o,d)=>{L.push({...o,a:t,b:t+d});t+=d},mv=q=>{add({k:'move',p:at,q},hyp(q[0]-at[0],q[1]-at[1])/200+.08)};
 for(const f of J.fill){mv([f.b[0],f.b[3]]);add({k:'fill',f},f.time);at=[f.b[0],f.b[1]]}for(const[k,A,s]of[['line',J.line,J.set.line],['cut',J.cuts,J.set.cut]])for(let n=0;n<(s.n||1);n++)for(const l of A){mv(l.p[0]);add({k,l,n},one(l,s.v));at=l.c?l.p[0]:l.p[l.p.length-1]}return{L,t}}
// 線の、始めからu（0〜1）の割合まで
function upto(l,u){if(u>=1)return{p:l.c?[...l.p,l.p[0]]:l.p,at:l.c?l.p[0]:l.p[l.p.length-1]};const P=l.c?[...l.p,l.p[0]]:l.p,o=[P[0]];let r=len(l.p,l.c)*u;for(let i=1;i<P.length;i++){const d=hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(d>=r){const k=d?r/d:0;o.push([P[i-1][0]+(P[i][0]-P[i-1][0])*k,P[i-1][1]+(P[i][1]-P[i-1][1])*k]);break}o.push(P[i]);r-=d}return{p:o,at:o[o.length-1]}}
function compile(D){const s=setOf(D),F=[],Ln=[],raw=[];for(const q of D.items){const L=shape(q);if(q.op==='fill'){const c=L.filter(l=>l.c);if(c.length)F.push({q,b:bounds(c),ps:c.map(l=>l.p)})}else if(q.k!=='img')for(const l of L)(q.op==='line'?Ln:raw).push({...l,q})}
 const kf=kerfOf(D),cuts=order(comp(raw,D.kon===false?0:D.kf??kf)),line=order(Ln.map(l=>({...l,d:0}))),j=judge(D,s.cut);
 const fill=F.map(f=>{const w=f.b[2]-f.b[0],h=f.b[3]-f.b[1],n=Math.max(1,Math.round(h/s.fill.g));return{...f,n,time:n*((w+s.fill.v*.05)/s.fill.v+2*s.fill.v/9000)}});
 const J={set:s,fill,line,cuts,raw,kf,j,bw:D.bw,bh:D.bh};J.st=steps(J);J.t={fill:0,line:0,cut:0,move:0};for(const x of J.st.L)J.t[x.k]+=x.b-x.a;J.t.all=J.st.t;return J}
const partsOf=(D,J)=>parts(D.bw,D.bh,J.cuts,J.kf,J.raw);
// ---- 気を付ける所 ----
function check(D,J){const W=[],out=[],K=D.items.map(q=>[q,bounds(shape(q))]);for(const[q,b]of K)if(b[0]<-.01||b[1]<-.01||b[2]>D.bw+.01||b[3]>D.bh+.01)out.push(q.id);if(out.length)W.push({t:'板からはみ出している形があります。',ids:out,bad:1});
 const cut=K.filter(([q])=>q.op==='cut'&&q.k!=='img'),hit=new Set();for(let i=0;i<cut.length;i++)for(let j=i+1;j<cut.length;j++){const[a,A]=cut[i],[c,B]=cut[j];if(A[0]>B[2]+.6||B[0]>A[2]+.6||A[1]>B[3]+.6||B[1]>A[3]+.6)continue;const P=shape(a).filter(l=>l.c),Q=shape(c).filter(l=>l.c);if(!P.length||!Q.length)continue;
   const cr=meet(P,Q);if(cr){hit.add(a.id);hit.add(c.id)}}if(hit.size)W.push({t:'切る線が、ほかの切る線に重なっているか、近すぎます。1mm以上はなします。',ids:[...hit],bad:1});
 const isl=D.items.filter(q=>q.op==='cut'&&q.txt!=null&&nest(shape(q)).some(d=>d));if(isl.length)W.push({t:'文字を切り抜くと、「口」や「O」のまん中も抜け落ちます。残したいときは「面を彫る」にします。',ids:isl.map(q=>q.id)});
 const thin=D.items.filter(q=>q.op==='cut'&&q.k!=='img'&&Math.min(q.w,q.h)<Math.min(2,D.t));if(thin.length)W.push({t:'とても細い形があります。こげたり、折れたりしやすいです。',ids:thin.map(q=>q.id)});
 if(J.raw.length){if(!J.j.ok)W.push({t:J.j.part?'速さがぎりぎりです。所々、切れ残ります。':`この速さでは、${Math.round(J.j.depth*10)/10}mmの深さまでしか切れません。`,k:'cut'});else if(J.j.burn)W.push({t:J.j.burn>1?'おそすぎます。強くこげて、火がつくことがあります。':'少しおそいので、切り口がこげやすいです。',k:'cut'})}return W}
// 2つの形の線が、交わるか近すぎるか（0.6mmより近い）
function meet(P,Q){const seg=L=>L.flatMap(l=>l.p.map((a,i)=>[a,l.p[(i+1)%l.p.length]])),A=seg(P),B=seg(Q);const d2=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,u=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return hyp(a[0]+x*u-p[0],a[1]+y*u-p[1])},s=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(const[a,b]of A){const x0=Math.min(a[0],b[0])-.6,x1=Math.max(a[0],b[0])+.6,y0=Math.min(a[1],b[1])-.6,y1=Math.max(a[1],b[1])+.6;for(const[c,d]of B){if(c[0]<x0&&d[0]<x0||c[0]>x1&&d[0]>x1||c[1]<y0&&d[1]<y0||c[1]>y1&&d[1]>y1)continue;if(s(a,b,c)*s(a,b,d)<0&&s(c,d,a)*s(c,d,b)<0)return true;if(Math.min(d2(a,c,d),d2(b,c,d),d2(c,a,b),d2(d,a,b))<.59)return true}}return false}
// ---- 指組みの箱：前と後ろの板が、8つの角を持つ ----
const odd=(L,f)=>Math.max(3,Math.round((L/f-1)/2)*2+1);
function box(o){const t=o.t,W=o.w+2*t,E=o.d+2*t,H=o.h+t,f=o.f,nv=odd(H,f),nb=odd(W,f),ns=odd(E-2*t,f),q=(E-2*t)/ns,R=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
 const cut=(w,h,L)=>{const r=bool('dif',[up(R(0,0,w,h))],L.map(a=>up(R(...a))));return dn(C().Clipper.CleanPolygon(r[0],2))},V=(w,k)=>{const L=[];for(let i=k;i<nv;i+=2)L.push([-1,i*H/nv,t+1,H/nv],[w-t,i*H/nv,t+1,H/nv]);if(!k){for(const a of L){if(a[1]<.001){a[1]-=1;a[3]+=1}if(a[1]+a[3]>H-.001)a[3]+=1}}return L};
 const fr=[...V(W,1)];for(let i=1;i<nb;i+=2)fr.push([i*W/nb,-1,W/nb,t+1]);const sd=[...V(E,0)];for(let i=1;i<ns;i+=2)sd.push([t+i*q,-1,q,t+1]);
 const bt=[];for(let i=0;i<nb;i+=2){const x=i?i*W/nb:-1,x2=i===nb-1?W+1:(i+1)*W/nb;bt.push([x,-1,x2-x,t+1],[x,E-t,x2-x,t+1])}for(let i=0;i<ns;i+=2)bt.push([-1,t+i*q,t+1,q],[W-t,t+i*q,t+1,q]);
 const F=cut(W,H,fr),D=cut(E,H,sd),B=cut(W,E,bt);
 // m＝組み立てたときの置き方：板の左下・横・上の向き（外側が表）
 const L=[{r:'front',n:'前',p:F,w:W,h:H,m:[[0,0,0],[1,0,0],[0,0,1]]},{r:'back',n:'後ろ',p:F,w:W,h:H,m:[[W,E,0],[-1,0,0],[0,0,1]]},{r:'left',n:'左',p:D,w:E,h:H,m:[[0,E,0],[0,-1,0],[0,0,1]]},{r:'right',n:'右',p:D,w:E,h:H,m:[[W,0,0],[0,1,0],[0,0,1]]},{r:'bottom',n:'底',p:B,w:W,h:E,m:[[0,E,0],[1,0,0],[0,-1,0]]}];
 if(o.lid){const g=.3;L.push({r:'lid',n:'ふた',p:R(0,0,W,E),w:W,h:E,m:[[0,0,H+t],[1,0,0],[0,1,0]]},{r:'lidin',n:'ふたの内側',p:R(0,0,o.w-2*g,o.d-2*g),w:o.w-2*g,h:o.d-2*g,m:[[t+g,t+g,H],[1,0,0],[0,1,0]]})}
 return{L,out:[W,E,H+(o.lid?t:0)],n:[nv,nb,ns],min:Math.min(H/nv,W/nb,q)}}
// 箱の板を、板の上に並べる。入らなければnull
function pack(L,bw,bh,free=[],m=5,g=4){const U=L.map((l,i)=>({i,w:l.w,h:l.h})).sort((a,b)=>b.h-a.h||b.w-a.w),pos=[];let y=m;const hitF=(x,y,w,h)=>free.find(b=>x<b[2]+g&&x+w>b[0]-g&&y<b[3]+g&&y+h>b[1]-g);
 for(const u of U){let ok=null;for(let yy=m;yy+u.h<=bh-m+.01&&!ok;yy+=1)for(let xx=m;xx+u.w<=bw-m+.01;){const b=[...pos.map(p=>[p.x,p.y,p.x+p.w,p.y+p.h]),...free].find(b=>xx<b[2]+g&&xx+u.w>b[0]-g&&yy<b[3]+g&&yy+u.h>b[1]-g);if(!b){ok=[xx,yy];break}xx=Math.max(xx+.5,b[2]+g)}if(!ok)return null;pos.push({i:u.i,x:ok[0],y:ok[1],w:u.w,h:u.h})}
 const r=[];for(const p of pos)r[p.i]=[p.x,p.y];return r}
// ---- 絵を点に分ける（0＝彫らない、255＝彫る） ----
function dither(g,w,h,o={}){const c=1+(o.c||0)/60,b=(o.b||0)*1.4,f=new Float32Array(w*h);for(let i=0;i<w*h;i++){let v=(g[i]-128)*c+128+b;if(o.inv)v=255-v;f[i]=Math.max(0,Math.min(255,v))}const out=new Uint8Array(w*h);if(o.m==='th'){for(let i=0;i<w*h;i++)out[i]=f[i]<128?255:0;return out}
 const K=[[1,0,7],[2,0,5],[-2,1,3],[-1,1,5],[0,1,7],[1,1,5],[2,1,3],[-2,2,1],[-1,2,3],[0,2,5],[1,2,3],[2,2,1]];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,v=f[i],q=v<128?0:255,e=(v-q)/48;out[i]=q?0:255;for(const[a,d,k]of K){const X=x+a,Y=y+d;if(X>=0&&X<w&&Y<h)f[Y*w+X]+=e*k}}return out}
// ---- 書き出し ----
const N=v=>String(Math.round(v*1000)/1000),COL={cut:'#ff0000',line:'#0000ff',fill:'#000000'};
function svg(D,o={}){const J=compile(o.comp===false?{...D,kon:false}:D),H=D.bh,d=(p,c)=>'M'+p.map(q=>N(q[0])+' '+N(H-q[1])).join('L')+(c?'Z':'');let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${N(D.bw)}mm" height="${N(H)}mm" viewBox="0 0 ${N(D.bw)} ${N(H)}">\n`;
 if(J.fill.length){s+='<g id="fill" fill="#000000" fill-rule="evenodd" stroke="none">\n';for(const f of J.fill)s+=f.q.k==='img'?`<image x="${N(-f.q.w/2)}" y="${N(-f.q.h/2)}" width="${N(f.q.w)}" height="${N(f.q.h)}" preserveAspectRatio="none" transform="translate(${N(f.q.x)} ${N(H-f.q.y)}) rotate(${N(-(f.q.a||0))})" href="${(imgCv(f.q,'ink',1)||{toDataURL:()=>f.q.src}).toDataURL('image/png')}"/>\n`:`<path d="${f.ps.map(p=>d(p,1)).join('')}"/>\n`;s+='</g>\n'}
 for(const[k,L]of[['line',J.line],['cut',J.cuts]])if(L.length)s+=`<g id="${k}" fill="none" stroke="${COL[k]}" stroke-width="0.1">\n${L.map(l=>`<path d="${d(l.p,l.c)}"/>`).join('\n')}\n</g>\n`;return s+'</svg>\n'}
function dxf(D,o={}){const J=compile(o.comp===false?{...D,kon:false}:D),a=[],w=(...x)=>{for(let i=0;i<x.length;i+=2)a.push(x[i],x[i+1])};w(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',70,3);for(const[n,c]of[['CUT',1],['LINE',5],['FILL',7]])w(0,'LAYER',2,n,70,0,62,c,6,'CONTINUOUS');w(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 const pl=(p,c,n)=>{w(0,'POLYLINE',8,n,66,1,10,0,20,0,30,0,70,c?1:0);for(const q of p)w(0,'VERTEX',8,n,10,N(q[0]),20,N(q[1]),30,0);w(0,'SEQEND',8,n)};for(const f of J.fill)if(f.q.k!=='img')for(const p of f.ps)pl(p,1,'FILL');for(const l of J.line)pl(l.p,l.c,'LINE');for(const l of J.cuts)pl(l.p,l.c,'CUT');w(0,'ENDSEC',0,'EOF');return a.join('\r\n')+'\r\n'}
// ---- SVGを読む（線だけ。中のプログラムは動かさない） ----
function readSvg(txt){const doc=new DOMParser().parseFromString(txt,'image/svg+xml'),root=doc.documentElement;if(!root||root.nodeName.toLowerCase()!=='svg'||doc.querySelector('parsererror'))throw Error('SVGファイルとして読めませんでした。');
 const U={mm:1,cm:10,in:25.4,pt:25.4/72,pc:25.4/6,px:25.4/96,'':25.4/96},ln=s=>{const m=/^\s*([\d.eE+-]+)\s*([a-z]*)/.exec(s||'');return m&&U[m[2]]!=null?+m[1]*U[m[2]]:null},vb=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number),W=ln(root.getAttribute('width')),Hh=ln(root.getAttribute('height'));
 let k=25.4/96;if(vb.length===4&&vb.every(isFinite)&&vb[2]>0)k=W?W/vb[2]:Hh?Hh/vb[3]:25.4/96;const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
 const trf=s=>{let m=[1,0,0,1,0,0];for(const x of(s||'').matchAll(/(\w+)\s*\(([^)]*)\)/g)){const v=x[2].trim().split(/[\s,]+/).map(Number),r=(v[0]||0)*PI/180;let t=null;if(x[1]==='matrix')t=v;else if(x[1]==='translate')t=[1,0,0,1,v[0],v[1]||0];else if(x[1]==='scale')t=[v[0],0,0,v[1]??v[0],0,0];else if(x[1]==='rotate'){t=[Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0];if(v.length>2)t=mul(mul([1,0,0,1,v[1],v[2]],t),[1,0,0,1,-v[1],-v[2]])}else if(x[1]==='skewX')t=[1,0,Math.tan(r),1,0,0];else if(x[1]==='skewY')t=[1,Math.tan(r),0,1,0,0];if(t)m=mul(m,t)}return m};
 const O=[],cs=(e,n,p)=>{const st=new RegExp('(?:^|;)\\s*'+n+'\\s*:\\s*([^;]+)').exec(e.getAttribute('style')||'');return st?st[1].trim():e.getAttribute(n)||p};
 const rgb=c=>{c=(c||'').trim().toLowerCase();if(!c||c==='none'||c==='transparent')return null;const nm={red:[255,0,0],blue:[0,0,255],black:[0,0,0]};if(nm[c])return nm[c];let m=/^#([0-9a-f]{3})$/.exec(c);if(m)return[...m[1]].map(x=>parseInt(x+x,16));m=/^#([0-9a-f]{6})/.exec(c);if(m)return[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));m=/^rgb\(([^)]+)\)/.exec(c);return m?m[1].split(/[\s,]+/).map(parseFloat):[0,0,0]};
 const go=(e,M,st)=>{const tag=e.nodeName.toLowerCase().replace(/^svg:/,'');if(/^(defs|clippath|mask|symbol|metadata|style|script|title|desc|pattern|marker|foreignobject)$/.test(tag)||cs(e,'display','')==='none')return;const m=mul(M,trf(e.getAttribute('transform'))),s={f:cs(e,'fill',st.f),k:cs(e,'stroke',st.k)},A=n=>parseFloat(e.getAttribute(n))||0;let L=null;const z=hyp(m[0],m[1])*k;
  if(tag==='rect'&&A('width')>0&&A('height')>0){const x=A('x'),y=A('y'),w=A('width'),h=A('height'),r=Math.min(A('rx')||A('ry'),w/2,h/2);L=[{c:1,p:r>0?[[w-r,h-r,0],[r,h-r,1],[r,r,2],[w-r,r,3]].flatMap(([a,b,q])=>arc(x+a,y+b,r,r,q*PI/2,(q+1)*PI/2,8)):[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}]}
  else if(tag==='circle'||tag==='ellipse'){const rx=A('r')||A('rx'),ry=A('r')||A('ry');if(rx>0)L=[{c:1,p:arc(A('cx'),A('cy'),rx,ry,0,2*PI,segs(rx*z)).slice(0,-1)}]}else if(tag==='line')L=[{c:0,p:[[A('x1'),A('y1')],[A('x2'),A('y2')]]}];
  else if(tag==='polyline'||tag==='polygon'){const v=(e.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number),p=[];for(let i=0;i+1<v.length;i+=2)p.push([v[i],v[i+1]]);if(p.length>1)L=[{c:tag==='polygon'?1:0,p}]}else if(tag==='path')L=pathD(e.getAttribute('d')||'',.03/Math.max(1e-6,z));
  if(L){L=L.map(l=>({c:l.c,p:l.p.map(([x,y])=>[(m[0]*x+m[2]*y+m[4])*k,-(m[1]*x+m[3]*y+m[5])*k])})).map(l=>{const p=l.p.filter((q,i)=>!i||hyp(q[0]-l.p[i-1][0],q[1]-l.p[i-1][1])>.002);if(p.length>2&&hyp(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<.02){p.pop();return{c:1,p}}return{c:l.c,p}}).filter(l=>l.p.length>1&&l.p.every(q=>isFinite(q[0])&&isFinite(q[1])));
   if(L.length){const f=rgb(s.f),r=rgb(s.k),blue=r&&r[2]>150&&r[0]<120&&r[1]<140;O.push({op:f&&!r?'fill':blue?'line':'cut',ps:L})}}
  for(const c of e.children)go(c,m,s)};go(root,[1,0,0,1,0,0],{f:'black',k:null});if(!O.length)throw Error('SVGの中に、使える線がありませんでした。文字や写真だけのSVGは、先に「アウトライン（線）」に変えます。');return O}
function pathD(d,tol){const T=d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)||[],L=[];let i=0,c='',x=0,y=0,sx=0,sy=0,P=null,lx=0,ly=0,lc='';const n=()=>+T[i++],end=z=>{if(P&&P.length>1)L.push({c:z,p:P});P=null},st=()=>{if(!P)P=[[x,y]]};
 const cub=(a,b,e,f,g,h)=>{st();const N=Math.max(4,Math.min(80,Math.ceil(Math.sqrt((hyp(a-x,b-y)+hyp(e-a,f-b)+hyp(g-e,h-f))/tol/8))));for(let k=1;k<=N;k++){const t=k/N,u=1-t;P.push([u*u*u*x+3*u*u*t*a+3*u*t*t*e+t*t*t*g,u*u*u*y+3*u*u*t*b+3*u*t*t*f+t*t*t*h])}lx=e;ly=f;x=g;y=h};
 const el=(rx,ry,ro,la,sw,X,Y)=>{st();rx=Math.abs(rx);ry=Math.abs(ry);if(!rx||!ry){P.push([X,Y]);x=X;y=Y;return}const f=ro*PI/180,co=Math.cos(f),si=Math.sin(f),dx=(x-X)/2,dy=(y-Y)/2,a=co*dx+si*dy,b=-si*dx+co*dy,l=a*a/rx/rx+b*b/ry/ry;if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l)}const q=Math.max(0,(rx*rx*ry*ry-rx*rx*b*b-ry*ry*a*a)/(rx*rx*b*b+ry*ry*a*a)),s=(la===sw?-1:1)*Math.sqrt(q),cx=s*rx*b/ry,cy=-s*ry*a/rx,mx=co*cx-si*cy+(x+X)/2,my=si*cx+co*cy+(y+Y)/2,t0=Math.atan2((b-cy)/ry,(a-cx)/rx);let dt=Math.atan2((-b-cy)/ry,(-a-cx)/rx)-t0;if(sw&&dt<0)dt+=2*PI;if(!sw&&dt>0)dt-=2*PI;const N=Math.max(4,Math.min(180,Math.ceil(Math.abs(dt)*Math.sqrt(Math.max(rx,ry)/tol/8))));for(let k=1;k<=N;k++){const t=t0+dt*k/N,u=rx*Math.cos(t),v=ry*Math.sin(t);P.push([co*u-si*v+mx,si*u+co*v+my])}x=X;y=Y};
 while(i<T.length){if(/[a-zA-Z]/.test(T[i]))c=T[i++];else if(!c)break;const r=c===c.toLowerCase(),C0=c.toUpperCase(),ox=r?x:0,oy=r?y:0,i0=i;
  if(C0==='Z'){if(P)end(1);x=sx;y=sy;c='';lc='Z';continue}if(C0==='M'){end(0);x=ox+n();y=oy+n();sx=x;sy=y;c=r?'l':'L'}else if(C0==='L'){st();x=ox+n();y=oy+n();P.push([x,y])}else if(C0==='H'){st();x=ox+n();P.push([x,y])}else if(C0==='V'){st();y=oy+n();P.push([x,y])}
  else if(C0==='C')cub(ox+n(),oy+n(),ox+n(),oy+n(),ox+n(),oy+n());else if(C0==='S'){const a=/[CS]/.test(lc)?2*x-lx:x,b=/[CS]/.test(lc)?2*y-ly:y;cub(a,b,ox+n(),oy+n(),ox+n(),oy+n())}
  else if(C0==='Q'||C0==='T'){let a,b;if(C0==='Q'){a=ox+n();b=oy+n()}else{a=/[QT]/.test(lc)?2*x-lx:x;b=/[QT]/.test(lc)?2*y-ly:y}const X=ox+n(),Y=oy+n();cub(x+2/3*(a-x),y+2/3*(b-y),X+2/3*(a-X),Y+2/3*(b-Y),X,Y);lx=a;ly=b}
  else if(C0==='A'){const a=n(),b=n(),e=n(),f=n(),g=n(),X=ox+n(),Y=oy+n();el(a,b,e,!!f,!!g,X,Y)}else break;lc=C0;if(i===i0||!isFinite(x+y))break}end(0);return L}
// ---- 見た目：板の模様と、彫った所の絵（パソコンの画面・加工機・作業マットで共通） ----
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
function board(m,w,h,k){const c=cvs(w*k,h*k),x=c.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.scale(k,k);x.fillStyle=MAT[m].c;x.fillRect(0,0,w,h);
 if(m==='ply'){for(let i=0;i<h*1.1;i++){const y=r()*h,a=r()*2.2+.3,f=30+r()*70,p=r()*9;x.strokeStyle=`rgba(${128+r()*40|0},${80+r()*30|0},35,${.05+r()*.13})`;x.lineWidth=.15+r()*.7;x.beginPath();for(let q=0;q<=w;q+=6)x.lineTo(q,y+Math.sin(q/f+p)*a+Math.sin(q/17+p*3)*.18);x.stroke()}for(let i=0;i<w*h/900;i++){x.fillStyle='rgba(120,75,30,.16)';x.fillRect(r()*w,r()*h,1.5+r()*5,.18)}}
 else if(m==='mdf')for(let i=0;i<Math.min(16000,w*h*.35);i++){x.fillStyle=r()<.5?'rgba(80,48,20,.16)':'rgba(230,190,140,.2)';x.fillRect(r()*w,r()*h,.2+r()*.9,.2+r()*.3)}
 else if(m==='card'){for(let q=0;q<w;q+=3.4){x.fillStyle='rgba(110,70,30,.07)';x.fillRect(q,0,1.5,h)}for(let i=0;i<w*h/60;i++){x.fillStyle='rgba(90,55,25,.13)';x.fillRect(r()*w,r()*h,.4+r()*1.6,.14)}}
 else{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#eef8f7');g.addColorStop(.5,'#d9ecea');g.addColorStop(1,'#eaf6f5');x.fillStyle=g;x.fillRect(0,0,w,h)}return c}
const inkOf=(m,a)=>m==='mask'?`rgba(255,255,255,${a})`:m==='acr'?`rgba(255,255,255,${.55+a*.45})`:m==='ink'?'rgba(0,0,0,1)':m==='card'?`rgba(92,52,20,${a})`:`rgba(66,34,10,${a})`;
const IM=new Map();let onImg=()=>{};
// 写真を点に分けた絵。c＝できた絵（読み込みが終わるまではnull）、p＝できるのを待つ約束
const imgCv=(q,m,a)=>imgE(q,m,a).c,images=(D,a)=>Promise.all(D.items.filter(q=>q.k==='img').map(q=>imgE(q,D.mat,a).p));
function imgE(q,m,a){const pm=q.pm||{},key=q.src.length+q.src.slice(-60)+JSON.stringify(pm)+m+Math.round(a*20);let e=IM.get(key);if(e)return e;e={c:null};IM.set(key,e);const im=new Image();e.p=new Promise(ok=>{im.onload=()=>{const w=im.naturalWidth,h=im.naturalHeight,c=cvs(w,h),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h),g=new Uint8Array(w*h);for(let i=0;i<w*h;i++)g[i]=.3*d.data[i*4]+.59*d.data[i*4+1]+.11*d.data[i*4+2];const o=dither(g,w,h,pm),col=/rgba\((\d+),(\d+),(\d+),([\d.]+)/.exec(inkOf(m,Math.min(1,a+.15)));e.n=0;for(let i=0;i<w*h;i++){for(let k=0;k<3;k++)d.data[i*4+k]=+col[k+1];d.data[i*4+3]=o[i]?+col[4]*255:0;if(o[i])e.n++}e.n/=w*h;x.putImageData(d,0,0);e.c=c;ok(c);onImg()};im.onerror=()=>ok(null)});im.src=q.src;return e}
// 面を彫った絵を、xに描く（xは、mm・Yが上の座標になっていること）
function paint(x,f,m,a){if(f.q.k==='img'){const c=imgCv(f.q,m,a);if(!c)return;x.save();x.translate(f.q.x,f.q.y);x.rotate((f.q.a||0)*PI/180);x.scale(1,-1);x.imageSmoothingEnabled=true;x.drawImage(c,-f.q.w/2,-f.q.h/2,f.q.w,f.q.h);x.restore();return}x.fillStyle=inkOf(m,a);x.beginPath();for(const p of f.ps){p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath()}x.fill('evenodd')}
const hm=s=>s<60?Math.max(1,Math.round(s))+'秒':s<3600?Math.floor(s/60)+'分'+(Math.round(s%60)?Math.round(s%60)+'秒':''):Math.floor(s/3600)+'時間'+Math.round(s%3600/60)+'分';
return{MAT,NG,WS,PMAX,VMAX,COL,mat,lim,rec,setOf,judge,engrave,kerfOf,shape,bounds,item,area,inP,len,nest,comp,order,parts,partsOf,compile,steps,upto,check,box,pack,dither,svg,dxf,readSvg,cvs,board,inkOf,imgCv,images,paint,set onImg(f){onImg=f},hm,inner,up,dn,off,bool,R3}})();
