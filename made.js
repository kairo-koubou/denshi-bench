// 印刷した部品：形をブラウザに残し、作業机に実寸で置く（1=1cm。もとの形はmm、Zが上）
window.Made=(()=>{
const KEY='bench-made',MAX=2.4e6,T=THREE;
const read=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const write=L=>{const s=JSON.stringify(L);if(s.length>MAX)return false;try{localStorage.setItem(KEY,s);return true}catch(e){return false}};
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const un=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new Uint16Array(u.buffer)};
// 頂点をまとめて小さくする。細かすぎる形は、目を少しずつ粗くする
function pack(tri){const a=[9e9,9e9,9e9],b=[-9e9,-9e9,-9e9];for(let i=0;i<tri.length;i++){const k=i%3;if(tri[i]<a[k])a[k]=tri[i];if(tri[i]>b[k])b[k]=tri[i]}
 for(const g of[.01,.05,.2,.5,1,2]){const id=new Map(),v=[],ix=[];let bad=Math.max(b[0]-a[0],b[1]-a[1],b[2]-a[2])/g>65000;
  for(let i=0;i<tri.length&&!bad;i+=9){const q=[0,3,6].map(j=>{const p=[0,1,2].map(k=>Math.round((tri[i+j+k]-a[k])/g)),k=p.join();let n=id.get(k);if(n===undefined){n=v.length/3;id.set(k,n);v.push(...p)}return n});if(q[0]!==q[1]&&q[1]!==q[2]&&q[0]!==q[2])ix.push(...q);if(v.length>9e4)bad=true}
  if(!bad&&ix.length)return{g,s:b.map((x,i)=>x-a[i]),v:b64(new Uint16Array(v)),i:b64(new Uint16Array(ix))}}
 return null}
// 三角形（mm、中心が原点）
function tris(m){const v=un(m.v),x=un(m.i),o=new Float32Array(x.length*3);for(let i=0;i<x.length;i++)for(let k=0;k<3;k++)o[i*3+k]=v[x[i]*3+k]*m.g-m.s[k]/2;return o}
// 角はくっきり、曲面はなめらかに見える向きをつける
function geo(m){const p=tris(m),x=un(m.i),n=x.length,F=new Float32Array(n),N=new Float32Array(n*3),at=new Map();
 for(let f=0;f<n/3;f++){const i=f*9,ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2],c=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];F.set(c,f*3);for(let j=0;j<3;j++){const k=x[f*3+j];(at.get(k)||at.set(k,[]).get(k)).push(f)}}
 const L=f=>Math.hypot(F[f*3],F[f*3+1],F[f*3+2])||1e-9;
 for(let c=0;c<n;c++){const f=c/3|0,l=L(f);let X=0,Y=0,Z=0;for(const g of at.get(x[c])){const d=(F[f*3]*F[g*3]+F[f*3+1]*F[g*3+1]+F[f*3+2]*F[g*3+2])/l/L(g);if(d>.8){X+=F[g*3];Y+=F[g*3+1];Z+=F[g*3+2]}}const q=Math.hypot(X,Y,Z)||1;N.set([X/q,Y/q,Z/q],c*3)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));G.setAttribute('normal',new T.BufferAttribute(N,3));return G}
// 樹脂の質感。近づくと、積んだ層のすじが見える
function mat(m){const M=new T.MeshStandardMaterial({color:new T.Color(m.c).convertSRGBToLinear(),roughness:.45});
 M.onBeforeCompile=s=>{s.uniforms.uL={value:m.h||.2};s.vertexShader='varying vec3 vP;varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vO=normal;');
  s.fragmentShader='varying vec3 vP;varying vec3 vO;uniform float uL;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat fl=smoothstep(.8,.97,abs(vO.z));float a1=vP.z/uL,a2=(vP.x+vP.y)*1.571;float k1=(1.-smoothstep(.25,.7,fwidth(a1)))*(1.-fl),k2=(1.-smoothstep(.25,.7,fwidth(a2)))*fl;diffuseColor.rgb*=1.-.2*k1*(.5+.5*cos(6.2832*a1))-.13*k2*(.5+.5*cos(6.2832*a2));')};return M}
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
 add(tri,o){const g=pack(tri);if(!g)return null;const L=read(),same=L.find(m=>!m.o&&m.c===o.c&&m.n===o.n&&m.v===g.v&&m.i===g.i);if(same)return same.id;const id=Math.max(0,...L.map(m=>m.id))+1;L.push({id,...o,...g,o:null});return write(L)?id:null},
 set(id,o){const L=read(),m=L.find(m=>m.id===id);if(!m)return false;m.o=o;return write(L)},
 del(id){write(read().filter(m=>m.id!==id))},
 size:m=>m.s.map(v=>Math.round(v*10)/10).join('×')+' mm',tris,geo,mat,quat,map,raise,rest,fit,hole,holeF,holeB}})();
