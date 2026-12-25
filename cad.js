// 3D設計の机。画面と操作。計算は cad-kernel.js と cad-sketch.js、案内の文章は cad-guide.js、課題は cad-quiz.js。
{
const T=THREE,$=s=>document.querySelector(s),V3=a=>new T.Vector3(...a),arr=v=>[v.x,v.y,v.z],cv=$('#c'),K=Kernel,PI=Math.PI,hyp=Math.hypot;
const num=t=>{const v=parseFloat(String(t).normalize('NFKC').replace(/mm|°|度/ig,''));return isFinite(v)?v:NaN},rd=(v,k=1)=>Math.round(v/k)*k,fx=v=>String(Math.round(v*100)/100),dg=a=>a*180/PI,rad=a=>a*PI/180,cp=o=>JSON.parse(JSON.stringify(o));
let cfile='',brk=0;// 開いている設計ファイル
let F=[],U=[],Y=[],nid=1,les=0,guide=true,saved=false;         // 作業の履歴、元に戻す、やり直す
let mode='solid',cmd=null,tool=null,f=null,idx=-1,skU=[],skY=[],dr=null,touched=false,sel=-1,sv=null,drew=false;// drew：道具を選んでから何か描いたか（描いたあとに同じ道具を押したら、続ける）
let base=null,vw=null,errs={},planes={},err='';
// ---- 3D ----
const rn=new T.WebGLRenderer({canvas:cv,antialias:true}),sc=new T.Scene();sc.background=new T.Color('#dfe4e8');
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,6000);sc.add(cam);
const sun=new T.DirectionalLight('#fff',.75);sun.position.set(-1,2,3);cam.add(sun,sun.target);sc.add(new T.HemisphereLight('#fff','#a9b4bd',.62));
const view={q:new T.Quaternion(),t:V3([25,20,0]),h:55};let dirty=true,anim=null;
const grid=new T.Group(),bodyG=new T.Group(),skG=new T.Group(),pvG=new T.Group(),hlG=new T.Group(),plG=new T.Group(),arG=new T.Group(),qzG=new T.Group(),rfG=new T.Group();sc.add(grid,bodyG,skG,pvG,hlG,plG,arG,qzG,rfG);
const lineM=(c,o=1)=>new T.LineBasicMaterial({color:c,transparent:o<1,opacity:o}),seg=(p,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return new T.LineSegments(g,m)};
{const a=[],b=[];for(let i=-20;i<=20;i++)if(i)(i%5?a:b).push(i*10,-200,0,i*10,200,0,-200,i*10,0,200,i*10,0);grid.add(seg(a,lineM('#cbd2d7')),seg(b,lineM('#b1bac1')),seg([-200,0,0,200,0,0],lineM('#d0463c')),seg([0,-200,0,0,200,0],lineM('#3a9a4c')))}
const clear=g=>{for(const o of[...g.children]){g.remove(o);o.traverse(m=>m.geometry&&m.geometry.dispose())}};
const basis=p=>{const x=V3(p.x),n=V3(p.n),y=n.clone().cross(x);return new T.Matrix4().makeBasis(x,y,n).setPosition(...p.o)};
const quat=(x,n)=>{const X=V3(x),N=V3(n);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,N.clone().cross(X),N))};
const HOME=(()=>{const n=V3([.55,-1,.75]).normalize(),x=V3([0,0,1]).cross(n).normalize();return quat(arr(x),arr(n))})();view.q.copy(HOME);
const ppm=()=>cv.clientHeight/(2*view.h);
function place(){const a=cv.clientWidth/Math.max(1,cv.clientHeight),h=view.h;cam.left=-h*a;cam.right=h*a;cam.top=h;cam.bottom=-h;cam.quaternion.copy(view.q);cam.position.copy(view.t).addScaledVector(V3([0,0,1]).applyQuaternion(view.q),2000);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
function fly(q,t,h){const s={q:view.q.clone(),t:view.t.clone(),h:view.h},t0=performance.now(),D=matchMedia('(prefers-reduced-motion:reduce)').matches?1:350;anim=()=>{const u=Math.min(1,(performance.now()-t0)/D),e=u*u*(3-2*u);T.Quaternion.slerp(s.q,q,view.q,e);if(t)view.t.lerpVectors(s.t,t,e);if(h)view.h=s.h+(h-s.h)*e;if(u===1)anim=null}}
let fitX=null;// 課題のお手本など、いっしょに見せたい大きさ
function fitBox(){let b=vw&&vw.box;if(fitX)b=b?[b[0].map((v,i)=>Math.min(v,fitX[0][i])),b[1].map((v,i)=>Math.max(v,fitX[1][i]))]:fitX;if(!b)return[V3([25,20,0]),55];const a=V3(b[0]),z=V3(b[1]);return[a.clone().add(z).multiplyScalar(.5),Math.max(14,a.distanceTo(z)*.72)]}
const goHome=()=>{const [t,h]=fitBox();fly(HOME.clone(),t,h)};
const scr=p=>{const v=p.clone().project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]};
const ray=new T.Raycaster(),mp=new T.Vector2();
const aim=(x,y)=>{mp.set(x/cv.clientWidth*2-1,1-y/cv.clientHeight*2);ray.setFromCamera(mp,cam);return ray};
const on2=(p,x,y)=>{const pl=new T.Plane().setFromNormalAndCoplanarPoint(V3(p.n),V3(p.o)),h=aim(x,y).ray.intersectPlane(pl,new T.Vector3());if(!h)return null;h.sub(V3(p.o));return[h.dot(V3(p.x)),h.dot(V3(K.cross(p.n,p.x)))]};
const at=(p,x,y,z=0)=>V3(p.o).addScaledVector(V3(p.x),x).addScaledVector(V3(K.cross(p.n,p.x)),y).addScaledVector(V3(p.n),z);
// ---- 重ねて出す数字 ----
let ovs=[];const over=(el,p,dx=0,dy=0)=>{$('#ov').append(el);ovs.push({el,p,dx,dy});return el},noOv=()=>{const o=ovs;ovs=[];o.forEach(x=>x.el.remove())};
const mk=(t,c,x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
// ---- 立体の表示 ----
const bodyM=new T.MeshStandardMaterial({color:'#aebfcb',roughness:.65,metalness:.05,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});let mesh=null;
const geoOf=w=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(w.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(w.nor,3));g.setIndex([...w.idx]);return g},edgesOf=w=>{const p=[];for(const e of w.edges)for(let i=0;i+5<e.pts.length;i+=3)p.push(...e.pts.slice(i,i+6));return p};
function showBody(w,keep){clear(bodyG);if(!keep)mesh=null;if(!w)return;const m=new T.Mesh(geoOf(w),bodyM);bodyG.add(m);if(!keep)mesh=m;bodyG.add(seg(edgesOf(w),lineM('#2b3942')))}
function calc(list){if(!K.ready)return;const r=K.build(list);base=r.body;planes=r.planes;vw=K.view(r.body);return r}
function rebuild(){const r=calc(F);errs=r?r.errs:{};showBody(vw);all();Q()&&Quiz.changed()}
const Q=()=>typeof Quiz!=='undefined'&&Quiz.on;
const isUsed=s=>F.some(x=>x.sk===s.id||x.sk2===s.id);
// ---- スケッチの表示 ----
const shp=P=>{const v=q=>q.map(p=>new T.Vector2(p[0],p[1])),s=new T.Shape(v(P[0]));for(const h of P.slice(1))s.holes.push(new T.Path(v(h)));return s},shapes=r=>(r.text||[r.P]).map(shp);
const lineP=e=>Sk.outline(e).flatMap(o=>{const v=[];for(let i=0;i+1<o.length;i++)v.push(o[i][0],o[i][1],0,o[i+1][0],o[i+1][1],0);return v});
const flatM=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false,depthTest:false});
// 平面の上の、太さのある線
const strip=(p,P,w,c,z=7)=>{const v=[],ix=[];w/=ppm();for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],X=b[0]-a[0],Y=b[1]-a[1],L=hyp(X,Y);if(L<1e-9)continue;const n=[-Y/L*w,X/L*w],e=[X/L*w*.6,Y/L*w*.6],k=v.length/3;v.push(a[0]-e[0]+n[0],a[1]-e[1]+n[1],0,a[0]-e[0]-n[0],a[1]-e[1]-n[1],0,b[0]+e[0]+n[0],b[1]+e[1]+n[1],0,b[0]+e[0]-n[0],b[1]+e[1]-n[1],0);ix.push(k,k+1,k+2,k+1,k+3,k+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,side:T.DoubleSide}));m.renderOrder=z;m.applyMatrix4(basis(p));return m};
const PICK=new Set(['extrude','revolve','loft']),planeFor=s=>planes[s.id]||s.plane;
let regs=[],hov=-1;
const picked=(s,i)=>{const h=(sk,p)=>sk===s.id&&Sk.find(s.ents,p).includes(i);return!!f&&(h(f.sk,f.pick||[])||h(f.sk2,f.pick2||[]))};
function showSketches(){clear(skG);regs=[];const S=F.filter((x,i)=>x.type==='sketch'&&x!==F[idx]&&(idx<0||i<idx||mode==='sketch'));let L=mode==='sketch'?[]:S.filter(s=>!isUsed(s));
 if(PICK.has(cmd)){const c=S.filter(s=>s.id===f.sk||s.id===f.sk2);if(idx>=0&&cmd!=='loft')L=c;else if(!L.length||cmd==='loft')L=S;for(const s of c)if(!L.includes(s))L.push(s)}else if(cmd&&cmd!=='section')L=[];
 for(const s of L)add(s,planeFor(s));
 if(mode==='sketch')add(f,f.plane);
 function add(s,p){const g=new T.Group();g.applyMatrix4(basis(p));skG.add(g);const R=Sk.regions(s.ents);R.forEach((r,i)=>{const pk=PICK.has(cmd)&&picked(s,i),n=regs.length,m=new T.Mesh(new T.ShapeGeometry(shapes(r)),flatM(pk?'#0a6ebd':'#58a6de',pk?.55:n===hov?.45:.22));m.renderOrder=3;m.userData.r=n;g.add(m);regs.push({s,i,m,key:r.key})});
  s.ents.forEach((e,i)=>{const l=seg(lineP(e),lineM('#0a5a9c'));l.material.depthTest=false;l.renderOrder=4;g.add(l);if(mode==='sketch'&&sel===i&&!tool)for(const o of Sk.outline(e))skG.add(strip(p,o,1.5,'#e07800',5))});
  // まだ閉じていない線の端
  if(mode==='sketch')for(const e of s.ents)if(e.t==='path'&&e.open)for(const q of[e.p[0],e.p[e.p.length-1]]){const m=new T.Mesh(new T.CircleGeometry(3.2/ppm(),12),new T.MeshBasicMaterial({color:'#fff',depthTest:false,transparent:true})),b=new T.Mesh(new T.CircleGeometry(4.6/ppm(),12),new T.MeshBasicMaterial({color:'#0a5a9c',depthTest:false,transparent:true}));b.renderOrder=5;m.renderOrder=6;for(const c of[b,m]){c.position.set(q[0],q[1],0);g.add(c)}}}}
// ---- 寸法 ----
const mid2=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],off2=(a,b,k)=>{const X=b[0]-a[0],Y=b[1]-a[1],l=hyp(X,Y)||1;return[Y/l*k,X/l*k]};
const dimsOf=e=>{if(e.t==='rect')return[{k:'w',v:e.w,p:[e.x+e.w/2,e.y],d:[0,20]},{k:'h',v:e.h,p:[e.x+e.w,e.y+e.h/2],d:[34,0]}];if(e.t==='circle')return[{k:'d',s:'⌀',v:e.r*2,p:[e.x+e.r*.7,e.y+e.r*.7],d:[22,-14]}];if(e.t==='poly')return[{k:'d',s:'⌀',v:e.r*2,p:[e.x,e.y-e.r],d:[0,22]}];
 if(e.t==='slot'){const c=Sk.curves(e),m=Sk.at(c[1],.5);return[{k:'l',v:hyp(e.x2-e.x1,e.y2-e.y1),p:mid2(c[0].a,c[0].b),d:off2(c[0].a,c[0].b,20)},{k:'w',v:e.w,p:m,d:[(m[0]-e.x2)/(e.w/2)*24,-(m[1]-e.y2)/(e.w/2)*20]}]}
 if(e.t==='text')return[{k:'h',s:'高さ ',v:e.h,p:(b=>[(b[0]+b[2])/2,b[1]])(Sk.bounds(e)),d:[0,20]}];
 const C=Sk.curves(e),g=!e.open&&Sk.areaP(Sk.poly(C))<0?-1:1;return C.map((c,s)=>{const m=Sk.at(c,.5);if(c.r)return{k:'R'+s,s:'R',v:c.r,p:m,d:[(m[0]-c.c[0])/c.r*24,-(m[1]-c.c[1])/c.r*18]};const o=off2(c.a,c.b,20*g);return{k:'L'+s,v:Sk.len(c),p:m,d:o}})};
// 1か所の大きさだけを変えた形
function setDim(e,k,v){if(!(v>0))return null;if(e.t==='rect')return{...e,[k]:v};if(e.t==='circle'||e.t==='poly')return{...e,r:v/2};if(e.t==='slot'){if(k==='w')return{...e,w:v};const l=hyp(e.x2-e.x1,e.y2-e.y1)||1;return{...e,x2:e.x1+(e.x2-e.x1)/l*v,y2:e.y1+(e.y2-e.y1)/l*v}}if(e.t==='text')return{...e,h:v};
 const s=+k.slice(1);if(k[0]==='L')return Sk.setLen(e,s,v);const n=e.p.length,a=e.p[s],b=e.p[(s+1)%n],c=hyp(b[0]-a[0],b[1]-a[1])/2;if(v<c-1e-6)return null;const t=Math.asin(Math.min(1,c/v)),big=Math.abs(a[2])>1,p=e.p.map(q=>[...q]);p[s][2]=Math.sign(a[2])*Math.tan((big?PI-t:t)/2);return{...e,p}}
function labels(){noOv();if(mode!=='sketch'||dr)return;const D=f.ents.map(dimsOf),all=tool==='dim'||!['trim','sfil','off'].includes(tool)&&D.reduce((s,d)=>s+d.length,0)<=9;D.forEach((L,i)=>{if(!all&&(i!==sel||tool))return;for(const q of L.slice(0,40)){const b=over(mk('button','lab',(q.s||'')+fx(q.v)),at(f.plane,...q.p),...q.d);b.title='クリックして数字を変える';b.onclick=()=>editDim(i,q.k)}})}
function editDim(i,k){const q=dimsOf(f.ents[i]).find(o=>o.k===k);if(!q)return;noOv();const n=over(mk('input','dim'),at(f.plane,...q.p),...q.d);n.value=fx(q.v);n.setAttribute('aria-label','寸法');let end=false;
 const fin=ok=>{if(end)return;end=true;const v=num(n.value);if(ok&&v>0&&Math.abs(v-q.v)>1e-9){const e=setDim(f.ents[i],k,v);if(e){skMark();f.ents[i]=e}else say('その大きさにはできません。',3000)}all()};n.onkeydown=x=>{x.stopPropagation();if(x.isComposing)return;if(x.key==='Enter')fin(1);if(x.key==='Escape')fin(0)};n.onblur=()=>fin(1);dirty=true;setTimeout(()=>{n.focus();n.select()})}
