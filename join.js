// 印刷した部品を、回路の部品に取り付けられるか調べる：LEDにかぶせる・可変抵抗の軸に差す・サーボの羽根にのせる
// 形は Made.tris と同じ三角形（mm、中心が原点、Zが上）。計算は机と同じ向き（1=1cm、Yが上）でする
window.Join=(()=>{
const T=THREE,SH={r:.3,top:2,base:.68},LED={r:.3,top:2.2},HORN={L:1.75,r0:.33,r1:.17,top:.31,arm:.15};
// 向き（r=45°ごと、f=どの面が下か）にした形
function turn(tri,r,f){const e=new T.Matrix4().makeRotationFromQuaternion(Made.quat(r,f)).elements,p=new Float32Array(tri.length),lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];
 for(let i=0;i<tri.length;i+=3){const x=tri[i]*.1,y=tri[i+1]*.1,z=tri[i+2]*.1;for(let k=0;k<3;k++){const v=e[k]*x+e[4+k]*y+e[8+k]*z;p[i+k]=v;if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}}return{p,lo,hi}}
// 高さyで切った断面の線
function slice(p,y){const o=[];for(let i=0;i<p.length;i+=9){const a=p[i+1]-y,b=p[i+4]-y,c=p[i+7]-y;if(a>=0&&b>=0&&c>=0||a<0&&b<0&&c<0)continue;const q=[];for(const[u,v,m,n]of[[0,3,a,b],[3,6,b,c],[6,0,c,a]])if(m>=0!==n>=0){const t=m/(m-n);q.push(p[i+u]+(p[i+v]-p[i+u])*t,p[i+u+2]+(p[i+v+2]-p[i+u+2])*t)}if(q.length===4)o.push(...q)}return new Float64Array(o)}
// 点から、いちばん近いかべまでの距離
function dist(s,x,z){let m=9e9;for(let i=0;i<s.length;i+=4){const ax=x-s[i],az=z-s[i+1],bx=s[i+2]-s[i],bz=s[i+3]-s[i+1],l=bx*bx+bz*bz;let t=l?(ax*bx+az*bz)/l:0;t=t<0?0:t>1?1:t;const u=ax-bx*t,v=az-bz*t,d=u*u+v*v;if(d<m)m=d}return Math.sqrt(m)}
const hit=(s,x,z,a)=>{const c=Math.cos(a),n=Math.sin(a);let k=0;for(let i=0;i<s.length;i+=4){const ax=s[i]-x,az=s[i+1]-z,bx=s[i+2]-x,bz=s[i+3]-z,p=az*c-ax*n,q=bz*c-bx*n;if(p>=0===q>=0)continue;const t=p/(p-q);if((ax+(bx-ax)*t)*c+(az+(bz-az)*t)*n>0)k++}return k};
// aの向きにある、いちばん近いかべまでの長さ
const ray=(s,x,z,a)=>{const c=Math.cos(a),n=Math.sin(a);let m=9e9;for(let i=0;i<s.length;i+=4){const ax=s[i]-x,az=s[i+1]-z,bx=s[i+2]-x,bz=s[i+3]-z,p=az*c-ax*n,q=bz*c-bx*n;if(p>=0===q>=0)continue;const t=p/(p-q),u=(ax+(bx-ax)*t)*c+(az+(bz-az)*t)*n;if(u>0&&u<m)m=u}return m};
const solid=(s,x,z)=>hit(s,x,z,.7391)%2===1;// 材料の中か
const walls=(s,x,z)=>{let n=0;for(let k=0;k<16;k++)if(hit(s,x,z,.013+k*Math.PI/8))n++;return n/16};// まわりが、かべで囲まれている割合
// 囲まれた空きを探す。score(半径,x,z)がいちばん大きい所へ、少しずつ寄せる
function pockets(s,P,min,score){const[x0,,z0]=P.lo,[x1,,z1]=P.hi,g=Math.max(.05,Math.max(x1-x0,z1-z0)/64),C=[],out=[];
 for(let x=x0+g/2;x<x1;x+=g)for(let z=z0+g/2;z<z1;z+=g){const r=dist(s,x,z);if(r<Math.min(min*.7,min-g*.4)||r<g*.45||solid(s,x,z)||walls(s,x,z)<.75)continue;C.push([score(r,x,z),x,z])}
 C.sort((a,b)=>b[0]-a[0]);for(let[v,x,z]of C.slice(0,40)){if(out.some(o=>Math.hypot(o.x-x,o.z-z)<Math.max(g*1.5,o.r*.5)))continue;for(let h=g/2;h>.0008;h/=2)for(let go=1,n=0;go&&n<60;n++){go=0;for(let k=0;k<8;k++){const X=x+h*Math.cos(k*Math.PI/4),Z=z+h*Math.sin(k*Math.PI/4),w=score(dist(s,X,Z),X,Z);if(w>v+1e-7){v=w;x=X;z=Z;go=1}}}const r=dist(s,x,z);if(r>=min&&!out.some(o=>Math.hypot(o.x-x,o.z-z)<.02))out.push({x,z,r,v});if(out.length>7)break}
 return out.sort((a,b)=>b.v-a.v)}
// (x,z)を中心にした半径rの円の上に、下から見て最初にぶつかる高さ
function ceil(p,x,z,r){const M=Made.map(x-r,z-r,x+r,z+r,Math.max(.02,r/24),9e9);Made.cells(M,p,ID,(i,y)=>{if(y<M.a[i])M.a[i]=y});let m=9e9;for(let i=0;i<M.a.length;i++){const X=M.x0+(i%M.w+.5)*M.s-x,Z=M.z0+((i/M.w|0)+.5)*M.s-z;if(X*X+Z*Z<=r*r&&M.a[i]<m)m=M.a[i]}return m}
const ID=new T.Matrix4();
// 体積と表面積から、かべの厚み（mm）を見つもる
function thick(tri){let v=0,a=0;for(let i=0;i<tri.length;i+=9){const[x,y,z,X,Y,Z,u,w,q]=tri.subarray?tri.subarray(i,i+9):tri.slice(i,i+9);v+=(x*(Y*q-Z*w)-y*(X*q-Z*u)+z*(X*w-Y*u))/6;const e=[X-x,Y-y,Z-z],f=[u-x,w-y,q-z];a+=Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0])/2}return a?2*Math.abs(v)/a:0}
const order=(r,f)=>[f,...[0,1,2,3,4,5].filter(k=>k!==f)];
// ---- LEDにかぶせる ----
// 下から入れて、上をふさぐ形か。hはLEDの先の高さ。結果：x,z＝LEDの場所（形の中心から）、in＝中の高さ、r＝LEDの高さでの、まわりの空き、cov＝光をおおう割合、few＝天井はあるが、かべが少ない
// 窓やすき間の多い形は、LEDの高さの断面だけでは囲まれて見えない。まん中に天井があるなら、天井のすぐ下でも探し、それでもなければ、まん中に置く
function led(tri,r=0,f=0,h=LED.top){let best=null;for(const k of order(r,f)){const P=turn(tri,r,k),H=P.hi[1]-P.lo[1],c=[(P.lo[0]+P.hi[0])/2,(P.lo[2]+P.hi[2])/2],cut=y=>slice(P.p,P.lo[1]+y+.0007),find=s=>s.length?pockets(s,P,LED.r+.03,(r,x,z)=>r-.02*Math.hypot(x-c[0],z-c[1]))[0]:null,s=cut(Math.min(h*.8,H*.55));let q=find(s);
  if(!q){const u=ceil(P.p,c[0],c[1],LED.r)-P.lo[1];if(!(u>=.4&&u<99))continue;for(const y of[u-.15,u*.7]){const t=cut(y);if(t.length&&!solid(t,c[0],c[1])&&(q=find(t)))break}
   if(!q&&!solid(s,c[0],c[1])){const r=s.length?dist(s,c[0],c[1]):9;if(r>=LED.r+.03)q={x:c[0],z:c[1],r}}if(!q)continue}
  const up=ceil(P.p,q.x,q.z,LED.r),inn=(up>9e8?H+9:up-P.lo[1]);if(inn<.4)continue;
  const lo=cut(Math.min(.9,H*.3)),cov=up<9e8?shade(P.p,[q.x,P.lo[1]+Math.min(h,inn)-.36,q.z]):0,o={f:k,r,x:q.x,z:q.z,rad:q.r,low:lo.length?dist(lo,q.x,q.z):9,in:up>9e8?H:inn,cov,few:up<9e8&&cov<.5,roof:cov>=.5,H,ok:cov>=.5&&inn>=h};if(!best||o.ok&&!best.ok||!best.ok&&!o.ok&&o.roof&&!best.roof)best=o;if(o.ok)break}
 return best}
