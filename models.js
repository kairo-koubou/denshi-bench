// 3Dモデル。単位は1=1cm、机の天板がy=0、手前が+z。
const Models=(()=>{
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
const C=h=>new T.Color(h).convertSRGBToLinear();
const cache={};
const M=(h,r=.55,m=0,o={})=>{const k=h+r+m+JSON.stringify(o);return cache[k]??(cache[k]=new T.MeshStandardMaterial({color:C(h),roughness:r,metalness:m,...o}))};
const STEEL=()=>M('#c9cdd0',.28,.9),BLACK=()=>M('#17181a',.5,.1),TIN=()=>M('#d6d8da',.3,.95);
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
const box=(p,w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
const cyl=(p,r,h,m,x,y,z,r2=r,s=28)=>mesh(new T.CylinderGeometry(r2,r,h,s),m,x,y,z,p);
const lathe=(p,pts,m,x=0,y=0,z=0,s=36)=>mesh(new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),s),m,x,y,z,p);
const tube=(p,pts,r,m,n=pts.length*8,s=10)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>a.isVector3?a:V(...a)),false,'centripetal'),n,r,s),m,0,0,0,p);
// 角の丸い箱（中心が原点）
function rbox(p,w,h,d,r,m,x=0,y=0,z=0){const s=new T.Shape(),a=w/2-r,b=d/2-r,e=Math.min(r*.5,h*.25,.25);
 s.absarc(a-e*0,b,r-e,0,Math.PI/2);s.absarc(-a,b,r-e,Math.PI/2,Math.PI);s.absarc(-a,-b,r-e,Math.PI,Math.PI*1.5);s.absarc(a,-b,r-e,Math.PI*1.5,Math.PI*2);
 const g=new T.ExtrudeGeometry(s,{depth:h-2*e,bevelEnabled:true,bevelSize:e,bevelThickness:e,bevelSegments:3,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,-h/2+e,0);return mesh(g,m,x,y,z,p)}
function tex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
const tm=(t,r=.7,o={})=>new T.MeshStandardMaterial({map:t,roughness:r,...o});
const plane=(p,w,d,m,x,y,z)=>{const o=mesh(new T.PlaneGeometry(w,d),m,x,y,z,p);o.rotation.x=-Math.PI/2;o.castShadow=false;return o};

// ---------- 手：なめらかな形を計算で作る ----------
const PALM=[[-1.4,0,0,-2.6,.5,-8.6,1.45,1.05],[-.5,.1,0,-.6,.75,-9,1.55,1.08],[.5,.1,0,1.3,.6,-8.6,1.55,1.05],[1.3,0,0,2.9,.1,-7.8,1.45,.98],[-.9,-.2,-1,-3.6,-1.2,-4.8,1.5,1.35],[-.9,0,0,-1.1,0,15,1.75,2.5],[.9,0,0,1.1,0,15,1.75,2.5]];
const MCP=[[-2.6,.6,-8.8],[-.6,.9,-9.2],[1.3,.7,-8.8],[3,.2,-8]],CMC=[-2.4,-.8,-2.4];
const POSES={
 pinch:{pivot:[-3.95,-4.7,-13.8],f:[[[-3.1,.7,-13.1],[-3.6,-1.5,-14.7],[-3.8,-3.8,-14.6]],[[-.9,.6,-13.5],[-1.1,-2,-14.6],[-1.3,-3.9,-13.4]],[[1.3,.1,-12.9],[1.1,-2.6,-13.3],[.9,-4,-11.7]],[[3,-.6,-11.2],[2.7,-2.7,-11.3],[2.4,-3.7,-9.9]]],th:[[-5,-1.9,-6],[-5.5,-2.7,-9.6],[-4.25,-3.9,-12.9]]},
 grab:{pivot:[0,-2.3,-9.8],f:[[[-2.8,-.7,-12.6],[-2.8,-3.3,-12.4],[-2.7,-4.5,-10.4]],[[-.7,-.5,-13],[-.7,-3.2,-12.7],[-.7,-4.5,-10.6]],[[1.3,-.7,-12.6],[1.3,-3.3,-12.3],[1.2,-4.5,-10.3]],[[3.1,-1,-11.3],[3.1,-3.1,-11.2],[2.9,-4.1,-9.6]]],th:[[-4.5,-2,-5.4],[-4.7,-3.7,-7.9],[-3.7,-4.7,-9.9]]},
 rest:{pivot:[-1,-1.6,-9],f:[[[-3.1,.5,-13.2],[-3.4,-.5,-15.6],[-3.5,-1.5,-17.4]],[[-.7,.8,-14],[-.7,-.3,-16.7],[-.7,-1.4,-18.5]],[[1.8,.5,-13.3],[2,-.5,-15.7],[2.1,-1.5,-17.5]],[[4,0,-11.6],[4.5,-.8,-13.5],[4.7,-1.5,-15]]],th:[[-5,-1.1,-5.7],[-6.5,-1.3,-8.7],[-7.1,-1.5,-11.1]]}};
const seg=(x,y,z,s)=>{const ax=s[0],ay=s[1],az=s[2],bx=s[3]-ax,by=s[4]-ay,bz=s[5]-az,px=x-ax,py=y-ay,pz=z-az;let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;const dx=px-bx*t,dy=py-by*t,dz=pz-bz*t;return Math.sqrt(dx*dx+dy*dy+dz*dz)-s[6]-(s[7]-s[6])*t};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function handGeo(pose){const P=POSES[pose];
 const chain=(p,r)=>p.slice(1).map((q,i)=>[...p[i],...q,r[i],r[i+1]]);
 const F=P.f.map((f,i)=>chain([MCP[i],...f],[[.98,.86,.76,.64],[1,.88,.78,.66],[.96,.84,.74,.63],[.86,.74,.65,.55]][i]));F.push(chain([CMC,...P.th],[1.5,1.15,.98,.74]));
 const sdf=(x,y,z)=>{let p=1e9;for(const s of PALM)p=smin(p,seg(x,y,z,s),1.1);let d=1e9;for(const f of F){let e=1e9;for(const s of f)e=smin(e,seg(x,y,z,s),.25);d=Math.min(d,smin(p,e,1.3))}return d};
 const h=.27,o=[-8.6,-6.4,-19.6],n=[56,38,96],[nx,ny,nz]=n,S=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)S[id(i,j,k)]=sdf(o[0]+i*h,o[1]+j*h,o[2]+k*h);
 const pos=[],vi=new Int32Array(S.length).fill(-1),ind=[];
 const E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,x=0,y=0,z=0;const g=a=>S[id(i+(a&1),j+(a>>1&1),k+(a>>2&1))];
  for(const[a,b]of E){const u=g(a),v=g(b);if(u<0===v<0)continue;const t=u/(u-v);c++;x+=(a&1)+t*((b&1)-(a&1));y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));z+=(a>>2&1)+t*((b>>2&1)-(a>>2&1))}
  if(c){vi[id(i,j,k)]=pos.length/3;pos.push(o[0]+(i+x/c)*h,o[1]+(j+y/c)*h,o[2]+(k+z/c)*h)}}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ind.push(a,b,c,a,c,d):ind.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=S[id(i,j,k)]<0;
  if(s!==S[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],s);
  if(s!==S[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],s);
  if(s!==S[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],s)}
 const nor=[],col=[],tips=[...P.f.map(f=>f[2]),P.th[2]],kn=[...P.f.flatMap(f=>[f[0],f[1]]),...MCP,P.th[1]],e=.05;
 for(let i=0;i<pos.length;i+=3){const[x,y,z]=[pos[i],pos[i+1],pos[i+2]];const g=V(sdf(x+e,y,z)-sdf(x-e,y,z),sdf(x,y+e,z)-sdf(x,y-e,z),sdf(x,y,z+e)-sdf(x,y,z-e)).normalize();nor.push(g.x,g.y,g.z);
  const near=(L,r)=>Math.max(0,1-Math.min(...L.map(t=>Math.hypot(x-t[0],y-t[1],z-t[2])))/r),q=near(tips,2.2)*.8+near(kn,1.5)*.55;col.push(1,1-q*.2,1-q*.24)}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setIndex(ind);return G}
const skin=()=>new T.MeshStandardMaterial({color:C('#cf8e6a'),roughness:.62,vertexColors:true,side:T.DoubleSide});
const nailM=()=>new T.MeshStandardMaterial({color:C('#d9a087'),roughness:.3});
const cloth=()=>new T.MeshStandardMaterial({color:C('#27405f'),roughness:.95,side:T.DoubleSide});
// 作業着のそで：手首を包むそで口 → 前腕 → ひじ → 二の腕（丸く終わる）
let slG=null;function sleeveGeo(){if(slG)return slG;const CV=new T.CatmullRomCurve3([[0,0,4.1],[0,0,8],[0,0,16],[-.2,0,23],[-1.6,.2,28.5],[-4.6,.7,34],[-8.2,1.3,40]].map(p=>V(...p))),L=CV.getLength(),N=84,Q=44,pos=[],ind=[],sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},bump=(c,w,x)=>Math.exp(-(((x-c)/w)**2));
 const ring=(s,rx,ry,f)=>{const p=CV.getPointAt(Math.min(1,s/L)),t=CV.getTangentAt(Math.min(1,s/L)),x=V(0,1,0).cross(t).normalize(),y=t.clone().cross(x);for(let j=0;j<Q;j++){const a=j/Q*Math.PI*2,k=f?f(a):0,c=Math.cos(a),n=Math.sin(a);pos.push(p.x+x.x*c*(rx+k)+y.x*n*(ry+k),p.y+x.y*c*(rx+k)+y.y*n*(ry+k),p.z+x.z*c*(rx+k)+y.z*n*(ry+k))}};
 let lx=0,ly=0;const capR=(z,rx,ry)=>{const o=pos.length,t=CV.getTangentAt(1);ring(L,rx,ry);for(let i=o;i<pos.length;i+=3){pos[i]+=t.x*z;pos[i+1]+=t.y*z;pos[i+2]+=t.z*z}};
 ring(2.6,2.75,1.8);ring(1.2,3.05,2.15);ring(.15,3.3,2.45);// そで口の内側（手首にふれる）
 for(let i=0;i<=N;i++){const s=L*i/N,cuff=1-sm(3.2,4,s),b=sm(3.2,5,s),g=s/L,sew=bump(L-2.4,.16,s)*.17;
  const rx=(3.52+b*(.75+g*.95)+bump(5.2,1.1,s)*.22)-sew,ry=(2.72+b*(.95+g*1.25)+bump(5.2,1.1,s)*.22)-sew;lx=rx;ly=ry;
  ring(s,rx,ry,a=>(1-sm(L-6,L-2.6,s))*(cuff*.045*Math.cos(a*22)+b*(bump(24,5,s)*.2*Math.sin(s*1.75+Math.sin(a)*1.3)*(.55-.45*Math.cos(a))+bump(8,3,s)*.13*Math.sin(s*2.1+Math.cos(a+.6)*1.6)+.05*Math.sin(s*.8+a*2))))}
 // 二の腕の先：布のはしを縫ってとじた、平らな面
 for(const a of[25,50,75,90]){const d=.55*(1-Math.cos(a*Math.PI/180)),z=.55*Math.sin(a*Math.PI/180);capR(z,lx-d,ly-d)}capR(.55,lx-.62,ly-.62);capR(.55,lx*.5,ly*.5);capR(.55,.01,.01);
 const R=pos.length/3/Q;for(let i=0;i<R-1;i++)for(let j=0;j<Q;j++){const a=i*Q+j,b=i*Q+(j+1)%Q;ind.push(a,b,a+Q,b,b+Q,a+Q)}
 slG=new T.BufferGeometry();slG.setAttribute('position',new T.Float32BufferAttribute(pos,3));slG.setIndex(ind);slG.computeVertexNormals();return slG}
function hand(pose,mats){const P=POSES[pose],g=new T.Group();mesh(handGeo(pose),mats[0],0,0,0,g);
 const nail=(tip,dip,up,r)=>{const d=V(...tip).sub(V(...dip)).normalize(),n=up.clone().addScaledVector(d,-up.dot(d)).normalize(),s=new T.Mesh(new T.SphereGeometry(1,16,12),mats[1]);
  s.scale.set(r*.74,r*.2,r*.98);s.matrixAutoUpdate=true;const x=new T.Vector3().crossVectors(n,d.clone().negate());s.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,n,d.clone().negate()));s.position.set(...tip).addScaledVector(n,r*.92).addScaledVector(d,r*.12);g.add(s)};
 P.f.forEach((f,i)=>{const d=V(...f[2]).sub(V(...f[1]));nail(f[2],f[1],V(1,0,0).cross(d),[.64,.66,.63,.55][i])});
 {const a=V(...P.th[2]),b=V(...P.f[0][2]);nail(P.th[2],P.th[1],pose==='pinch'?a.sub(b):V(-.5,1,.3),.74)}
 // 作業着のそで
 mesh(sleeveGeo(),mats[2],0,0,0,g);
 const tilt=new T.Group(),root=new T.Group();g.position.set(...P.pivot).negate();tilt.scale.setScalar(.76);tilt.add(g);tilt.rotation.x=pose==='rest'?0:-.45;root.add(tilt);root.userData.tilt=tilt;return root}