const skMark=()=>{skU.push(JSON.stringify(f.ents));skY=[]};
// ---- 吸い付き：点は14px、線は7pxで捕まえ、少し余分に動かすまで離さない（カーソルが止まる感じ） ----
const SDEF={on:1,pw:1,nm:1},ss={...SDEF};try{Object.assign(ss,JSON.parse(localStorage.cadSet||'{}'))}catch(e){}
let sn=null;const setSn=s=>{sn=s;dirty=true},SNPT=14,SNLN=7,HOLD=1.7;
const keyPts=e=>{if(e.t==='rect')return[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]].map(q=>[...q,'角']).concat([[e.x+e.w/2,e.y+e.h/2,'中心']]);if(e.t==='circle')return[[e.x,e.y,'中心'],...[[1,0],[0,1],[-1,0],[0,-1]].map(([a,b])=>[e.x+a*e.r,e.y+b*e.r,'円の端'])];if(e.t==='poly')return[[e.x,e.y,'中心'],...Sk.verts(e).map(q=>[...q,'角'])];if(e.t==='slot')return[[e.x1,e.y1,'中心'],[e.x2,e.y2,'中心'],[(e.x1+e.x2)/2,(e.y1+e.y2)/2,'まん中']];if(e.t==='text')return[[e.x,e.y,'中心']];return[...e.p.map((q,i)=>[q[0],q[1],e.open&&(!i||i===e.p.length-1)?'端':'角']),...Sk.curves(e).filter(c=>c.r).map(c=>[...c.c,'中心'])]};
let spC={};
function snapPts(skip=-1){const key=JSON.stringify([skip,f.ents,f.plane.o,f.plane.n]);if(spC.k===key&&spC.v===vw)return spC;const P=[[0,0,'原点']],S=[],ln=c=>{if(!c.r)P.push([...mid2(c.a,c.b),'中点']);S.push(c)},C=[];
 f.ents.forEach((e,i)=>{if(i===skip)return;P.push(...keyPts(e));for(const c of Sk.curves(e)){ln(c);C.push([i,c])}});
 for(let i=0;i<C.length&&C.length<80;i++)for(let j=i+1;j<C.length;j++)if(C[i][0]!==C[j][0])for(const q of Sk.isect(C[i][1],C[j][1]))P.push([...q,'交点']);
 if(vw){const p=f.plane,to=v=>{const d=v.map((q,i)=>q-p.o[i]);return[K.dot(d,p.x),K.dot(d,K.cross(p.n,p.x)),K.dot(d,p.n)]};for(const e of vw.edges){const n=e.pts.length/3,a=to(e.pts.slice(0,3)),b=to(e.pts.slice(-3)),m=to(e.pts.slice((n>>1)*3,(n>>1)*3+3));if([a,b,m].some(q=>Math.abs(q[2])>.01))continue;if(n===2){P.push([a[0],a[1],'角'],[b[0],b[1],'角']);ln(Sk.mkL(a,b))}else if(e.k==='CIRCLE'){const q=to(e.pts.slice((n>>2)*3,(n>>2)*3+3)),w=Sk.arc3(a,q,m);if(w){P.push([...w.c,'中心']);const z=Sk.arc3(a,m,b);S.push(z&&hyp(a[0]-b[0],a[1]-b[1])>1e-3?z:Sk.mkA(w.c,w.r,0,PI*2))}}}}
 return spC={k:key,v:vw,P,S}}
function snap(x,y,o={}){if(!ss.on){setSn(null);return[rd(x),rd(y)]}const k=ppm()/ss.pw,{P,S}=snapPts(o.skip);let b=null,d=1;const L=o.pts?[...o.pts,...P]:P,on=(l,X,Y)=>sn&&sn.l===l&&Math.abs(sn.x-X)<1e-6&&Math.abs(sn.y-Y)<1e-6;
 for(const q of L){const t=hyp(q[0]-x,q[1]-y)*k/(SNPT*(on(q[2],q[0],q[1])?HOLD:1));if(t<d){d=t;b=q}}
 const put=(X,Y,l,g)=>{setSn({x:X,y:Y,l,g,p:at(f.plane,X,Y)});return[X,Y]};if(b)return put(b[0],b[1],b[2]);
 // 前の点から水平・垂直、始めの点とそろう
 let X=null,Y=null,nm='';const near=(a,b)=>Math.abs(a-b)*k<SNLN*(sn&&sn.g?1.3:1);if(o.from){if(near(y,o.from[1])){Y=o.from[1];nm='水平'}else if(near(x,o.from[0])){X=o.from[0];nm='垂直'}}
 if(o.start){if(X==null&&near(x,o.start[0])){X=o.start[0];nm=(nm?nm+'・':'')+'始めの点とそろう'}else if(Y==null&&near(y,o.start[1])){Y=o.start[1];nm=(nm?nm+'・':'')+'始めの点とそろう'}}
 if(X!=null&&Y!=null)return put(X,Y,nm,1);
 if(X!=null||Y!=null){const G=X!=null?Sk.mkL([X,-1e4],[X,1e4]):Sk.mkL([-1e4,Y],[1e4,Y]);let c=null,e=SNPT/k;for(const s of S)for(const q of Sk.isect(s,G)){const t=hyp(q[0]-x,q[1]-y);if(t<e){e=t;c=q}}return c?put(c[0],c[1],nm+'・線の上',1):put(X??rd(x),Y??rd(y),nm,1)}
 d=1e9;for(const c of S){const v=Sk.near(c,[x,y]);let q=v.q;if(!c.r){const l=Sk.len(c);q=Sk.at(c,Math.min(1,rd(v.u*l)/l))}const t=v.d*k,lim=SNLN*(sn&&sn.l==='線の上'?HOLD:1);if(t<lim&&t<d&&v.u>0&&v.u<1){d=t;b=q}}
 if(b)return put(b[0],b[1],'線の上');setSn(null);return[rd(x),rd(y)]}
// ---- 描く道具。e=できる形、ok=決めてよいか、L=数字の欄 [値, 場所, ずらす量] ----
const polar=(a,l,t)=>[a[0]+l*Math.cos(t),a[1]+l*Math.sin(t)],pv=(d,k,v)=>d.lk[k]??v;
const ray2=(d,a)=>{const X=d.q[0]-a[0],Y=d.q[1]-a[1],l=pv(d,'l',hyp(X,Y)),t=d.lk.a!=null?rad(d.lk.a):Math.atan2(Y,X),b=d.lk.l!=null||d.lk.a!=null?polar(a,l,t):[d.q[0],d.q[1]],z=l<1e-6,o=z?[0,-26]:off2(a,b,Math.cos(t)>=-.01?-26:26);return{b,l,L:{l:[l,mid2(a,b),...o],a:[(dg(t)+360)%360,a,z?0:Math.cos(t)>=0?-52:52,z||Math.sin(t)>=0?22:-22]}}};
const TL={
 rect:d=>{const a=d.P[0],X=d.q[0]-a[0],Y=d.q[1]-a[1];if(X)d.sx=Math.sign(X);if(Y)d.sy=Math.sign(Y);const u=d.sx||1,v=d.sy||1,w=pv(d,'w',Math.abs(X)),h=pv(d,'h',Math.abs(Y)),x=u<0?a[0]-w:a[0],y=v<0?a[1]-h:a[1];return{e:{t:'rect',x,y,w,h},ok:w>0&&h>0,L:{w:[w,[x+w/2,a[1]],0,v>0?26:-26],h:[h,[a[0]+u*w,y+h/2],u*48,0]}}},
 crect:d=>{const c=d.P[0],w=pv(d,'w',2*Math.abs(d.q[0]-c[0])),h=pv(d,'h',2*Math.abs(d.q[1]-c[1]));return{e:{t:'rect',x:c[0]-w/2,y:c[1]-h/2,w,h},ok:w>0&&h>0,L:{w:[w,[c[0],c[1]-h/2],0,26],h:[h,[c[0]+w/2,c[1]],48,0]}}},
 circle:d=>{const c=d.P[0],r=2*hyp(d.q[0]-c[0],d.q[1]-c[1]),D=pv(d,'d',sn&&!sn.g?r:rd(r));return{e:{t:'circle',x:c[0],y:c[1],r:D/2},ok:D>0,L:{d:[D,c,0,-28]}}},
 polyo:d=>pol(d,1),polyi:d=>pol(d,0),
 line:d=>{const a=d.P[d.P.length-1],r=ray2(d,a);d.b=r.b;return{e:{t:'path',open:1,p:[...d.P,r.b].map(q=>[q[0],q[1],0])},ok:r.l>1e-6,L:r.L}},
 arc:d=>{if(d.P.length<2){const r=ray2(d,d.P[0]);d.b=r.b;return{e:{t:'path',open:1,p:[[...d.P[0],0],[...r.b,0]]},ok:r.l>1e-6,L:r.L}}const[a,b]=d.P,c=hyp(b[0]-a[0],b[1]-a[1])/2,s=Math.sign((b[0]-a[0])*(d.q[1]-a[1])-(b[1]-a[1])*(d.q[0]-a[0]))||1,A=Sk.arc3(a,d.q,b);let k=A?Sk.kOf(A):0;if(d.lk.r!=null){if(d.lk.r<c-1e-6)return{e:null,ok:false,L:{r:[d.lk.r,d.q,0,-28]}};const t=Math.asin(Math.min(1,c/d.lk.r));k=-s*Math.tan((Math.abs(k)>1?PI-t:t)/2)}const C=Sk.bul(a,b,k);return{e:{t:'path',open:1,p:[[...a,k],[...b,0]]},ok:Math.abs(k)>1e-4,L:{r:[C.r||0,Sk.at(C,.5),0,s>0?-26:26]}}},
 slot:d=>{if(d.P.length<2){const r=ray2(d,d.P[0]);d.b=r.b;return{e:{t:'path',open:1,p:[[...d.P[0],0],[...r.b,0]]},ok:r.l>1e-6,L:r.L}}const[a,b]=d.P,l=hyp(b[0]-a[0],b[1]-a[1]),D=2*Math.abs((b[0]-a[0])*(d.q[1]-a[1])-(b[1]-a[1])*(d.q[0]-a[0]))/l,w=pv(d,'w',sn&&!sn.g?D:rd(D));return{e:{t:'slot',x1:a[0],y1:a[1],x2:b[0],y2:b[1],w},ok:w>0,L:{w:[w,b,52,0]}}},
 off:d=>{const e=f.ents[d.i],C=Sk.curves(e);let m=1e9,sd=1;for(const c of C){const v=Sk.near(c,d.q);if(v.d<m){m=v.d;const u=Math.min(.999,Math.max(.001,v.u)),a=Sk.at(c,u-.001),b=Sk.at(c,u+.001);sd=(b[0]-a[0])*(d.q[1]-a[1])-(b[1]-a[1])*(d.q[0]-a[0])>0?-1:1}}if(!e.open)sd=Sk.inP(Sk.poly(C),d.q)?-1:1;if(d.lk.o!=null&&d.lk.o<0)sd=-1;const v=Math.abs(pv(d,'o',rd(m,.5))),r=v?Sk.offset(e,v*sd):null;return{e:r,ok:!!r,L:{o:[v,d.q,54,-14]}}},
 sfil:d=>{const e=f.ents[d.i],r=pv(d,'r',d.r0),n=r>0?Sk.round(e,d.v,r):null,c=keyPt(e,d.v);return{e:n,ok:!!n,L:{r:[r,c,48,-24]}}}};
const keyPt=(e,i)=>{const p=Sk.toPath(e).p[i];return[p[0],p[1]]};
const pol=(d,m)=>{const c=d.P[0],X=d.q[0]-c[0],Y=d.q[1]-c[1],n=Math.round(Math.max(3,Math.min(40,pv(d,'n',d.n||6)))),D=pv(d,'d',rd(2*hyp(X,Y)));d.n=n;return{e:{t:'poly',x:c[0],y:c[1],r:D/2,n,a:rad(rd(dg(Math.atan2(Y,X)),15)),m},ok:D>0,L:{d:[D,c,0,-28],n:[n,c,0,28]}}};
const LB={w:'横',h:'縦',d:'直径',l:'長さ',a:'角度',r:'半径',n:'角の数',o:'はば'},NEED={rect:2,crect:2,circle:2,polyo:2,polyi:2,arc:3,slot:3,off:2,sfil:2},DRAW=new Set([...Object.keys(NEED),'line']);
let rLast=3;
function startDraw(p,x){sel=-1;sv=null;dr={t:tool,P:[p],q:p,lk:{},in:[],...x};fields();drawing();guideUp()}
function fields(){noOv();dr.lk={};dr.in=[];const L=TL[dr.t](dr).L,one=Object.keys(L).length<2&&dr.t!=='off'&&dr.t!=='sfil';for(const k in L){const w=mk('label','dm'),n=mk('input','dim');if(!one&&dr.t!=='rect'&&dr.t!=='crect')w.append(mk('i','',LB[k]));w.append(n);over(w,at(f.plane,...L[k][1]));n.setAttribute('aria-label',dr.t==='slot'&&k==='w'?'幅':LB[k]);n.dataset.d=k;n.w=w;n.oninput=()=>{const v=num(n.value);if(v>0||k==='a'&&isFinite(v)||k==='o'&&v)dr.lk[k]=v;else delete dr.lk[k];drawing()};
  n.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&Object.keys(dr.lk).length===0){e.preventDefault();e.stopPropagation();return backDraw()}e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();commit()}if(e.key==='Escape')stopDraw();if(e.key==='Tab'){e.preventDefault();const i=dr.in.indexOf(n),q=dr.in[(i+(e.shiftKey?dr.in.length-1:1))%dr.in.length];q.focus();q.select()}};dr.in.push(n)}setTimeout(()=>dr&&dr.in[0]&&dr.in[0].focus())}
function moveDraw(p){dr.q=p;drawing()}
function drawing(){clear(pvG);const g=TL[dr.t](dr);dr.g=g;if(g.e){for(const o of Sk.outline(g.e))pvG.add(strip(f.plane,o,1,'#e07800',6))}if(dr.t==='slot'&&dr.P.length>1)pvG.add(strip(f.plane,dr.P,.6,'#7a858d',6));
 for(const n of dr.in){const k=n.dataset.d,o=ovs.find(x=>x.el===n.w),q=g.L[k];if(!q||!o)continue;if(dr.lk[k]==null){n.value=fx(q[0]);if(document.activeElement===n)n.select()}Object.assign(o,{p:at(f.plane,...q[1]),dx:q[2],dy:q[3]})}dirty=true}
const r6=v=>Math.round(v*1e6)/1e6,cln=e=>{const o={};for(const k in e)o[k]=k==='p'?e.p.map(q=>[r6(q[0]),r6(q[1]),q[2]||0]):typeof e[k]==='number'&&k!=='a'?r6(e[k]):e[k];return o};
function addEnt(e){skMark();drew=true;f.ents=Sk.join([...f.ents,cln(e)])}
function commit(){const g=TL[dr.t](dr),t=dr.t;if(t==='line'){if(!g.ok)return stopDraw();const s=dr.P[0],b=dr.b;if(dr.P.length>2&&hyp(b[0]-s[0],b[1]-s[1])<1e-4){const p=dr.P.map(q=>[q[0],q[1],0]);dr=null;addEnt({t:'path',p});return endDraw()}dr.P.push(b);dr.q=b;fields();return drawing()}
 if(!g.ok)return;if(dr.P.length<NEED[t]-1){dr.P.push(dr.b);dr.q=dr.b;fields();return drawing()}
 drew=true;if(t==='sfil'){rLast=g.L.r[0];skMark();f.ents[dr.i]=cln(g.e)}else if(t==='off'){skMark();const{k,...e}=g.e;f.ents.push(cln(e))}else addEnt(g.e);endDraw()}