// ---- 可変抵抗の軸に差す ----
function pot(tri,r=0,f=0){let best=null;const sc=o=>o?(o.rad<SH.r-.003?-2:o.rad>SH.r+.022?-1:0)+(o.dep<.5?-1:0)-Math.abs(o.rad-SH.r-.01):-99;for(const k of order(r,f)){const P=turn(tri,r,k),H=P.hi[1]-P.lo[1],s=slice(P.p,P.lo[1]+Math.min(.2,H*.3)+.0007);if(!s.length)continue;
  for(const q of pockets(s,P,.15,(r)=>r)){const up=ceil(P.p,q.x,q.z,Math.min(q.r,SH.r)*.82),o={f:k,r,x:q.x,z:q.z,rad:q.r,dep:up>9e8?H:up-P.lo[1],thru:up>9e8,H,w:Math.max(P.hi[0]-P.lo[0],P.hi[2]-P.lo[2])};if(o.dep<.08)continue;o.ok=o.rad>=SH.r-.003&&o.rad<=SH.r+.022&&o.dep>=.5;if(sc(o)>sc(best))best=o}if(best&&best.ok)break}
 return best}
// ---- サーボの羽根にのせる ----
// くぼみに、羽根の形（根もとが太く、先が細い）が入るか。a＝羽根の先の向き（x軸からz軸へ）
function horn(tri,r=0,f=0,mc=0){let best=null;for(const k of order(r,f)){/* mc＝根もとが、形のまん中に来るほうを選ぶ（車輪） */const P=turn(tri,r,k),H=P.hi[1]-P.lo[1],s=slice(P.p,P.lo[1]+Math.min(.1,H*.4)+.0007);if(!s.length)continue;const mid=[(P.lo[0]+P.hi[0])/2,(P.lo[2]+P.hi[2])/2],G=HORN;
  const room=(x,z,a)=>{const c=Math.cos(a),n=Math.sin(a);let m=9;for(let i=0;i<=7;i++){const t=i/7,X=x+c*G.L*t,Z=z+n*G.L*t,d=dist(s,X,Z)-(G.r0+(G.r1-G.r0)*t);if(d<m)m=d;if(m<-.12)return m}return m};
  const see=(x,z,a)=>{for(let i=0;i<=7;i++)if(solid(s,x+Math.cos(a)*G.L*i/7,z+Math.sin(a)*G.L*i/7))return false;return true};
  // 根もとが入る所は、細長いこともある。向きをふって、いちばんゆとりのある所を選ぶ
  // 両わきのかべが遠いと、羽根だけが回ってしまうので、せまい所だけを調べる
  let q=null;const g=.06,wide=(x,z,a,w)=>ray(s,x,z,a+Math.PI/2)+ray(s,x,z,a-Math.PI/2)>w;for(let x=P.lo[0]+g/2;x<P.hi[0];x+=g)for(let z=P.lo[2]+g/2;z<P.hi[2];z+=g){const e=dist(s,x,z);if(e<G.r0-.05||e>G.r0+.17||solid(s,x,z)||walls(s,x,z)<.75)continue;for(let i=0;i<36;i++){const a=i*Math.PI/18;if(wide(x,z,a,G.r0*2+.3)||ray(s,x,z,a)<G.L||wide(x+Math.cos(a)*G.L,z+Math.sin(a)*G.L,a,G.r1*2+.7))continue;const m=room(x,z,a);if(m<-.05)continue;const v=Math.min(m,.05)+(mc?-.01*Math.hypot(mid[0]-x,mid[1]-z):.004*((mid[0]-x)*Math.cos(a)+(mid[1]-z)*Math.sin(a)>0?1:0));if((!q||v>q.v+1e-9)&&see(x,z,a))q={x,z,a,v,m}}}
  if(!q)continue;const val=(x,z,a)=>Math.min(room(x,z,a),.05)-.002*Math.abs(dist(s,x,z)-G.r0);let v=val(q.x,q.z,q.a);for(let h=.04;h>.001;h/=2)for(let go=1,n=0;go&&n<40;n++){go=0;for(const[dx,dz,da]of[[h,0,0],[-h,0,0],[0,h,0],[0,-h,0],[0,0,h],[0,0,-h]]){const w=val(q.x+dx,q.z+dz,q.a+da);if(w>v+1e-7){v=w;q.x+=dx;q.z+=dz;q.a+=da;go=1}}}
  if(mc&&Math.hypot(mid[0]-q.x,mid[1]-q.z)<.05&&val(mid[0],mid[1],q.a)>=v-.004)[q.x,q.z]=mid;
  const m=room(q.x,q.z,q.a),d0=ceil(P.p,q.x,q.z,G.r0*.9)-P.lo[1],tip=dist(s,q.x+Math.cos(q.a)*G.L,q.z+Math.sin(q.a)*G.L)-G.r1,o={f:k,r,x:q.x,z:q.z,a:q.a,m,tip,dep:Math.min(d0,9),H,len:Math.max(P.hi[0]-P.lo[0],P.hi[2]-P.lo[2])};o.ok=m>=-.006&&o.dep>=G.top-.012&&tip<.36;if(!best||o.ok&&!best.ok||!o.ok&&!best.ok&&o.m>best.m)best=o;if(o.ok)break}
 return best}