// ---------- ブレッドボード ----------
const PITCH=.254,BT=.87,ROWZ={};'edcba'.split('').forEach((r,i)=>ROWZ[r]=.381+i*PITCH);'fghij'.split('').forEach((r,i)=>ROWZ[r]=-.381-i*PITCH);
Object.assign(ROWZ,{'T+':-2.33,'T-':-2.076,'B+':2.076,'B-':2.33});
const holes={};
for(let c=1;c<=30;c++)for(const r of'abcdefghij')holes[r+c]=V((c-15.5)*PITCH,BT,ROWZ[r]);
for(let n=1;n<=25;n++)for(const r of['T+','T-','B+','B-'])holes[r+n]=V((Math.floor((n-1)/5)*6+(n-1)%5-14)*PITCH,BT,ROWZ[r]);
function breadboard(){const g=new T.Group(),W=8.3,D=5.5,s=220;rbox(g,W,BT,D,.18,M('#f3f1ea',.6),0,BT/2,0);
 const t=tex(W*s|0,D*s|0,(x,w,h)=>{x.fillStyle='#f3f1ea';x.fillRect(0,0,w,h);const X=v=>(v+W/2)*s,Y=v=>(v+D/2)*s;
  x.fillStyle='#d3d0c6';x.fillRect(0,Y(-.12),w,.24*s);x.fillStyle='#bdbab0';x.fillRect(0,Y(-.12),w,.04*s);
  x.fillStyle='#c9c6bc';for(const z of[-1.76,1.76])x.fillRect(0,Y(z),w,3);
  for(const[r,o]of[['T+',-.17],['T-',.17],['B+',-.17],['B-',.17]]){x.fillStyle=r[1]==='+'?'#d8342b':'#2558b8';x.fillRect(X(-3.75),Y(ROWZ[r]+o)-3,7.5*s,6);x.font=`bold ${.26*s}px sans-serif`;x.textAlign='center';x.textBaseline='middle';for(const e of[-3.95,3.95])x.fillText(r[1]==='+'?'+':'−',X(e),Y(ROWZ[r]))}
  x.fillStyle='#55524a';x.font=`${.15*s}px sans-serif`;for(const r of'abcdefghij')for(const e of[-3.95,3.95])x.fillText(r,X(e),Y(ROWZ[r]));
  for(let c=1;c<=30;c++)if(c===1||c%5===0)for(const z of[-1.6,1.6])x.fillText(c,X((c-15.5)*PITCH),Y(z));
  for(const k in holes){if(k[0]==='E')continue;const p=holes[k],a=X(p.x),b=Y(p.z),q=.062*s;x.fillStyle='#fff';x.fillRect(a-q-3,b-q-3,2*q+6,2*q+6);x.fillStyle='#aaa69a';x.fillRect(a-q-3,b-q-3,2*q+5,2*q+3);x.fillStyle='#1b1a18';x.fillRect(a-q,b-q,2*q,2*q);x.fillStyle='#4d4a45';x.fillRect(a-q,b+q*.45,2*q,q*.55)}});
 plane(g,W-.12,D-.12,tm(t,.6),0,BT+.004,0);return g}

// ---------- はんだ付け用の基板（ブレッドボードと同じ並び） ----------
const PW=8,PD=5;
function pcbTex(back){const s=230;return tm(tex(PW*s,PD*s,(x,w,h)=>{x.fillStyle='#17633f';x.fillRect(0,0,w,h);const f=back?-1:1,X=v=>(f*v+PW/2)*s,Y=v=>(v+PD/2)*s;
 if(back){x.strokeStyle='#2f8a5c';x.lineWidth=.13*s;x.lineCap='round';const l=(a,b)=>{x.beginPath();x.moveTo(X(a.x),Y(a.z));x.lineTo(X(b.x),Y(b.z));x.stroke()};for(let c=1;c<=30;c++){l(holes['a'+c],holes['e'+c]);l(holes['f'+c],holes['j'+c])}for(const r of['T+','T-','B+','B-'])l(holes[r+1],holes[r+25])}
 for(const k in holes){if(k[0]==='E')continue;const p=holes[k];x.fillStyle=back?'#c3c7c9':'#0f4a2f';x.beginPath();x.arc(X(p.x),Y(p.z),(back?.098:.07)*s,0,7);x.fill();x.fillStyle='#10180f';x.beginPath();x.arc(X(p.x),Y(p.z),.045*s,0,7);x.fill()}
 x.fillStyle='#e9f3ec';x.font=`700 ${.15*s}px sans-serif`;x.textAlign='center';x.textBaseline='middle';for(let c=1;c<=30;c++)if(c===1||c%5===0)for(const z of[-1.66,1.66])x.fillText(c,X((c-15.5)*PITCH),Y(z));for(const r of'abcdefghij')for(const e of[-3.88,3.88])x.fillText(r,X(e),Y(ROWZ[r]));
 for(const r of['T+','T-','B+','B-'])for(const e of[-3.8,3.8])x.fillText(r[1]==='+'?'+':'−',X(e),Y(ROWZ[r]))}),.5)}
function pcb(back){const g=new T.Group();box(g,PW,.15,PD,M('#17633f',.55),0,-.075,0);plane(g,PW,PD,pcbTex(back),0,.004,0);return g}
function pcbStand(y){const g=new T.Group(),k=M('#2a2d30',.5,.3),m=STEEL();for(const s of[-1,1]){box(g,.9,.3,6.4,k,s*4.6,.15,0);for(const z of[-2.1,2.1])cyl(g,.16,y,m,s*4.6,y/2,z);box(g,.55,.5,5.6,k,s*4.25,y-.05,0)}cyl(g,.14,9.2,m,0,.35,0).rotation.z=Math.PI/2;return g}
// はんだの山。a:量 w:なじみ。なじむと富士山形、なじまないと丸い玉になる
function blobGeo(a,w,lift){const h=Math.min(.06+.17*Math.sqrt(a)+a*.05,.42),q=w*(a<1.3?1:Math.max(0,1-(a-1.3)/.7)),e=.42+1.7*q,rb=.1*(.7+.3*Math.min(a,1))*(a>1.4?1+(a-1.4)*.45:1)*(.82+.18*w),p=[];for(let i=0;i<=14;i++){const t=i/14;p.push(new T.Vector2(i===14?0:.032+(rb-.032)*Math.pow(1-t,e),t*h+(lift||0)))}return new T.LatheGeometry(p,22)}
// ---------- 電子部品 ----------

const LEAD=()=>TIN();
// 抵抗の胴体：両はしがふくらみ、真ん中が少し細い、つやのある1つの形。色の帯は、胴体の丸みにそって塗る
// 4本帯は肌色、5本帯は本物（金属皮膜）と同じ水色
const RB={};const resR=y=>{const a=Math.abs(y),s=x=>x*x*(3-2*x);if(a<=.12)return.099;if(a<=.18)return.099+.029*s((a-.12)/.06);if(a<=.235)return.128;if(a<=.325){const t=(a-.235)/.09;return.04+.088*Math.sqrt(Math.max(0,1-t*t))}return.04-.014*Math.min(1,(a-.325)/.05)};
const resRing=(a,b,n,o)=>Array.from({length:n+1},(_,i)=>{const y=a+(b-a)*i/n;return[resR(y)+o,y]});
const glossy=(k,c,r,m=0)=>RB[k]??(RB[k]=new T.MeshPhysicalMaterial({color:C(c),roughness:r,metalness:m,clearcoat:.7,clearcoatRoughness:.18}));
function resBody(v){const B=Circuit.bands(v),n=B.length-1,g=new T.Group();lathe(g,[[0,-.375],...resRing(-.375,.375,60,0),[0,.375]],glossy(n>3?'b5':'b4',n>3?'#6f9fb8':'#c79a63',.4),0,0,0,28);
 const Y=n>3?[-.207,-.09,-.01,.07,.207]:[-.207,-.075,.025,.207];B.forEach((b,i)=>{const w=i===0||i===n?.024:.022,me=b[0]==='金'||b[0]==='銀';lathe(g,resRing(Y[i]-w,Y[i]+w,5,.0018),glossy('c'+b[0],b[1],me?.32:.42,me?.75:0),0,0,0,28)});return g}
const ledMats={};
function ledMat(v){return ledMats[v]??(ledMats[v]=()=>new T.MeshPhysicalMaterial({color:C(Circuit.LEDS[v].hex),roughness:.12,transparent:true,opacity:.82,clearcoat:1,emissive:C(Circuit.LEDS[v].hex),emissiveIntensity:.12}))}
function ledBody(v,burnt){const g=new T.Group(),m=burnt?M('#2b2320',.7):ledMat(v)();
 const b=lathe(g,[[0,0],[.29,0],[.29,.1],[.25,.11],[.25,.56],[.235,.65],[.19,.74],[.12,.79],[0,.81]],m,0,0,0,30);b.castShadow=false;
 box(g,.06,.34,.05,STEEL(),-.06,.24,0);box(g,.16,.12,.05,STEEL(),.06,.4,0);box(g,.05,.3,.05,STEEL(),.1,.2,0);g.userData.lens=m;return g}
// 2つ以上の点（穴）の間に部品を作る。g.userData.pts＝つかめる場所
const leg=(g,pts,r=.03)=>tube(g,pts,r,LEAD());
const capT={};function capBody(v){const r=v>=1000?.5:v>=100?.32:.25,h=v>=1000?1.7:1.1,g=new T.Group(),t=capT[v]??=tm(tex(256,128,(x,w,H)=>{x.fillStyle='#1c2c57';x.fillRect(0,0,w,H);x.fillStyle='#c9d2e2';x.fillRect(0,0,34,H);x.fillRect(w-30,0,30,H);x.fillStyle='#1c2c57';for(let i=0;i<3;i++){x.fillRect(4,14+i*42,20,8)}x.fillStyle='#e8ecf4';x.font='bold 30px sans-serif';x.fillText(v+'µF',70,56);x.fillText("16V",70,92)}),.35);
 const m=mesh(new T.CylinderGeometry(r,r,h,32,1,true),t,0,h/2,0,g);m.rotation.y=Math.PI/2;cyl(g,r*.94,.02,M('#c9ccd0',.3,.8),0,h,0);cyl(g,r,.06,M('#1c2c57',.4),0,.03,0);for(const a of[0,Math.PI/2]){const b=box(g,r*1.3,.015,.04,M('#8b8f94',.4,.7),0,h+.012,0);b.rotation.y=a}return g}
let zig;function ldrBody(){const g=new T.Group();zig??=tex(128,128,(x)=>{x.fillStyle='#d9b06a';x.fillRect(0,0,128,128);x.strokeStyle='#8e2f1c';x.lineWidth=9;x.beginPath();x.moveTo(18,22);for(let i=0;i<5;i++){const y=22+i*20;x.lineTo(i%2?18:110,y);x.lineTo(i%2?18:110,y+20)}x.stroke()});
 cyl(g,.26,.2,M('#e9d9b0',.4),0,.1,0);const t=mesh(new T.CircleGeometry(.24,28),tm(zig,.25),0,.203,0,g);t.rotation.x=-Math.PI/2;return g}
const npnT={};function npnBody(v=0){const g=new T.Group(),s=new T.Shape();s.absarc(0,0,.24,-.55,Math.PI+.55);s.closePath();const e=new T.ExtrudeGeometry(s,{depth:.46,bevelEnabled:false,curveSegments:20});e.rotateX(-Math.PI/2);mesh(e,M('#1d1d20',.55),0,0,0,g);
 const t=npnT[v]??=label((Circuit.TR[v]||Circuit.TR[0]).m,200,130,{bg:'#1d1d20',fg:'#e6e6e6',s:52});const l=mesh(new T.PlaneGeometry(.38,.26),t,0,.25,.13,g);l.castShadow=false;return g}
// v=1：つまみを差すための、太さ6mmの軸が付いた可変抵抗（9.8mm角の形。軸の先は基板から20mm）。原点＝軸の真下。軸は、足の列から7.5mm奥にある
function potBody(v){const g=new T.Group();if(v){rbox(g,.98,.4,1.2,.03,M('#26292d',.6),0,.2,-.05);rbox(g,1,.28,1.18,.03,M('#c3c8cc',.32,.85),0,.54,-.05);cyl(g,.36,.1,M('#c3c8cc',.32,.85),0,.72,0);
  const k=new T.Group(),m=M('#d9dcdd',.42,.25);k.position.y=.68;const s=new T.Shape();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,r=i%4<2?.3:.283;s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}const e=new T.ExtrudeGeometry(s,{depth:.72,bevelEnabled:false});e.rotateX(-Math.PI/2);cyl(k,.3,.6,m,0,.3,0);mesh(e,m,0,.6,0,k);box(k,.07,.02,.6,M('#2b2f33',.7),0,1.325,0);k.traverse(q=>q.userData.ax=1);g.add(k);g.userData.knob=k;return g}
 rbox(g,.95,.62,.5,.05,M('#2458c0',.45),0,.31,0);const k=new T.Group();k.position.y=.62;cyl(k,.2,.34,M('#f1efe6',.45),0,.17,0);box(k,.05,.03,.34,M('#d8342b'),0,.345,0);g.add(k);g.userData.knob=k;return g}
