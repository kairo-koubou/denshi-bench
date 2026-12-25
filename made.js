// 作った部品（3Dプリンタで印刷した物・レーザーで切った板）：形をブラウザに残し、作業机に実寸で置く（1=1cm。もとの形はmm、Zが上）
window.Made=(()=>{
const KEY='bench-made',MAX=2.4e6,T=THREE;
const read=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const write=L=>{const s=JSON.stringify(L);if(s.length>MAX)return false;try{localStorage.setItem(KEY,s);return true}catch(e){return false}};
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const un=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new Uint16Array(u.buffer)};
// 頂点をまとめて小さくする。細かすぎる形は、目を少しずつ粗くする
function pack(tri,all){const a=[9e9,9e9,9e9],b=[-9e9,-9e9,-9e9];for(let i=0;i<tri.length;i++){const k=i%3;if(tri[i]<a[k])a[k]=tri[i];if(tri[i]>b[k])b[k]=tri[i]}
 for(const g of[.01,.05,.2,.5,1,2]){const id=new Map(),v=[],ix=[];let bad=Math.max(b[0]-a[0],b[1]-a[1],b[2]-a[2])/g>65000;
  for(let i=0;i<tri.length&&!bad;i+=9){const q=[0,3,6].map(j=>{const p=[0,1,2].map(k=>Math.round((tri[i+j+k]-a[k])/g)),k=p.join();let n=id.get(k);if(n===undefined){n=v.length/3;id.set(k,n);v.push(...p)}return n});if(all||q[0]!==q[1]&&q[1]!==q[2]&&q[0]!==q[2])ix.push(...q);if(v.length>9e4)bad=true}
  if(!bad&&ix.length)return{g,s:b.map((x,i)=>x-a[i]),v:b64(new Uint16Array(v)),i:b64(new Uint16Array(ix))}}
 return null}
// 三角形（mm、中心が原点）
function tris(m){const v=un(m.v),x=un(m.i),o=new Float32Array(x.length*3);for(let i=0;i<x.length;i++)for(let k=0;k<3;k++)o[i*3+k]=v[x[i]*3+k]*m.g-m.s[k]/2;return o}
// 角はくっきり、曲面はなめらかに見える向きをつける
function geo(m){const p=tris(m),x=un(m.i),n=x.length,F=new Float32Array(n),N=new Float32Array(n*3),at=new Map();
 for(let f=0;f<n/3;f++){const i=f*9,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],c=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];F.set(c,f*3);for(let j=0;j<3;j++){const k=x[f*3+j];(at.get(k)||at.set(k,[]).get(k)).push(f)}}
 const L=f=>Math.hypot(F[f*3],F[f*3+1],F[f*3+2])||1e-9;
 for(let c=0;c<n;c++){const f=c/3|0,l=L(f);let X=0,Y=0,Z=0;for(const g of at.get(x[c])){const d=(F[f*3]*F[g*3]+F[f*3+1]*F[g*3+1]+F[f*3+2]*F[g*3+2])/l/L(g);if(d>.8){X+=F[g*3];Y+=F[g*3+1];Z+=F[g*3+2]}}const q=Math.hypot(X,Y,Z)||1;N.set([X/q,Y/q,Z/q],c*3)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',new T.BufferAttribute(N,3));if(m.lz)G.setAttribute('aB',new T.BufferAttribute(where(m,p),3));return G}
// ---- レーザーで切った板。板の模様と、彫りの絵を、もとの板の上の場所（mm）で重ねて見せる ----
// m.lz={m:板の種類,t:厚み,bw,bh:もとの板,r:[x,y,w,h]＝使った範囲,pn:[[上の面の数,側面の数,板の上のx,yを求める式8個]],ol:[切った線],ink:[彫る物],d:{fill,line}＝濃さ,b:こげ}
// 板を何枚か組んだ形を作る。L=[{p:輪郭,hs:穴（板の上のmm）,c:まん中,a:回転,w,h,t,m:[左下,横の向き,上の向き]}]。mの面が表で、裏へ厚みをつける
function sheet(L){const tri=[],pn=[],lo=[9e9,9e9,9e9];
 for(const q of L){const A=(q.a||0)*Math.PI/180,c=Math.cos(A),s=Math.sin(A),[o,u,v]=q.m,n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],at=(l,z)=>[0,1,2].map(i=>o[i]+u[i]*l[0]+v[i]*l[1]+n[i]*z);
  const R=[q.p,...q.hs].map((r,i)=>{const a=r.map(([x,y])=>{const X=x-q.c[0],Y=y-q.c[1];return[X*c+Y*s+q.w/2,-X*s+Y*c+q.h/2]});let S=0;for(let k=0,j=a.length-1;k<a.length;j=k++)S+=a[j][0]*a[k][1]-a[k][0]*a[j][1];if(S>0===!!i)a.reverse();return a});
  const F=T.ShapeUtils.triangulateShape(R[0].map(p=>new T.Vector2(...p)),R.slice(1).map(r=>r.map(p=>new T.Vector2(...p)))),P=R.flat(),up=[],dn=[],sd=[];
  for(const f of F){let[a,b,d]=f.map(i=>P[i]);if((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])<0)[b,d]=[d,b];up.push(...at(a,0),...at(b,0),...at(d,0));dn.push(...at(a,-q.t),...at(d,-q.t),...at(b,-q.t))}
  for(const r of R)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];sd.push(...at(a,-q.t),...at(b,-q.t),...at(b,0),...at(a,-q.t),...at(b,0),...at(a,0))}
  for(const B of[up,dn,sd])for(let i=0;i<B.length;i++){tri.push(B[i]);if(B[i]<lo[i%3])lo[i%3]=B[i]}
  const X=[0,1,2].map(i=>c*u[i]-s*v[i]),Y=[0,1,2].map(i=>s*u[i]+c*v[i]),d=k=>k[0]*o[0]+k[1]*o[1]+k[2]*o[2];pn.push([up.length/9,sd.length/9,q.c[0]-c*q.w/2+s*q.h/2-d(X),...X,q.c[1]-s*q.w/2-c*q.h/2-d(Y),...Y])}
 for(const p of pn){p[2]+=p[3]*lo[0]+p[4]*lo[1]+p[5]*lo[2];p[6]+=p[7]*lo[0]+p[8]*lo[1]+p[9]*lo[2]}
 return{tri:new Float32Array(tri),pn:pn.map(p=>p.map(v=>Math.round(v*1e4)/1e4))}}