function backDraw(){if(dr.t==='line'&&dr.P.length>1||NEED[dr.t]>2&&dr.P.length>1){dr.P.pop();dr.q=dr.P[dr.P.length-1];fields();drawing()}else{dr=null;endDraw()}}
function stopDraw(){const d=dr;dr=null;if(d&&d.t==='line'&&d.P.length>1)addEnt({t:'path',open:1,p:d.P.map(q=>[q[0],q[1],0])});endDraw()}
function endDraw(){dr=null;sn=null;clear(pvG);all();cv.focus({preventScroll:true})}
const snOpt=()=>dr?dr.t==='line'?{from:dr.P[dr.P.length-1],start:dr.P.length>1?dr.P[0]:null,pts:dr.P.map((q,i)=>[q[0],q[1],i?'角':'始めの点'])}:(dr.t==='arc'||dr.t==='slot')&&dr.P.length<2?{from:dr.P[0]}:{}:{};
// ---- 面を選ぶ・スケッチに入る ----
const NM={sketch:'スケッチ',extrude:'押し出し',revolve:'回転',loft:'ロフト',hole:'穴',fillet:'フィレット',chamfer:'面取り',shell:'シェル',press:'プレス/プル',plane:'平面',rpat:'矩形状パターン',cpat:'円形状パターン',mirror:'ミラー',measure:'計測',section:'断面解析'};
const nameOf=x=>NM[x.type]+(F.filter(q=>q.type===x.type).indexOf(x)+1||'');
const OP=[{k:'XY 平面（床）',o:[0,0,0],x:[1,0,0],n:[0,0,1]},{k:'XZ 平面（正面）',cx:-20,o:[0,0,0],x:[1,0,0],n:[0,-1,0]},{k:'YZ 平面（右横）',o:[0,0,0],x:[0,1,0],n:[1,0,0]}];let hp=null;
const plList=()=>[...OP.map((p,i)=>({p,k:p.k,id:i,c:[p.cx||20,20],s:36})),...F.slice(0,cmd==='plane'&&idx>=0?idx:F.length).filter(x=>x.type==='plane'&&planes[x.id]).map(x=>({p:planes[x.id],k:nameOf(x),id:'p'+x.id,pl:x.id,...spot(planes[x.id])}))];
// 平面を見せる場所：立体か、描いてある絵のまわり
const spot=p=>{let B=vw&&vw.box;if(!B){const P=F.filter(x=>x.type==='sketch').flatMap(x=>x.ents.flatMap(e=>{const b=Sk.bounds(e),q=planeFor(x);return[arr(at(q,b[0],b[1])),arr(at(q,b[2],b[3]))]}));if(!P.length)return{c:[20,20],s:40};B=[Math.min,Math.max].map(g=>[0,1,2].map(i=>g(...P.map(q=>q[i]))))}const[lo,hi]=B,c=lo.map((l,i)=>(l+hi[i])/2-p.o[i]),y=K.cross(p.n,p.x);return{c:[K.dot(c,p.x),K.dot(c,y)],s:Math.max(24,hyp(...hi.map((h,i)=>h-lo[i]))*.8)}};
const planeM=(q,o,dt=true)=>{const m=new T.Mesh(new T.PlaneGeometry(q.s,q.s).translate(...q.c,0),flatM('#f0a030',o));m.material.depthTest=dt;m.applyMatrix4(basis(q.p));return m};
function showPlanes(){clear(plG);const ch=mode==='plane'||cmd==='plane'&&!f.plane;if(!ch){if(mode==='solid'&&!cmd)for(const q of plList())if(q.pl&&!F.some(x=>x.plane&&x.plane.pl===q.pl))plG.add(planeM(q,.22));return}
 for(const q of plList()){const on=hp===q.id,m=planeM(q,on?.75:guide&&les<2&&q.id===0&&!Q()?.55:.28);m.userData.q=q;plG.add(m);if(!vw||on||q.pl)over(mk('span','lab',q.k),at(q.p,...q.c)).style.pointerEvents='none'}}
const faceAt=(x,y)=>{if(!mesh||!vw)return null;const h=aim(x,y).intersectObject(mesh)[0];if(!h)return null;const i=h.faceIndex*3,g=vw.faces.find(q=>i>=q.start&&i<q.start+q.count);return g&&{g,p:arr(h.point),d:h.distance}};
const facePlane=h=>{const n=h.g.n;return{o:n.map(v=>v*K.dot(h.p,n)),x:K.sideX(n),n,f:K.frac(base,h.p,n)}};
function planeAt(x,y){const a=aim(x,y).intersectObjects(plG.children)[0],b=faceAt(x,y);if(b&&b.g.n&&(!a||b.d<a.distance+.01))return{face:b};return a&&a.object.userData.q?{q:a.object.userData.q}:null}
const planeRef=p=>{if(p.face)return facePlane(p.face);const{o,x,n}=p.q.p;return{o,x,n,...(p.q.pl?{pl:p.q.pl}:{})}};
function enterSketch(sk,i){f=sk;idx=i;mode='sketch';tool=null;cmd=null;sel=-1;sv=null;skU=[];skY=[];hp=null;hf=null;f.ents.forEach((e,j)=>e.k=j);const p=f.plane;let c=at(p,30,20),h=45;if(f.ents.length){const a=f.ents.map(Sk.bounds),l=Math.min(...a.map(q=>q[0])),b=Math.min(...a.map(q=>q[1])),r=Math.max(...a.map(q=>q[2])),t=Math.max(...a.map(q=>q[3]));c=at(p,(l+r)/2,(b+t)/2);h=Math.max(20,(t-b)*.9,(r-l)*.6)}else if(p.f!=null||p.pl){const [q,z]=fitBox();c=q;h=z}else if(Q()&&Quiz.view){const v=Quiz.view(p);if(v){c=v[0];h=v[1]}}
 fly(quat(p.x,p.n),c,h);all()}
function finishSketch(){if(dr)stopDraw();const s=f,i=idx,mp=new Map();s.ents.forEach((e,j)=>{if(e.k!=null&&!mp.has(e.k))mp.set(e.k,j);delete e.k});mode='solid';tool=null;f=null;idx=-1;$('#dlg').hidden=true;$('#dlg').innerHTML='';if(s.ents.length||i>=0&&isUsed(s))put(s,i,i>=0?follow(F[i],s,mp):null);else if(i>=0)remove(i);else rebuild();goHome()}
// スケッチを直したあとも、選んであった所が同じ所を指すようにする
function follow(o,s,mp){const old=Sk.regions(o.ents),R=Sk.regions(s.ents),has=(r,p)=>(r.text||[r.P]).some(P=>Sk.inP(P[0],p)&&!P.slice(1).some(h=>Sk.inP(h,p)));
 const fix=pick=>{const out=[];for(const k of pick){let n=typeof k==='number'?mp.get(k):'r:'+k.slice(2).split(',').map(q=>{const m=/^(\d+)(.*)$/.exec(q);return mp.has(+m[1])?mp.get(+m[1])+m[2]:''}).filter(Boolean).sort().join(),L=n!=null&&n!=='r:'?Sk.find(s.ents,[n]):[];if(!L.length)L=Sk.find(o.ents,[k]).map(j=>R.findIndex(r=>has(r,old[j].ip))).filter(j=>j>=0);out.push(...L.map(j=>R[j].key))}return[...new Set(out)]};
 return x=>x.sk!==s.id&&x.sk2!==s.id?x:{...x,...(x.sk===s.id?{pick:fix(x.pick)}:{}),...(x.sk2===s.id?{pick2:fix(x.pick2)}:{}),...(x.sk===s.id&&Array.isArray(x.ax)?{ax:mp.has(x.ax[0])?[mp.get(x.ax[0]),x.ax[1]]:'y'}:{})}}
// ---- 履歴に入れる ----
const mark=()=>{U.push(JSON.stringify(F));if(U.length>200)U.shift();Y=[]};
function put(x,i,g){mark();F=F.slice();if(i>=0){F[i]=x;if(g)F=F.map(g)}else F.push(x);rebuild()}
function swap(a,b){if(mode==='sketch'){const u=a===U,A=u?skU:skY;if(dr){if(u)backDraw();return}if(A.length){(u?skY:skU).push(JSON.stringify(f.ents));f.ents=JSON.parse(A.pop());sel=-1;sv=null;all()}return}if(!a.length)return;if(cmd||mode==='plane')cancel();if(a===U&&brk&&U.length<=brk){cfile='';brk=0;title()}b.push(JSON.stringify(F));F=JSON.parse(a.pop());sel=-1;rebuild()}
// ---- コマンドの部品 ----
const fl=(k,l,v)=>`<label>${l}<input data-i="${k}" type="text" inputmode="decimal" value="${v}" autocomplete="off"></label>`,Pt=t=>`<p>${t}</p>`;
const se=(k,l,o,v)=>`<label>${l}<select data-s="${k}">${o.map(([a,b])=>`<option value="${a}"${String(a)===String(v)?' selected':''}>${b}</option>`).join('')}</select></label>`;
const opSel=()=>se('op','操作',hasB?[['join','結合（足す）'],['cut','切り取り（けずる）'],['int','交差（重なりだけ残す）']]:[['new','新規ボディ']],f.op);
const upTo=()=>F.slice(0,idx>=0?idx:F.length);
const autoPick=()=>{const S=F.filter(x=>x.type==='sketch'),s=S.filter(x=>!isUsed(x)).pop()||S[S.length-1],R=Sk.regions(s.ents);return[s,R.length===1?[R[0].key]:[]]};
// 回す軸のおすすめ：まっすぐな1本線、なければ形が片側にある方の軸
const autoAx=s=>{const i=s.ents.findIndex(e=>e.t==='path'&&e.open&&e.p.length===2&&!e.p[0][2]);if(i>=0)return[i,0];const B=s.ents.map(Sk.bounds),lo=k=>Math.min(...B.map(b=>b[k])),hi=k=>Math.max(...B.map(b=>b[k+2]));return lo(0)>-1e-6||hi(0)<1e-6?'y':lo(1)>-1e-6||hi(1)<1e-6?'x':'y'};
const SRC=new Set(['extrude','revolve','loft','hole','rpat','cpat']),srcL=()=>upTo().filter(x=>(SRC.has(x.type)||x.type==='mirror'&&!x.all)&&!errs[x.id]);
const srcUI=()=>`<div class="src">${srcL().map(x=>`<label><input type="checkbox" data-src="${x.id}"${f.src.includes(x.id)?' checked':''}><span>${nameOf(x)}</span></label>`).join('')}</div>`;
const srcD=s0=>{const L=srcL(),x=F[s0];return L.includes(x)?[x.id]:L.length>1?[L[L.length-1].id]:L.map(q=>q.id)};
const SCREW={M2:[2.4,4.4,2.2,4],'M2.5':[2.9,5,2.7,5],M3:[3.4,6.5,3.3,6],M4:[4.5,8,4.4,8],M5:[5.5,9.5,5.4,10]};
const fkey=g=>({n:g.n,c:g.c}),sameF=(a,b)=>K.dot(a.n,b.n)>.999&&hyp(...a.c.map((v,i)=>v-b.c[i]))<.02,facePt=q=>vw.box[0].map((l,i)=>l+q.c[i]*(vw.box[1][i]-l));
const AXN=[['X','X（赤・左右）'],['Y','Y（緑・前後）'],['Z','Z（上下）']];
const ghost=(g,c,dt)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,transparent:true,opacity:.5,side:T.DoubleSide,depthTest:dt}));m.renderOrder=5;pvG.add(m);return m};
const rangeOf=p=>{if(f.thr&&base){const[lo,hi]=K.span(base,p.n),k=K.dot(p.o,p.n);return f.sym?[lo-k-1,hi-k+1]:f.d<0?[Math.min(-.1,lo-k-1),0]:[0,Math.max(.1,hi-k+1)]}const d=f.d;return f.sym?[-Math.abs(d)/2,Math.abs(d)/2]:d<0?[d,0]:[0,d]};
// 点線の軸（平面の上の2点）
const axLine=(p,a,b,c,w)=>{const L=hyp(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/L,(b[1]-a[1])/L],s=9/ppm(),n=Math.min(200,Math.ceil(L/s/1.6));for(let i=0;i<n;i++){const t=i*s*1.6;pvG.add(strip(p,[[a[0]+u[0]*t,a[1]+u[1]*t],[a[0]+u[0]*Math.min(L,t+s),a[1]+u[1]*Math.min(L,t+s)]],w,c,6))}};
const axList=()=>{const s=F.find(x=>x.id===f.sk),R=1.4*view.h,o=[{a:'x',p:[[-R,0],[R,0]]},{a:'y',p:[[0,-R],[0,R]]}];s.ents.forEach((e,i)=>Sk.curves(e).forEach((c,j)=>{if(!c.r)o.push({a:[i,j],p:[c.a,c.b]})}));return o};
let ha=null;
const axAt=(x,y)=>{const s=F.find(q=>q.id===f.sk);if(!s)return null;const p=planeFor(s),q=on2(p,x,y);if(!q)return null;let b=null,d=9/ppm();for(const l of axList().reverse()){const v=Sk.near(Sk.mkL(...l.p),q);if(v.d<d-1e-6){d=v.d;b=l}}return b};
const pickReg=(x,y)=>{const n=regAt(x,y);if(n<0)return false;const r=regs[n];if(f.sk!==r.s.id){f.sk=r.s.id;f.pick=[]}const L=Sk.find(r.s.ents,f.pick),R=Sk.regions(r.s.ents);f.pick=(L.includes(r.i)?L.filter(v=>v!==r.i):[...L,r.i]).map(i=>R[i].key);return true};
const overReg=(x,y)=>{const n=regAt(x,y);if(n!==hov){hov=n;showSketches();dirty=true}return n>=0?'pointer':'default'};
const overEdge=(x,y,ok=()=>true)=>{let n=edgeAt(x,y);if(n>=0&&!ok(vw.edges[n]))n=-1;if(n!==he){he=n;hl()}return n>=0?'pointer':'default'};
const overFace=(x,y)=>{const h=faceAt(x,y);lit(h&&h.g.n?h.g:null);return h?h.g.n?'pointer':'not-allowed':'default'};
// 面のまわりの角
const rim=g=>{const S=new Set();for(let i=g.start;i<g.start+g.count;i++){const j=vw.idx[i]*3;S.add([0,1,2].map(k=>Math.round(vw.pos[j+k]*500)).join())}return vw.edges.filter(e=>{for(let j=0;j<e.pts.length;j+=3)if(!S.has([0,1,2].map(k=>Math.round(e.pts[j+k]*500)).join()))return false;return true})};
const edgeCmd=(w,r)=>({live:1,nw:()=>({r,edges:[]}),ok:()=>f.edges.length&&f.r>0,ui:()=>Pt(f.edges.length?`${f.edges.length}本の角を選びました。もう一度クリックすると外れます。`:`${w}角の線をクリックします。面をクリックすると、まわりの角をまとめて選べます。`)+fl('r',cmd==='fillet'?'半径 mm':'距離 mm',fx(f.r)),
 over(x,y){const c=overEdge(x,y);if(he>=0){lit(null);return c}return overFace(x,y)==='pointer'?'pointer':'default'},
 click(x,y){const n=edgeAt(x,y);let L=[];if(n>=0)L=[vw.edges[n]];else{const h=faceAt(x,y);if(!h||!h.g.n)return;L=rim(h.g)}if(!L.length)return;const all=L.every(e=>f.edges.some(q=>sameE(q,e.rel)));for(const e of L){const i=f.edges.findIndex(q=>sameE(q,e.rel));if(all)f.edges.splice(i,1);else if(i<0)f.edges.push(e.rel)}dialog();preview()}});