function btnBody(){const g=new T.Group();rbox(g,.62,.34,.62,.05,M('#26282b',.5),0,.17,0);box(g,.56,.03,.56,STEEL(),0,.35,0);const c=cyl(g,.18,.22,M('#e23b2e',.4),0,.45,0);g.userData.cap=c;return g}
// 画面（0.96インチのOLED、27×27mm）。原点＝4本足の真ん中。画面は足より手前に広がる
let olS;const OLT=()=>{if(olS)return olS;const c=document.createElement('canvas');c.width=640;c.height=320;const x=c.getContext('2d');x.fillStyle='#05070a';x.fillRect(0,0,640,320);olS={x,t:new T.CanvasTexture(c)};olS.t.encoding=T.sRGBEncoding;olS.t.minFilter=T.LinearFilter;olS.t.generateMipmaps=false;olS.t.anisotropy=8;olS.m=new T.MeshBasicMaterial({map:olS.t,toneMapped:false});return olS};
// 画面に出ている点を描く。o＝Dev.oled、nullなら消えている
function setOled(o){const{x,t}=OLT();x.fillStyle='#05070a';x.fillRect(0,0,640,320);if(o){x.fillStyle='#bfeaff';for(let y=0;y<o.h;y++)for(let i=0;i<o.w;i++)if(!!o.shown[y*o.w+i]!==!!o.inv)x.fillRect(i*5,y*5,5,5)}t.needsUpdate=true}
let olT;function oledBody(){const g=new T.Group(),k=M('#12397a',.5);box(g,1.02,.25,.25,BLACK(),0,.125,0);box(g,2.7,.12,2.7,k,0,.31,1.2);
 for(const a of[-1.12,1.12])for(const b of[.08,2.32]){cyl(g,.17,.125,M('#d9b04a',.35,.8),a,.31,b);cyl(g,.1,.13,M('#0a0c10'),a,.31,b)}
 olT??=tm(tex(560,120,(x,w,h)=>{x.fillStyle='#12397a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='bold 40px sans-serif';x.textAlign='center';['GND','VCC','SCL','SDA'].forEach((s,i)=>x.fillText(s,w/2+(i-1.5)*127,78))}),.5);plane(g,1.12,.24,olT,0,.373,.24);
 for(let i=0;i<4;i++)cyl(g,.05,.1,STEEL(),(i-1.5)*PITCH,.42,0);box(g,2.66,.14,1.95,M('#08090b',.18),0,.44,1.38);const s=mesh(new T.PlaneGeometry(2.3,1.15),OLT().m,0,.513,1.24,g);s.rotation.x=-Math.PI/2;s.castShadow=s.receiveShadow=false;box(g,.9,.02,.36,M('#b98a34',.5),0,.38,2.42);return g}
// 温度センサー MCP9700A（トランジスタと同じ形）
let tmT;function tmpBody(){const g=npnBody(0);g.children.pop();tmT??=label('MCP9700A',260,130,{bg:'#1d1d20',fg:'#e6e6e6',s:44});mesh(new T.PlaneGeometry(.4,.2),tmT,0,.25,.13,g).castShadow=false;return g}
// 温湿度センサー DHT11 の小さな基板。立てて挿す。原点＝3本足の真ん中
let dhT;function dhtBody(){const g=new T.Group(),b=M('#4fa3d8',.5),h=M('#1b4a68',.8);box(g,.77,.25,.25,BLACK(),0,.125,0);box(g,1.5,2.55,.14,M('#15335c',.5),0,1.5,0);rbox(g,1.2,1.55,.52,.05,b,0,1.86,.33);
 for(let r=0;r<4;r++)for(let c=0;c<4;c++)box(g,.17,.26,.02,h,(c-1.5)*.25,1.35+r*.34,.595);
 dhT??=tm(tex(420,150,(x,w,H)=>{x.fillStyle='#15335c';x.fillRect(0,0,w,H);x.fillStyle='#fff';x.textAlign='center';x.font='bold 74px sans-serif';['S','＋','−'].forEach((s,i)=>x.fillText(s,w/2+(i-1)*76*1.4,120));x.font='bold 40px sans-serif';x.fillText('DHT11',w/2,40)}),.5);const p=mesh(new T.PlaneGeometry(1,.36),dhT,0,.55,.075,g);p.castShadow=false;return g}
// サーボモータ（SG90の大きさ：22.8×11.8×27mm）。原点＝底の真ん中。羽根は上から見て左回りに角度が増える
let svT,svR;function servoBody(ang=90,v=0){const g=new T.Group(),b=v===1?M('#26282c',.35):RB.sv??=new T.MeshPhysicalMaterial({color:C('#2358c8'),roughness:.22,transparent:true,opacity:.93,clearcoat:.8}),w=M('#f4f4f0',.45);
 rbox(g,2.28,2.25,1.18,.08,b,0,1.125,0);box(g,3.22,.24,1.18,b,0,1.72,0);for(const s of[-1,1])cyl(g,.11,.02,BLACK(),s*1.38,1.845,0);cyl(g,.58,.42,b,.55,2.44,0);cyl(g,.26,.42,b,-.08,2.44,0);
 if(v===1)svR??=label('360°',300,150,{bg:'#f4f4f0',fg:'#17191d',s:88});else svT??=label('SG90',300,150,{bg:'#10244e',fg:'#fff',s:84});mesh(new T.PlaneGeometry(1.5,.75),v===1?svR:svT,0,.95,.6,g).castShadow=false;cyl(g,.23,.2,w,.55,2.73,0);
 const h=new T.Group();h.position.set(.55,2.86,0);h.rotation.y=(ang-90)*Math.PI/180;const s=new T.Shape();s.moveTo(-.33,.12);s.lineTo(-.17,-1.75);s.absarc(0,-1.75,.17,Math.PI,Math.PI*2);s.lineTo(.33,.12);s.absarc(0,.12,.33,0,Math.PI);
 for(let i=0;i<5;i++){const c=new T.Path();c.absarc(0,-.62-i*.27,.045,0,Math.PI*2,true);s.holes.push(c)}const e=new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false,curveSegments:14});e.rotateX(-Math.PI/2);mesh(e,w,0,0,0,h);cyl(h,.33,.26,w,0,.13,-.12+.12);cyl(h,.1,.06,STEEL(),0,.28,0);h.traverse(q=>q.userData.ax=1);g.add(h);g.userData.horn=h;return g}
// HEAD＝サーボに、ひとつ目ロボットの頭（このアプリのオリジナル）をかぶせるか。led＝目になるLEDの番号、ang＝今の角度
const HEAD={on:false,shell:false,led:null,ang:90},EYEY=3.65,EYER=1.62;
// 形は head.js（3Dプリンタで作る部品と同じ物）。原点＝サーボの軸の真下、サーボの底
let hdM;const hdG={};function hdPart(k,m,g){const d=HeadParts.A[k],q=new T.Mesh(hdG[k]??=Made.geo(d),m);q.scale.setScalar(.1);q.rotation.x=-Math.PI/2;q.position.set(d.c[0]*.1,d.c[2]*.1-HDY,-(d.c[1]+9)*.1);q.castShadow=q.receiveShadow=true;q.raycast=()=>{};g.add(q);return q}
function headBody(){hdM??={d:M('#343940',.5),p:M('#6b8296',.45),b:M('#1f2226',.6),v:new T.MeshStandardMaterial({color:C('#14181d'),roughness:.08,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false})};
 const r=new T.Group(),g=new T.Group();hdPart('base',hdM.b,r);r.add(g);hdPart('body',hdM.d,g);hdPart('plates',hdM.p,g);hdPart('ear',hdM.p,g);const e=hdPart('ear',hdM.p,g);e.scale.x=-.1;e.position.x*=-1;hdPart('pane',hdM.v,g).castShadow=false;g.visible=HEAD.shell;r.userData.cap=g;return r}
const HDY=.3,SVO={dz:0},servoAt=i=>V(i?HEAD.on?-3.7:-2.3:2.7,HEAD.on&&!i?HDY:0,5.5+SVO.dz+(HEAD.on?3.6:0)).sub(OFF),SVC=['#7a4522','#d62a20','#ef8a1e'];// 机の上でサーボを置く場所（2個まで）
// Nano互換ボード。原点＝左端・奥側（g列）の足。基板にピン名を印刷
let nanoT;function nanoBody(){const g=new T.Group(),cx=7*PITCH,cz=.762,w=4.32,d=1.8;
 for(const z of[0,1.524])box(g,15*PITCH,.25,.25,BLACK(),cx,.13,z);box(g,w,.16,d,M('#15568f',.5),cx,.33,cz);
 nanoT??=tm(tex(1296,540,(x,W,H)=>{x.fillStyle='#15568f';x.fillRect(0,0,W,H);const px=i=>W/2+(i-7)*76.2;for(let i=0;i<15;i++)for(const[y,L,s]of[[41,Circuit.NT,1],[H-41,Circuit.NB,-1]]){x.fillStyle='#e9c659';x.beginPath();x.arc(px(i),y,24,0,7);x.fill();x.fillStyle='#777';x.fillRect(px(i)-9,y-9,18,18);x.save();x.translate(px(i),y+s*68);x.rotate(-Math.PI/2);x.fillStyle='#fff';x.font='bold 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(L[i],0,0);x.restore()}}),.5);
 plane(g,w,d,nanoT,cx,.412,cz);const ch=box(g,.72,.1,.72,M('#1b1b1d',.5),cx+.15,.46,cz);ch.rotation.y=Math.PI/4;box(g,.95,.38,.78,STEEL(),cx-w/2+.25,.6,cz);cyl(g,.13,.1,M('#eee'),cx+1.15,.46,cz);
 const on=new T.MeshStandardMaterial({color:C('#1c5a2a'),emissive:C('#25ff50'),emissiveIntensity:0}),l=new T.MeshStandardMaterial({color:C('#6a4a12'),emissive:C('#ffb020'),emissiveIntensity:0});box(g,.14,.07,.09,on,cx+1.55,.45,cz-.3);box(g,.14,.07,.09,l,cx+1.55,.45,cz+.3);g.userData={on,l,at:[cx+1.55,.52,cz+.3]};return g}
// XIAO（21×17.8mm、USB Type-C。左右7本ずつ、列の間隔15.24mm）。USBを左にして挿す。原点＝左端・奥側（g列）の足
let xiaT;function xiaoBody(){const g=new T.Group(),cx=3*PITCH,cz=.762,w=2.1,d=1.78,k=M('#1b1d21',.5);
 for(const z of[0,1.524])box(g,7*PITCH,.25,.25,BLACK(),cx,.13,z);box(g,w,.12,d,k,cx,.31,cz);
 xiaT??=tm(tex(1260,1068,(x,W,H)=>{x.fillStyle='#1b1d21';x.fillRect(0,0,W,H);const s=600,px=i=>W/2+(i-3)*PITCH*s;for(let i=0;i<7;i++)for(const[f,L]of[[-1,Circuit.XT],[1,Circuit.XB]]){const y=H/2+f*.762*s;x.fillStyle='#e9c659';x.beginPath();x.arc(px(i),y,56,0,7);x.fill();x.fillStyle='#777';x.fillRect(px(i)-20,y-20,40,40);x.fillStyle=/V/.test(L[i])?'#ff9a86':L[i]==='GND'?'#9ccbff':'#fff';x.font='bold 70px sans-serif';x.textAlign='center';x.fillText(L[i],px(i),y-f*92+24)}}),.5);
 plane(g,w,d,xiaT,cx,.372,cz);rbox(g,1.02,.18,.86,.04,STEEL(),cx+.3,.46,cz);box(g,.73,.32,.9,STEEL(),cx-w/2+.3,.53,cz);box(g,.02,.14,.6,BLACK(),cx-w/2-.071,.53,cz);
 const on=new T.MeshStandardMaterial({color:C('#1c5a2a'),emissive:C('#25ff50'),emissiveIntensity:0}),l=new T.MeshStandardMaterial({color:C('#6a4a12'),emissive:C('#ffb020'),emissiveIntensity:0});box(g,.1,.06,.07,on,cx-.32,.4,cz-.5);box(g,.1,.06,.07,l,cx-.32,.4,cz+.5);g.userData={on,l,at:[cx-.32,.46,cz+.5]};return g}
// Raspberry Pi Pico（51×21mm・40ピン、列の間隔17.78mm、micro-USB）。USBを左にして挿す。原点＝左端・奥側（h列）の足（40番ピン）
// 本物は、ピンの名前が裏側にある。ここでは読めるように表に出し、まわりの小さな部品を少し内側へ寄せている
let picT,rpT;function picoBody(){const g=new T.Group(),cx=2.413,cz=.889,w=5.1,d=2.1,G='#07452a',bk=M('#1b1b1d',.45),tan=M('#b89b78',.6),y=.355;
 for(const z of[0,1.778])box(g,20*PITCH,.25,.25,BLACK(),cx,.13,z);box(g,w,.1,d,M(G,.5),cx,.305,cz);
 picT??=tm(tex(2040,840,(x,W,H)=>{const s=400,X=v=>W/2+(v-cx)*s,Y=v=>H/2+(v-cz)*s,txt=(t,a,b,z,al='center')=>{x.font=`bold ${z}px sans-serif`;x.textAlign=al;x.fillText(t,X(a),Y(b))};x.fillStyle=G;x.fillRect(0,0,W,H);x.textBaseline='middle';
  for(let i=0;i<20;i++)for(const[f,L]of[[-1,Circuit.RT],[1,Circuit.RB]]){const px=X(i*PITCH),py=Y(cz+f*.889),n=L[i];x.fillStyle='#dcb75a';x.fillRect(px-31,f<0?0:py-4,62,f<0?py+4:H-py+4);x.beginPath();x.arc(px,py,31,0,7);x.fill();x.fillStyle='#c9cdd1';x.beginPath();x.arc(px,py,20,0,7);x.fill();x.fillStyle='#6d7073';x.fillRect(px-12,py-12,24,24);
   x.fillStyle=/^(3V3|VBUS|VSYS)$/.test(n)?'#ffb3a3':/GND/.test(n)?'#a9d2ff':/^GP/.test(n)?'#fff':'#c4d8cb';if(i%19===0){x.font='bold 36px sans-serif';x.textAlign='center';x.fillText(n,px,py-f*54);continue}
   x.save();x.translate(px,py-f*42);x.rotate(-Math.PI/2);x.font=`bold ${n.length>5?38:46}px sans-serif`;x.textAlign=f>0?'left':'right';x.fillText(n,0,2);x.restore()}
  // 取り付け穴（直径2.1mm）と、書き込み用の3つの端子
  for(const a of[.063,4.763])for(const b of[.319,1.459]){x.fillStyle='#dcb75a';x.beginPath();x.arc(X(a),Y(b),50,0,7);x.fill();x.fillStyle='#2f3a35';x.beginPath();x.arc(X(a),Y(b),42,0,7);x.fill()}
  for(const b of[.635,.889,1.143]){x.fillStyle='#dcb75a';x.fillRect(X(4.863),Y(b)-30,W,60);x.beginPath();x.arc(X(4.863),Y(b),30,0,7);x.fill();x.fillStyle='#2f3a35';x.beginPath();x.arc(X(4.863),Y(b),18,0,7);x.fill()}
  x.fillStyle='#e8f1ec';txt('LED',.5,1.36,26);txt('BOOTSEL',1.063,1.4,26);txt('USB',.45,.889,26);txt('DEBUG',4.62,.889,24);txt('Pico',3.98,.889,140)}),.5);
 plane(g,w,d,picT,cx,y+.002,cz);
 // チップ（7mm角）・フラッシュメモリ・水晶・電源の部品
 rpT??=label('RP2040',300,300,{bg:'#1b1b1d',fg:'#b9bcbf',s:62});rbox(g,.7,.09,.7,.012,bk,cx,y+.045,cz);plane(g,.66,.66,rpT,cx,y+.0915,cz);
 box(g,.3,.06,.2,bk,1.723,y+.03,1.269);box(g,.2,.08,.3,STEEL(),3.293,y+.04,1.129);box(g,.25,.14,.25,bk,.94,y+.07,.7);box(g,.2,.08,.17,bk,1.02,y+.04,.46);box(g,.26,.1,.15,bk,.47,y+.05,.44);for(const a of[.72,1.16])box(g,.12,.08,.2,tan,a,y+.04,.72);
 for(const[a,b]of[[1.45,1.24],[1.45,1.32],[1.95,.6],[2.08,.5],[2.2,.5],[2.75,.5],[2.9,.62],[3.05,1.0],[1.93,1.36],[3.5,1.18]])box(g,.05,.03,.1,tan,a,y+.015,b);
 // BOOTSELボタン（白）と、micro-USB。電源のランプは、本物にも無い
 box(g,.43,.1,.32,STEEL(),1.063,y+.05,1.19);{const b=cyl(g,.105,.08,M('#f4f4f0',.4),1.063,y+.13,1.19);b.scale.x=1.5}
 box(g,.5,.25,.76,STEEL(),.043,y+.125,cz);box(g,.06,.29,.8,STEEL(),-.237,y+.135,cz);box(g,.02,.12,.56,BLACK(),-.262,y+.135,cz);
 const on=new T.MeshStandardMaterial(),l=new T.MeshStandardMaterial({color:C('#a9bfa0'),emissive:C('#2bff2b'),emissiveIntensity:0});box(g,.08,.06,.16,l,.368,y+.03,1.459);for(const z of[-.17,.17])box(g,.2,.004,.05,BLACK(),.08,y+.251,cz+z);g.userData={on,l,at:[.368,y+.08,1.459]};return g}
// ESP32（DevKitC形・38ピン、55×28mm、列の間隔25.4mm）。USBを右にして置く。原点＝基板の底の真ん中。ピンの足は下に出る
let espT,modT;function espBody(){const g=new T.Group(),w=5.5,d=2.8,k=M('#17191d',.5),gold=M('#d9b04a',.35,.8);box(g,w,.16,d,k,0,.08,0);
 espT??=tm(tex(1650,840,(x,W,H)=>{x.fillStyle='#17191d';x.fillRect(0,0,W,H);const s=300;Circuit.EP.forEach((n,i)=>{const X=W/2+(i%19-9)*76.2,f=i<19?1:-1,Y=H/2+f*1.27*s;x.fillStyle='#e9c659';x.beginPath();x.arc(X,Y,27,0,7);x.fill();x.fillStyle='#5a5a5a';x.fillRect(X-10,Y-10,20,20);x.save();x.translate(X,Y-f*36);x.rotate(-Math.PI/2);x.fillStyle=/^(3V3|5V)$/.test(n)?'#ff9a86':n==='GND'?'#9ccbff':'#fff';x.font='bold 44px sans-serif';x.textAlign=f>0?'left':'right';x.textBaseline='middle';x.fillText(n,0,2);x.restore()})}),.5);
 plane(g,w,d,espT,0,.163,0);
 // 無線モジュール（左）：銀色のふたと、アンテナ
 modT??=tm(tex(720,480,(x,W,H)=>{x.fillStyle='#c4c8cc';x.fillRect(0,0,W,H);x.fillStyle='#4b4f54';x.font='bold 74px sans-serif';x.textAlign='center';x.fillText('ESP32',W/2,H*.44);x.font='46px sans-serif';x.fillText('WROOM-32',W/2,H*.62)}),.38);
 box(g,2.5,.08,1.5,M('#101114',.6),-1.46,.2,0);box(g,1.72,.22,1.32,STEEL(),-1.1,.34,0);plane(g,1.66,1.26,modT,-1.1,.453,0);
 for(let i=0;i<5;i++)box(g,.05,.012,.8,gold,-2.6+i*.13,.247,i%2?.1:-.1);for(let i=0;i<4;i++)box(g,.13,.012,.05,gold,-2.535+i*.13,.247,i%2?-.3:.3);
 box(g,.55,.13,.55,M('#1b1b1d',.5),.55,.23,0);box(g,.34,.14,.5,M('#1b1b1d',.5),1.2,.23,-.3);
 for(const z of[-.52,.52]){box(g,.36,.14,.36,STEEL(),1.85,.23,z);cyl(g,.09,.08,BLACK(),1.85,.33,z)}
 box(g,.62,.28,.8,STEEL(),2.5,.3,0);box(g,.02,.13,.55,BLACK(),2.812,.3,0);
 const on=new T.MeshStandardMaterial({color:C('#5a1c1c'),emissive:C('#ff2a18'),emissiveIntensity:0}),l=new T.MeshStandardMaterial();box(g,.15,.07,.1,on,1.2,.19,.42);
 for(const z of[-1.27,1.27])box(g,19*PITCH,.25,.25,BLACK(),0,-.125,z);const q=new T.InstancedMesh(new T.BoxGeometry(.064,.62,.064),gold,38);for(let i=0;i<38;i++)q.setMatrixAt(i,new T.Matrix4().makeTranslation((i%19-9)*PITCH,-.55,i<19?1.27:-1.27));q.castShadow=true;g.add(q);g.userData={on,l};return g}
// ESP32を置く台（両はしで支えて、下からジャンパー線をつなげるようにする）
const ESPY=1.95;function espStand(){const g=new T.Group(),m=M('#eceae2',.6);rbox(g,5.3,.14,1.9,.06,m,0,.07,0);for(const x of[-2.5,2.5])box(g,.28,ESPY-.1,1.9,m,x,ESPY/2,0);return g}
// 台の場所（ブレッドボードの奥）。m＝大きいケースをよける分。基板が動いても、机の上の同じ所に見える
const ESPC=V(0,0,0);function espMove(m=0){ESPC.set(.127,0,-4.95-m).sub(OFF);for(let i=0;i<38;i++){const k='E'+(i+1);(holes[k]??=V(0,0,0)).set(ESPC.x+(i%19-9)*PITCH,ESPC.y+ESPY+.17,ESPC.z+(i<19?1.27:-1.27))}return ESPC}
const espTip=()=>V(ESPC.x+2.75,ESPC.y+ESPY+.3,ESPC.z);
// ジャンパー線のメス側：ピンの下から差し込み、台の下を通って手前へ出る
function espLead(g,Q,m,off){const y=Q.y-.17-.28,b=Q.z<ESPC.z;box(g,.25,1.2,.25,BLACK(),Q.x,y-.6,Q.z);const r=mesh(new T.TorusGeometry(.115,.028,8,22),m,Q.x,Q.y+.01,Q.z,g);r.rotation.x=Math.PI/2;const f=ESPC.y,x=Q.x+(b?.127:0),L=[V(Q.x,y-1.15,Q.z),V(Q.x,f+.3,Q.z+.12)];if(b)L.push(V(x,f+.24,Q.z+.6),V(x,f+.24,ESPC.z+1.1));L.push(V(x,f+.3,ESPC.z+1.62));return L}
// USBケーブル：先の位置（差し込み口・手・机の上）から、左の机のパソコンまで
// OFF＝基板が元の場所から動いた分（電池・机の線は動かない）。CASE＝基板が入っているケースの左のかべ
const OFF=V(0,0,0),CASE={on:false};const wall=(k,z)=>{const h=CASE[k];return h?[[CASE.xi+.15,h.y,h.z],[CASE.xo-.15,h.y,h.z]]:[[CASE.xi+.25,CASE.rim+.2,z],[CASE.xo-.25,CASE.rim+.2,z]]};
const usbTip=(A,v)=>A&&v==='pico'?V(A.x-.267,A.y+.51,A.z+.889):A&&v==='xiao'?V(A.x+3*PITCH-1.12,A.y+.55,A.z+.762):A?V(A.x+7*PITCH-2.16,A.y+.86,A.z+.762):V(-6.2,.42,-5.6).sub(OFF);
function usbCable(p,plugged,esp){if(esp){const g=new T.Group(),m=M('#2a2c30',.6),{x,y,z}=p,b=rbox(g,1.5,.6,.95,.15,m,x+.85,y,z),w=(a,b,c)=>[a-OFF.x,b-OFF.y,c-OFF.z],Z=z+OFF.z;if(!plugged)box(g,.62,.3,.66,M('#d6d8da',.3,.95),x-.12,y,z);
  tube(g,[[x+1.5,y,z],[x+2.2,y-.1,z-.2],w(x+2.5+OFF.x,(y+OFF.y)*.45,Z-1.5),w(x+1.2+OFF.x,.2,Z-2.5),w(-2.5,.1,Z-2.5),w(-8,.1,-6.9),w(-14,.1,-6.3),w(-34,.1,-4),w(-52,.1,-1.5),w(-61,.15,-.8),w(PORT.x,PORT.y,PORT.z)],.17,m,110);rbox(g,1.8,.6,1.3,.12,m,PORT.x-.7-OFF.x,PORT.y-OFF.y,PORT.z-OFF.z);
  Object.assign(g.userData,{usb:1,label:'USBケーブル',box:b,pts:[V(x,y,z),V(x+.85,y,z),V(x+1.6,y,z)]});return g}
 const g=new T.Group(),m=M('#2a2c30',.6),{x,y,z}=p,b=rbox(g,1.5,.6,.95,.15,m,x-.85,y,z);if(!plugged)box(g,.62,.3,.66,M('#d6d8da',.3,.95),x+.12,y,z);
 const w=(a,b,c)=>[a-OFF.x,b-OFF.y,c-OFF.z],C=CASE.on&&plugged,X=C?CASE.xo:0;
 tube(g,[[x-1.5,y,z],...(C?[...wall('usb',z),[X-1.1,y*.5,Math.min(z-1.6,-3.2)],[Math.min(X-1.8,-7.6),.4-OFF.y,-5.4]]:[[x-2.6,y+.05,z],...(y>1?[[Math.min(x-3.6,-6.3-OFF.x),y*.7,Math.min(z-1.2,-3-OFF.z)],w(Math.min(x-4.6+OFF.x,-7.6),.6,-5.4)]:[])]),w(-14,.1,-6.3),w(-34,.1,-4),w(-52,.1,-1.5),w(-61,.15,-.8),w(PORT.x,PORT.y,PORT.z)],.17,m,90);rbox(g,1.8,.6,1.3,.12,m,PORT.x-.7-OFF.x,PORT.y-OFF.y,PORT.z-OFF.z);
 Object.assign(g.userData,{usb:1,label:'USBケーブル',box:b,pts:[V(x,y,z),V(x-.85,y,z),V(x-1.6,y,z)]});return g}
function part(c,A,B,D,E){const g=new T.Group(),mid=A.clone().add(B).multiplyScalar(.5),d=B.clone().sub(A),L=Math.max(Math.hypot(d.x,d.z),.01),u=V(d.x/L,0,d.z/L),top=Math.max(A.y,B.y),P=g.userData;P.pts=[];
 if(c.k==='res'){const y=top+(c.cut?.2:.62),w=Math.min(.42,Math.max(L/2-.03,.1));const b=resBody(c.v);b.position.set(mid.x,y,mid.z);b.quaternion.setFromUnitVectors(V(0,1,0),V(u.x,0,u.z));
  if(L<.7){b.position.set(A.x,y+.35,A.z);b.quaternion.identity();leg(g,[A,V(A.x,y+.1,A.z)],.028);leg(g,[V(A.x,y+.65,A.z),V(mid.x,y+.9,mid.z),V(B.x,y+.6,B.z),B],.028)}
  else for(const[Q,s]of[[A,-1],[B,1]]){const e=V(mid.x+u.x*w*s*.72,y,mid.z+u.z*w*s*.72);leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(Q.y+.08),Q.clone().setY(y).lerp(e,.12),e],.028)}
  g.add(b);P.pts=[0,.25,.5,.75,1].map(t=>A.clone().lerp(B,t).setY(y));P.box=b}
 // 目のLED：足に線を付けてのばし、サーボの羽根の先に付ける。羽根といっしょに回る（P.eye）
 else if(c.k==='led'&&HEAD.on&&HEAD.led===c.id&&c.a&&c.b){const X=servoAt(0).add(V(.55,0,0)),p=new T.Group(),b=ledBody(c.v,c.burnt);p.position.copy(X);p.rotation.y=(HEAD.ang-90)*Math.PI/180;g.add(p);b.rotation.x=Math.PI/2;b.position.set(0,EYEY,EYER);p.add(b);hdPart('eye',M('#2b2f35',.5),p);
  const rd=M('#d62a20',.5),bk=M('#26272a',.5);let ps=null;[[A,rd,1],[B,bk,-1]].forEach(([Q,m,s])=>{cyl(g,.095,.5,m,Q.x,Q.y+.3,Q.z);cyl(g,.03,.3,TIN(),Q.x,Q.y,Q.z);const w=s*.09,t=tube(g,[V(Q.x,Q.y+.25,Q.z),V(Q.x,Q.y+1.1,Q.z+.1),V((Q.x+X.x)/2+w,X.y+1,X.z-5.9),V(X.x+.25+w,X.y+.42,X.z-4.6),V(X.x+.25+w,X.y+.42,X.z-3.3),V(X.x+w,X.y+2.6,X.z-2.2),V(X.x+w,X.y+EYEY,X.z-.5),V(X.x+w,X.y+EYEY,X.z)],.06,m,48);if(!ps)ps=t;tube(p,[V(w,EYEY,0),V(w,EYEY+.05,.7),V(w,EYEY,EYER+.02)],.06,m,12)});
  g.traverse(m=>m.userData.off=1);P.pts=ps.geometry.parameters.path.getPoints(24);P.long=true;P.lens=b.userData.lens;P.eye=p;P.tip=X.clone();P.tipAt=()=>P.tip.set(0,EYEY,EYER+.55).applyAxisAngle(V(0,1,0),p.rotation.y).add(p.position);P.tipAt();P.box=b}
 else if(c.k==='led'||c.k==='ldr'||c.k==='cap'){const y=top+(c.k==='cap'?.12:c.cut?.5:1.35),b=c.k==='led'?ledBody(c.v,c.burnt):c.k==='cap'?capBody(c.v):ldrBody();b.position.set(mid.x,y,mid.z);b.rotation.y=Math.atan2(-u.z,u.x)+(c.k==='led'?Math.PI:0);g.add(b);
  for(const[Q,s]of[[A,-1],[B,1]])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(Q.y+.06),V(mid.x+u.x*.12*s,y-.08,mid.z+u.z*.12*s),V(mid.x+u.x*.11*s,y+.03,mid.z+u.z*.11*s)]);
  P.pts=[V(mid.x,y+.15,mid.z),V(mid.x,y+(c.k==='ldr'?.2:.6),mid.z),V(mid.x,(top+y)/2,mid.z)];P.lens=b.userData.lens;P.tip=V(mid.x,y+.45,mid.z);P.box=b}
 else if(c.k==='npn'){const y=B.y+.38,b=npnBody(c.v||0);b.position.set(B.x,y,B.z);if(A.x>D.x)b.rotation.y=Math.PI;g.add(b);for(const Q of[A,B,D])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(Q.y+.1),V(B.x+(Q.x-B.x)*.5,y+.02,B.z)]);P.pts=[V(B.x,y+.2,B.z),V(B.x,y+.45,B.z)];P.box=b}
 else if(c.k==='oled'){const x=(A.x+E.x)/2,b=oledBody();b.position.set(x,A.y,A.z);g.add(b);for(const Q of[A,B,D,E])cyl(g,.032,.4,TIN(),Q.x,Q.y-.05,Q.z);P.pts=[V(x,A.y+.5,A.z),V(x-.8,A.y+.5,A.z+1.3),V(x+.8,A.y+.5,A.z+1.3),V(x,A.y+.5,A.z+1.3)];P.box=b}
 else if(c.k==='tmp'){const y=B.y+.38,b=tmpBody();b.position.set(B.x,y,B.z);if(A.x>D.x)b.rotation.y=Math.PI;g.add(b);for(const Q of[A,B,D])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(Q.y+.1),V(B.x+(Q.x-B.x)*.5,y+.02,B.z)]);P.pts=[V(B.x,y+.2,B.z),V(B.x,y+.45,B.z)];P.box=b}
 else if(c.k==='dht'){const b=dhtBody();b.position.copy(B);if(A.x>D.x)b.rotation.y=Math.PI;g.add(b);for(const Q of[A,B,D])cyl(g,.032,.4,TIN(),Q.x,Q.y-.05,Q.z);P.pts=[V(B.x,B.y+.6,B.z),V(B.x,B.y+1.5,B.z),V(B.x,B.y+2.4,B.z)];P.box=b}
 else if(c.k==='servo'){const f=A.x<D.x?1:-1,y=B.y;box(g,.77,.25,.25,BLACK(),B.x,y+.13,B.z);for(const Q of[A,B,D])cyl(g,.032,.5,TIN(),Q.x,y+.02,Q.z);P.pts=[V(B.x,y+.5,B.z),V(B.x,y+1.2,B.z)];
  if(!c.nobody){box(g,.77,1.4,.26,M('#1c1c1f',.6),B.x,y+.96,B.z);const S=servoAt(c.i||0),b=servoBody(c.ang??90,c.v);b.position.copy(S);g.add(b);if(HEAD.on&&!c.i&&c.a){const h=headBody();h.position.x=.55;b.add(h);P.cap=h.userData.cap}const o=[],q=CASE.on&&c.a&&CASE.sv,t=y+1.66;
   SVC.forEach((k,j)=>{const x=B.x+(j-1)*.17*f,s=(j-1)*.13,X=Math.max(S.x-3.2,Math.min(S.x+1.4,x));const mid=q?[[q.x+s,q.y+.35,CASE.zi-.5],[q.x+s,q.y,CASE.zi-.1],[q.x+s,q.y,CASE.zo+.15]]:CASE.on?[[x,Math.max(t+.35,CASE.rim+.25),CASE.zi-.1],[x,Math.max(t+.35,CASE.rim+.25),CASE.zo+.15]]:[[x,t+.35,B.z+.45]];
    const z1=Math.max(CASE.on?CASE.zo+.6:3.3-OFF.z,B.z+.9);o.push(tube(g,[[x,y+1.6,B.z],[x,t+.12,B.z+.08],...mid,...(HEAD.on&&!c.i&&c.a?[[S.x+.3+s*.5,.75-OFF.y,S.z-4.6],[S.x+.3+s*.5,.75-OFF.y,S.z-3.3],[S.x-1.3,.6-OFF.y,S.z-1.5+s]]:[[X+s*.3,.35-OFF.y,z1],[S.x-1.9,.2-OFF.y,S.z-.75+s]]),[S.x-1.7,.3+S.y,S.z+s],[S.x-1.1,.42+S.y,S.z+s]],.062,M(SVC[j],.5),64,7))});
   b.traverse(m=>m.userData.off=1);o.forEach(m=>m.userData.off=1);P.box=b;P.horn=b.userData.horn;P.pts.push(V(S.x,S.y+1,S.z),V(S.x,S.y+2.5,S.z))}}
 else if(c.k==='mcu'&&c.v==='esp32'){const b=espBody(),o=V(A.x+9*PITCH,A.y-.17,A.z-1.27);b.position.copy(o);g.add(b);if(!c.bare){const s=espStand();s.position.set(o.x,o.y-ESPY,o.z);g.add(s)}g.traverse(m=>m.userData.off=1);P.box=b;P.mcu=b.userData;for(let i=0;i<5;i++)P.pts.push(V(o.x-2+i,o.y+.4,o.z))}
 else if(c.k==='mcu'&&c.v==='xiao'){const b=xiaoBody();b.position.set(A.x,A.y+.02,A.z);g.add(b);P.box=b;P.mcu=b.userData;for(let i=0;i<4;i++)P.pts.push(V(A.x+i*2*PITCH,A.y+.45,A.z+.76))}
 else if(c.k==='mcu'&&c.v==='pico'){const b=picoBody();b.position.set(A.x,A.y+.02,A.z);g.add(b);P.box=b;P.mcu=b.userData;for(let i=0;i<6;i++)P.pts.push(V(A.x+(i*3.6+.5)*PITCH,A.y+.45,A.z+.889))}
 else if(c.k==='mcu'){const b=nanoBody();b.position.set(A.x,A.y+.02,A.z);g.add(b);P.box=b;P.mcu=b.userData;for(let i=0;i<5;i++)P.pts.push(V(A.x+(i*3+1)*PITCH,A.y+.45,A.z+.76));}
 else if(c.k==='pot'&&c.v){const y=B.y,s=B.z<0?1:-1,b=potBody(1),z=B.z+s*.75;b.position.set(B.x,y,z);if(s<0)b.rotation.y=Math.PI;b.userData.knob.rotation.y=(.5-(c.p??.5))*4.6;g.add(b);for(const Q of[A,B,D])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(y+.13),V(Q.x,y+.16,Q.z+s*.14)]);P.pts=[V(B.x,y+.5,z),V(B.x,y+1.2,z),V(B.x,y+1.9,z)];P.box=b;P.knob=b.userData.knob;P.ax=V(B.x,y+2,z)}
 else if(c.k==='pot'){const y=B.y+.04,b=potBody();b.position.set(B.x,y,B.z);b.userData.knob.rotation.y=(.5-(c.p??.5))*4.6;g.add(b);for(const Q of[A,B,D])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(y+.05)]);P.pts=[V(B.x,y+.4,B.z),V(B.x,y+.9,B.z)];P.box=b;P.knob=b.userData.knob}
 else if(c.k==='btn'){const x=(A.x+B.x)/2,z=(A.z+D.z)/2,y=A.y+.03,b=btnBody();b.position.set(x,y,z);g.add(b);for(const Q of[A,B,D,E])leg(g,[Q.clone().setY(Q.y-.2),Q.clone().setY(y+.12),V(x+(Q.x-x)*.9,y+.14,z+(Q.z-z)*.75)],.035);P.pts=[V(x,y+.4,z),V(x,y+.2,z)];P.box=b;P.cap=b.userData.cap}
 else if(c.k==='wire'&&(String(c.a)[0]==='E'||String(c.b)[0]==='E')){const m=M(c.v||'#2f8f3e',.45),end=(Q,h,s)=>{if(String(h)[0]==='E')return espLead(g,Q,m,s);cyl(g,.095,.5,m,Q.x,Q.y+.3,Q.z);cyl(g,.03,.3,TIN(),Q.x,Q.y,Q.z);const o=s?A:B,f=V(o.x-Q.x,0,o.z-Q.z);f.multiplyScalar(Math.min(.35,.4/Math.max(f.length(),.01)));return[V(Q.x,Q.y+.25,Q.z),V(Q.x+f.x,Q.y+1.05,Q.z+f.z)]};
  const a=end(A,c.a,0),b=end(B,c.b,1),s=a[a.length-1],e=b[b.length-1],r=CASE.on&&CASE.es?[V(CASE.es.x,CASE.es.y,CASE.zb-.2),V(CASE.es.x,CASE.es.y,-2.7)]:CASE.on?[V((s.x+e.x)/2,CASE.rim+.35,CASE.zb-.3),V((s.x+e.x)/2,CASE.rim+.35,CASE.zb+.5)]:[V((s.x+e.x)/2,Math.max(s.y,e.y)+.12,s.z*.45+e.z*.55)];if(String(c.a)[0]!=='E')r.reverse();const p=String(c.a)[0]===String(c.b)[0]&&String(c.b)[0]==='E'?[V((s.x+e.x)/2,s.y+.1,s.z+.35)]:r;
  const t=tube(g,[...a,...p,...b.reverse()],.065,m,64);P.pts=t.geometry.parameters.path.getPoints(32);P.long=true;if(CASE.on)g.traverse(q=>q.userData.off=1)}
 else if(c.k==='wire'){const h=.35+L*.28,m=M(c.v||'#2f8f3e',.45),t=tube(g,[A.clone().setY(A.y+.25),V(A.x+d.x*.12,top+.25+h*.8,A.z+d.z*.12),V(mid.x,top+.25+h,mid.z),V(B.x-d.x*.12,top+.25+h*.8,B.z-d.z*.12),B.clone().setY(B.y+.25)],.065,m,40);
  for(const Q of[A,B]){cyl(g,.095,.5,m,Q.x,Q.y+.3,Q.z);cyl(g,.03,.3,TIN(),Q.x,Q.y,Q.z)}P.pts=t.geometry.parameters.path.getPoints(24);P.long=true}
 return g}