// 頂点ごとの、板の上の場所と、面の種類（0＝表、1＝裏、2＝切り口）
function where(m,p){const B=new Float32Array(p.length),h=m.s;let t=0;for(const q of m.lz.pn){let l=0;for(let f=0;f<q[0]*2+q[1];f++,t++){const i=t*9;if(f>=q[0]*2){const k=(f-q[0]*2)%2,w=k?0:Math.hypot(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]);if(!k){B.set([l,1,2,l+w,1,2,l+w,0,2],i);l+=w}else{const w=B[i-6]-B[i-9];B.set([l-w,1,2,l,0,2,l-w,0,2],i)}continue}
  for(let j=0;j<9;j+=3){const x=p[i+j]+h[0]/2,y=p[i+j+1]+h[1]/2,z=p[i+j+2]+h[2]/2;B[i+j]=q[2]+q[3]*x+q[4]*y+q[5]*z;B[i+j+1]=q[6]+q[7]*x+q[8]*y+q[9]*z;B[i+j+2]=f<q[0]?0:1}}}return B}
// 板の絵をかくプログラムは、レーザーの部品があるときだけ読みこむ
let ld=null;const need=f=>{if(window.Lz)return f();if(!ld)ld=new Promise(ok=>{const s=document.createElement('script');s.src='laser-core.js';s.onload=ok;document.head.append(s)});ld.then(f)};
const BD=new Map();
// 板の模様と彫りの絵。できあがるまでは、板の色だけで見せる
function look(z,K=1536){const o={W:{value:null},I:{value:null},on:{value:0},r:z.r};need(()=>{const key=[z.m,z.bw,z.bh].join(),tx=c=>{const t=new T.CanvasTexture(c);t.anisotropy=8;return t};if(!BD.has(key))BD.set(key,tx(Lz.board(z.m,z.bw,z.bh,Math.min(4,1500/Math.max(z.bw,z.bh)))));o.W.value=BD.get(key);
 const[x,y,w,h]=z.r,k=Math.min(10,K/Math.max(w,h)),c=Lz.cvs(w*k,h*k),g=c.getContext('2d'),t=o.I.value=tx(c),line=(P,cl)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(cl)g.closePath();g.stroke()};
 const draw=()=>{g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.setTransform(k,0,0,-k,-x*k,(y+h)*k);g.lineJoin=g.lineCap='round';g.strokeStyle='#fff';if(z.m!=='acr')for(const[wd,a]of[[2+z.b*3,.1+z.b*.12],[1+z.b,.25+z.b*.1],[.45,.6]]){g.lineWidth=wd;g.globalAlpha=a;for(const p of z.ol)line(p,1)}
  for(const q of z.ink){if(q.op==='fill'){g.globalAlpha=1;Lz.paint(g,{q,ps:q.k==='img'?[]:Lz.shape(q).filter(l=>l.c).map(l=>l.p)},'mask',z.d.fill)}else{g.globalAlpha=z.d.line;g.lineWidth=Math.max(.32,1/k);for(const l of Lz.shape(q))line(l.p,l.c)}}t.needsUpdate=true};draw();o.on.value=1;
 if(z.ink.some(q=>q.k==='img'))Lz.images({items:z.ink,mat:'mask'},z.d.fill).then(draw)});return o}