const circOf=e=>{const n=e.pts.length/3,q=i=>V3(e.pts.slice(i*3,i*3+3)),a=q(0),b=q(n/3|0),c=q(n*2/3|0),u=b.clone().sub(a),v=c.clone().sub(a),w=u.clone().cross(v),l=w.lengthSq();if(l<1e-12)return null;const o=a.clone().add(w.clone().cross(u).multiplyScalar(v.lengthSq()).add(v.clone().cross(w).multiplyScalar(u.lengthSq())).multiplyScalar(1/(2*l)));return{o,n:w.normalize(),r:o.distanceTo(a)}};
// ---- コマンド：nw=始めの数字、ok=OKを押せるか、ui=右のパネル、set=選んだとき、pv=見本、live=計算して見せる ----
const CM={
 extrude:{sk:1,nw:h=>{const[s,p]=autoPick();return{sk:s.id,pick:p,d:10,op:h?'join':'new'}},ok:()=>f.pick.length&&(f.thr||f.d),
  ui:()=>Pt(f.pick.length?f.pick.length+'か所を押し出します。青い所をクリックすると、選び直せます。':'押し出す所（青い所）をクリックします。')+se('sym','方向',[[0,'片側'],[1,'対称（両側に同じだけ）']],f.sym?1:0)+(hasB?se('thr','範囲',[[0,'距離'],[1,'すべて（つき抜ける）']],f.thr?1:0):'')+(f.thr?f.sym?'':'<div class="r"><button data-a="flip">向きを反対にする</button></div>':fl('d',f.sym?'全体 mm':'距離 mm',fx(f.d)))+opSel()+(f.thr||f.sym?'':Pt('数字の前に - を付けると、反対向きになります。')),
  set(k,v){if(k==='op'){f.op=v;touched=true;return}f[k]=+v;if(k==='thr'&&+v){f.op='cut';touched=true;const p=planeFor(F.find(x=>x.id===f.sk)),c=vw.box[0].map((l,i)=>(l+vw.box[1][i])/2-p.o[i]);f.d=(K.dot(c,p.n)<0?-1:1)*Math.max(1,Math.abs(f.d))}return 1},flip(){f.d=-f.d},
  pv(){const s=F.find(x=>x.id===f.sk);if(!s)return;const p=planeFor(s);if(!touched&&hasB){f.op=f.d<0&&p.f!=null&&!f.sym?'cut':'join';const o=$('#dlg [data-s=op]');if(o)o.value=f.op}const[a,b]=rangeOf(p),L=Sk.find(s.ents,f.pick),R=Sk.regions(s.ents);if(b-a>1e-6)for(const i of L){const g=new T.ExtrudeGeometry(shapes(R[i]),{depth:b-a,bevelEnabled:false});g.translate(0,0,a);ghost(g,f.op==='cut'?'#d8443a':'#3f9be0',f.op!=='cut').applyMatrix4(basis(p))}
   if(L.length&&!f.thr){const r=R[L[0]],B=[0,1].map(k=>{const v=r.P[0].map(q=>q[k]);return(Math.min(...v)+Math.max(...v))/2}),ins=Sk.inP(r.P[0],B)&&!r.P.slice(1).some(h=>Sk.inP(h,B));arrow(at(p,...(ins?B:r.ip),f.sym?Math.abs(f.d)/2:f.d),p.n,f.sym?1:Math.sign(f.d)||1)}},
  over:(x,y)=>nearTip(x,y)?'grab':overReg(x,y),click(x,y){if(pickReg(x,y)){showSketches();dialog();preview();focus1()}}},
 revolve:{sk:1,live:1,nw:h=>{const[s,p]=autoPick();return{sk:s.id,pick:p,ax:autoAx(s),ang:360,op:h?'join':'new'}},ok:()=>f.pick.length&&f.ax!=null&&f.ang,
  ui:()=>Pt(f.pick.length?'オレンジの点線が、回す軸です。スケッチの線をクリックして選ぶこともできます。':'回す形（青い所）をクリックします。')+se('ax','軸',[['y','たての軸（原点を通る）'],['x','よこの軸（原点を通る）'],...(Array.isArray(f.ax)?[['l','クリックした線']]:[])],Array.isArray(f.ax)?'l':f.ax)+fl('ang','角度 °',fx(f.ang))+opSel(),
  set(k,v){if(k==='op'){f.op=v;touched=true}else if(v!=='l'){f.ax=v;return 1}},
  pv(){const s=F.find(x=>x.id===f.sk);if(!s)return;const p=planeFor(s),a=K.axis(s.ents,f.ax);if(a){const[A,B]=a,l=hyp(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/l,(B[1]-A[1])/l],R=Array.isArray(f.ax)?l*.25:view.h*.9,e=Array.isArray(f.ax)?[[A[0]-u[0]*R,A[1]-u[1]*R],[B[0]+u[0]*R,B[1]+u[1]*R]]:[[-u[0]*R,-u[1]*R],[u[0]*R,u[1]*R]];axLine(p,...e,'#e07800',1.6)}if(ha)pvG.add(strip(p,ha.p,2.4,'#e07800',7))},
  over(x,y){const a=axAt(x,y),k=JSON.stringify(a&&a.a);if(k!==JSON.stringify(ha&&ha.a)){ha=a;clear(pvG);CM.revolve.pv();dirty=true}if(a){if(hov>=0){hov=-1;showSketches()}return'pointer'}return overReg(x,y)},
  click(x,y){const a=axAt(x,y);if(a){f.ax=a.a;dialog();preview()}else if(pickReg(x,y)){if(!Array.isArray(f.ax)||!K.axis(F.find(q=>q.id===f.sk).ents,f.ax))f.ax=autoAx(F.find(q=>q.id===f.sk));showSketches();dialog();preview()}}},
 loft:{sk:1,live:1,nw:h=>{const S=F.filter(x=>x.type==='sketch'),L=S.filter(x=>!isUsed(x)).slice(-2),o={sk:null,pick:[],sk2:null,pick2:[],op:h?'join':'new'};if(L.length===2)L.forEach((s,i)=>{const R=Sk.regions(s.ents);if(R.length===1){o[i?'sk2':'sk']=s.id;o[i?'pick2':'pick']=[R[0].key]}});return o},ok:()=>f.pick.length&&f.pick2.length,
  ui:()=>Pt(f.pick.length&&f.pick2.length?'2つの形をつなぎます。別の形をクリックすると、選び直せます。':f.pick.length||f.pick2.length?'もう1つの、はなれた面の形をクリックします。':'つなぐ形を、2つクリックします。別々の高さの面に描いておきます。')+opSel(),set(k,v){f.op=v},
  over:overReg,click(x,y){const n=regAt(x,y);if(n<0)return;const r=regs[n],id=r.s.id;if(f.sk===id&&f.pick.length)f.pick=f.pick.includes(r.key)?[]:[r.key];else if(f.sk2===id&&f.pick2.length)f.pick2=f.pick2.includes(r.key)?[]:[r.key];else if(!f.pick.length){f.sk=id;f.pick=[r.key]}else{f.sk2=id;f.pick2=[r.key]}if(!f.pick.length)f.sk=null;if(!f.pick2.length)f.sk2=null;showSketches();dialog();preview()}},
 hole:{nw:()=>({p:null,n:null,f:null,dia:5,depth:null}),ok:()=>f.p&&f.dia>0&&(f.depth==null||f.depth>0),
  ui(){if(!f.p)return Pt('穴をあける面をクリックします。');const p=facePos(),c=f.ct||'s';return se('sc','ねじ',[['','決めない'],...Object.keys(SCREW).map(k=>[k,k+' のねじを通す'])],f.sc||'')+se('ct','穴の形',[['s','単純（まっすぐ）'],['b','ざぐり（頭が入る）'],['k','皿もみ（皿ねじ用）']],c)+fl('dia','直径 mm',fx(f.dia))+(c==='b'?fl('d2','上の直径',fx(f.d2))+fl('h2','上の深さ',fx(f.h2)):c==='k'?fl('d2','皿の直径',fx(f.d2)):'')+se('thr','深さ',[[1,'すべて（通す）'],[0,'距離で決める']],f.depth==null?1:0)+(f.depth==null?'':fl('depth','距離 mm',fx(f.depth)))+fl('u','横の位置',fx(p[0]))+fl('v','縦の位置',fx(p[1]))+Pt('別の所をクリックすると、穴が動きます。')},
  set(k,v){if(k==='thr')f.depth=v==='1'?null:5;else{if(k==='ct')f.ct=v;if(k==='sc')f.sc=v;const s=SCREW[f.sc];if(s)f.dia=s[0];if(f.ct==='b'){f.d2=s?s[1]:f.dia*2;f.h2=s?s[2]:f.dia}if(f.ct==='k')f.d2=s?s[3]:f.dia*2;if(f.ct==='s')delete f.ct}return 1},
  num(k,v){if(k==='u'||k==='v'){if(isFinite(v)){const q=facePos();q[k==='u'?0:1]=v;f.p=arr(at(facePl(),...q))}}else{f[k]=isFinite(v)?v:0;if(k==='dia'||k==='d2'||k==='h2')if(f.sc){f.sc='';const e=$('#dlg [data-s=sc]');if(e)e.value=''}}},
  pv(){if(!f.p||!vw)return;const n=V3(f.n),[a,z]=K.span(base,f.n),h=f.depth==null?z-a+1:f.depth;if(!(f.dia>0&&h>0))return;const c=(r1,r2,h,y)=>{const m=ghost(new T.CylinderGeometry(r1,r2,h,32),'#d8443a',false);m.quaternion.setFromUnitVectors(V3([0,1,0]),n);m.position.copy(V3(f.p)).addScaledVector(n,y-h/2)};c(f.dia/2,f.dia/2,h,0);if(f.ct==='b'&&f.h2>0)c(f.d2/2,f.d2/2,f.h2,.02);if(f.ct==='k'&&f.d2>f.dia)c(f.d2/2,f.dia/2,(f.d2-f.dia)/2,.02)},
  over(x,y){const h=faceAt(x,y);lit(h&&h.g.n?h.g:null);let c=h?h.g.n?'crosshair':'not-allowed':'default';const s=h&&h.g.n?faceMid(h,x,y):null;if(s||sn)setSn(s);return s?'none':c},
  click(x,y){const h=faceAt(x,y);if(!h)return;if(!h.g.n)return say('穴は、平らな面にあけられます。',3000);const first=!f.p,s=faceMid(h,x,y),p=facePlane(h),o=(s?arr(s.p):h.p).map((v,i)=>v-p.o[i]),u=[K.dot(o,p.x),K.dot(o,K.cross(p.n,p.x))].map(v=>s?v:rd(v));f.p=arr(at(p,...u));f.n=p.n;f.f=p.f;dialog();preview();first&&focus1()}},
 fillet:edgeCmd('丸めたい',3),chamfer:edgeCmd('ななめに落としたい',1),
 shell:{live:1,nw:()=>({t:2,faces:[]}),ok:()=>f.faces.length&&f.t>0,ui:()=>Pt(f.faces.length?`${f.faces.length}つの面を開けて、中をくり抜きます。`:'開ける面をクリックします。')+fl('t','厚み mm',fx(f.t)),over:overFace,
  click(x,y){const h=faceAt(x,y);if(!h)return;if(!h.g.n)return say('平らな面を選んでください。',3000);const i=f.faces.findIndex(q=>sameF(q,h.g));if(i>=0)f.faces.splice(i,1);else f.faces.push(fkey(h.g));dialog();preview();focus1()}},
 press:{live:1,nw:()=>({face:null,d:5}),ok:()=>f.face&&f.d,ui:()=>f.face?Pt('矢印を引っぱるか、数字を入れます。- を付けると、へこみます。')+fl('d','距離 mm',fx(f.d)):Pt('動かす平らな面をクリックします。'),
  pv(){if(f.face)arrow(V3(facePt(f.face)).addScaledVector(V3(f.face.n),f.d),f.face.n,Math.sign(f.d)||1)},over:(x,y)=>nearTip(x,y)?'grab':overFace(x,y),
  click(x,y){const h=faceAt(x,y);if(!h)return;if(!h.g.n)return say('平らな面を選んでください。',3000);f.face=fkey(h.g);dialog();preview();focus1()}},
 plane:{nb:1,nw:()=>({plane:null,d:20}),ok:()=>f.plane&&f.d,ui:()=>f.plane?Pt('元の面から、この長さだけはなれた所に作ります。')+fl('d','オフセット mm',fx(f.d)):Pt('元にする面をクリックします。立体の平らな面も選べます。'),
  pv(){noOv();showPlanes();if(!f.plane)return;const p=f.plane.pl&&planes[f.plane.pl]||f.plane,q={p:{...p,o:K.add(p.o,p.n,f.d||0)},...spot(p)};pvG.add(planeM(q,.5));arrow(at(q.p,...q.c),p.n,Math.sign(f.d)||1)},
  over(x,y){if(f.plane)return nearTip(x,y)?'grab':'default';const p=planeAt(x,y),n=p&&p.q?p.q.id:null;if(n!==hp){hp=n;noOv();showPlanes();dirty=true}lit(p&&p.face?p.face.g:null);return p?'pointer':'default'},
  click(x,y){if(f.plane)return;const p=planeAt(x,y);if(!p)return;f.plane=planeRef(p);hp=null;lit(null);dialog();preview();focus1()}},
 rpat:{live:1,nw:(h,s)=>({src:srcD(s),a:'X',n1:2,s1:10,b:'Y',n2:1,s2:10}),ok:()=>f.src.length&&f.n1>=1&&f.n2>=1&&f.n1*f.n2>1,ui:()=>Pt('並べる作業を選びます。')+srcUI()+se('a','方向1',AXN,f.a)+fl('n1','数',fx(f.n1))+fl('s1','間隔 mm',fx(f.s1))+se('b','方向2',AXN,f.b)+fl('n2','数',fx(f.n2))+fl('s2','間隔 mm',fx(f.s2))+Pt('間隔に - を付けると、反対向きに並びます。'),set(k,v){f[k]=v}},
 cpat:{live:1,nw:(h,s)=>({src:srcD(s),ax:null,n:6,ang:360}),ok:()=>f.src.length&&f.n>=2,ui:()=>Pt('並べる作業を選びます。軸は、丸いふちをクリックしても選べます。')+srcUI()+se('axk','軸',[['Z','Z（原点を通る上下）'],['X','X（原点を通る左右）'],['Y','Y（原点を通る前後）'],...(f.axk==='l'?[['l','クリックした丸の中心']]:[])],f.axk||'Z')+fl('n','数',fx(f.n))+fl('ang','全体の角度 °',fx(f.ang)),
  set(k,v){if(v==='l')return;f.axk=v;f.ax=v==='Z'?null:{o:[0,0,0],n:v==='X'?[1,0,0]:[0,1,0]};return 1},pv(){const a=f.ax||{o:[0,0,0],n:[0,0,1]},p={o:a.o,x:a.n,n:K.sideX(a.n)},R=view.h*.7;axLine(p,[-R,0],[R,0],'#e07800',1.6)},
  over:(x,y)=>overEdge(x,y,e=>e.k==='CIRCLE'),click(x,y){const n=edgeAt(x,y),e=vw.edges[n];if(!e||e.k!=='CIRCLE')return;const c=circOf(e);if(!c)return;f.ax={o:arr(c.o).map(v=>Math.round(v*1e5)/1e5),n:arr(c.n).map(v=>Math.round(v*1e6)/1e6)};f.axk='l';dialog();preview()}},
 mirror:{live:1,nw:(h,s)=>({src:srcD(s),all:0,pl:'mx'}),ok:()=>f.all||f.src.length,ui:()=>se('all','写す物',[[0,'選んだ作業'],[1,'ボディ全体']],f.all?1:0)+(f.all?'':srcUI())+se('pl','鏡の面',[['mx','体のまん中（左右）'],['my','体のまん中（前後）'],['mz','体のまん中（上下）'],['0x','YZ 平面（原点・左右）'],['0y','XZ 平面（原点・前後）'],['0z','XY 平面（原点・上下）']],f.pl),
  set(k,v){f[k]=k==='all'?+v:v;if(f.all&&f.pl[0]==='m')f.pl='0'+f.pl[1];return k==='all'},pv(){if(!base)return;const p=K.midPl(f.pl,base),q={p:{o:p.o,x:K.sideX(p.n),n:p.n}};pvG.add(planeM({...q,...spot(q.p)},.35))}},
 measure:{free:1,nw:()=>({L:[]}),ok:()=>true,ui:mzUI,over(x,y){const v=vertAt(x,y);if(v||sn)setSn(v?{p:v,l:'角'}:null);if(v){he=-1;lit(null);return'none'}const c=overEdge(x,y);if(he>=0){if(hf)lit(null);return c}const h=faceAt(x,y);lit(h?h.g:null);return h?'pointer':'default'},
  click(x,y){const v=vertAt(x,y),n=v?-1:edgeAt(x,y),h=!v&&n<0?faceAt(x,y):null,q=v?{t:'v',p:arr(v)}:n>=0?{t:'e',h:vw.edges[n].h,i:n}:h?{t:'f',h:h.g.h,g:h.g}:null;if(!q)return;if(f.L.length>1)f.L=[];f.L.push(q);dialog();preview()}},
 section:{free:1,nw:()=>{const[lo,hi]=vw.box;return{a:'y',v:(lo[1]+hi[1])/2,flip:toCam('y')}},ok:()=>true,ui(){const i='xyz'.indexOf(f.a),lo=vw.box[0][i],hi=vw.box[1][i];return Pt('切り口を、オレンジで見せています。形は変わりません。')+se('a','切る向き',[['x','左右（X）'],['y','前後（Y）'],['z','上下（Z）']],f.a)+`<label>位置<input data-i="v" type="range" min="${lo+.02}" max="${hi-.02}" step="${Math.max(.1,rd((hi-lo)/200,.1))}" value="${f.v}"></label><div class="r"><button data-a="flip">反対側を見る</button></div>`},
  set(k,v){f.a=v;const i='xyz'.indexOf(v);f.v=(vw.box[0][i]+vw.box[1][i])/2;f.flip=toCam(v);return 1},flip(){f.flip=f.flip?0:1},pv(){clearTimeout(pt);pt=setTimeout(()=>{if(cmd!=='section'||!base)return;let w=vw;try{w=K.view(K.half(base,f.a,f.v,f.flip))}catch(e){}showBody(w,1);const i='xyz'.indexOf(f.a);for(const g of w.faces)if(g.n&&Math.abs(g.n[i])>.99&&Math.abs(w.box[0][i]+g.c[i]*(w.box[1][i]-w.box[0][i])-f.v)<1e-3){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(w.pos,3));q.setIndex([...w.idx.slice(g.start,g.start+g.count)]);const m=new T.Mesh(q,new T.MeshBasicMaterial({color:'#e9a24a',side:T.DoubleSide}));bodyG.add(m)}dirty=true},40)}}};