const BATPOS=V(-9.6,.1,-.6);
function batteryBox(){const g=new T.Group();rbox(g,5,1,6.3,.3,BLACK(),0,.5,0);for(let i=0;i<3;i++){const x=(i-1)*1.55,f=i%2?1:-1;const a=new T.Group();a.position.set(x,.95,0);a.rotation.x=f*Math.PI/2;cyl(a,.7,3.3,M('#d9dcdf',.35,.5),0,-.8,0);cyl(a,.702,1.5,M('#d2402f',.4,.3),0,1.6,0);cyl(a,.25,.18,STEEL(),0,2.43,0);g.add(a)}
 for(const z of[-3.05,3.05])box(g,4.9,1.5,.18,BLACK(),0,.75,z);for(const x of[-2.45,2.45])box(g,.14,1.35,6.1,BLACK(),x,.68,0);return g}
const LOOSE={a:V(-5,.16,-2.3),b:V(-5.3,.16,1.6)};
function batLead(red,to,loose){const z=red?-.7:.3,s=V(BATPOS.x+2.5,.55,BATPOS.z+z).sub(OFF),g=new T.Group(),m=red?M('#d62a20',.5):M('#1c1c1e',.5);
 const e=to||LOOSE[red?'a':'b'].clone().sub(OFF),C=to&&!loose&&CASE.on,y=e.y+(to&&!loose?.35:0);
 const mid=to?V((s.x+e.x)/2,Math.max(red?2:1.4,e.y+(red?1.1:.6)),(s.z+e.z)/2+(red?-.8:.8)):V(-6.2-OFF.x,.18-OFF.y,(s.z+e.z)/2);
 const t=tube(g,C?[s,...wall(red?'a':'b',e.z*.4+z*.6).reverse(),V(e.x-.18,Math.max(e.y+.8,CASE[red?'a':'b']?0:CASE.rim*.5+e.y*.5),e.z),V(e.x,y,e.z)]:to?[s,mid,V(e.x-.18,e.y+.8,e.z),V(e.x,y,e.z)]:[s,mid,e],.075,m,40);
 if(to){cyl(g,.1,.4,m,e.x,e.y+.3,e.z);cyl(g,.03,.3,TIN(),e.x,e.y,e.z)}else{const p=cyl(g,.035,.6,TIN(),e.x+.35,e.y,e.z);p.rotation.z=Math.PI/2}
 g.userData.pts=t.geometry.parameters.path.getPoints(28);if(!to)g.userData.pts.push(V(e.x+.6,e.y,e.z));g.userData.long=true;return g}