// ---- ラジコンの車輪 ----
// 円い板か、羽根のくぼみがあるか。D＝直径、H＝厚み、bump＝ふちのでこぼこ（cm）、x,z＝軸が来る所（形の中心から）、off＝軸と、円のまん中のずれ、thru＝ねじの穴
function wheel(tri){const h=horn(tri,0,0,1),got=h&&h.m>=-.03&&h.tip<.36,rim=(s,x,z,a)=>{const c=Math.cos(a),n=Math.sin(a);let m=0;for(let i=0;i<s.length;i+=4){const ax=s[i]-x,az=s[i+1]-z,bx=s[i+2]-x,bz=s[i+3]-z,p=az*c-ax*n,q=bz*c-bx*n;if(p>=0===q>=0)continue;const t=p/(p-q),u=(ax+(bx-ax)*t)*c+(az+(bz-az)*t)*n;if(u>m)m=u}return m};let best=null;
 for(const k of got?[h.f]:[0,2,4]){const P=turn(tri,0,k),H=P.hi[1]-P.lo[1],cx=(P.lo[0]+P.hi[0])/2,cz=(P.lo[2]+P.hi[2])/2,S=[.12,.5,.88].map(u=>slice(P.p,P.lo[1]+H*u+.0007));let mn=9e9,mx=0;for(let i=0;i<90;i++){const a=i*Math.PI/45+.007,q=Math.max(...S.map(s=>rim(s,cx,cz,a)));if(q<mn)mn=q;if(q>mx)mx=q}
  const x=got?h.x:cx,z=got?h.z:cz,o={f:k,r:0,x,z,a:got?h.a:Math.PI/2,D:mx*2,H,bump:mx-mn,off:Math.hypot(x-cx,z-cz),horn:!!got&&h.m>=-.006,m:got?h.m:null,dep:got?h.dep:0,thru:ceil(P.p,x,z,.09)>9e8};o.round=o.bump<Math.max(.06,mx*.03);if(!best||o.bump/o.D<best.bump/best.D)best=o}
 return best}