// 切り口が、見ている側に向くようにする
const toCam=a=>V3([0,0,1]).applyQuaternion(view.q)[a]<0?1:0;
// ---- 計測 ----
const vertAt=(x,y)=>{if(!vw)return null;let b=null,d=11;const see=p=>{const h=aim(...scr(p)).intersectObject(mesh)[0];return!h||h.distance>ray.ray.origin.distanceTo(p)-.4};for(const e of vw.edges)for(const q of[e.pts.slice(0,3),e.pts.slice(-3)]){if(e.k==='CIRCLE'&&hyp(...e.pts.slice(0,3).map((v,i)=>v-e.pts[e.pts.length-3+i]))<1e-3)continue;const p=V3(q),s=scr(p),t=hyp(s[0]-x,s[1]-y);if(t<d&&see(p)){d=t;b=p}}return b};
function mzUI(){const L=f.L;if(!L.length)return Pt('測りたい線・面・角をクリックします。2つクリックすると、あいだの距離が出ます。');const mm=v=>`${fx(v)} mm`,row=(a,b)=>`<div class="mz"><span>${a}</span><b>${b}</b></div>`,info=q=>{if(q.t==='v')return{n:'角（頂点）',r:[['位置',q.p.map(fx).join(', ')]],c:V3(q.p)};if(q.t==='e'){const e=vw.edges[q.i],l=K.size(base,q);if(e.k==='CIRCLE'){const c=circOf(e);return{n:'丸いふち',r:[['直径',mm(c.r*2)],['半径',mm(c.r)]],c:c.o,o:1}}const a=V3(e.pts.slice(0,3)),b=V3(e.pts.slice(-3));return{n:e.k==='LINE'?'まっすぐな線':'曲がった線',r:[['長さ',mm(l)]],d:e.k==='LINE'?b.sub(a).normalize():null}}
  const g=q.g;if(g.n)return{n:'平らな面',r:[['面積',`${fx(K.size(base,q))} mm²`]],m:V3(g.n)};if(g.k==='CYLINDRE'||g.k==='CYLINDER'){const V=[];for(let i=g.start;i<g.start+g.count;i++){const j=vw.idx[i]*3;V.push([V3([vw.pos[j],vw.pos[j+1],vw.pos[j+2]]),V3([vw.nor[j],vw.nor[j+1],vw.nor[j+2]])])}const a=V[0],b=V.reduce((m,v)=>v[1].dot(a[1])<m[1].dot(a[1])?v:m,a),dn=a[1].clone().sub(b[1]),r=Math.abs(a[0].clone().sub(b[0]).dot(dn)/dn.lengthSq());return{n:'丸い面（円柱）',r:[['直径',mm(r*2)],['半径',mm(r)]]}}return{n:'曲がった面',r:[['面積',`${fx(K.size(base,q))} mm²`]]}};
 const A=info(L[0]),B=L[1]&&info(L[1]);let h='';if(B){let d=0;try{d=K.dist(base,L[0],L[1])}catch(e){}h+=row('いちばん近い距離',mm(d));if(A.c&&B.c)h+=row(A.o&&B.o?'中心どうし':'点どうし',mm(A.c.distanceTo(B.c)));const u=A.d||A.m,v=B.d||B.m;if(u&&v){let t=dg(Math.acos(Math.min(1,Math.abs(u.dot(v)))));if(!A.d!==!B.d)t=90-t;h+=row('角度',fx(t)+'°')}h+='<hr>'}
 return h+[A,B].filter(Boolean).map(q=>`<p class="mt">${q.n}</p>`+q.r.map(r=>row(...r)).join('')).join('')+(B?'':Pt('もう1つクリックすると、あいだの距離が出ます。'))}
// ---- コマンドの始まりと終わり ----
let hasB=false,pt=0;
function begin(k,ed=-1){if(dr)stopDraw();const s0=sel;if(cmd||mode==='plane')cancel();err='';touched=false;hov=-1;ha=null;
 if(k==='sketch'){mode='plane';sel=-1;if(!vw)goHome();/* 立体があるときは、裏を見ていても視点を戻さない */return all()}
 if(!K.ready){say('立体の計算を準備しています。少し待ってから、もう一度押してください。',4000);return}
 const c=CM[k],hasBody=ed>=0?ed>0&&!!K.build(F.slice(0,ed)).body:!!base;
 if(c.sk&&!F.some(x=>x.type==='sketch')){say('先に「スケッチを作成」で、元になる絵を描きます。',4000);return flash('sketch')}
 if(k==='loft'&&ed<0&&F.filter(x=>x.type==='sketch'&&x.ents.length).length<2){say('ロフトは、はなれた2つの面に描いた形をつなぎます。「オフセット平面」で、もう1枚の面を作ってください。',6000);return flash('plane')}
 if(!c.sk&&!c.nb&&!hasBody){say('先に立体が必要です。スケッチを描いて「押し出し」をします。',4000);return flash(F.length?'extrude':'sketch')}
 if(['rpat','cpat','mirror'].includes(k)&&ed<0&&!srcL().length){say('先に、並べたい穴や形を作ります。',4000);return}
 cmd=k;idx=ed;sel=-1;hasB=hasBody;hf=null;he=-1;
 if(ed>=0){f=cp(F[ed]);touched=true;calc(F.slice(0,ed));showBody(vw)}else f=c.free?{type:k,...c.nw(hasBody,s0)}:{id:nid++,type:k,...c.nw(hasBody,s0)};
 all();dialog();preview()}
function cancel(){cmd=null;f=null;idx=-1;mode='solid';hp=null;ha=null;hf=null;he=-1;tip3=null;clear(pvG);clear(arG);clear(hlG);rebuild();dialog()}
const good=()=>!!CM[cmd].ok();
// 切り取る所が、どこにも当たっていないとき
function miss(L){if(f.type!=='hole'&&f.op!=='cut')return'';const i=L.indexOf(f),a=K.build(L.slice(0,i)).body,b=K.build(L.slice(0,i+1)).body;return a&&b&&Math.abs(K.vol(a)-K.vol(b))<1e-6?(f.type==='hole'?'穴が、立体に当たっていません。位置を確かめてください。':'切り取る所が、立体に当たっていません。向きと長さを確かめてください。'):''}
function okCmd(){if(!cmd||!good())return;if(CM[cmd].free)return cancel();for(const k of['thr','sym','all','sc'])if(!f[k])delete f[k];const L=F.slice();if(idx>=0)L[idx]=f;else L.push(f);const e=K.build(L).errs[f.id]||miss(L);if(e){err=e;return dialog()}const x=f,i=idx;cmd=null;f=null;idx=-1;ha=null;hf=null;he=-1;tip3=null;clear(pvG);clear(arG);clear(hlG);put(x,i);dialog();cv.focus({preventScroll:true})}
function live(){clearTimeout(pt);const k=cmd;pt=setTimeout(()=>{if(cmd!==k)return;let w=vw;if(good()){const L=upTo().concat(f),r=K.build(L);if(r.errs[f.id])err=r.errs[f.id];else w=K.view(r.body)}showBody(w,1);const p=$('#dlg .err');if(p)p.textContent=err;dirty=true},120)}
function preview(){clear(pvG);clear(arG);tip3=null;err='';if(!cmd)return;const c=CM[cmd];c.pv&&c.pv();c.live&&live();hl();const b=$('#dlg .ok');if(b)b.disabled=!good();dirty=true;guideUp()}
let tip3=null;
function arrow(o,n,sg){const s=1/ppm(),m=new T.MeshBasicMaterial({color:'#e07800',depthTest:false,transparent:true}),g=new T.Group();g.add(new T.Mesh(new T.CylinderGeometry(2.5*s,2.5*s,34*s,12).translate(0,17*s,0),m),new T.Mesh(new T.ConeGeometry(9*s,20*s,20).translate(0,44*s,0),m));g.traverse(q=>q.renderOrder=8);g.quaternion.setFromUnitVectors(V3([0,1,0]),V3(n).multiplyScalar(sg));g.position.copy(o);arG.add(g);tip3={p:o.clone().addScaledVector(V3(n),sg*40*s),n:V3(n)}}
// ---- 角（辺）を選ぶ ----
let he=-1,hf=null,hEnt=null,hTr=null;
function edgeAt(x,y){let b=-1,d=1;if(!vw)return b;vw.edges.forEach((e,i)=>{let q=null;for(let j=0;j<e.pts.length;j+=3){const v=V3(e.pts.slice(j,j+3)),s=scr(v);if(q){const dx=s[0]-q.s[0],dy=s[1]-q.s[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((x-q.s[0])*dx+(y-q.s[1])*dy)/L)):0,k=hyp(q.s[0]+t*dx-x,q.s[1]+t*dy-y)/(i===he?20:12);if(k<d){const P=q.v.clone().lerp(v,t),a=scr(P),h=aim(a[0],a[1]).intersectObject(mesh)[0],far=ray.ray.origin.distanceTo(P);if(!h||h.distance>far-.4){d=k;b=i}}}q={v,s}}});return b}
const sameE=(a,b)=>hyp(...a.map((v,i)=>v-b[i]))<.02;
function hl(){clear(hlG);const fm=(g,c,o)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(vw.pos,3));q.setIndex([...vw.idx.slice(g.start,g.start+g.count)]);const m=new T.Mesh(q,flatM(c,o));m.material.depthTest=true;hlG.add(m)};
 if(vw&&(cmd||mode==='plane')){if(hf)fm(hf,'#ff9a2e',.35);if(cmd==='shell')for(const g of vw.faces)if(g.n&&f.faces.some(q=>sameF(q,g)))fm(g,'#0a6ebd',.5);if(cmd==='press'&&f.face)for(const g of vw.faces)if(g.n&&sameF(f.face,g))fm(g,'#0a6ebd',.35);if(cmd==='measure')for(const q of f.L)if(q.t==='f')fm(q.g,'#0a6ebd',.45)}
 const thick=(e,c,w)=>{const s=w/ppm(),P=[];for(let j=0;j<e.pts.length;j+=3)P.push(V3(e.pts.slice(j,j+3)));for(let j=0;j+1<P.length;j++){const v=P[j+1].clone().sub(P[j]),L=v.length();if(L<1e-6)continue;const m=new T.Mesh(new T.CylinderGeometry(s,s,L,8),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=7;m.quaternion.setFromUnitVectors(V3([0,1,0]),v.normalize());m.position.copy(P[j]).lerp(P[j+1],.5);hlG.add(m)}};
 if(mode==='sketch'&&!dr){const e=hEnt&&f.ents[hEnt.i];if(e){const c=hEnt.s!=null&&(tool==='dim'||e.t==='path')?[Sk.curves(e)[hEnt.s]]:null;if(hEnt.v!=null){const q=keyPt(e,hEnt.v),m=new T.Mesh(new T.CircleGeometry(6/ppm(),16),flatM('#e07800',.9));m.renderOrder=8;m.applyMatrix4(basis({...f.plane,o:arr(at(f.plane,...q))}));hlG.add(m)}else if(c&&c[0])hlG.add(strip(f.plane,Sk.poly(c,0),2.6,'#e07800'));else for(const o of Sk.outline(e))hlG.add(strip(f.plane,o,2.6,'#e07800'))}if(hTr)hlG.add(strip(f.plane,Sk.poly([hTr.c],0),3,'#d8443a'))}
 if(vw&&cmd&&(f.edges||cmd==='cpat'||cmd==='measure'))vw.edges.forEach((e,i)=>{const on=f.edges?f.edges.some(q=>sameE(q,e.rel)):cmd==='measure'&&f.L.some(q=>q.t==='e'&&q.i===i),h=i===he;if(on||h)thick(e,on?'#0a6ebd':'#e07800',h?4:2.4)});
 if(cmd==='measure')for(const q of f.L)if(q.t==='v'){const m=new T.Mesh(new T.SphereGeometry(5/ppm(),16,10),new T.MeshBasicMaterial({color:'#0a6ebd',depthTest:false,transparent:true}));m.renderOrder=8;m.position.set(...q.p);hlG.add(m)}
 dirty=true}