// ---------- 工具（原点＝握る位置、頭は-x方向） ----------
function plier(col,nip){const g=new T.Group(),m=M(col,.5);
 for(const s of[1,-1]){tube(g,[[-3.6,0,-.1*s],[-2,0,.75*s],[1.5,0,1.15*s],[5,0,.95*s],[6.6,0,1.25*s]],.42,m,40);tube(g,[[-5,0,-.25*s],[-3.6,0,.1*s],[-2.6,0,.5*s]],.36,STEEL());
  const j=mesh(new T.ConeGeometry(.62,nip?2.6:4,4),STEEL(),nip?-6:-6.8,0,.28*s,g);j.rotation.z=Math.PI/2;j.scale.set(1,1,.75)}
 const p=cyl(g,.62,.8,STEEL(),-4.3,0,0);return g}
function scissors(){const g=new T.Group(),m=M('#1f9c94',.45);for(const s of[1,-1]){const r=mesh(new T.TorusGeometry(1.25,.33,12,28),m,2.6,.1*s,1.35*s,g);r.rotation.x=Math.PI/2;r.scale.x=1.35;tube(g,[[1,.1*s,.9*s],[-1.5,.1*s,.1*s]],.35,m);const b=box(g,8,.12,.85,STEEL(),-5.2,.07*s,-.18*s);b.rotation.y=-.05*s}cyl(g,.35,.5,STEEL(),-1.7,0,0);return g}
function stripper(){const g=plier('#f0b20e',true);box(g,4.6,.25,1.2,BLACK(),-5,.1,0);return g}
function glue(){const g=new T.Group(),k=M('#33373b',.5),o=M('#e8542a',.45);const h=rbox(g,7.5,2.6,2.4,.7,k,1.6,0,0);rbox(g,8,2.8,3,.8,k,-3.4,0,-1.9);const n=mesh(new T.ConeGeometry(1,2.4,24),o,-8.4,0,-2,g);n.rotation.z=Math.PI/2;rbox(g,1.6,1.2,2.4,.4,o,-1.6,0,1);tube(g,[[5.2,0,0],[7,0,1],[8,-.4,3]],.3,BLACK());return g}
function iron(){const g=new T.Group(),b=M('#1f3fb0',.45);// 原点は持ち手の先、こて先は-y
 lathe(g,[[0,-9.4],[.05,-9.3],[.24,-7.6],[.3,-6.9],[.3,-3.2],[.46,-3.1],[.46,-2.2],[1,-1.9],[1.05,-1.2],[.72,-.6],[.7,1.6],[.95,3],[.98,8.5],[.6,9.6],[0,9.7]].slice(0,7),STEEL());
 lathe(g,[[0,-2.3],[.5,-2.3],[1.05,-1.9],[1.05,-1.3],[.72,-.7],[.7,1.6],[.95,3],[.98,8.5],[.6,9.6],[0,9.7]],b);for(let i=0;i<5;i++)cyl(g,.8,.12,BLACK(),0,-.3+i*.45,0);tube(g,[[0,9.5,0],[0,12,.3],[.5,15,2]],.3,BLACK());return g}