function sheetMat(m,lk){const z=m.lz,ac=z.m==='acr',L=lk||look(z),M=new T.MeshStandardMaterial({color:0xffffff,roughness:ac?.08:.8,transparent:ac,depthWrite:!ac});M.userData={G:{value:new T.Vector3()},tr:ac};const k=['ply','mdf','card','acr'].indexOf(z.m);M.defines={...M.defines,SHEET:k};
 M.onBeforeCompile=s=>{Object.assign(s.uniforms,{uW:L.W,uI:L.I,uOn:L.on,uR:{value:new T.Vector4(...L.r)},uZ:{value:new T.Vector2(z.bw,z.bh)},uC:{value:new T.Color(m.c)}});s.vertexShader='attribute vec3 aB;varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aB;');
  s.fragmentShader='varying vec3 vB;uniform sampler2D uW,uI;uniform vec4 uR;uniform vec2 uZ;uniform vec3 uC;uniform float uOn;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{float sd=step(1.5,vB.z),bk=step(.5,vB.z)*(1.-sd),ik=texture2D(uI,(vB.xy-uR.xy)/uR.zw).r*uOn*(1.-sd-bk);vec3 w=mix(uC,texture2D(uW,vB.xy/uZ).rgb,uOn),e;
#if SHEET==0
e=mix(vec3(.36,.21,.11),vec3(.22,.115,.055),smoothstep(.30,.35,vB.y)*(1.-smoothstep(.65,.70,vB.y)))*(.88+.12*sin(vB.x*1.7+sin(vB.x*.6)*2.));
#elif SHEET==1
e=vec3(.27,.155,.08)*(1.-.2*vB.y);
#elif SHEET==2
{float c=abs(vB.y-.5-.36*cos(vB.x*.9));e=mix(vec3(.18,.1,.05),vec3(.6,.42,.25),max(1.-smoothstep(.07,.13,c),step(.42,abs(vB.y-.5))));}
#else
e=vec3(.52,.8,.84);
#endif
#if SHEET==3
w=mix(vec3(.72,.88,.91),vec3(1.),ik);diffuseColor.a*=mix(mix(.4,.98,ik),mix(.14,.88,sd),step(.5,vB.z));
#else
w=mix(w,vec3(.17,.085,.03),1.-pow(1.-ik,1.8))*.88;
#endif
diffuseColor.rgb*=pow(mix(w,e,sd),vec3(2.2));}`)};return M}
// 樹脂の質感。近づくと、積んだ層のすじが見える
function mat(m,lk){if(m.lz)return sheetMat(m,lk);const M=new T.MeshStandardMaterial({color:new T.Color(m.c).convertSRGBToLinear(),roughness:.45});
 const G=M.userData.G={value:new T.Vector3()};// 中にあるLEDの場所。近いほど明るく光って見える
 M.onBeforeCompile=s=>{s.uniforms.uL={value:m.h||.2};s.uniforms.uG=G;s.vertexShader='varying vec3 vP;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vO=normal;');
  s.fragmentShader='varying vec3 vP;varying vec3 vO;uniform float uL;uniform vec3 uG;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat gd=distance(vP,uG);totalEmissiveRadiance*=(.12+2.2/(1.+gd*gd/150.))*(1.-.2*k1*(.5+.5*cos(6.2832*a1)));').replace('#include <color_fragment>','#include <color_fragment>\nfloat fl=smoothstep(.8,.97,abs(vO.z));float a1=vP.z/uL,a2=(vP.x+vP.y)*1.571;float k1=(1.-smoothstep(.25,.7,fwidth(a1)))*(1.-fl),k2=(1.-smoothstep(.25,.7,fwidth(a2)))*fl;diffuseColor.rgb*=1.-.2*k1*(.5+.5*cos(6.2832*a1))-.13*k2*(.5+.5*cos(6.2832*a2));')};return M}
// 向き：印刷したまま → 裏返し → 横向き4つ
const UP=[[0,0],[2,0],[1,0],[-1,0],[0,1],[0,-1]];
const quat=(r,f)=>{const[a,b]=UP[f%6],e=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));return e(0,r*Math.PI/4,0).multiply(e(a*Math.PI/2,0,b*Math.PI/2)).multiply(e(-Math.PI/2,0,0))};
// ---- 高さの地図：置いたときに、どこで止まるかを求める ----
const map=(x0,z0,x1,z1,s,y)=>{const w=Math.ceil((x1-x0)/s),h=Math.ceil((z1-z0)/s);return{x0,z0,s,w,h,a:new Float32Array(w*h).fill(y)}};
// 三角形pをmxで世界に置き、真上から見たマスごとの高さを知らせる
function cells(M,p,mx,cb){const e=mx.elements,q=new Float64Array(9),{x0,z0,s,w,h}=M;for(let i=0;i<p.length;i+=9){for(let j=0;j<9;j+=3){const x=p[i+j],y=p[i+j+1],z=p[i+j+2];q[j]=e[0]*x+e[4]*y+e[8]*z+e[12];q[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];q[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
  const D=(q[5]-q[2])*(q[6]-q[0])-(q[3]-q[0])*(q[8]-q[2]);if(Math.abs(D)<1e-9)continue;
  const a=Math.max(0,Math.ceil((Math.min(q[0],q[3],q[6])-x0)/s-.5)),b=Math.min(w-1,Math.floor((Math.max(q[0],q[3],q[6])-x0)/s-.5)),c=Math.max(0,Math.ceil((Math.min(q[2],q[5],q[8])-z0)/s-.5)),d=Math.min(h-1,Math.floor((Math.max(q[2],q[5],q[8])-z0)/s-.5));
  for(let r=c;r<=d;r++)for(let k=a;k<=b;k++){const X=x0+(k+.5)*s-q[0],Z=z0+(r+.5)*s-q[2],u=(Z*(q[6]-q[0])-X*(q[8]-q[2]))/D,v=((q[3]-q[0])*-Z+X*(q[5]-q[2]))/D;if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;cb(r*w+k,q[1]+u*(q[4]-q[1])+v*(q[7]-q[1]))}}}
const raise=(M,p,mx)=>cells(M,p,mx,(i,y)=>{if(y>M.a[i])M.a[i]=y});
const rest=(M,p,mx)=>{let y=-9e9;cells(M,p,mx,(i,v)=>{const d=M.a[i]-v;if(d>y)y=d});return y};// mxは高さ0に置いた形
// ケースの中に基板（w×d、1=1cm）が入るか。triはmmの三角形、mxは底が高さ0・中心が原点の置き方
function fit(tri,mx,half,w,d){const s=.025,hx=half[0],hz=half[2],top=half[1]*2,M=map(-hx-s,-hz-s,hx+s,hz+s,s,-1);raise(M,tri,mx);const{w:nx,h:nz,a}=M,cw=Math.round(w/s-1e-6),cd=Math.round(d/s-1e-6),mid=(nz>>1)*nx+(nx>>1),lim=top-.3;
 for(let i=0;i<a.length;i++)if(a[i]<0)a[i]=99;const out={ok:false,top,cup:a[mid]<lim};if(!out.cup)return out;
 // 中の広さ：真ん中あたりの線で、かべにぶつかるまでの長さ
 const run=lv=>{const cx=nx>>1,cz=nz>>1,R=Math.round(1.2/s);let W=9e9,D=9e9;for(let q=-R;q<=R;q+=4){const z=cz+q,x=cx+q;if(z>=0&&z<nz&&a[z*nx+cx]<=lv){let l=cx,r=cx;while(l>0&&a[z*nx+l-1]<=lv)l--;while(r<nx-1&&a[z*nx+r+1]<=lv)r++;W=Math.min(W,(r-l+1)*s)}if(x>=0&&x<nx&&a[cz*nx+x]<=lv){let l=cz,r=cz;while(l>0&&a[(l-1)*nx+x]<=lv)l--;while(r<nz-1&&a[(r+1)*nx+x]<=lv)r++;D=Math.min(D,(r-l+1)*s)}}return[W>1e9?0:W,D>1e9?0:D]};
 const P=new Int32Array((nx+1)*(nz+1)),seen=new Set();let lo=99;for(const v of a)if(v<lo)lo=v;
 if(nx>=cw&&nz>=cd)for(let lv=lo+.012;lv<=lim;lv+=.05){let any=false;for(let r=0;r<nz;r++){let q=0;for(let c=0;c<nx;c++){q+=a[r*nx+c]>lv?1:0;P[(r+1)*(nx+1)+c+1]=P[r*(nx+1)+c+1]+q}}
  let best=null,bd=9e9;for(let r=0;r+cd<=nz;r++)for(let c=0;c+cw<=nx;c++){if(P[(r+cd)*(nx+1)+c+cw]-P[r*(nx+1)+c+cw]-P[(r+cd)*(nx+1)+c]+P[r*(nx+1)+c])continue;const x=M.x0+(c+cw/2)*s,z=M.z0+(r+cd/2)*s,k=x*x+z*z;if(k<bd-1e-9){bd=k;best=[x,z]}}
  if(best){// すきまの真ん中へ寄せる
   const free=(x,z)=>{const c=Math.round((x-M.x0)/s-cw/2),r=Math.round((z-M.z0)/s-cd/2);return c>=0&&r>=0&&c+cw<=nx&&r+cd<=nz&&!(P[(r+cd)*(nx+1)+c+cw]-P[r*(nx+1)+c+cw]-P[(r+cd)*(nx+1)+c]+P[r*(nx+1)+c])};
   const span=(f)=>{let m=0,p=0;while(m<400&&f(-(m+1)*s))m++;while(p<400&&f((p+1)*s))p++;return[(p-m)*s/2,(p+m)*s]};const[ax,gx]=span(k=>free(best[0]+k,best[1])),x=best[0]+ax,[az,gz]=span(k=>free(x,best[1]+k)),z=best[1]+az;
   let y=0;const c0=Math.max(0,Math.round((x-M.x0)/s-cw/2)),r0=Math.max(0,Math.round((z-M.z0)/s-cd/2));for(let r=r0;r<Math.min(nz,r0+cd);r++)for(let c=c0;c<Math.min(nx,c0+cw);c++){const v=a[r*nx+c];if(v<=lv+.001&&v>y)y=v}
   return Object.assign(out,{ok:true,x,z,lift:y,gap:[gx,gz],in:run(lv)})}}
 out.in=run(Math.min(lim,Math.max(lo+.1,(lo+top)/2)));return out}
// 左のかべに、線（半径r）を通せる穴があるか。(z,y)に近い所を返す
function hole(tri,mx,xr,top,z,y,r){const s=.05,A=map(-9,0,9,top,s,0),R=new T.Matrix4().set(0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1).multiply(mx);cells(A,tri,R,(i,x)=>{if(x<xr)A.a[i]=1});let best=null,bd=9e9;const n=Math.ceil(r/s);
 for(let q=n;q<A.h-n;q+=1)for(let c=n;c<A.w-n;c+=1){const Z=A.x0+(c+.5)*s,Y=(q+.5)*s,k=Math.hypot(Z-z,Y-y);if(k>=bd)continue;let ok=1;for(let e=-n;e<=n&&ok;e++)for(let f=-n;f<=n;f++)if(e*e+f*f<=n*n&&A.a[(q+e)*A.w+c+f]){ok=0;break}if(!ok)continue;
  // まわりがかべで囲まれているか（ケースの外側ではないか）
  let u=0,l=0,g=0;for(let e=q;e<A.h;e++)if(A.a[e*A.w+c]){u=1;break}for(let e=c;e>=0;e--)if(A.a[q*A.w+e]){l=1;break}for(let e=c;e<A.w;e++)if(A.a[q*A.w+e]){g=1;break}if((l&&g)){bd=k;best={z:Z,y:Y,u}}}return best}
// 手前のかべの穴。左回りに90度まわして、左のかべと同じ方法で調べる。zにはx方向の位置が入る
const holeB=(tri,mx,zr,top,x,y,r)=>hole(tri,new T.Matrix4().set(0,0,1,0, 0,1,0,0, -1,0,0,0, 0,0,0,1).multiply(mx),zr,top,-x,y,r);
const holeF=(tri,mx,zr,top,x,y,r)=>hole(tri,new T.Matrix4().set(0,0,-1,0, 0,1,0,0, 1,0,0,0, 0,0,0,1).multiply(mx),-zr,top,x,y,r);
return{list:read,
 // 印刷した物を箱に入れる。同じ物がもう箱にあれば、それを使う
 add(tri,o){const g=pack(tri,!!o.lz);if(!g)return null;const L=read(),same=L.find(m=>!m.o&&m.c===o.c&&m.n===o.n&&m.v===g.v&&m.i===g.i&&JSON.stringify(m.lz)===JSON.stringify(o.lz));if(same)return same.id;const id=Math.max(0,...L.map(m=>m.id))+1;L.push({id,...o,...g,o:null});return write(L)?id:null},
 set(id,o){const L=read(),m=L.find(m=>m.id===id);if(!m)return false;m.o=o;return write(L)},
 del(id){write(read().filter(m=>m.id!==id))},
 // ラジコンの部品に使える物なら、ch（土台）か wh（車輪）。ラジコンの画面から作りに来たときだけ
 forCar(id,quiz){let g='';try{g=sessionStorage.carGo||''}catch(e){}const m=id&&(quiz||g)&&read().find(m=>m.id===id);if(!m)return'';const s=[...m.s].sort((a,b)=>b-a),k=m.lz?m.lz.pn.length===1&&s[0]>=140&&s[0]<=240&&s[1]>=80&&s[1]<=140?'ch':'':s[0]>=30&&s[0]<=120&&s[0]-s[1]<s[0]*.06&&s[2]<s[0]*.6?'wh':'';if(!k||!quiz&&k!==g)return'';try{sessionStorage.carNew=k+':'+id}catch(e){}return k},
 cells,pack,sheet,look,size:m=>m.s.map(v=>Math.round(v*10)/10).join('×')+' mm',tris,geo,mat,quat,map,raise,rest,fit,hole,holeF,holeB}})();