// ---- 右の設定パネル ----
function dialog(){const d=$('#dlg');if(mode==='sketch')return props();d.hidden=!cmd;if(!cmd){d.innerHTML='';return guideUp()}const c=CM[cmd],y=d.scrollTop;
 d.innerHTML=`<h2>${NM[cmd]}</h2>${c.ui()}<p class="err" role="alert">${err}</p><div class="r">${c.free?'<button class="no">閉じる</button>':`${idx>=0?'<button class="del">削除</button>':''}<button class="no">キャンセル</button><button class="ok"${good()?'':' disabled'}>OK</button>`}</div>`;d.scrollTop=y;
 const o=d.querySelector('.ok');if(o)o.onclick=okCmd;d.querySelector('.no').onclick=cancel;const x=d.querySelector('.del');if(x)x.onclick=()=>{const i=idx;cancel();remove(i)};
 d.querySelectorAll('[data-a]').forEach(e=>e.onclick=()=>{c[e.dataset.a]();preview()});
 d.querySelectorAll('[data-src]').forEach(e=>e.onchange=()=>{const i=+e.dataset.src;f.src=e.checked?[...f.src,i]:f.src.filter(v=>v!==i);preview()});
 d.querySelectorAll('[data-s]').forEach(e=>e.onchange=()=>{if(c.set(e.dataset.s,e.value))dialog();preview()});
 d.querySelectorAll('[data-i]').forEach(e=>{e.oninput=()=>{const k=e.dataset.i,v=num(e.value);if(c.num)c.num(k,v);else f[k]=isFinite(v)?v:0;preview()}});
 d.querySelectorAll('input,select').forEach(e=>e.onkeydown=q=>{q.stopPropagation();if(q.isComposing)return;if(q.key==='Enter'){q.preventDefault();okCmd()}if(q.key==='Escape')cancel()});
 guideUp()}
const facePl=()=>{const n=f.n;return{o:n.map(v=>v*K.dot(f.p,n)),x:K.sideX(n),n}},facePos=()=>{const p=facePl();return[K.dot(f.p,p.x),K.dot(f.p,K.cross(p.n,p.x))]};
const focus1=()=>{const e=$('#dlg input[type=text]');if(e&&!pad0()){e.focus();e.select()}},pad0=()=>matchMedia('(max-width:760px)').matches;
// ---- スケッチの形を、数字で直す ----
const PP={rect:e=>[['w','横 mm',e.w],['h','縦 mm',e.h],['cx','中心の横',e.x+e.w/2],['cy','中心の縦',e.y+e.h/2]],circle:e=>[['d','直径 mm',e.r*2],['x','中心の横',e.x],['y','中心の縦',e.y]],poly:e=>[['d',e.m?'対辺の幅':'角から角',e.r*2],['n','角の数',e.n],['a','向き °',dg(e.a||0)],['x','中心の横',e.x],['y','中心の縦',e.y]],
 slot:e=>[['l','中心の間隔',hyp(e.x2-e.x1,e.y2-e.y1)],['w','幅 mm',e.w],['a','向き °',dg(Math.atan2(e.y2-e.y1,e.x2-e.x1))],['cx','中心の横',(e.x1+e.x2)/2],['cy','中心の縦',(e.y1+e.y2)/2]],text:e=>[['h','文字の高さ',e.h],['a','向き °',dg(e.a||0)],['x','中心の横',e.x],['y','中心の縦',e.y]],
 path(e){if(!sv)return[];if(sv.v!=null)return[['x','角の横',e.p[sv.v][0]],['y','角の縦',e.p[sv.v][1]]];const c=Sk.curves(e)[sv.s];return!c?[]:c.r?[['R'+sv.s,'半径 mm',c.r]]:[['L'+sv.s,'長さ mm',Sk.len(c)],['A'+sv.s,'角度 °',(dg(Math.atan2(c.b[1]-c.a[1],c.b[0]-c.a[0]))+360)%360]]}};
function setP(e,k,v){if(e.t==='path'){if(/^[LR]\d/.test(k))return setDim(e,k,v);const p=e.p.map(q=>[...q]);if(k==='x'||k==='y')p[sv.v][k==='x'?0:1]=v;else{const s=+k.slice(1),n=p.length,a=p[s],b=p[(s+1)%n],l=hyp(b[0]-a[0],b[1]-a[1]),q=polar(a,l,rad(v));b[0]=q[0];b[1]=q[1]}return{...e,p}}
 if(k==='cx')return e.t==='slot'?Sk.move(e,v-(e.x1+e.x2)/2,0):{...e,x:v-e.w/2};if(k==='cy')return e.t==='slot'?Sk.move(e,0,v-(e.y1+e.y2)/2):{...e,y:v-e.h/2};if(k==='x'||k==='y')return{...e,[k]:v};if(k==='n')return v>=3&&v<=40?{...e,n:Math.round(v)}:null;
 if(k==='a'){if(e.t!=='slot')return{...e,a:rad(v)};const c=mid2([e.x1,e.y1],[e.x2,e.y2]),l=hyp(e.x2-e.x1,e.y2-e.y1)/2,b=polar(c,l,rad(v)),a=polar(c,-l,rad(v));return{...e,x1:a[0],y1:a[1],x2:b[0],y2:b[1]}}return setDim(e,k,v)}
const TN={rect:'長方形',circle:'円',poly:'ポリゴン',slot:'スロット',path:'線',text:'テキスト'};
function props(){const d=$('#dlg'),e=mode==='sketch'&&sel>=0&&!dr&&!tool?f.ents[sel]:null;d.hidden=!e;if(!e){d.innerHTML='';return}const L=PP[e.t](e);
 d.innerHTML=`<h2>${TN[e.t]}</h2>`+(e.t==='text'?`<label>文字<input data-t="s" type="text" value="" maxlength="40" autocomplete="off"></label><label>書体<select data-t="f">${Object.entries(Sk.FONT).map(([k,v])=>`<option value="${k}"${k===(e.f||'g')?' selected':''}>${v[0]}</option>`).join('')}</select></label>`:'')+L.map(([k,l,v])=>`<label>${l}<input data-p="${k}" type="text" inputmode="decimal" value="${fx(v)}" autocomplete="off"></label>`).join('')+(L.length?'':Pt('線や角をクリックすると、長さや位置を数字で直せます。'))+Pt(e.t==='path'&&e.open?'まだ閉じていない線です。端の白い丸どうしをつなぐと、形になります。':'図の上でドラッグしても動かせます。')+'<div class="r"><button data-b="copy">複製</button><button class="del" data-b="del">消す</button></div>';
 let m0=null;const chg=n=>{if(!n)return;if(m0){skU.push(m0);skY=[];m0=null}f.ents[sel]={...n,...(e.k!=null?{k:e.k}:{})};showSketches();labels();lists();dirty=true};
 d.querySelectorAll('input,select').forEach(i=>{i.onfocus=()=>{m0=JSON.stringify(f.ents)};i.onkeydown=q=>{q.stopPropagation();if(q.isComposing)return;if(q.key==='Enter'||q.key==='Escape'){q.preventDefault();cv.focus({preventScroll:true});all()}}});
 d.querySelectorAll('[data-p]').forEach(i=>i.oninput=()=>{const v=num(i.value);if(isFinite(v))chg(setP(f.ents[sel],i.dataset.p,v))});
 const t=d.querySelector('[data-t=s]'),w=d.querySelector('[data-t=f]');if(t){t.value=e.s;const up=()=>{const q=f.ents[sel],g=Sk.text(t.value,w.value);if(g)chg({...q,s:t.value,f:w.value,g})};t.oninput=q=>{if(!q.isComposing)up()};t.addEventListener('compositionend',up);w.onchange=up}
 d.querySelector('[data-b=del]').onclick=delEnt;d.querySelector('[data-b=copy]').onclick=()=>{skMark();const{k,...n}=Sk.move(f.ents[sel],5,-5);f.ents.push(n);sel=f.ents.length-1;all()}}
function delEnt(){if(sel<0)return;skMark();f.ents.splice(sel,1);sel=-1;sv=null;all();cv.focus({preventScroll:true})}
// ---- 下の履歴・左の一覧・上のボタン ----
// 消すと、それを元にした作業もいっしょに消える
function remove(i){const x=F[i];if(!x)return;mark();const D=new Set([x.id]);F=F.filter(q=>{if(q===x)return false;if(D.has(q.sk)||D.has(q.sk2)){D.add(q.id);return false}if(q.src){const s=q.src.filter(v=>!D.has(v));if(!s.length&&!q.all){D.add(q.id);return false}}return true}).map(q=>q.src&&q.src.some(v=>D.has(v))?{...q,src:q.src.filter(v=>!D.has(v))}:q);sel=-1;rebuild()}
const edit=i=>{const x=F[i];if(!x)return;if(mode==='sketch')return;if(cmd||mode==='plane')cancel();if(x.type==='sketch'){calc(F.slice(0,i));showBody(vw);const c=cp(x);if(K.ready)c.plane=K.build(F.slice(0,i+1)).planes[x.id]||c.plane;enterSketch(c,i)}else begin(x.type,i)};
let nF=0;
function lists(){const L=$('#line'),s=L.scrollLeft;L.innerHTML='<span>作業の履歴<br>ダブルクリックで直せます</span>';F.forEach((x,i)=>{const b=mk('button','f'+(errs[x.id]?' bad':''));b.innerHTML=svg(x.type)+`<span></span>`;b.lastChild.textContent=nameOf(x)+(errs[x.id]?' ⚠':'');b.title=errs[x.id]||'ダブルクリックで直す／Deleteキーで消す';b.dataset.fi=i;b.setAttribute('aria-pressed',mode!=='sketch'&&sel===i);b.onclick=()=>{if(mode==='sketch'||cmd)return;sel=i;if(errs[x.id])say(`${nameOf(x)}：${errs[x.id]}`,6000);L.querySelectorAll('.f').forEach((q,j)=>q.setAttribute('aria-pressed',j===i))};b.ondblclick=()=>edit(i);b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();edit(i)}};L.append(b)});L.scrollLeft=F.length>nF?1e6:s;nF=F.length;
 const t=$('#tree');t.innerHTML=`<b>ブラウザ</b>`;const add=(s,g)=>{const b=mk('button','',s);b.onclick=g;t.append(b)};add('原点（赤X・緑Y）',goHome);if(vw)add('ボディ1',goHome);F.forEach((x,i)=>(x.type==='sketch'||x.type==='plane')&&add(nameOf(x),()=>edit(i)));
 $('#undo').disabled=mode==='sketch'?!skU.length:!U.length;$('#redo').disabled=mode==='sketch'?!skY.length:!Y.length;$('[data-f=out]').disabled=!vw}
let barM='';const grpOf=k=>{for(const m in BAR)for(const[g,L]of BAR[m])for(const b of L)if(b.k===k)return{m,g,b};return null};
function bar(){const m=mode==='sketch'?'sketch':'solid';if(barM!==m){barM=m;bmenu();$('#bar').innerHTML=`<span class="ws">${m==='sketch'?'スケッチ':'デザイン｜ソリッド'}</span>`+`<div class="set">${BAR[m].map(([g,L])=>`<div class="grp"><div>${L.filter(b=>!b.m).map(b=>`<button class="tb" data-k="${b.k}">${svg(b.i)}${b.n}</button>`).join('')}</div><button class="gm" data-g="${g}" aria-haspopup="menu" aria-expanded="false">${g} ▾</button></div>`).join('')}</div>`+(m==='sketch'?'<button id="done" data-k="done">✓ スケッチを終了</button>':'')}
 const on=mode==='plane'?'sketch':tool||cmd;document.querySelectorAll('.tb').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===on));const g=on&&grpOf(on);document.querySelectorAll('.gm').forEach(b=>b.classList.toggle('on',!!g&&!!g.b.m&&g.g===b.dataset.g))}
// 「作成 ▾」などを押すと開くメニュー
function bmenu(g){const M=$('#bmenu'),m=mode==='sketch'?'sketch':'solid';document.querySelectorAll('.gm').forEach(b=>b.setAttribute('aria-expanded',b.dataset.g===g));if(!g){M.hidden=true;return}const L=BAR[m].find(q=>q[0]===g)[1],on=tool||cmd;M.innerHTML=L.map(b=>`<button role="menuitem" data-k="${b.k}"${b.k===on?' aria-pressed="true"':''}>${svg(b.i)}<span>${b.n}</span>${b.s?`<kbd>${b.s}</kbd>`:''}</button>`).join('');M.hidden=false;const r=$(`.gm[data-g="${g}"]`).getBoundingClientRect();M.style.left=Math.max(4,Math.min(innerWidth-250,r.left))+'px';M.style.top=r.bottom+2+'px'}
$('#bmenu').onclick=e=>{const b=e.target.closest('button');if(!b)return;bmenu();tipOff();run(b.dataset.k)};
const HELP={rect:'1つ目の角をクリック → 動かして、もう1度クリック',crect:'まん中をクリック → 角まで広げて、もう1度クリック',circle:'中心をクリック → 広げて、もう1度クリック',dim:'長さを決めたい線をクリック',line:'点を順にクリック。始めの点に戻ると閉じます（Escで終わり）',arc:'始まりの点 → 終わりの点 → とちゅうの点の順にクリック',polyo:'中心をクリック → 広げて、もう1度クリック（Tabキーで角の数）',polyi:'中心をクリック → 広げて、もう1度クリック（Tabキーで角の数）',slot:'丸い端の中心を2つクリック → 幅を広げてクリック',text:'文字を置きたい所をクリック',off:'元の線をクリック → 外側か内側へ動かして、もう1度クリック',sfil:'丸めたい角をクリック → 半径を入れてEnter',trim:'消したい線をクリック（赤くなった所が消えます）'};
$('#help').onclick=()=>$('#helpD').showModal();
{const ui=()=>{$('#sOn').checked=!!ss.on;$('#sPw').value=ss.pw;$('#sNm').checked=!!ss.nm;$('#sSub').hidden=!ss.on;$('#sOff').hidden=!!ss.on;if(!ss.on)setSn(null);dirty=true;try{localStorage.cadSet=JSON.stringify(ss)}catch(e){}};
 $('#setB').onclick=()=>{ui();$('#setD').showModal()};$('#sOn').onchange=e=>{ss.on=+e.target.checked;ui()};$('#sNm').onchange=e=>{ss.nm=+e.target.checked;ui()};$('#sPw').onchange=e=>{ss.pw=+e.target.value;ui()};$('#sDef').onclick=()=>{Object.assign(ss,SDEF);ui()}}