function probe(){const g=new T.Group(),r=M('#d62a20',.45);lathe(g,[[0,-1.5],[.03,-1.45],[.07,-1],[.07,0]],TIN(),0,0,0,12);lathe(g,[[0,-.2],[.2,-.2],[.42,.2],[.33,.6],[.3,7],[.2,7.6],[0,7.6]],r);tube(g,[[0,7.4,0],[.3,10,.6],[3,12,4]],.15,r);return g}
let lcd;function tester(){const g=new T.Group();rbox(g,7.2,3,14,1,M('#2aa7c4',.5),0,0,0);rbox(g,6,.5,12.6,.7,M('#d8dde0',.5),0,1.45,0);
 const cv=document.createElement('canvas');cv.width=320;cv.height=150;const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;lcd=s=>{const x=cv.getContext('2d');x.fillStyle='#b9c7a4';x.fillRect(0,0,320,150);x.fillStyle='#20261a';x.font='bold 84px monospace';x.textAlign='right';x.fillText(s,300,108);t.needsUpdate=true};lcd('0.00');
 const s=plane(g,5.2,2.5,new T.MeshStandardMaterial({map:t,roughness:.3,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35}),0,1.72,-4.3);cyl(g,1.9,.5,BLACK(),0,1.8,1);const k=box(g,.4,.3,3,M('#eee'),0,2.1,1);k.rotation.y=.6;for(const[x,c]of[[-1.7,'#111'],[1.7,'#c22']]){cyl(g,.5,.5,M(c),x,1.8,4.9)}return g}

// ---------- 部屋と作業机 ----------
const DESK=[112,62];
function label(t,w,h,o={}){return tm(tex(w,h,(x)=>{x.fillStyle=o.bg||'#fff';x.fillRect(0,0,w,h);x.fillStyle=o.fg||'#222';x.font=`700 ${o.s||h*.6}px "BIZ UDPGothic","Segoe UI","Yu Gothic UI",sans-serif`;x.textAlign='center';x.textBaseline='middle';const m=x.measureText(t).width;x.save();x.translate(w/2,h/2+2);if(m>w-12){const k=(w-12)/m;x.scale(k,Math.max(k,.86))}x.fillText(t,0,0);x.restore()}),.6)}/* 長い名前は、板の幅に合わせて縮める */
// ---- 左どなりの机：パソコンと3Dプリンタ ----
const DESK2=-107,SPOT={printer:V(-132,0,0),laptop:V(-83,0,3),cutter:V(-207,0,0)},PORT=V(-65.6,.65,-.6);
function printer(){const BY=9,NZ=2,P=new T.Group(),dk=M('#23272a',.5,.3),al=M('#aab1b5',.4,.8),K=M('#111214',.6);
rbox(P,38,4.6,34,1,dk,0,2.6,NZ);for(const x of[-15,15])for(const z of[-12,12])cyl(P,1.4,.6,K,x,.3,NZ+z);
for(const s of[-1,1]){box(P,2,38,2,al,s*17.5,23.5,NZ-2.6);cyl(P,.4,35,M('#d8dcde',.25,.9),s*15.6,23,NZ-2.6)}box(P,37,2,2,al,0,43,NZ-2.6);for(const x of[-5,5])box(P,1.4,1.2,33,al,x,5.6,NZ);
const bed=new T.Group();P.add(bed);box(bed,24,.5,24,M('#3a3f43',.5,.6),0,BY-.55,0);const plate=box(bed,23.4,.3,23.4,tm(tex(512,512,(x,w,h)=>{x.fillStyle='#2b2e31';x.fillRect(0,0,w,h);x.strokeStyle='#4a5055';for(let i=0;i<=22;i++){x.lineWidth=i%5?1:2.5;const a=14+i*22;x.strokeRect(a,14,0,484);x.strokeRect(14,a,484,0)}}),.85),0,BY-.15,0);for(const x of[-10,10])for(const z of[-10,10])cyl(bed,1.1,1,M('#e07800',.5),x,BY-1.7,z);
const gan=new T.Group();P.add(gan);box(gan,36,2.2,1.6,al,0,4.6,NZ-2.6);for(const s of[-1,1])box(gan,3.4,5,4,dk,s*17.5,4.4,NZ-2.6);
const head=new T.Group();gan.add(head);rbox(head,5,5.4,4.4,.5,M('#30363a',.5),0,4.7,NZ);const fan=cyl(head,1.6,.3,K,0,5,NZ+2.25);fan.rotation.x=Math.PI/2;const bl=new T.Group();bl.position.set(0,5,NZ+2.45);head.add(bl);for(let i=0;i<5;i++){const b=box(bl,.6,1.3,.08,M('#d4dade',.4),0,.7,0);const g=new T.Group();g.rotation.z=i*Math.PI*.4;g.add(b);bl.add(g)}
box(head,1.8,.9,1.8,M('#b8652a',.4,.6),0,1.35,NZ);const hot=new T.MeshStandardMaterial({color:0xc08a3a,metalness:.8,roughness:.35,emissive:0xff3300,emissiveIntensity:0});const nz=new T.Mesh(new T.CylinderGeometry(.42,.06,.9,20),hot);nz.position.set(0,.45,NZ);head.add(nz);
// 画面
const lcC=document.createElement('canvas');lcC.width=360;lcC.height=220;const lcT=new T.CanvasTexture(lcC);lcT.encoding=T.sRGBEncoding;{const g=new T.Group();rbox(g,10,1,6.6,.4,dk,0,0,0);const s=new T.Mesh(new T.PlaneGeometry(8.6,5.2),new T.MeshBasicMaterial({map:lcT}));s.rotation.x=-Math.PI/2;s.position.y=.52;g.add(s);g.rotation.x=.75;g.position.set(12,4.6,NZ+19.4);P.add(g)}
const fm=new T.MeshStandardMaterial({color:0xffffff,roughness:.45});
const sp=new T.Group();{for(const z of[-3.2,3.2]){const r=new T.Mesh(new T.RingGeometry(2.6,9.4,48),new T.MeshStandardMaterial({color:0xdfe8ec,side:T.DoubleSide,roughness:.2,transparent:true,opacity:.28,depthWrite:false}));r.position.z=z;sp.add(r)}const c=cyl(sp,8.2,6,fm,0,0,0);c.rotation.x=Math.PI/2;for(let i=0;i<14;i++){const r=new T.Mesh(new T.TorusGeometry(8.2,.21,6,48),fm);r.position.z=-2.8+i*.43;sp.add(r)}const h=cyl(sp,2.5,6.7,K,0,0,0);h.rotation.x=Math.PI/2}
sp.position.set(-2,53,NZ-2.6);P.add(sp);box(P,1.6,9.500,1.6,al,-2,48,NZ-6.8);const ax=cyl(P,1,11,al,-2,53,NZ-3.5);ax.rotation.x=Math.PI/2;
 return{P,bed,gan,head,bl,hot,lcC,lcT,sp,fm,BY,NZ,al}}