// LEDから出た光のうち、かさに当たる割合（真横から上）。pは置いた形の三角形、cはLEDの場所
let dirs=null;function shade(p,c){dirs??=Array.from({length:72},(_,i)=>{const y=(i+.5)/72*1.02-.02,a=i*2.39996,k=Math.sqrt(Math.max(0,1-y*y));return[k*Math.cos(a),y,k*Math.sin(a)]});let n=0;for(const[dx,dy,dz]of dirs){for(let i=0;i<p.length;i+=9){const ax=p[i]-c[0],ay=p[i+1]-c[1],az=p[i+2]-c[2],e=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],g=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]],hx=dy*g[2]-dz*g[1],hy=dz*g[0]-dx*g[2],hz=dx*g[1]-dy*g[0],D=e[0]*hx+e[1]*hy+e[2]*hz;if(Math.abs(D)<1e-9)continue;const u=-(ax*hx+ay*hy+az*hz)/D;if(u<0||u>1)continue;const qx=-(ay*e[2]-az*e[1]),qy=-(az*e[0]-ax*e[2]),qz=-(ax*e[1]-ay*e[0]),v=(dx*qx+dy*qy+dz*qz)/D;if(v<0||u+v>1)continue;if((g[0]*qx+g[1]*qy+g[2]*qz)/D>1e-4){n++;break}}}return n/dirs.length}
// 線を通す切り欠き：下のはしから、かべが切れている所の幅と高さ（cm）。need＝ほしい高さ
function gap(tri,f,need=1.5){const P=turn(tri,f.r,f.f),y0=P.lo[1],N=180,S=[];for(let i=1;i<=22;i++)S.push(slice(P.p,y0+i*.1-.0493));const A=i=>i*Math.PI*2/N,up=Array.from({length:N},(_,i)=>{let h=0;while(h<S.length&&ray(S[h],f.x,f.z,A(i)+.003)>8e9)h++;return h*.1});
 const arc=h=>{const o=up.map(v=>v>=h-1e-9);if(o.every(v=>v))return 9;let best=0;for(let i=0;i<N;i++){if(!o[i]||o[(i+N-1)%N])continue;let n=0;while(o[(i+n)%N])n++;const s=S[Math.max(0,Math.round(h*5)-1)],edge=(a,b)=>{for(let k=0;k<12;k++){const m=(a+b)/2;ray(s,f.x,f.z,m)>8e9?a=m:b=m}const r=ray(s,f.x,f.z,b);return[Math.cos(b)*r,Math.sin(b)*r]},p=edge(A(i)+.003,A(i-1)+.003),q=edge(A(i+n-1)+.003,A(i+n)+.003),w=n>=N/2?9:Math.hypot(p[0]-q[0],p[1]-q[1]);if(w>best)best=w}return best};
 const w=arc(need);if(w>=.05)return{w,h:Math.max(...up.map((v,i)=>v)),ok:true};let h=Math.max(...up);return{w:h>0?arc(h):0,h,ok:false}}
// 光の通りやすさ（0〜1）：色が明るいほど、かべがうすいほど、よく通る。割合は見た目の目安
const thru=(hex,t)=>{const c=new T.Color(hex).convertSRGBToLinear();return Math.min(1,Math.max(c.r,c.g,c.b)*1.15)*Math.exp(-Math.max(0,t-.8)/2.4)};
return{SH,LED,HORN,turn,slice,dist,ray,solid,pockets,ceil,thick,led,pot,horn,wheel,gap,shade,thru}})();