let mt=0;function say(t,ms){const m=$('#msg');clearTimeout(mt);m.textContent=t;m.hidden=!t;m.classList.toggle('wrap',t.length>44);if(ms)mt=setTimeout(hint,ms)}
function hint(){say(mode==='plane'?vw?'絵を描く面をクリック（立体の平らな面にも描けます）':'絵を描く面をクリック（Escでやめる）':mode==='sketch'?tool?HELP[tool]:f.ents.length?'続けて描くか、スケッチを終了します':'道具を選びます（線分はL、長方形はR、円はC）':'')}
function all(){if(mode!=='sketch'||tool==='trim')hEnt=null;if(tool!=='trim')hTr=null;if(!dr&&cmd!=='hole'&&cmd!=='measure')sn=null;bar();lists();showSketches();labels();if(mode==='plane')noOv();showPlanes();if(mode==='sketch')props();grid.matrixAutoUpdate=false;grid.matrix.copy(mode==='sketch'?basis(f.plane):new T.Matrix4());hint();hl();guideUp();store();dirty=true}
// ---- 案内 ----
let pad=true;const ctx=()=>({nav,pad,mode,tool,cmd,f,drawing:!!dr,sk:mode==='sketch'?f:null,saved,has:t=>F.some(x=>x.type===t&&!errs[x.id]),anySk:g=>[...F,...(mode==='sketch'?[f]:[])].some(x=>x.type==='sketch'&&x.ents.some(g))});
let fk=null,ft=0;
function guideUp(){const e=$('#coach');e.classList.toggle('qz',!!Q());if(Q()){Quiz.panel(e);return light(fk)}const c=ctx();while(les<LESSON.length&&LESSON[les].ok(c))les++;const L=LESSON[les];
 e.innerHTML=!guide?'<button id="gOn">案内を出す</button>':L?`<h2>はじめての部品：${les+1} / ${LESSON.length}</h2><div id="prog"><i style="width:${les/LESSON.length*100}%"></i></div><strong>${L.t}</strong><p>${L.say(c)}</p><div class="r"><button id="gOff">案内を隠す</button></div>`:`<h2>はじめての部品</h2><div id="prog"><i style="width:100%"></i></div><strong>完成です</strong><p>次は<mark>課題</mark>です。図面を見ながら、ねじ穴の板や小物入れを作ります。</p><div class="r"><button id="toQ">課題を見る</button><button id="gOff">閉じる</button></div>`;
 if(guide&&L&&L.nav)e.querySelector('.r').insertAdjacentHTML('afterbegin',`<button id="gPad">${pad?'マウスの場合':'タッチパッドの場合'}</button><button id="gKnow">知っている</button>`);
 const b=(i,g)=>{const x=$(i);if(x)x.onclick=g};b('#gPad',()=>{pad=!pad;guideUp()});b('#gKnow',()=>{nav={rot:1,zoom:1,pan:1};guideUp()});b('#gOff',()=>{guide=false;all()});b('#gOn',()=>{guide=true;all()});b('#toQ',()=>Quiz.list());
 light(fk||(guide&&L?L.glow(c):null))}
function light(k){document.querySelectorAll('.glow').forEach(e=>e.classList.remove('glow'));if(!k||k==='plane'&&!fk)return;const g=grpOf(k),e=k==='ok'?$('#dlg .ok'):k==='fileB'?$('#fileB'):k==='oGame'?$('#oGame'):k==='undo'?$('#undo'):k==='quiz'?$('#quizB'):k==='edit'?[...document.querySelectorAll('#line .f')].find((_,i)=>F[i].type==='sketch'):k.startsWith('file:')?$(`[data-f=${k.slice(5)}]`):$(`#bmenu:not([hidden]) [data-k=${k}]`)||$(`#bar [data-k=${k}]`)||(g?$(`.gm[data-g="${g.g}"]`):null);if(e)e.classList.add('glow')}
function flash(k){fk=k;clearTimeout(ft);const g=grpOf(k);if(g&&g.b.m&&(g.m==='sketch')===(mode==='sketch'))bmenu(g.g);light(k);const e=$('.glow');if(e)e.scrollIntoView({block:'nearest',inline:'center'});ft=setTimeout(()=>{fk=null;guideUp()},5000)}
function find(){const q=$('#q').value.normalize('NFKC').toLowerCase().trim(),h=$('#hits');h.hidden=!q;if(!q)return;const R=WANT.filter(w=>w[2].toLowerCase().includes(q)||w[0].split(' ').some(k=>k.includes(q)||q.includes(k)));h.innerHTML=R.length?'':'<p style="margin:8px">見つかりません。「穴」「丸くする」「文字」などで試してください。</p>';
 for(const [,k,t] of R.slice(0,7)){const b=mk('button','',t),w=grpOf(k),s=mk('small','',w?`場所：${w.m==='sketch'?'スケッチの中':'ソリッド'} › ${w.g} › ${w.b.n}`:k==='undo'||k==='quiz'?'場所：いちばん上':'場所：ファイル');b.append(s);b.onclick=()=>{h.hidden=true;$('#q').value='';if(k.startsWith('file:')){menu(true);say('ここから保存します。',5000);return flash(k)}if(w&&w.m==='sketch'&&mode!=='sketch'){say(`「${w.b.n}」は、スケッチを作成して面を選ぶと出てきます。`,5000);return flash('sketch')}if(w&&w.m==='solid'&&mode==='sketch'){say(`「${w.b.n}」は、スケッチを終了すると出てきます。`,5000);return flash('done')}say(w?`光っている所が「${w.b.n}」です。`:'光っている所です。',5000);flash(k)};h.append(b)}}
$('#q').oninput=find;$('#q').onkeydown=e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'){const b=$('#hits button');if(b)b.click()}if(e.key==='Escape'){$('#q').value='';find();cv.focus()}};
// ---- 保存 ----
const menu=o=>{$('#fmenu').hidden=!o;$('#fileB').setAttribute('aria-expanded',o)};
const reset=()=>{if(dr){dr=null;clear(pvG)}cmd=null;f=null;idx=-1;mode='solid';tool=null;tip3=null;ha=null;hf=null;he=-1;clear(pvG);clear(arG);clear(hlG);dialog()};
function fresh(){reset();mark();F=[];sel=-1;saved=false;if(!Q()){les=0;cfile='';brk=0}title();rebuild();goHome()}
// 設計のデータ（続きを作るためのファイル .cad）
function title(){$('#top b').textContent=Q()?'課題：'+Quiz.on.t:cfile?Pc.base(cfile):'無題'}
async function saveAs(as){if(!F.length)return say('先に、何か作ってから保存します。',4000);let p=cfile;if(as||!p||!Pc.find(p))p=await Files.save({ext:'.cad',name:Pc.name(p?Pc.base(p):fname),dir:p?Pc.split(p)[0]:Pc.HOME});if(!p)return;
 try{Pc.put(p,new TextEncoder().encode(JSON.stringify({v:1,F,nid})))}catch(e){return say('ゲームの中のパソコンがいっぱいです。「ファイル」で、いらない物を削除してください。',7000)}cfile=p;brk=0;fname=Pc.name(Pc.base(p));title();all();say(`「${Pc.split(p)[0]}」に ${Pc.base(p)} を保存しました。`,5000)}
function load(p){let s;try{s=JSON.parse(new TextDecoder().decode(Pc.get(p)));if(!Array.isArray(s.F))throw 0}catch(e){return say('このファイルは開けませんでした。',5000)}
 if(Q()){Quiz.quit(1);design()}reset();mark();F=s.F;nid=Math.max(nid,s.nid||0,...F.map(x=>x.id+1));sel=-1;saved=false;guide=false;cfile=p;brk=U.length;fname=Pc.name(Pc.base(p));title();return true}
const openCad=async()=>{const p=await Files.open({ext:'.cad',empty:'このフォルダーには、3D設計のデータがありません。'});if(p&&load(p)){rebuild();const [t,h]=fitBox();view.t.copy(t);view.h=h;dirty=true;say(Pc.base(p)+' を開きました。「元に戻す」で、前の形に戻れます。',5000)}};
let fname='buhin';
async function out(k,to='pc'){if(!base)return;let b;try{b=k==='stl'?K.stl(base):K.step(base)}catch(e){return say('保存できませんでした。形を少し変えて試してください。',6000)}const n=Pc.name(fname)+'.'+k;
 if(to==='game'){const p=await Files.save({name:Pc.name(fname),title:'印刷用の形を保存'});if(!p)return guideUp();try{Pc.put(p,await b.arrayBuffer())}catch(e){return say('ゲームの中のパソコンがいっぱいです。「ファイル」で、いらない物を削除してください。',7000)}saved=true;all();const [d,m]=Pc.split(p);Desk.open({app:'cad',glow:'slicer',hint:`「${d}」に ${m} を保存しました。次は「印刷準備」を開いて、このファイルを選びます。`});return}
 Pc.save(n,b);saved=true;all();say(n+' を保存しました。'+(k==='stl'?'印刷準備アプリで開きます。':'Fusionの「ファイル→開く」で開けます。'),6000)}
function askOut(k='stl'){if(!base)return say('先に立体を作ります。',3000);const D=$('#outD');$('#oName').value=fname;$('#oKind').value=k;const up=()=>{const s=$('#oKind').value==='step';$('#oGame').disabled=s;$('#oNote').textContent=s?'STEPは、Fusionなどで続きを作るための形式です。印刷準備アプリへはSTLで渡します。':'STLは、3Dプリンタで印刷するための形式です。'};$('#oKind').onchange=up;up();$('#oName').oninput=()=>fname=$('#oName').value;const go=to=>()=>{D.close();out($('#oKind').value,to)};$('#oPc').onclick=go('pc');$('#oGame').onclick=go('game');$('#oNo').onclick=()=>D.close();D.onclose=guideUp;D.showModal();guideUp();$('#oGame').disabled||$('#oGame').focus()}
$('#fileB').onclick=()=>menu($('#fmenu').hidden);$('#fmenu').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;menu(false);const k=b.dataset.f;if(k==='new')fresh();else if(k==='open')openCad();else{if(cmd||mode==='plane')cancel();else if(mode==='sketch')finishSketch();k==='out'?askOut():saveAs(k==='as')}};
$('#desk').onclick=()=>{store();Desk.open({app:'cad'})};$('#quizB').onclick=()=>Quiz.list();
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#fwrap'))menu(false);if(!e.target.closest('#find'))$('#hits').hidden=true;if(!e.target.closest('#bmenu,.gm'))bmenu()},true);
const store=()=>{if(Q())return Quiz.store();try{localStorage.cad1=JSON.stringify({F,nid,les,guide,cfile})}catch(e){}};
$('#undo').onclick=()=>swap(U,Y);$('#redo').onclick=()=>swap(Y,U);$('#home').onclick=goHome;
function run(k){if(k==='done')return finishSketch();if(mode==='sketch'){if(dr)stopDraw();tool=tool===k&&!drew?null:k;drew=false;sel=-1;sv=null;hEnt=null;hTr=null;all();cv.focus({preventScroll:true})}else begin(k)}
$('#bar').onclick=e=>{const b=e.target.closest('button');if(!b)return;tipOff();if(b.dataset.g)return bmenu($('#bmenu').hidden||b.getAttribute('aria-expanded')!=='true'?b.dataset.g:null);run(b.dataset.k)};
// ---- 説明の吹き出し ----
let tt=0;const tipOff=()=>{clearTimeout(tt);$('#tip').hidden=true};
function tipOn(b,side){const g=grpOf(b.dataset.k),x=g&&g.b;if(!x)return;clearTimeout(tt);tt=setTimeout(()=>{if(!b.isConnected)return;const t=$('#tip'),p=BA[x.k];t.innerHTML=`${x.s?`<kbd>${x.s}</kbd>`:''}<b>${x.n}</b>${p?`<svg class="ba" viewBox="0 0 260 92"><g class="a">${p[0]}</g><g class="b">${p[1]}</g></svg>`:'<br>'}${x.d}`;t.hidden=false;const r=b.getBoundingClientRect();if(side){t.style.left=(r.right+290>innerWidth?r.left-278:r.right+8)+'px';t.style.top=Math.max(6,Math.min(innerHeight-t.offsetHeight-8,r.top-10))+'px'}else{t.style.left=Math.max(6,Math.min(innerWidth-280,r.left))+'px';t.style.top=r.bottom+8+'px'}},side?250:450)}
$('#bar').addEventListener('pointerover',e=>{const b=e.target.closest('.tb');if(b&&$('#bmenu').hidden)tipOn(b);else tipOff()});$('#bar').addEventListener('pointerleave',tipOff);$('#bar').addEventListener('focusin',e=>{if(e.target.matches('.tb:focus-visible'))tipOn(e.target)});$('#bar').addEventListener('focusout',tipOff);
$('#bmenu').addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)tipOn(b,1)});$('#bmenu').addEventListener('pointerleave',tipOff);
// ---- 向きの箱 ----
const CB=[['上',[1,0,0],[0,1,0],[0,0,1]],['下',[1,0,0],[0,-1,0],[0,0,-1]],['前',[1,0,0],[0,0,1],[0,-1,0]],['後',[-1,0,0],[0,0,1],[0,1,0]],['右',[0,1,0],[0,0,1],[1,0,0]],['左',[0,-1,0],[0,0,1],[-1,0,0]]],css=v=>[v[0],-v[1],v[2]];
for(const [t,x,y,n] of CB){const b=mk('button','',t);b.title=t+'から見る';b.style.transform=`matrix3d(${[...css(x),0,...css(y.map(v=>-v)),0,...css(n),0,...css(n).map(v=>v*30),1]})`;b.onclick=()=>{if(!cubeMoved)fly(quat(x,n),fitBox()[0],fitBox()[1])};$('#cb').append(b)}
let cubeMoved=false;{const c=$('#cube');let p=null;c.onpointerdown=e=>{p=[e.clientX,e.clientY];cubeMoved=false};addEventListener('pointermove',e=>{if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];if(!cubeMoved&&hyp(x,y)<5)return;cubeMoved=true;orbit(x*1.6,y*1.6);p=[e.clientX,e.clientY]});addEventListener('pointerup',()=>p=null)}
function orbit(x,y){anim=null;view.q.premultiply(new T.Quaternion().setFromAxisAngle(V3([0,0,1]),-x*.008));view.q.multiply(new T.Quaternion().setFromAxisAngle(V3([1,0,0]),-y*.008));dirty=true}
const panBy=(x,y)=>{anim=null;const s=1/ppm();view.t.add(V3([-x*s,y*s,0]).applyQuaternion(view.q));dirty=true};
// ---- スケッチの形をつかむ ----
const vtx=e=>e.t==='rect'||e.t==='path'?Sk.toPath(e).p:e.t==='poly'?Sk.verts(e):e.t==='slot'?[[e.x1,e.y1],[e.x2,e.y2]]:[[e.x,e.y]];
function entAt(p){const k=ppm(),held=(i,o)=>hEnt&&hEnt.i===i&&hEnt.v===o.v&&hEnt.s===o.s?HOLD:1;let b=null,d=1;
 if(!tool||tool==='sfil')f.ents.forEach((e,i)=>{if(tool&&!['rect','path','poly'].includes(e.t))return;vtx(e).forEach((q,v)=>{if(tool&&!Sk.round(e,v,.01))return;const t=hyp(q[0]-p[0],q[1]-p[1])*k/((tool?16:10)*held(i,{v}));if(t<d){d=t;b={i,v}}})});if(b||tool==='sfil')return b;d=1;
 f.ents.forEach((e,i)=>{if(e.t==='text'){const q=Sk.bounds(e);if(p[0]>q[0]&&p[0]<q[2]&&p[1]>q[1]&&p[1]<q[3]&&d>=.99){d=.99;b={i,k:'h'}}return}Sk.curves(e).forEach((c,s)=>{const t=Sk.near(c,p).d*k/(9*held(i,{s}));if(t<d){d=t;b={i,s,k:e.t==='rect'?s%2?'h':'w':e.t==='slot'?s%2?'w':'l':e.t==='path'?(c.r?'R':'L')+s:'d'}}})});return b}