// ---- レーザー加工機（CO2）：床に置く箱形。中の台は60×40cm、まん中が(BX,BY,BZ)。ふたは奥のちょうつがいで開く ----
function cutter(){const P=new T.Group(),BX=-9,BY=6,BZ=0,dk=M('#2b3136',.55,.2),lt=M('#d9dedf',.5,.1),rd=M('#b3322a',.45),al=M('#b4bbbf',.35,.8),K=M('#141618',.6);
 rbox(P,90,62,62,1.6,dk,0,-37,0);for(const x of[-38,38])for(const z of[-24,24])cyl(P,2.6,3.6,K,x,-70,z);for(const[x,w]of[[-22.5,42],[22.5,42]]){rbox(P,w,50,.8,.5,M('#363d43',.6,.2),x,-38,31.2);rbox(P,1.2,12,1.2,.4,al,x+(x<0?17:-17),-34,32)}for(let i=0;i<6;i++)box(P,16,.7,.3,K,-22.5,-50-i*1.7,31.7);
 // 上の箱：四方のかべ
 rbox(P,90,20,3,.7,lt,0,4,29.5);rbox(P,90,20,3,.7,lt,0,4,-29.5);rbox(P,3,20,58,.7,lt,-43.5,4,0);rbox(P,21,20,58,.7,lt,34.5,4,0);box(P,66.4,.8,56,M("#20262a",.8),BX,-5.5,0);box(P,64.2,18.5,.4,M('#3b4348',.7),BX,3.6,-27.9);box(P,90.1,1.1,62.1,rd,0,-6.3,0);
 // 台：はちの巣
 const bed=new T.Group();bed.position.set(BX,BY,BZ);P.add(bed);const hx=tex(1200,800,(x,w,h)=>{x.fillStyle='#2c3338';x.fillRect(0,0,w,h);x.strokeStyle='#8f9aa1';x.lineWidth=2.6;const r=11,a=r*Math.sqrt(3);for(let j=0,y=0;y<h+r*2;j++,y+=r*1.5)for(let q=(j%2)*a/2;q<w+a;q+=a){x.beginPath();for(let i=0;i<3;i++){const t=Math.PI/6+i*Math.PI/3;x[i?'lineTo':'moveTo'](q+r*Math.cos(t),y+r*Math.sin(t))}x.lineTo(q+r*Math.cos(Math.PI/6+Math.PI),y+r*Math.sin(Math.PI/6+Math.PI));x.stroke()}});plane(bed,60,40,tm(hx,.55),0,-.02,0);box(bed,61.6,2.4,.8,al,0,-1.1,20.4);box(bed,61.6,2.4,.8,al,0,-1.1,-20.4);box(bed,.8,2.4,41.6,al,-30.4,-1.1,0);box(bed,.8,2.4,41.6,al,30.4,-1.1,0);
 // 動く所：gan＝奥と手前、head＝左右
 for(const s of[-1,1]){box(P,1.6,1.6,54,al,BX+s*31.4,BY+8,0)}const gan=new T.Group();gan.position.set(BX,BY,BZ);P.add(gan);box(gan,62,2,2.6,al,0,9.6,-3.4);box(gan,61,.25,.5,K,0,10.75,-3.4);for(const s of[-1,1])rbox(gan,3,3,6,.4,dk,s*31.2,9.4,-3);
 const head=new T.Group();gan.add(head);rbox(head,5,4.6,4.2,.5,dk,0,9.6,-.6);rbox(head,5.2,.5,4.4,.2,rd,0,11.2,-.6);cyl(head,1.25,4.6,al,0,5.2,0);const nz=new T.Mesh(new T.CylinderGeometry(1.05,.32,1.9,24),M('#c9a24a',.35,.8));nz.position.y=1.95;nz.castShadow=true;head.add(nz);tube(head,[[1.2,4,.2],[3,4.6,.6],[3.6,8,0],[3,12,-2]],.22,M('#2a6fc2',.5));
 // 光る点と、まわりを照らす明かり
 const spot=new T.Mesh(new T.SphereGeometry(.16,14,10),new T.MeshBasicMaterial({color:0xfff3c4}));spot.visible=false;head.add(spot);const glow=new T.PointLight(0xffa040,0,16,2);glow.position.set(0,.7,.6);head.add(glow);const dot=new T.Mesh(new T.CircleGeometry(.12,16),new T.MeshBasicMaterial({color:0xff2020}));dot.rotation.x=-Math.PI/2;dot.position.y=.02;dot.visible=false;head.add(dot);
 // 中の明かり
 const strip=box(P,58,.5,.8,new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4fbff,emissiveIntensity:.9}),BX,12.6,-27.2);strip.castShadow=false;
 // ふた
 const lid=new T.Group();lid.position.set(BX,14.2,-28);P.add(lid);const sm=new T.MeshStandardMaterial({color:C('#8fa3a8'),transparent:true,opacity:.2,roughness:.08,metalness:.1,depthWrite:false});const gl=box(lid,61,.4,51,sm,0,.5,28);gl.castShadow=false;box(lid,66,1.4,2.6,lt,0,.5,55.2);box(lid,66,1.4,2.6,lt,0,.5,1.2);for(const s of[-1,1])box(lid,2.6,1.4,56.6,lt,s*31.8,.5,28.2);rbox(lid,16,1,1.6,.4,K,0,1.5,56.2);
 // 操作する所
 const lcC=document.createElement('canvas');lcC.width=360;lcC.height=240;const lcT=new T.CanvasTexture(lcC);lcT.encoding=T.sRGBEncoding;{const g=new T.Group();rbox(g,17,1.2,26,.6,dk,0,0,0);const s=new T.Mesh(new T.PlaneGeometry(13.6,9),new T.MeshBasicMaterial({map:lcT}));s.rotation.x=-Math.PI/2;s.position.set(0,.64,-6.6);g.add(s);for(let j=0;j<3;j++)for(let i=0;i<4;i++)rbox(g,2.5,.5,1.9,.2,M(j===2&&i===3?'#2f9a57':'#59636a',.6),-4.8+i*3.2,.7,1.4+j*2.6);g.position.set(34.5,14.6,4);P.add(g)}
 const es=new T.Group();cyl(es,2.5,1.2,M('#f0c020',.5),0,.6,0);cyl(es,1.1,1.6,K,0,1.8,0);lathe(es,[[0,3.6],[1.4,3.5],[2.1,3],[2.1,2.4],[1.2,2.2],[0,2.2]],M('#c81f1f',.4));es.position.set(39.5,14.2,22.5);P.add(es);cyl(P,1.3,1,al,30.5,14.6,22.5);box(P,.5,1.6,1.6,al,30.5,15.6,22.5);
 // 煙を外へ出す太い管
 const hs=M('#c3c9cc',.4,.6);tube(P,[[-26,-2,-30],[-26,-2,-34],[-26,14,-34.5],[-26,52,-34.5],[-26,58,-37]],4.4,hs,60,16);for(let i=0;i<22;i++){const r=mesh(new T.TorusGeometry(4.45,.32,6,28),hs,-26,4+i*2.3,-34.5,P);r.rotation.x=Math.PI/2;r.castShadow=false}
 {const t=plane(P,18,5,label('保護メガネ・消火器を確かめる',720,200,{bg:'#f6d642',fg:'#1d1d1d',s:48}),-26,3,31.1);t.rotation.x=0}
 const show=(a,b,p)=>{const x=lcC.getContext('2d'),F='"Yu Gothic UI",sans-serif';x.fillStyle='#0d2a3a';x.fillRect(0,0,360,240);x.fillStyle='#e9f6ff';x.font='600 34px '+F;x.fillText(a,22,58);x.font='26px '+F;x.fillText(b||'',22,108);if(p!=null){x.fillStyle='#ffffff30';x.fillRect(22,168,316,28);x.fillStyle='#ff8a3c';x.fillRect(22,168,316*p,28)}lcT.needsUpdate=true};show('待機中');
 return{P,bed,gan,head,spot,glow,dot,lid,strip,show,BX,BY,BZ}}
function laptop(){const g=new T.Group(),k=M('#8f989e',.35,.7);rbox(g,31,1.2,21,.6,k,0,.65,0);
 const kb=tm(tex(620,260,(x,w,h)=>{x.fillStyle='#1d2124';x.fillRect(0,0,w,h);x.fillStyle='#343a3f';for(let j=0;j<5;j++)for(let i=0;i<14;i++)x.fillRect(10+i*43,8+j*50,38,42)}),.7);plane(g,27,10,kb,0,1.29,-3.4);box(g,8,.03,5,M('#7d868c',.4,.6),0,1.27,6);
 const s=new T.Group();rbox(s,31,.7,20,.5,k,0,0,0);const c=document.createElement('canvas');c.width=870;c.height=540;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;const scr=new T.Mesh(new T.PlaneGeometry(29,18),new T.MeshBasicMaterial({map:t}));scr.rotation.x=-Math.PI/2;scr.position.y=.37;s.add(scr);s.rotation.x=1.25;s.position.set(0,10.2,-13.6);g.add(s);
 const x=c.getContext('2d'),F='"Yu Gothic UI","Hiragino Sans",sans-serif',bar=(n,b='#22303a')=>{x.fillStyle=b;x.fillRect(0,0,870,46);x.fillStyle='#fff';x.font='700 26px '+F;x.fillText(n,18,33)};let was='';
 const show=(k,d='')=>{if(was===k+d)return;was=k+d;x.textAlign='left';
  if(k==='home'){const q=x.createLinearGradient(0,0,0,540);q.addColorStop(0,'#2d6f9e');q.addColorStop(1,'#153a58');x.fillStyle=q;x.fillRect(0,0,870,540);[['プログラム','#1c2b33'],['3D設計','#f0a030'],['印刷準備','#157a4a'],['レーザー加工','#b3322a']].forEach(([n,b],i)=>{const a=112+i*215.5;x.fillStyle=b;x.beginPath();x.moveTo(a-66,170);x.arcTo(a+80,170,a+80,330,24);x.arcTo(a+80,330,a-80,330,24);x.arcTo(a-80,330,a-80,170,24);x.arcTo(a-80,170,a+80,170,24);x.fill();x.strokeStyle=x.fillStyle='#fff';x.lineWidth=9;x.lineJoin='round';x.textAlign='center';
    if(!i){x.font='700 74px Consolas,monospace';x.fillText('{ }',a,274)}else if(i===1){x.beginPath();x.moveTo(a,198);x.lineTo(a+48,222);x.lineTo(a+48,280);x.lineTo(a,304);x.lineTo(a-48,280);x.lineTo(a-48,222);x.closePath();x.moveTo(a-48,222);x.lineTo(a,248);x.lineTo(a+48,222);x.moveTo(a,248);x.lineTo(a,304);x.stroke()}else if(i===3){x.beginPath();x.moveTo(a,190);x.lineTo(a,246);x.moveTo(a-56,304);x.lineTo(a,268);x.lineTo(a+56,304);x.closePath();x.stroke()}else for(let j=0;j<4;j++){x.beginPath();x.moveTo(a-50+j*7,292-j*28);x.lineTo(a+50-j*7,292-j*28);x.stroke()}
    x.font='700 31px '+F;x.fillText(n,a,386)});x.fillStyle='#0008';x.fillRect(0,496,870,44)}
  else if(k==='code'||k==='write'||k==='ok'){x.fillStyle='#101213';x.fillRect(0,0,870,540);bar('プログラム','#00646b');x.font='24px Consolas,"MS Gothic",monospace';x.fillStyle='#e6ece8';d.split('\n').slice(0,13).forEach((l,i)=>x.fillText(l.slice(0,60),24,84+i*30));if(k!=='code'){x.fillStyle=k==='ok'?'#157a4a':'#b36a00';x.fillRect(0,470,870,70);x.fillStyle='#fff';x.font='700 34px '+F;x.fillText(k==='ok'?'書き込みが終わりました':'USBでマイコンへ送っています…',24,517)}}
  else{x.fillStyle='#e8edef';x.fillRect(0,0,870,540);bar('印刷準備');x.fillStyle='#157a4a';x.fillRect(640,455,210,62);x.fillStyle='#fff';x.fillText('送信しました',662,496);x.strokeStyle='#b3bfc5';x.lineWidth=1;for(let i=0;i<=10;i++){x.beginPath();x.moveTo(90+i*46,440);x.lineTo(210+i*22,190);x.stroke();const y=190+i*25;x.beginPath();x.moveTo(210-i*12,y);x.lineTo(430+i*12,y);x.stroke()}x.fillStyle='#f0a030';x.beginPath();x.moveTo(240,310);x.lineTo(330,270);x.lineTo(430,300);x.lineTo(430,340);x.lineTo(330,390);x.lineTo(240,350);x.fill()}
  t.needsUpdate=true};show('home');g.position.copy(SPOT.laptop);g.rotation.y=-.1;return{g,scr,show}}