function moveV(e,v,q){if(e.t==='rect'){const c=vtx(e)[(v+2)%4],w=Math.abs(q[0]-c[0]),h=Math.abs(q[1]-c[1]);return w>1e-6&&h>1e-6?{...e,x:Math.min(q[0],c[0]),y:Math.min(q[1],c[1]),w,h}:null}if(e.t==='path'){const p=e.p.map(o=>[...o]);p[v][0]=q[0];p[v][1]=q[1];return{...e,p}}
 if(e.t==='slot')return v?{...e,x2:q[0],y2:q[1]}:{...e,x1:q[0],y1:q[1]};if(e.t==='poly'){const X=q[0]-e.x,Y=q[1]-e.y,R=hyp(X,Y);if(R<.1)return null;const s=PI/e.n;return{...e,r:rd((e.m?R*Math.cos(s):R)*2)/2||.5,a:rad(rd(dg(Math.atan2(Y,X)-(e.m?s:0)-v*2*s),15))}}return{...e,x:q[0],y:q[1]}}
function dragEnt(x,y){const p=on2(f.plane,x,y),g=dn.dg;if(!p)return;if(!g.on){skMark();g.on=1;sel=g.i;sv=f.ents[g.i].t==='path'?{v:g.v,s:g.s}:null;g.e=cp(f.ents[g.i]);let h=null,d=SNPT/ppm();for(const q of keyPts(g.e)){const t=hyp(q[0]-g.p[0],q[1]-g.p[1]);if(t<d){d=t;h=q}}g.h=h||g.p;hEnt=null;hl()}
 const e=g.e;let n=null;if(g.v!=null)n=moveV(e,g.v,snap(p[0],p[1],{skip:g.i}));else if(e.t==='circle'){const q=snap(p[0],p[1],{skip:g.i}),r=hyp(q[0]-e.x,q[1]-e.y);n=r>.1?{...e,r:sn?r:rd(r*2)/2}:null}else{const D=[p[0]-g.p[0],p[1]-g.p[1]],q=snap(g.h[0]+D[0],g.h[1]+D[1],{skip:g.i});n=Sk.move(e,sn?q[0]-g.h[0]:rd(D[0]),sn?q[1]-g.h[1]:rd(D[1]))}
 if(n)f.ents[g.i]=cln(n);showSketches();labels();dirty=true}
// ---- マウス・タッチパッド ----
let dn=null;const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const nearTip=(x,y)=>{if(!tip3||!arG.children.length)return false;const s=scr(tip3.p);return hyp(s[0]-x,s[1]-y)<26},FREE=t=>DRAW.has(t)&&t!=='off'&&t!=='sfil';
cv.onpointerdown=e=>{const [x,y]=xy(e);place();try{cv.setPointerCapture(e.pointerId)}catch(_){}dn={x,y,lx:x,ly:y,b:e.button,mv:false,sh:e.shiftKey};if(e.button===1)e.preventDefault();const L=e.button===0&&!e.ctrlKey;
 if(L&&nearTip(x,y)){const a=scr(tip3.p),b=scr(tip3.p.clone().add(tip3.n));dn.ar={d:f.d,k:f.sym?2:1,v:[b[0]-a[0],b[1]-a[1]]}}
 else if(L&&mode==='sketch'&&!dr){const p=on2(f.plane,x,y);if(!p)return;if(FREE(tool)){e.preventDefault();startDraw(snap(...p));dn.st=true}else if(!tool){const h=entAt(p);if(h)dn.dg={...h,p}}}else if(dr)e.preventDefault()};
cv.onpointermove=e=>{const [x,y]=xy(e);if(dr){const p=on2(f.plane,x,y);if(p)moveDraw(snap(p[0],p[1],snOpt()))}
 if(!dn){over3(x,y);return}const dx=x-dn.lx,dy=y-dn.ly;if(!dn.mv&&hyp(x-dn.x,y-dn.y)<5)return;dn.mv=true;dn.lx=x;dn.ly=y;
 if(dn.ar){const [a,b]=dn.ar.v,l=a*a+b*b;if(l>.02){f.d=rd(dn.ar.d+((x-dn.x)*a+(y-dn.y)*b)/l*dn.ar.k);const i=$('#dlg [data-i=d]');if(i)i.value=fx(f.d);preview()}return}
 if((dn.b===1&&!dn.sh)||dn.b===2||(dn.b===0&&e.ctrlKey)){nav.pan||seen('pan');return panBy(dx,dy)}if(dn.dg)return dragEnt(x,y);if(dn.b===0&&mode==='sketch'){if(!dr)panBy(dx,dy);return}nav.rot||seen('rot');orbit(dx,dy)};
let nav={rot:0,zoom:0,pan:0};const seen=k=>{nav[k]=1;guideUp()};
cv.onpointerup=e=>{const [x,y]=xy(e),d=dn;dn=null;if(!d)return;if(d.st){if(d.mv&&dr)commit();return}if(dr&&d.b===0&&!e.ctrlKey){return commit()}if(d.ar&&(d.mv||cmd!=='extrude'))return;if(d.dg&&d.dg.on){sn=null;return all()}if(d.mv||d.b!==0)return;click(x,y)};
cv.onpointercancel=()=>dn=null;cv.oncontextmenu=e=>e.preventDefault();cv.onpointerleave=()=>{if(!dn&&!dr&&sn&&mode==='sketch')setSn(null)};
let zm=false;// 拡大率が変わったら、太さを合わせて描き直す
cv.addEventListener('wheel',e=>{e.preventDefault();anim=null;nav.zoom||seen('zoom');const [x,y]=xy(e),k=Math.exp(Math.max(-120,Math.min(120,e.deltaMode?e.deltaY*30:e.deltaY))*(e.ctrlKey?.01:.0016)),h=Math.max(3,Math.min(400,view.h*k)),r=(view.h-h)/cv.clientHeight*2;view.t.add(V3([(x-cv.clientWidth/2)*r,-(y-cv.clientHeight/2)*r,0]).applyQuaternion(view.q));view.h=h;zm=true;dirty=true},{passive:false});
const zoomed=()=>{hl();if(mode==='sketch'){showSketches();if(dr)drawing()}else if(cmd&&cmd!=='section'&&CM[cmd].pv){clear(pvG);clear(arG);tip3=null;CM[cmd].pv()}};
const regAt=(x,y)=>{const h=aim(x,y).intersectObjects(regs.map(r=>r.m));for(const q of h)if(regs[q.object.userData.r])return q.object.userData.r;return-1};
function over3(x,y){let c='default';if(mode==='plane'){const p=planeAt(x,y),n=p&&p.q?p.q.id:null;if(n!==hp){hp=n;noOv();showPlanes();dirty=true}lit(p&&p.face?p.face.g:null);if(p)c='pointer'}
 else if(mode==='sketch'){const q=on2(f.plane,x,y);if(!q)return;if(dr)c=sn?'none':'crosshair';else if(FREE(tool)||tool==='text'){snap(...q);c=sn?'none':'crosshair'}else{if(sn)setSn(null);if(tool==='trim'){const t=Sk.piece(f.ents,q,12/ppm()),k=t&&[t.e,t.s,t.u0,t.u1].join();if(k!==(hTr&&hTr.key)){hTr=t?{...t,key:k}:null;hl()}c=t?'pointer':'crosshair'}else{const h=entAt(q),k=h&&[h.i,h.v,h.s].join();if(k!==(hEnt&&hEnt.key)){hEnt=h?{...h,key:k}:null;hl()}c=h?tool?'pointer':'move':'default'}}}
 else if(cmd)c=CM[cmd].over?CM[cmd].over(x,y):'default';cv.style.cursor=c}
const lit=g=>{if(g!==hf){hf=g;hl()}};
// 穴は、面のまん中に吸い付く
function faceMid(h,x,y){const a=[9e9,9e9,9e9],z=[-9e9,-9e9,-9e9];for(let i=h.g.start;i<h.g.start+h.g.count;i++)for(let j=0;j<3;j++){const v=vw.pos[vw.idx[i]*3+j];a[j]=Math.min(a[j],v);z[j]=Math.max(z[j],v)}const p=V3(a.map((v,j)=>(v+z[j])/2)),s=scr(p);
 // 丸い角や丸い穴の中心が先
 let b=null,d=SNPT*(sn?HOLD:1);for(const e of vw.edges){if(e.k!=='CIRCLE')continue;const q=e.c||(e.c=circOf(e)||{r:0});if(!q.r||Math.abs(q.n.dot(V3(h.g.n)))<.99||Math.abs(q.o.clone().sub(p).dot(V3(h.g.n)))>.01)continue;const t=scr(q.o),k=hyp(t[0]-x,t[1]-y);if(k<d){d=k;b=q.o}}return b?{p:b.clone(),l:'丸の中心'}:hyp(s[0]-x,s[1]-y)<SNPT*(sn?HOLD:1)?{p,l:'面のまん中'}:null}
function click(x,y){cv.focus({preventScroll:true});
 if(mode==='plane'){const p=planeAt(x,y);if(p)enterSketch({id:nid++,type:'sketch',plane:planeRef(p),ents:[]},-1);return}
 if(mode==='sketch'){const q=on2(f.plane,x,y);if(!q)return;if(tool==='text'){const p=snap(...q);skMark();f.ents.push({t:'text',x:p[0],y:p[1],h:10,s:'ABC',f:'g',g:Sk.text('ABC')});sel=f.ents.length-1;tool=null;all();const t=$('#dlg [data-t=s]');if(t){t.focus();t.select()}return}
  if(tool==='trim'){const c=Sk.piece(f.ents,q,12/ppm());if(c){skMark();f.ents=Sk.trim(f.ents,c);hTr=null;all()}return}const h=entAt(q);if(tool==='dim'){if(h)editDim(h.i,h.k);return}if(tool==='off'){if(h&&f.ents[h.i].t!=='text')startDraw(q,{i:h.i});return}if(tool==='sfil'){if(h)startDraw(q,{i:h.i,v:h.v,r0:rLast});return}
  if(h){sel=h.i;sv=f.ents[h.i].t==='path'?{v:h.v,s:h.s}:null}else{const r=regs[regAt(x,y)];sel=r&&typeof r.key==='number'?r.key:-1;sv=null}all();return}
 if(cmd&&CM[cmd].click)CM[cmd].click(x,y)}
// ---- キーボード ----
addEventListener('keydown',e=>{if(e.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;const k=(e.key==='Process'?e.code.replace('Key',''):e.key).toLowerCase();if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();e.shiftKey?swap(Y,U):swap(U,Y)}if(k==='y'){e.preventDefault();swap(Y,U)}if(k==='s'){e.preventDefault();if(!cmd&&mode==='solid')saveAs()}if(k==='o'){e.preventDefault();if(!cmd&&mode==='solid')openCad()}return}
 if(k==='escape'){tipOff();if(!$('#bmenu').hidden)bmenu();else if(dr)stopDraw();else if(cmd||mode==='plane')cancel();else if(tool){tool=null;all()}else if(sel>=0){sel=-1;sv=null;all()}return}
 if(k==='enter'&&cmd&&!e.target.closest('button')){e.preventDefault();return okCmd()}
 if(k==='delete'||k==='backspace'){if(sel<0||cmd)return;e.preventDefault();if(mode==='sketch')delEnt();else remove(sel);return}
 const b=BAR[mode==='sketch'?'sketch':'solid'].flatMap(g=>g[1]).find(b=>b.s&&b.s.toLowerCase()===k);if(b&&!e.altKey){e.preventDefault();bmenu();run(b.k)}});
// ---- 毎回の描画 ----
let W=0,H=0;
function frame(){requestAnimationFrame(frame);const w=$('#view').clientWidth,h=$('#view').clientHeight;if(w!==W||h!==H){W=w;H=h;rn.setPixelRatio(Math.min(2,devicePixelRatio||1));rn.setSize(w,h,false);dirty=true}if(anim){anim();if(!anim)zm=true;dirty=true}if(zm){zm=false;place();zoomed()}if(!dirty||!w||!h)return;dirty=false;place();rn.render(sc,cam);
 {const m=$('#snap');m.hidden=!sn;if(sn){const s=scr(sn.p);m.style.left=s[0]+'px';m.style.top=s[1]+'px';m.dataset.l=sn.l;m.classList.toggle('ln',sn.l==='線の上'||!!sn.g);m.classList.toggle('nn',!ss.nm);m.classList.toggle('dw',!!dr)}}
 for(const o of ovs){const s=scr(o.p);o.el.style.left=s[0]+o.dx+'px';o.el.style.top=s[1]+o.dy+'px'}
 const m=new T.Matrix4().makeRotationFromQuaternion(view.q.clone().invert()).elements;$('#cb').style.transform=`matrix3d(${[m[0],-m[1],m[2],0,-m[4],m[5],-m[6],0,m[8],-m[9],m[10],0,0,0,0,1]})`}
const design=()=>{try{const s=JSON.parse(localStorage.cad1||'null');if(s){F=s.F;nid=s.nid;les=s.les;guide=s.guide;cfile=s.cfile||'';fname=cfile?Pc.name(Pc.base(cfile)):'buhin'}else{F=[];nid=1}}catch(e){}};design();title();
let hash='';{try{hash=decodeURIComponent(location.hash.slice(1))}catch(e){}if(hash){if(!/^quiz/.test(hash))load(hash);history.replaceState(null,'',location.pathname)}}
window.cad={get F(){return F},get vw(){return vw},get base(){return base},get f(){return f},get cmd(){return cmd},get mode(){return mode},get tool(){return tool},get sel(){return sel},get dr(){return dr},get les(){return les},get errs(){return errs},get planes(){return planes},get nid(){return nid},get skN(){return skU.length},scr,at,V3,view,OP,out,place,run,begin,okCmd,edit,click,over3,preview,dialog,rebuild,finishSketch,commit,on2,ppm,// 動作確認と、課題（cad-quiz.js）用
 T,qzG,rfG,clear,geoOf,edgesOf,seg,lineM,bodyG,goHome,guideUp,say,hint,nameOf,basis,title,reset,fly,HOME,fitBox,redraw(){dirty=true},fit(b){fitX=b},show(o){bodyG.visible=o;dirty=true},design,
 askOut,where(k){const g=grpOf(k);if(g&&g.m==='sketch'&&mode!=='sketch'){say(`「${g.b.n}」は、スケッチを作成して面を選ぶと出てきます。`,5000);return flash('sketch')}if(g&&g.m==='solid'&&mode==='sketch'){say(`「${g.b.n}」は、スケッチを終了すると出てきます。`,5000);return flash('done')}flash(k)},
 swapF(L,n,m){fname=m||'buhin';reset();U=[];Y=[];F=L;nid=n||Math.max(0,...L.map(x=>x.id))+1;sel=-1;saved=false;cfile='';brk=0},store};
const boot=K.load().then(()=>{if(cmd||mode!=='solid'){calc(F);hint();return}rebuild();const [t,h]=fitBox();view.t.copy(t);view.h=h;zm=true;dirty=true;hint();let a=null;try{a=JSON.parse(sessionStorage.autoCase||'null');sessionStorage.removeItem('autoCase')}catch(e){}
 if(a&&Pc.base(cfile)===a.c)say(`基板に合うケースを設計しました（${a.s.join('×')}mm）。大きさは、下の「作業の履歴」をダブルクリックで直せます。よければ「ファイル」→「エクスポート」へ。ふたは「ファイル」→「開く」の「${a.l}」です。${a.k?`作りかけの設計は「${a.k}」に残しました。`:''}`,30000)}).catch(e=>{console.error(e);say('計算の部品を読み込めませんでした。インターネットにつないで、開き直してください。')});
cad.boot=boot;all();dialog();frame();say('立体の計算を準備しています…');if(typeof Quiz!=='undefined')Quiz.start(hash);
}