function desk2(g,wood){const k=M('#222426',.55,.35),X=DESK2;rbox(g,99,3,DESK[1],.7,M('#c79a62',.6),X,-1.52,0);plane(g,97.8,DESK[1]-1.2,wood,X,.01,0);box(g,91,11,3,k,X,-8.6,27);for(const s of[-1,1])box(g,5,70,5,k,X+s*44,-37,26);
 box(g,62,1.6,13,M('#c79a62',.6),X+17,48,-30);for(const s of[-1,1])box(g,1.2,6,9,k,X+17+s*26,44.4,-31.5);// 棚と、色ちがいのフィラメント
 [['#f07a1a',-6],['#2375d8',1.2],['#2fa35a',8.4],['#f2f1ec',15.6]].forEach(([c,x])=>{const o=new T.Group();for(const z of[-3,3]){const r=cyl(o,8.6,.4,M('#2b3034',.5),0,0,z);r.rotation.x=Math.PI/2}const q=cyl(o,7.4,5.6,M(c,.5),0,0,0);q.rotation.x=Math.PI/2;o.rotation.y=Math.PI/2;o.position.set(X+x,57.5,-29.5);g.add(o)});
 rbox(g,15,9,10,.5,M('#c8a878',.95),X+36,53.3,-29.5)}

// リアルな部屋（realroom.js）のとき：紙・ふた・目盛りなど、絵のある物と透ける物だけを残す
function keepSmall(g){g.updateMatrixWorld(true);const k=[];g.traverse(m=>{if(m.isMesh&&(m.material.transparent||m.material.map))k.push(m)});for(const m of k){m.geometry=m.geometry.clone().applyMatrix4(m.matrixWorld);m.castShadow=false}while(g.children.length)g.remove(g.children[0]);for(const m of k){m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);g.add(m)}
 const l=new T.Mesh(new T.BoxGeometry(66,.3,3.6),new T.MeshStandardMaterial({color:0xffffff,emissive:0xffe6c0,emissiveIntensity:1.6}));l.position.set(-6,64.2,-25);g.add(l);g.userData.lamp=l;g.userData.real=true}
function room(real){const g=new T.Group(),k=M('#222426',.55,.35);if(!real){
 mesh(new T.PlaneGeometry(760,260),M('#cfc9bd',.95),0,40,-37,g);
 const fl=plane(g,760,300,M('#6b5137',.9),0,-72,80);
 const wood=tex(2048,1024,(x,w,h)=>{const p=['#dcb47c','#e2bd88','#d7ac72','#dfb880'];for(let i=0;i<5;i++){const y=i*h/5;x.fillStyle=p[i%4];x.fillRect(0,y,w,h/5+1);
   for(let j=0;j<64;j++){x.strokeStyle=`rgba(${120+j%3*15},${74+j%4*6},30,${.05+(j*37%10)/90})`;x.lineWidth=1+(j*13%4);x.beginPath();const b=y+(j*53%100)/100*h/5;x.moveTo(0,b);for(let q=0;q<=w;q+=128)x.lineTo(q,b+Math.sin(q/330+i*2+j*.12)*6);x.stroke()}
   x.fillStyle='#8a5e2f66';x.fillRect(0,y,w,2)}});
 rbox(g,DESK[0],3,DESK[1],.7,M('#d2a469',.6),0,-1.52,0);plane(g,DESK[0]-1.2,DESK[1]-1.2,tm(wood,.5),0,.01,0);desk2(g,tm(wood,.5));
 box(g,104,11,3,k,0,-8.6,27);box(g,104,11,3,k,0,-22,26);for(const s of[-1,1]){box(g,5,70,5,k,s*50,-37,26);box(g,3,72,4,k,s*50,34,-32);for(const y of[-6,-11])cyl(g,.8,.6,STEEL(),s*49,y,28.7).rotation.x=Math.PI/2}
 const h=tube(g,[[-40,-15.5,29.5],[40,-15.5,29.5]],.9,k);
 const peg=tex(1536,1024,(x,w,h)=>{x.fillStyle='#b1804c';x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=i%2?'#a5733f40':'#c4935a40';x.fillRect(i*7919%w,i*6101%h,3+i%5,2)}for(let i=0;i<37;i++)for(let j=0;j<24;j++){const a=22+i*41.5,b=26+j*42.3;x.fillStyle='#d0a26a';x.beginPath();x.arc(a+1,b+1.5,6.5,0,7);x.fill();x.fillStyle='#38230f';x.beginPath();x.arc(a,b,5.5,0,7);x.fill()}});
 mesh(new T.BoxGeometry(97,60,1),[M('#8d6236'),M('#8d6236'),M('#8d6236'),M('#8d6236'),tm(peg,.85),M('#8d6236')],0,36,-31.5,g);
 box(g,106,7,5,k,0,69,-30);const bar=box(g,70,1.6,5,M('#d9dbdc',.4,.6),-6,64.5,-25);
 g.userData.lamp=box(g,66,.3,3.6,new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff2dc,emissiveIntensity:1.6}),-6,63.6,-25);g.userData.lamp.castShadow=false;
 // アームライト
 const al=M('#dcdedf',.35,.7);for(const o of[-.9,.9]){tube(g,[[46+o,4,-20],[42+o,46,-24]],.45,al);tube(g,[[42,46+o,-24],[-3,66+o,-22]],.45,al)}box(g,7,7,7,M('#8f9496',.35,.8),46,3.5,-20);cyl(g,2.6,1.6,al,42,46,-24).rotation.x=Math.PI/2}
 // オシロスコープ
 {const o=new T.Group();rbox(o,31,17,8,1,M('#e4e5e2',.5));const s=mesh(new T.PlaneGeometry(17.5,11),tm(tex(700,440,(x,w,h)=>{x.fillStyle='#0b1a1d';x.fillRect(0,0,w,h);x.strokeStyle='#29474b';for(let i=1;i<10;i++){x.strokeRect(i*70,0,0,h);x.strokeRect(0,i*55,w,0)}x.strokeStyle='#ffe14a';x.lineWidth=5;x.beginPath();for(let i=0;i<=w;i+=4)x.lineTo(i,h/2-Math.sin(i/45)*110);x.stroke()}),.25,{emissive:0xffffff,emissiveIntensity:0}),-5,1.2,4.03,o);s.material.emissiveMap=s.material.map;s.material.emissiveIntensity=.7;
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){const q=cyl(o,j===0?1:.65,1,M(j===0?'#55585a':'#c2c5c4'),6.6+i*3.4,5.8-j*3,4.3);q.rotation.x=Math.PI/2}for(let i=0;i<4;i++)cyl(o,.8,1.4,STEEL(),-9+i*4.6,-6.4,4.4).rotation.x=Math.PI/2;o.position.set(-2,34,-26.5);g.add(o)}
 // 壁のケーブル、保護メガネ
 const hook=(x,y)=>tube(g,[[x,y+1,-31],[x,y+.6,-28.5],[x,y+1.6,-27.8]],.18,STEEL());
 for(const[x,c]of[[20,'#1a1a1c'],[29,'#cf2b22']]){hook(x,55);for(let i=0;i<2;i++)tube(g,[[x-.8+i*.9,56,-28],[x-2.6+i*1.2,40,-28.6],[x-3+i*3.4,20+i*5,-28.4],[x-2+i*3.4,13+i*5,-28.4]],.28,M(c,.5),40)}
 {const m=new T.MeshPhysicalMaterial({color:0xdfeef2,transparent:true,opacity:.35,roughness:.05});for(const y of[25,32]){const l=mesh(new T.SphereGeometry(3.4,24,12,0,Math.PI*2,0,1.1),m,33.5,y,-31,g);l.rotation.x=Math.PI/2;l.castShadow=false}tube(g,[[33.5,36,-28],[36,37,-25],[37,30,-23]],.25,M('#eee'))}
 // 机の上の小物
 const jar=(x,z,r,h,m,l)=>{cyl(g,r,h,m,x,h/2,z);cyl(g,r*.82,1.6,l,x,h+.8,z)};jar(-13,-26.5,3.2,8,M('#f4f4ef'),M('#2f8f58'));jar(-4,-26.8,2.8,6.5,M('#e6e8e6',.4),M('#f5f5f3'));jar(4,-26.8,1.8,9,M('#5cc3a6'),M('#fafafa'));
 {const y=label('はんだ用 フラックス',300,90,{s:26});cyl(g,2,5,new T.MeshPhysicalMaterial({color:C('#e2c06a'),transparent:true,opacity:.75,roughness:.1}),13,2.5,-17);cyl(g,1.1,1.6,M('#fafafa'),13,5.7,-17)}
 {const j=new T.MeshPhysicalMaterial({color:0xe8f2f2,transparent:true,opacity:.35,roughness:.05});cyl(g,3,8,j,-22,4,-22).castShadow=false;[['#e84d8a',-.8],['#ffc928',.6],['#1b1b1d',1.4],['#2b62d9',-1.6]].forEach(([c,o],i)=>{const p=cyl(g,.45,13,M(c),-22+o,7,-22+(i%2));p.rotation.z=-o*.12})}
 for(const[x,z,c]of[[30,-16.5,'#eceae4'],[15.5,-12.5,'#79bfb2']]){cyl(g,2.7,1.3,M(c,.4,.3),x,.65,z);cyl(g,2.75,.35,M('#b9372c'),x,1.2,z)}
 // はんだリール
 {const o=new T.Group(),gr=M('#58b83c',.45);for(const y of[.2,4.2])cyl(o,3,.4,gr,0,y,0);cyl(o,2.3,3.8,TIN(),0,2.2,0);for(let i=0;i<9;i++){const r=mesh(new T.TorusGeometry(2.3,.12,6,36),TIN(),0,.6+i*.42,0,o);r.rotation.x=Math.PI/2}tube(o,[[2.3,2.6,0],[4,2.4,1.5],[5.2,.8,3]],.07,TIN());o.position.set(21,0,-13);g.add(o)}
 // ルーペスタンド
 {const o=new T.Group();box(o,8,1.4,5,BLACK(),0,.7,0);tube(o,[[0,1,0],[0,9,0]],.4,STEEL());const r=mesh(new T.TorusGeometry(4,.35,12,40),STEEL(),0,12,1.5,o);r.rotation.x=1.1;const l=mesh(new T.CylinderGeometry(3.9,3.9,.3,36),new T.MeshPhysicalMaterial({color:0xe6f4f6,transparent:true,opacity:.3,roughness:.02}),0,12,1.5,o);l.rotation.x=1.1-Math.PI/2;l.castShadow=false;tube(o,[[-6,6,0],[6,6,0]],.3,STEEL());for(const s of[-1,1])box(o,1,.8,3,STEEL(),s*6,6,1.4);o.position.set(24,0,-24);g.add(o)}
 // こて台
 {const o=new T.Group();lathe(o,[[0,0],[5.5,0],[5.5,1.4],[4.7,1.8],[4.4,1],[0,1]],BLACK());cyl(o,4.2,.7,M('#d8b85a',1),0,1.3,0);const pts=[];for(let i=0;i<90;i++){const a=i*.55;pts.push(V(Math.cos(a)*1.5,i*.09,Math.sin(a)*1.5))}const s=tube(o,pts,.16,STEEL(),400,6);s.position.set(5.5,3,-3);s.rotation.z=-.65;tube(o,[[4,1,-3],[6,3.4,-3]],.4,BLACK());o.position.set(35,0,-9);g.add(o)}
 // 電源装置
 rbox(g,15,8,12,.6,BLACK(),39,4,-23.5);
 // カッターマット A4
 if(real)keepSmall(g);else{const W=30,D=22,t=tex(2100,1540,(x,w,h)=>{const s=70;x.fillStyle='#0e6b58';x.fillRect(0,0,w,h);for(let i=0;i<=28;i++){x.strokeStyle=i%5?'#7fb9a9aa':'#e2f1ec';x.lineWidth=i%5?2:4;x.beginPath();x.moveTo((1+i)*s,s);x.lineTo((1+i)*s,h-s);x.stroke()}for(let i=0;i<=20;i++){x.strokeStyle=i%5?'#7fb9a9aa':'#e2f1ec';x.lineWidth=i%5?2:4;x.beginPath();x.moveTo(s,(1+i)*s);x.lineTo(w-s,(1+i)*s);x.stroke()}
   x.fillStyle='#e2f1ec';x.font='22px sans-serif';x.textAlign='center';for(let i=0;i<=28;i++){x.fillText(i,(1+i)*s,h-28);for(let m=0;m<10&&i<28;m++)x.fillRect((1+i+m/10)*s,h-s,1.5,m===5?16:9)}for(let i=0;i<=20;i++)x.fillText(20-i,36,(1+i)*s+8);x.font='bold 34px sans-serif';x.fillStyle='#0e6b58';x.fillRect(22*s+3,s+3,6*s-6,s*2-6);x.fillStyle='#e2f1ec';x.fillText('CUTTING MAT A4',25*s,2*s+12)});
  rbox(g,W,.12,D,.6,M('#0b5a4a',.85),0,.07,4);plane(g,W-.8,D-.8,tm(t,.85),0,.135,4)}
 return g}
espMove();
return{HEAD,headBody,xiaoBody,picoBody,espBody,espStand,espMove,espTip,ESPC,ESPY,V,C,M,OFF,CASE,pcb,pcbStand,blobGeo,nanoBody,PITCH,tm,tex,mesh,box,cyl,tube,rbox,plane,label,hand,skin,nailM,cloth,holes,breadboard,part,resBody,ledBody,capBody,ldrBody,npnBody,servoBody,oledBody,tmpBody,dhtBody,setOled,SVO,potBody,btnBody,LOOSE,BATPOS,batteryBox,batLead,usbCable,usbTip,printer,cutter,laptop,SPOT,plier,scissors,stripper,glue,iron,probe,tester,setLcd:s=>lcd(s),room,BT}})();
