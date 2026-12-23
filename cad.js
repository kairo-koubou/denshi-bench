// 3D設計の机（試作品）。画面と操作。計算は cad-kernel.js、案内の文章は cad-guide.js。
{
const T=THREE,$=s=>document.querySelector(s),V3=a=>new T.Vector3(...a),arr=v=>[v.x,v.y,v.z],cv=$('#c'),K=Kernel;
const num=t=>{const v=parseFloat(String(t).normalize('NFKC').replace(/mm/i,''));return isFinite(v)?v:NaN},rd=(v,k=1)=>Math.round(v/k)*k,fx=v=>String(Math.round(v*100)/100);
let cfile='',brk=0;// 開いている設計ファイル
let F=[],U=[],Y=[],nid=1,les=0,guide=true,saved=false;         // 作業の履歴、元に戻す、やり直す
let mode='solid',cmd=null,tool=null,f=null,idx=-1,skU=[],dr=null,touched=false,sel=-1,opened=false;
let base=null,vw=null,errs={},planes={},err='';
// ---- 3D ----
const rn=new T.WebGLRenderer({canvas:cv,antialias:true}),sc=new T.Scene();sc.background=new T.Color('#dfe4e8');
const cam=new T.OrthographicCamera(-1,1,1,-1,.1,6000);sc.add(cam);
const sun=new T.DirectionalLight('#fff',.75);sun.position.set(-1,2,3);cam.add(sun,sun.target);sc.add(new T.HemisphereLight('#fff','#a9b4bd',.62));
const view={q:new T.Quaternion(),t:V3([25,20,0]),h:55};let dirty=true,anim=null;
const grid=new T.Group(),bodyG=new T.Group(),skG=new T.Group(),pvG=new T.Group(),hlG=new T.Group(),plG=new T.Group(),arG=new T.Group();sc.add(grid,bodyG,skG,pvG,hlG,plG,arG);
const lineM=(c,o=1)=>new T.LineBasicMaterial({color:c,transparent:o<1,opacity:o}),seg=(p,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return new T.LineSegments(g,m)};
{const a=[],b=[];for(let i=-20;i<=20;i++)if(i)(i%5?a:b).push(i*10,-200,0,i*10,200,0,-200,i*10,0,200,i*10,0);grid.add(seg(a,lineM('#cbd2d7')),seg(b,lineM('#b1bac1')),seg([-200,0,0,200,0,0],lineM('#d0463c')),seg([0,-200,0,0,200,0],lineM('#3a9a4c')))}
const clear=g=>{for(const o of[...g.children]){g.remove(o);o.traverse(m=>m.geometry&&m.geometry.dispose())}};
const basis=p=>{const x=V3(p.x),n=V3(p.n),y=n.clone().cross(x);return new T.Matrix4().makeBasis(x,y,n).setPosition(...p.o)};
const quat=(x,n)=>{const X=V3(x),N=V3(n);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,N.clone().cross(X),N))};
const HOME=(()=>{const n=V3([.55,-1,.75]).normalize(),x=V3([0,0,1]).cross(n).normalize();return quat(arr(x),arr(n))})();view.q.copy(HOME);
const ppm=()=>cv.clientHeight/(2*view.h);
function place(){const a=cv.clientWidth/Math.max(1,cv.clientHeight),h=view.h;cam.left=-h*a;cam.right=h*a;cam.top=h;cam.bottom=-h;cam.quaternion.copy(view.q);cam.position.copy(view.t).addScaledVector(V3([0,0,1]).applyQuaternion(view.q),2000);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
function fly(q,t,h){const s={q:view.q.clone(),t:view.t.clone(),h:view.h},t0=performance.now(),D=matchMedia('(prefers-reduced-motion:reduce)').matches?1:350;anim=()=>{const u=Math.min(1,(performance.now()-t0)/D),e=u*u*(3-2*u);T.Quaternion.slerp(s.q,q,view.q,e);if(t)view.t.lerpVectors(s.t,t,e);if(h)view.h=s.h+(h-s.h)*e;if(u===1)anim=null}}
function fitBox(){let b=vw&&vw.box;if(!b)return[V3([25,20,0]),55];const a=V3(b[0]),z=V3(b[1]);return[a.clone().add(z).multiplyScalar(.5),Math.max(25,a.distanceTo(z)*.72)]}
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
function showBody(w,keep){clear(bodyG);if(!keep)mesh=null;if(!w)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(w.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(w.nor,3));g.setIndex([...w.idx]);const m=new T.Mesh(g,bodyM);bodyG.add(m);if(!keep)mesh=m;
 const p=[];for(const e of w.edges)for(let i=0;i+5<e.pts.length;i+=3)p.push(...e.pts.slice(i,i+6));bodyG.add(seg(p,lineM('#2b3942')))}
function calc(list){if(!K.ready)return;const r=K.build(list);base=r.body;planes=r.planes;vw=K.view(r.body);return r}
function rebuild(){const r=calc(F);errs=r?r.errs:{};showBody(vw);all()}
const isUsed=s=>F.some(x=>x.type==='extrude'&&x.sk===s.id);
// ---- スケッチの表示 ----
const pathOf=(e,h)=>{const p=h?new T.Path():new T.Shape();if(e.t==='rect'){p.moveTo(e.x,e.y);p.lineTo(e.x+e.w,e.y);p.lineTo(e.x+e.w,e.y+e.h);p.lineTo(e.x,e.y+e.h);p.closePath()}else p.absarc(e.x,e.y,e.r,0,Math.PI*2,false);return p};
const outline=e=>{const q=e.t==='rect'?[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]]:[...Array(64)].map((_,i)=>[e.x+e.r*Math.cos(i*Math.PI/32),e.y+e.r*Math.sin(i*Math.PI/32)]);return q.flatMap((a,i)=>{const b=q[(i+1)%q.length];return[a[0],a[1],0,b[0],b[1],0]})};
const shapeOf=(ents,i)=>{const s=pathOf(ents[i]);for(const k of K.regions(ents)[i].kids)s.holes.push(pathOf(ents[k],1));return s};
const flatM=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:T.DoubleSide,depthWrite:false,depthTest:false});
let regs=[],hov=-1;
function showSketches(){clear(skG);regs=[];const S=F.filter(x=>x.type==='sketch'&&x!==F[idx]&&(mode==='sketch'?false:1));
 let L=S.filter(s=>!isUsed(s));if(cmd==='extrude'){const c=S.filter(s=>s.id===f.sk);if(idx>=0)L=c;else if(!L.length)L=S;if(c[0]&&!L.includes(c[0]))L.push(c[0])}else if(cmd)L=[];
 for(const s of L){const p=planes[s.id]||s.plane;add(s,p)}
 if(mode==='sketch')add(f,f.plane);
 function add(s,p){const g=new T.Group();g.applyMatrix4(basis(p));skG.add(g);s.ents.forEach((e,i)=>{const pk=cmd==='extrude'&&f.sk===s.id&&f.pick.includes(i),n=regs.length;const m=new T.Mesh(new T.ShapeGeometry(shapeOf(s.ents,i),32),flatM(pk?'#0a6ebd':'#58a6de',pk?.55:n===hov?.45:.22));m.renderOrder=3;m.userData.r=n;g.add(m);regs.push({s,i,m});
   const l=seg(outline(e),lineM(mode==='sketch'&&sel===i?'#e07800':'#0a5a9c'));l.material.depthTest=false;l.renderOrder=4;g.add(l)})}}
function labels(){noOv();if(mode!=='sketch'||dr)return;f.ents.forEach((e,i)=>{const put=(k,v,x,y,dx,dy)=>{const b=over(mk('button','lab',(k==='r'?'⌀':'')+fx(v)),at(f.plane,x,y),dx,dy);b.title='クリックして数字を変える';b.onclick=()=>editDim(i,k)};
  if(e.t==='rect'){put('w',e.w,e.x+e.w/2,e.y,0,20);put('h',e.h,e.x+e.w,e.y+e.h/2,34,0)}else put('r',e.r*2,e.x+e.r*.7,e.y+e.r*.7,22,-14)})}
function editDim(i,k){const e=f.ents[i];noOv();const v=k==='r'?e.r*2:e[k],p=k==='w'?[e.x+e.w/2,e.y]:k==='h'?[e.x+e.w,e.y+e.h/2]:[e.x+e.r*.7,e.y+e.r*.7];const n=over(mk('input','dim'),at(f.plane,...p),k==='w'?0:34,k==='w'?22:0);n.value=fx(v);n.setAttribute('aria-label','寸法');let end=false;
 const fin=ok=>{if(end)return;end=true;const q=num(n.value);if(ok&&q>0&&q!==v){skMark();if(k==='r')e.r=q/2;else e[k]=q}all()};n.onkeydown=x=>{x.stopPropagation();if(x.isComposing)return;if(x.key==='Enter')fin(1);if(x.key==='Escape')fin(0)};n.onblur=()=>fin(1);dirty=true;setTimeout(()=>{n.focus();n.select()})}
const skMark=()=>{skU.push(JSON.stringify(f.ents))};
// ---- 描く ----
// 吸い付き：点は14px、線は7pxで捕まえ、少し余分に動かすまで離さない（カーソルが止まる感じ）
const SDEF={on:1,pw:1,nm:1},ss={...SDEF};try{Object.assign(ss,JSON.parse(localStorage.cadSet||'{}'))}catch(e){}
let sn=null;const setSn=s=>{sn=s;dirty=true},SNPT=14,SNLN=7,HOLD=1.7;
function snapPts(){const P=[[0,0,'原点']],S=[];const ln=(a,b)=>{P.push([(a[0]+b[0])/2,(a[1]+b[1])/2,'中点']);S.push([a,b])};
 for(const e of f.ents)if(e.t==='rect'){const c=[[e.x,e.y],[e.x+e.w,e.y],[e.x+e.w,e.y+e.h],[e.x,e.y+e.h]];c.forEach((q,i)=>{P.push([...q,'角']);ln(q,c[(i+1)%4])});P.push([e.x+e.w/2,e.y+e.h/2,'中心'])}else{P.push([e.x,e.y,'中心']);for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])P.push([e.x+a*e.r,e.y+b*e.r,'円の端'])}
 if(vw){const p=f.plane,to=v=>{const d=v.map((q,i)=>q-p.o[i]);return[K.dot(d,p.x),K.dot(d,K.cross(p.n,p.x)),K.dot(d,p.n)]};for(const e of vw.edges){const a=to([...e.pts.slice(0,3)]),b=to([...e.pts.slice(-3)]);if(Math.abs(a[2])>.01||Math.abs(b[2])>.01)continue;if(e.pts.length===6){P.push([a[0],a[1],'角'],[b[0],b[1],'角']);ln(a,b)}}}return[P,S]}
const snap=(x,y)=>{if(!ss.on){setSn(null);return[rd(x),rd(y)]}const k=ppm()/ss.pw,[P,S]=snapPts();let b=null,d=1e9;
 for(const q of P){const t=Math.hypot(q[0]-x,q[1]-y)*k,lim=SNPT*(sn&&sn.l===q[2]&&Math.hypot(sn.x-q[0],sn.y-q[1])<1e-6?HOLD:1);if(t<lim&&t/lim<d){d=t/lim;b=q}}
 if(!b){d=1e9;for(const [a,c] of S){const X=c[0]-a[0],Y=c[1]-a[1],L=X*X+Y*Y;if(!L)continue;let u=((x-a[0])*X+(y-a[1])*Y)/L;if(u<0||u>1)continue;const l=Math.sqrt(L);u=Math.min(1,rd(u*l)/l);const q=[a[0]+u*X,a[1]+u*Y],t=Math.abs((x-a[0])*Y-(y-a[1])*X)/l*k,lim=SNLN*(sn&&sn.l==='線の上'?HOLD:1);if(t<lim&&t<d){d=t;b=[...q,'線の上']}}}
 setSn(b?{x:b[0],y:b[1],l:b[2],p:at(f.plane,b[0],b[1])}:null);return b?[b[0],b[1]]:[rd(x),rd(y)]};
function startDraw(p){sel=-1;dr={t:tool,x:p[0],y:p[1],w:0,h:0,r:0,sx:1,sy:1,lk:{}};noOv();const add=(k,l)=>{const n=over(mk('input','dim'),at(f.plane,p[0],p[1]));n.setAttribute('aria-label',l);n.dataset.d=k;n.oninput=()=>{dr.lk[k]=num(n.value)>0;if(dr.lk[k]){const v=num(n.value);if(k==='r')dr.r=v/2;else dr[k]=v}drawing()};n.onkeydown=e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();commit()}if(e.key==='Escape')stopDraw()};return n};
 dr.in=tool==='rect'?[add('w','横の長さ'),add('h','縦の長さ')]:[add('r','直径')];setTimeout(()=>dr&&dr.in[0].focus());drawing();guideUp()}
const drEnt=()=>dr.t==='rect'?{t:'rect',x:dr.sx<0?dr.x-dr.w:dr.x,y:dr.sy<0?dr.y-dr.h:dr.y,w:dr.w,h:dr.h}:{t:'circle',x:dr.x,y:dr.y,r:dr.r};
function moveDraw(p){if(dr.t==='rect'){const a=p[0]-dr.x,b=p[1]-dr.y;if(a)dr.sx=Math.sign(a);if(b)dr.sy=Math.sign(b);if(!dr.lk.w)dr.w=Math.abs(a);if(!dr.lk.h)dr.h=Math.abs(b)}else if(!dr.lk.r)dr.r=Math.hypot(p[0]-dr.x,p[1]-dr.y);if(dr.t==='circle'&&!dr.lk.r)dr.r=rd(dr.r*2)/2;drawing()}
function drawing(){clear(pvG);const e=drEnt();if(e.t==='rect'?e.w||e.h:e.r){const l=seg(outline(e),lineM('#e07800'));l.applyMatrix4(basis(f.plane));l.material.depthTest=false;l.renderOrder=6;pvG.add(l)}
 for(const n of dr.in){const k=n.dataset.d,o=ovs.find(x=>x.el===n);if(!dr.lk[k]){n.value=fx(k==='r'?dr.r*2:dr[k]);if(document.activeElement===n)n.select()}
  if(k==='w')Object.assign(o,{p:at(f.plane,e.x+e.w/2,dr.y),dx:0,dy:dr.sy>0?26:-26});else if(k==='h')Object.assign(o,{p:at(f.plane,dr.x+dr.sx*dr.w,e.y+e.h/2),dx:dr.sx*48,dy:0});else Object.assign(o,{p:at(f.plane,e.x,e.y),dx:0,dy:-28})}dirty=true}
function commit(){const e=drEnt();if(e.t==='rect'?!(e.w>0&&e.h>0):!(e.r>0))return;skMark();f.ents.push(e);stopDraw()}
function stopDraw(){dr=null;sn=null;clear(pvG);all();cv.focus({preventScroll:true})}
// ---- 面を選ぶ・スケッチに入る ----
const OP=[{k:'XY 平面（床）',o:[0,0,0],x:[1,0,0],n:[0,0,1]},{k:'XZ 平面（正面）',cx:-20,o:[0,0,0],x:[1,0,0],n:[0,-1,0]},{k:'YZ 平面（右横）',o:[0,0,0],x:[0,1,0],n:[1,0,0]}];let hp=null;
function showPlanes(){clear(plG);if(mode!=='plane')return;OP.forEach((p,i)=>{const m=new T.Mesh(new T.PlaneGeometry(36,36).translate(p.cx||20,20,0),flatM('#f0a030',hp===i?.75:guide&&les<2&&i===0?.55:.28));m.material.depthTest=true;m.applyMatrix4(basis(p));m.userData.p=i;plG.add(m);if(!vw||hp===i)over(mk('span','lab',p.k),at(p,p.cx||20,20)).style.pointerEvents='none'})}
const faceAt=(x,y)=>{if(!mesh||!vw)return null;const h=aim(x,y).intersectObject(mesh)[0];if(!h)return null;const i=h.faceIndex*3,g=vw.faces.find(q=>i>=q.start&&i<q.start+q.count);return g&&{g,p:arr(h.point),d:h.distance}};
const facePlane=h=>{const n=h.g.n,x=Math.abs(n[2])>.99?[1,0,0]:arr(V3([0,0,1]).cross(V3(n)).normalize());return{o:n.map(v=>v*K.dot(h.p,n)),x,n,f:K.frac(base,h.p,n)}};
function planeAt(x,y){const a=aim(x,y).intersectObjects(plG.children)[0],b=faceAt(x,y);if(b&&b.g.n&&(!a||b.d<a.distance+.01))return{face:b};return a?{i:a.object.userData.p}:null}
function enterSketch(sk,i){f=sk;idx=i;mode='sketch';tool=null;cmd=null;sel=-1;skU=[];hp=null;const p=f.plane;let c=at(p,30,20),h=45;if(f.ents.length){const a=f.ents.map(e=>e.t==='rect'?[e.x,e.y,e.x+e.w,e.y+e.h]:[e.x-e.r,e.y-e.r,e.x+e.r,e.y+e.r]),l=Math.min(...a.map(q=>q[0])),b=Math.min(...a.map(q=>q[1])),r=Math.max(...a.map(q=>q[2])),t=Math.max(...a.map(q=>q[3]));c=at(p,(l+r)/2,(b+t)/2);h=Math.max(20,(t-b)*.9,(r-l)*.6)}else if(p.f!=null){const [q,z]=fitBox();c=q;h=z}
 fly(quat(p.x,p.n),c,h);all()}
function finishSketch(){if(dr)stopDraw();const s=f,i=idx;mode='solid';tool=null;f=null;idx=-1;if(s.ents.length)put(s,i);else rebuild();goHome()}
// ---- 履歴に入れる ----
const mark=()=>{U.push(JSON.stringify(F));Y=[]};
function put(x,i){mark();F=F.slice();if(i>=0)F[i]=x;else F.push(x);rebuild()}
function swap(a,b){if(mode==='sketch'){if(a===U&&skU.length){f.ents=JSON.parse(skU.pop());sel=-1;all()}return}if(!a.length)return;if(cmd||mode==='plane')cancel();if(a===U&&brk&&U.length<=brk){cfile='';brk=0;title()}b.push(JSON.stringify(F));F=JSON.parse(a.pop());sel=-1;rebuild()}
// ---- コマンド ----
function begin(k,ed=-1){if(dr)stopDraw();if(cmd||mode==='plane')cancel();err='';touched=false;hov=-1;
 if(k==='sketch'){mode='plane';sel=-1;goHome();return all()}
 if(!K.ready){say('立体の計算を準備しています。少し待ってから、もう一度押してください。',4000);return}
 const hasBody=ed>=0?ed>0&&!!K.build(F.slice(0,ed)).body:!!base;
 if(k==='extrude'&&!F.some(x=>x.type==='sketch')){say('先に「スケッチを作成」で、元になる絵を描きます。',4000);return flash('sketch')}
 if(k!=='extrude'&&!hasBody){say('先に立体が必要です。スケッチを描いて「押し出し」をします。',4000);return flash(F.length?'extrude':'sketch')}
 cmd=k;idx=ed;sel=-1;
 if(ed>=0){f=JSON.parse(JSON.stringify(F[ed]));touched=true;calc(F.slice(0,ed));showBody(vw)}
 else if(k==='extrude'){const S=F.filter(x=>x.type==='sketch'),s=S.filter(x=>!isUsed(x)).pop()||S[S.length-1];f={id:nid++,type:'extrude',sk:s.id,pick:s.ents.length===1?[0]:[],d:10,op:hasBody?'join':'new'}}
 else if(k==='hole')f={id:nid++,type:'hole',p:null,n:null,f:null,dia:5,depth:null};
 else f={id:nid++,type:'fillet',r:3,edges:[]};
 f.body=undefined;hasB=hasBody;all();preview();dialog()}
let hasB=false,pt=0;
function cancel(){cmd=null;f=null;idx=-1;mode='solid';hp=null;clear(pvG);clear(arG);clear(hlG);rebuild();dialog()}
function good(){return cmd==='extrude'?f.pick.length&&f.d:cmd==='hole'?f.p&&f.dia>0&&(f.depth==null||f.depth>0):f.edges.length&&f.r>0}
function okCmd(){if(!cmd||!good())return;const L=F.slice();if(idx>=0)L[idx]=f;else L.push(f);const e=K.build(L).errs[f.id];if(e){err=e;return dialog()}const x=f,i=idx;cmd=null;f=null;idx=-1;clear(pvG);clear(arG);clear(hlG);put(x,i);dialog();cv.focus({preventScroll:true})}
function preview(){clear(pvG);clear(arG);err='';if(!cmd)return;
 if(cmd==='extrude'){const s=F.find(x=>x.id===f.sk),p=planes[f.sk]||s.plane;if(!touched&&hasB)f.op=f.d<0&&p.f!=null?'cut':'join';const o=$('#dlg [data-i=op]');if(o)o.value=f.op;
  if(f.d)for(const i of f.pick){if(!s.ents[i])continue;const g=new T.ExtrudeGeometry(shapeOf(s.ents,i),{depth:Math.abs(f.d),bevelEnabled:false,curveSegments:32});if(f.d<0)g.translate(0,0,f.d);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:f.op==='cut'?'#d8443a':'#3f9be0',transparent:true,opacity:.5,side:T.DoubleSide,depthTest:f.op!=='cut'}));m.renderOrder=5;m.applyMatrix4(basis(p));pvG.add(m)}
  if(f.pick.length)arrow(p,s.ents[f.pick[0]])}
 if(cmd==='hole'&&f.p&&vw){const n=V3(f.n),[a,z]=[0,1].map(k=>Math[k?'max':'min'](...[0,1,2,3,4,5,6,7].map(i=>K.dot([0,1,2].map(j=>vw.box[(i>>j)&1][j]),f.n)))),h=f.depth==null?z-a+1:f.depth;if(f.dia>0&&h>0){const m=new T.Mesh(new T.CylinderGeometry(f.dia/2,f.dia/2,h,32),new T.MeshStandardMaterial({color:'#d8443a',transparent:true,opacity:.6,depthTest:false}));m.renderOrder=5;m.quaternion.setFromUnitVectors(V3([0,1,0]),n);m.position.copy(V3(f.p)).addScaledVector(n,-h/2);pvG.add(m)}}
 if(cmd==='fillet'){clearTimeout(pt);pt=setTimeout(()=>{if(cmd!=='fillet')return;let w=vw;if(good()){const L=F.slice(0,idx>=0?idx:F.length).concat(f),r=K.build(L);if(r.errs[f.id])err=r.errs[f.id];else w=K.view(r.body)}showBody(w,1);const p=$('#dlg .err');if(p)p.textContent=err;dirty=true},120)}
 hl();const b=$('#dlg .ok');if(b)b.disabled=!good();dirty=true;guideUp()}
let tip3=null;
function arrow(p,e){const c=e.t==='rect'?[e.x+e.w/2,e.y+e.h/2]:[e.x,e.y],s=1/ppm(),sg=Math.sign(f.d)||1,z=f.d,m=new T.MeshBasicMaterial({color:'#e07800',depthTest:false,transparent:true}),g=new T.Group();const r=new T.Mesh(new T.CylinderGeometry(2.5*s,2.5*s,34*s,12).translate(0,17*s,0),m),k=new T.Mesh(new T.ConeGeometry(9*s,20*s,20).translate(0,44*s,0),m);g.add(r,k);g.traverse(o=>o.renderOrder=8);g.quaternion.setFromUnitVectors(V3([0,1,0]),V3(p.n).multiplyScalar(sg));g.position.copy(at(p,...c,z));arG.add(g);tip3={p:at(p,...c,z+sg*40*s),n:V3(p.n)}}
// ---- 角（辺）を選ぶ ----
let he=-1,hf=null,hEnt=null;
function edgeAt(x,y){let b=-1,d=1;if(!vw)return b;vw.edges.forEach((e,i)=>{let q=null;for(let j=0;j<e.pts.length;j+=3){const v=V3(e.pts.slice(j,j+3)),s=scr(v);if(q){const dx=s[0]-q.s[0],dy=s[1]-q.s[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((x-q.s[0])*dx+(y-q.s[1])*dy)/L)):0,k=Math.hypot(q.s[0]+t*dx-x,q.s[1]+t*dy-y)/(i===he?20:12);if(k<d){const P=q.v.clone().lerp(v,t),a=scr(P),h=aim(a[0],a[1]).intersectObject(mesh)[0],far=ray.ray.origin.distanceTo(P);if(!h||h.distance>far-.4){d=k;b=i}}}q={v,s}}});return b}
const sameE=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))<.02;
function hl(){clear(hlG);if(hf&&vw&&(cmd==='hole'||mode==='plane')){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vw.pos,3));g.setIndex([...vw.idx.slice(hf.start,hf.start+hf.count)]);const m=new T.Mesh(g,flatM('#ff9a2e',.35));m.material.depthTest=true;hlG.add(m)}
 const thick=(P,c,w)=>{const s=w/ppm();for(let j=0;j+1<P.length;j++){const v=P[j+1].clone().sub(P[j]),L=v.length();if(L<1e-6)continue;const m=new T.Mesh(new T.CylinderGeometry(s,s,L,8),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=7;m.quaternion.setFromUnitVectors(V3([0,1,0]),v.normalize());m.position.copy(P[j]).lerp(P[j+1],.5);hlG.add(m)}};
 if(mode==='sketch'&&hEnt&&!dr&&f.ents[hEnt.i]){const o=outline(f.ents[hEnt.i]),P=[];for(let j=0;j<o.length;j+=3)P.push(at(f.plane,o[j],o[j+1]));if(f.ents[hEnt.i].t==='rect'&&tool==='dim'){const a=hEnt.k==='w'?[0,4]:[2,6];for(const n of a)thick([P[n],P[n+1]],'#e07800',2.6)}else for(let j=0;j<P.length;j+=2)thick([P[j],P[j+1]],'#e07800',2.6)}
 if(cmd==='fillet'&&vw)vw.edges.forEach((e,i)=>{const on=f.edges.some(q=>sameE(q,e.rel)),h=i===he;if(!on&&!h)return;const P=[];for(let j=0;j<e.pts.length;j+=3)P.push(V3(e.pts.slice(j,j+3)));thick(P,on?'#0a6ebd':'#e07800',h?4:2.4)});
 dirty=true}
// ---- 右の設定パネル ----
const NM={sketch:'スケッチ',extrude:'押し出し',hole:'穴',fillet:'フィレット'};
function dialog(){const d=$('#dlg');d.hidden=!cmd;if(!cmd){d.innerHTML='';return guideUp()}
 const t=(k,l,v,x='mm')=>`<label>${l}<input data-i="${k}" type="text" inputmode="decimal" value="${v}" autocomplete="off" aria-label="${l}（${x}）"></label>`;let h='';
 if(cmd==='extrude')h=`<p>${f.pick.length?f.pick.length+'か所を押し出します。青い所をクリックすると、選び直せます。':'押し出す所（青い所）をクリックします。'}</p>${t('d','距離 mm',fx(f.d))}<label>操作<select data-i="op">${hasB?'<option value="join">結合（足す）</option><option value="cut">切り取り（けずる）</option>':'<option value="new">新規ボディ</option>'}</select></label><p>数字の前に - を付けると、反対向きになります。</p>`;
 if(cmd==='hole'){const p=f.p&&facePos();h=f.p?`${t('dia','直径 mm',fx(f.dia))}<label>深さ<select data-i="thr"><option value="1">すべて（通す）</option><option value="0">距離で決める</option></select></label>${f.depth==null?'':t('depth','距離 mm',fx(f.depth))}${t('u','横の位置',fx(p[0]))}${t('v','縦の位置',fx(p[1]))}<p>別の所をクリックすると、穴が動きます。</p>`:'<p>穴をあける面をクリックします。</p>'}
 if(cmd==='fillet')h=`<p>${f.edges.length?f.edges.length+'本の角を丸めます。もう一度クリックすると外れます。':'丸めたい角の線をクリックします。'}</p>${t('r','半径 mm',fx(f.r))}`;
 d.innerHTML=`<h2>${NM[cmd]}</h2>${h}<p class="err" role="alert">${err}</p><div class="r">${idx>=0?'<button class="del">削除</button>':''}<button class="no">キャンセル</button><button class="ok"${good()?'':' disabled'}>OK</button></div>`;
 const o=d.querySelector('[data-i=op]');if(o)o.value=f.op;const r=d.querySelector('[data-i=thr]');if(r)r.value=f.depth==null?1:0;
 d.querySelector('.ok').onclick=okCmd;d.querySelector('.no').onclick=cancel;const x=d.querySelector('.del');if(x)x.onclick=()=>{const i=idx;cancel();remove(i)};
 d.querySelectorAll('[data-i]').forEach(e=>{e.oninput=()=>{const k=e.dataset.i,v=num(e.value);if(k==='op'){f.op=e.value;touched=true}else if(k==='thr'){f.depth=e.value==='1'?null:5;dialog();return preview()}else if(k==='u'||k==='v'){if(isFinite(v)){const q=facePos();q[k==='u'?0:1]=v;f.p=arr(at(facePl(),...q))}}else f[k]=isFinite(v)?v:0;preview()};
  e.onkeydown=q=>{q.stopPropagation();if(q.isComposing)return;if(q.key==='Enter'){q.preventDefault();okCmd()}if(q.key==='Escape')cancel()}});
 guideUp()}
const facePl=()=>{const n=f.n,x=Math.abs(n[2])>.99?[1,0,0]:arr(V3([0,0,1]).cross(V3(n)).normalize());return{o:n.map(v=>v*K.dot(f.p,n)),x,n}},facePos=()=>{const p=facePl();return[K.dot(f.p,p.x),K.dot(f.p,K.cross(p.n,p.x))]};
const focus1=()=>{const e=$('#dlg input');if(e){e.focus();e.select()}};
// ---- 下の履歴・左の一覧・上のボタン ----
function remove(i){const x=F[i];if(!x)return;mark();F=F.filter((q,j)=>j!==i&&!(x.type==='sketch'&&q.type==='extrude'&&q.sk===x.id));sel=-1;rebuild()}
const edit=i=>{const x=F[i];if(!x)return;if(mode==='sketch')return;if(cmd||mode==='plane')cancel();if(x.type==='sketch'){calc(F.slice(0,i));showBody(vw);const p=planes[x.id]||x.plane;const c=JSON.parse(JSON.stringify(x));K.ready&&base&&x.plane.f!=null&&(c.plane=K.build(F.slice(0,i+1)).planes[x.id]);enterSketch(c,i)}else begin(x.type,i)};
function lists(){const cnt={};const nm=F.map(x=>NM[x.type]+(cnt[x.type]=(cnt[x.type]||0)+1));
 const L=$('#line');L.innerHTML='<span>作業の履歴<br>ダブルクリックで直せます</span>';F.forEach((x,i)=>{const b=mk('button','f'+(errs[x.id]?' bad':''));b.innerHTML=svg(x.type)+`<span></span>`;b.lastChild.textContent=nm[i]+(errs[x.id]?' ⚠':'');b.title=errs[x.id]||'ダブルクリックで直す／Deleteキーで消す';b.dataset.fi=i;b.setAttribute('aria-pressed',mode!=='sketch'&&sel===i);b.onclick=()=>{if(mode==='sketch'||cmd)return;sel=i;L.querySelectorAll('.f').forEach((q,j)=>q.setAttribute('aria-pressed',j===i))};b.ondblclick=()=>edit(i);b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();edit(i)}};L.append(b)});
 const t=$('#tree');t.innerHTML=`<b>ブラウザ</b>`;const add=(s,g)=>{const b=mk('button','',s);b.onclick=g;t.append(b)};add('原点（赤X・緑Y）',goHome);if(vw)add('ボディ1',goHome);F.forEach((x,i)=>x.type==='sketch'&&add(nm[i],()=>edit(i)));
 $('#undo').disabled=mode==='sketch'?!skU.length:!U.length;$('#redo').disabled=mode==='sketch'||!Y.length;$('[data-f=out]').disabled=!vw}
let barM='';
function bar(){const m=mode==='sketch'?'sketch':'solid';if(barM!==m){barM=m;$('#bar').innerHTML=`<span class="ws">${m==='sketch'?'スケッチ':'デザイン｜ソリッド'}</span>`+`<div class="set">${BAR[m].map(([g,L])=>`<div class="grp"><div>${L.map(b=>`<button class="tb${b.k?'':' no'}" ${b.k?`data-k="${b.k}"`:'aria-disabled="true"'} data-n="${b.n}">${svg(b.i)}${b.n}</button>`).join('')}</div><span>${g} ▾</span></div>`).join('')}</div>`+(m==='sketch'?'<button id="done" data-k="done">✓ スケッチを終了</button>':'')}
 document.querySelectorAll('.tb').forEach(b=>b.setAttribute('aria-pressed',!!b.dataset.k&&(b.dataset.k===tool||b.dataset.k===cmd||(mode==='plane'&&b.dataset.k==='sketch'))))}
const HELP={rect:'1つ目の角をクリック → 動かして、もう1度クリック',circle:'中心をクリック → 広げて、もう1度クリック',dim:'長さを決めたい線をクリック'};
$('#help').onclick=()=>$('#helpD').showModal();
{const ui=()=>{$('#sOn').checked=!!ss.on;$('#sPw').value=ss.pw;$('#sNm').checked=!!ss.nm;$('#sSub').hidden=!ss.on;$('#sOff').hidden=!!ss.on;if(!ss.on)setSn(null);dirty=true;try{localStorage.cadSet=JSON.stringify(ss)}catch(e){}};
 $('#setB').onclick=()=>{ui();$('#setD').showModal()};$('#sOn').onchange=e=>{ss.on=+e.target.checked;ui()};$('#sNm').onchange=e=>{ss.nm=+e.target.checked;ui()};$('#sPw').onchange=e=>{ss.pw=+e.target.value;ui()};$('#sDef').onclick=()=>{Object.assign(ss,SDEF);ui()}}
let mt=0;function say(t,ms){const m=$('#msg');clearTimeout(mt);m.textContent=t;m.hidden=!t;if(ms)mt=setTimeout(hint,ms)}
function hint(){say(mode==='plane'?vw?'絵を描く面をクリック（立体の平らな面にも描けます）':'絵を描く面をクリック（Escでやめる）':mode==='sketch'?tool?HELP[tool]:f.ents.length?'続けて描くか、スケッチを終了します':'道具を選びます（長方形はR、円はC）':'')}
function all(){if(mode!=='sketch')hEnt=null;if(!dr&&!(cmd==='hole'))sn=null;bar();lists();showSketches();labels();if(mode==='plane'){noOv();showPlanes()}else clear(plG);grid.matrixAutoUpdate=false;grid.matrix.copy(mode==='sketch'?basis(f.plane):new T.Matrix4());hint();hl();guideUp();store();dirty=true}
// ---- 案内 ----
let pad=true;const ctx=()=>({nav,pad,mode,tool,cmd,f,drawing:!!dr,sk:mode==='sketch'?f:null,saved,has:t=>F.some(x=>x.type===t&&!errs[x.id]),anySk:g=>[...F,...(mode==='sketch'?[f]:[])].some(x=>x.type==='sketch'&&x.ents.some(g))});
let fl=null,ft=0;
function guideUp(){const c=ctx();while(les<LESSON.length&&LESSON[les].ok(c))les++;const L=LESSON[les],e=$('#coach');
 e.innerHTML=!guide?'<button id="gOn">案内を出す</button>':L?`<h2>はじめての部品：${les+1} / ${LESSON.length}</h2><div id="prog"><i style="width:${les/LESSON.length*100}%"></i></div><strong>${L.t}</strong><p>${L.say(c)}</p><div class="r"><button id="gOff">案内を隠す</button></div>`:`<h2>はじめての部品</h2><div id="prog"><i style="width:100%"></i></div><strong>完成です！</strong><p>次は、案内なしで同じ物を作ってみましょう。その次は、<mark>Fusion</mark>で同じ順番に進めてみてください。</p><div class="r"><button id="again">案内なしで作る</button><button id="gOff">閉じる</button></div>`;
 if(guide&&L&&L.nav)e.querySelector('.r').insertAdjacentHTML('afterbegin',`<button id="gPad">${pad?'マウスの場合':'タッチパッドの場合'}</button><button id="gKnow">知っている</button>`);
 const b=(i,g)=>{const x=$(i);if(x)x.onclick=g};b('#gPad',()=>{pad=!pad;guideUp()});b('#gKnow',()=>{nav={rot:1,zoom:1,pan:1};guideUp()});b('#gOff',()=>{guide=false;all()});b('#gOn',()=>{guide=true;all()});b('#again',()=>{guide=false;fresh()});
 light(fl||(guide&&L?L.glow(c):null))}
function light(k){document.querySelectorAll('.glow').forEach(e=>e.classList.remove('glow'));if(!k||k==='plane')return;const e=k==='ok'?$('#dlg .ok'):k==='fileB'?$('#fileB'):k==="oGame"?$("#oGame"):k==='undo'?$('#undo'):k==='edit'?[...document.querySelectorAll('#line .f')].find((_,i)=>F[i].type==='sketch'):k.startsWith('file:')?$(`[data-f=${k.slice(5)}]`):$(`[data-k=${k}]`);if(e)e.classList.add('glow')}
function flash(k){fl=k;clearTimeout(ft);light(k);const e=$('.glow');if(e)e.scrollIntoView({block:'nearest',inline:'center'});ft=setTimeout(()=>{fl=null;guideUp()},5000)}
const where=k=>{for(const m in BAR)for(const [g,L] of BAR[m])for(const b of L)if(b.k===k)return{m,g,n:b.n};return null};
function find(){const q=$('#q').value.normalize('NFKC').toLowerCase().trim(),h=$('#hits');h.hidden=!q;if(!q)return;const R=WANT.filter(w=>w[2].toLowerCase().includes(q)||w[0].split(' ').some(k=>k.includes(q)||q.includes(k)));h.innerHTML=R.length?'':'<p style="margin:8px">見つかりません。「穴」「丸くする」「大きさ」などで試してください。</p>';
 for(const [,k,t] of R.slice(0,6)){const b=mk('button','',t),w=where(k),s=mk('small','',w?`場所：${w.m==='sketch'?'スケッチの中':'ソリッド'} › ${w.g} › ${w.n}`:k==='undo'?'場所：いちばん上':'場所：ファイル');b.append(s);b.onclick=()=>{h.hidden=true;$('#q').value='';if(k.startsWith('file:')){menu(true);say('ここから保存します。',5000);return flash(k)}if(w&&w.m==='sketch'&&mode!=='sketch'){say(`「${w.n}」は、スケッチを作成して面を選ぶと出てきます。`,5000);return flash('sketch')}if(w&&w.m==='solid'&&mode==='sketch'){say(`「${w.n}」は、スケッチを終了すると出てきます。`,5000);return flash('done')}say(w?`光っている所が「${w.n}」です。`:'光っている所です。',5000);flash(k)};h.append(b)}}
$('#q').oninput=find;$('#q').onkeydown=e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Enter'){const b=$('#hits button');if(b)b.click()}if(e.key==='Escape'){$('#q').value='';find();cv.focus()}};
// ---- 保存 ----
const menu=o=>{$('#fmenu').hidden=!o;$('#fileB').setAttribute('aria-expanded',o)};
function fresh(){if(dr)stopDraw();if(cmd||mode!=='solid'){cmd=null;f=null;idx=-1;mode='solid';clear(pvG);clear(arG);dialog()}mark();F=[];sel=-1;saved=false;les=0;cfile='';brk=0;title();rebuild();goHome()}
// 設計のデータ（続きを作るためのファイル .cad）
function title(){$('#top b').textContent=cfile?Pc.base(cfile):'無題'}
async function saveAs(as){if(!F.length)return say('先に、何か作ってから保存します。',4000);let p=cfile;if(as||!p||!Pc.find(p))p=await Files.save({ext:'.cad',name:Pc.name(p?Pc.base(p):fname),dir:p?Pc.split(p)[0]:Pc.HOME});if(!p)return;
 try{Pc.put(p,new TextEncoder().encode(JSON.stringify({v:1,F,nid})))}catch(e){return say('ゲームの中のパソコンがいっぱいです。「ファイル」で、いらない物を削除してください。',7000)}cfile=p;brk=0;fname=Pc.name(Pc.base(p));title();all();say(`「${Pc.split(p)[0]}」に ${Pc.base(p)} を保存しました。`,5000)}
function load(p){let s;try{s=JSON.parse(new TextDecoder().decode(Pc.get(p)));if(!Array.isArray(s.F))throw 0}catch(e){return say('このファイルは開けませんでした。',5000)}
 if(dr)stopDraw();if(cmd||mode!=='solid'){cmd=null;f=null;idx=-1;mode='solid';clear(pvG);clear(arG);dialog()}mark();F=s.F;nid=Math.max(nid,s.nid||0,...F.map(x=>x.id+1));sel=-1;saved=false;guide=false;cfile=p;brk=U.length;fname=Pc.name(Pc.base(p));title();return true}
const openCad=async()=>{const p=await Files.open({ext:'.cad',empty:'このフォルダーには、3D設計のデータがありません。'});if(p&&load(p)){rebuild();const [t,h]=fitBox();view.t.copy(t);view.h=h;dirty=true;say(Pc.base(p)+' を開きました。「元に戻す」で、前の形に戻れます。',5000)}};
let fname='buhin';
async function out(k,to='pc'){if(!base)return;let b;try{b=k==='stl'?K.stl(base):K.step(base)}catch(e){return say('保存できませんでした。形を少し変えて試してください。',6000)}const n=Pc.name(fname)+'.'+k;
 if(to==='game'){const p=await Files.save({name:Pc.name(fname),title:'印刷用の形を保存'});if(!p)return guideUp();try{Pc.put(p,await b.arrayBuffer())}catch(e){return say('ゲームの中のパソコンがいっぱいです。「ファイル」で、いらない物を削除してください。',7000)}saved=true;all();const [d,m]=Pc.split(p);Desk.open({app:'cad',glow:'slicer',hint:`「${d}」に ${m} を保存しました。次は「印刷準備」を開いて、このファイルを選びます。`});return}
 Pc.save(n,b);saved=true;all();say(n+' を保存しました。'+(k==='stl'?'印刷準備アプリで開きます。':'Fusionの「ファイル→開く」で開けます。'),6000)}
function askOut(k='stl'){if(!base)return say('先に立体を作ります。',3000);const D=$('#outD');$('#oName').value=fname;$('#oKind').value=k;const up=()=>{const s=$('#oKind').value==='step';$('#oGame').disabled=s;$('#oNote').textContent=s?'STEPは、Fusionなどで続きを作るための形式です。印刷準備アプリへはSTLで渡します。':'STLは、3Dプリンタで印刷するための形式です。'};$('#oKind').onchange=up;up();$('#oName').oninput=()=>fname=$('#oName').value;const go=to=>()=>{D.close();out($('#oKind').value,to)};$('#oPc').onclick=go('pc');$('#oGame').onclick=go('game');$('#oNo').onclick=()=>D.close();D.onclose=guideUp;D.showModal();guideUp();$('#oGame').disabled||$('#oGame').focus()}
$('#fileB').onclick=()=>menu($('#fmenu').hidden);$('#fmenu').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;menu(false);const k=b.dataset.f;if(k==='new')fresh();else if(k==='open')openCad();else{if(cmd||mode==='plane')cancel();else if(mode==='sketch')finishSketch();k==='out'?askOut():saveAs(k==='as')}};
$('#desk').onclick=()=>{store();Desk.open({app:'cad'})};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#fwrap'))menu(false);if(!e.target.closest('#find'))$('#hits').hidden=true},true);
const store=()=>{try{localStorage.cad1=JSON.stringify({F,nid,les,guide,cfile})}catch(e){}};
$('#undo').onclick=()=>swap(U,Y);$('#redo').onclick=()=>swap(Y,U);$('#home').onclick=goHome;
function run(k){if(k==='done')return finishSketch();if(mode==='sketch'){if(dr)stopDraw();tool=tool===k?null:k;sel=-1;all();cv.focus({preventScroll:true})}else begin(k)}
$('#bar').onclick=e=>{const b=e.target.closest('button');if(!b)return;tipOff();if(b.classList.contains('no'))return say(`「${b.dataset.n}」は、この試作品ではまだ使えません。場所だけ覚えておきましょう。`,4000);run(b.dataset.k)};
// ---- 説明の吹き出し ----
let tt=0;const tipOff=()=>{clearTimeout(tt);$('#tip').hidden=true};
function tipOn(b){const m=mode==='sketch'?'sketch':'solid',x=BAR[m].flatMap(g=>g[1]).find(q=>q.n===b.dataset.n);if(!x)return;clearTimeout(tt);tt=setTimeout(()=>{const t=$('#tip'),p=BA[x.k];t.innerHTML=`${x.s?`<kbd>${x.s}</kbd>`:''}<b>${x.n}</b>${p?`<svg class="ba" viewBox="0 0 260 92"><g class="a">${p[0]}</g><g class="b">${p[1]}</g></svg>`:'<br>'}${x.d}${x.k?'':'<br><small>この試作品ではまだ使えません。</small>'}`;t.hidden=false;const r=b.getBoundingClientRect();t.style.left=Math.max(6,Math.min(innerWidth-280,r.left))+'px';t.style.top=r.bottom+8+'px'},450)}
$('#bar').addEventListener('pointerover',e=>{const b=e.target.closest('.tb');if(b)tipOn(b);else tipOff()});$('#bar').addEventListener('pointerleave',tipOff);$('#bar').addEventListener('focusin',e=>{if(e.target.matches('.tb:focus-visible'))tipOn(e.target)});$('#bar').addEventListener('focusout',tipOff);
// ---- 向きの箱 ----
const CB=[['上',[1,0,0],[0,1,0],[0,0,1]],['下',[1,0,0],[0,-1,0],[0,0,-1]],['前',[1,0,0],[0,0,1],[0,-1,0]],['後',[-1,0,0],[0,0,1],[0,1,0]],['右',[0,1,0],[0,0,1],[1,0,0]],['左',[0,-1,0],[0,0,1],[-1,0,0]]],css=v=>[v[0],-v[1],v[2]];
for(const [t,x,y,n] of CB){const b=mk('button','',t);b.title=t+'から見る';b.style.transform=`matrix3d(${[...css(x),0,...css(y.map(v=>-v)),0,...css(n),0,...css(n).map(v=>v*30),1]})`;b.onclick=()=>{if(!cubeMoved)fly(quat(x,n),fitBox()[0],fitBox()[1])};$('#cb').append(b)}
let cubeMoved=false;{const c=$('#cube');let p=null;c.onpointerdown=e=>{p=[e.clientX,e.clientY];cubeMoved=false};addEventListener('pointermove',e=>{if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];if(!cubeMoved&&Math.hypot(x,y)<5)return;cubeMoved=true;orbit(x*1.6,y*1.6);p=[e.clientX,e.clientY]});addEventListener('pointerup',()=>p=null)}
function orbit(x,y){anim=null;view.q.premultiply(new T.Quaternion().setFromAxisAngle(V3([0,0,1]),-x*.008));view.q.multiply(new T.Quaternion().setFromAxisAngle(V3([1,0,0]),-y*.008));dirty=true}
const panBy=(x,y)=>{anim=null;const s=1/ppm();view.t.add(V3([-x*s,y*s,0]).applyQuaternion(view.q));dirty=true};
// ---- マウス・タッチパッド ----
let dn=null;const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const nearTip=(x,y)=>{if(cmd!=='extrude'||!tip3||!arG.children.length)return false;const s=scr(tip3.p);return Math.hypot(s[0]-x,s[1]-y)<26};
cv.onpointerdown=e=>{const [x,y]=xy(e);place();try{cv.setPointerCapture(e.pointerId)}catch(_){}dn={x,y,lx:x,ly:y,b:e.button,mv:false,sh:e.shiftKey};if(e.button===1)e.preventDefault();
 if(e.button===0&&nearTip(x,y)){const a=scr(tip3.p),b=scr(tip3.p.clone().add(tip3.n));dn.ar={d:f.d,v:[b[0]-a[0],b[1]-a[1]]}}
 else if(e.button===0&&mode==='sketch'&&(tool==='rect'||tool==='circle')&&!dr){const p=on2(f.plane,x,y);if(p){e.preventDefault();startDraw(snap(...p));dn.st=true}}else if(dr)e.preventDefault()};
cv.onpointermove=e=>{const [x,y]=xy(e);if(dr){const p=on2(f.plane,x,y);if(p)moveDraw(snap(...p))}
 if(!dn){over3(x,y);return}const dx=x-dn.lx,dy=y-dn.ly;if(!dn.mv&&Math.hypot(x-dn.x,y-dn.y)<5)return;dn.mv=true;dn.lx=x;dn.ly=y;
 if(dn.ar){const [a,b]=dn.ar.v,l=a*a+b*b;if(l>.02){f.d=rd(dn.ar.d+((x-dn.x)*a+(y-dn.y)*b)/l);const i=$('#dlg [data-i=d]');if(i)i.value=fx(f.d);preview()}return}
 if((dn.b===1&&!dn.sh)||dn.b===2||(dn.b===0&&e.ctrlKey)){nav.pan||seen('pan');return panBy(dx,dy)}if(dn.b===0&&mode==='sketch'){if(!dr)panBy(dx,dy);return}nav.rot||seen('rot');orbit(dx,dy)};
let nav={rot:0,zoom:0,pan:0};const seen=k=>{nav[k]=1;guideUp()};
cv.onpointerup=e=>{const [x,y]=xy(e),d=dn;dn=null;if(!d)return;if(d.st){if(d.mv)commit();return}if(dr&&d.b===0){return commit()}if(d.ar){return}if(d.mv||d.b!==0)return;click(x,y)};
cv.onpointercancel=()=>dn=null;cv.oncontextmenu=e=>e.preventDefault();
cv.addEventListener('wheel',e=>{e.preventDefault();anim=null;nav.zoom||seen('zoom');const [x,y]=xy(e),k=Math.exp(Math.max(-120,Math.min(120,e.deltaMode?e.deltaY*30:e.deltaY))*(e.ctrlKey?.01:.0016)),h=Math.max(3,Math.min(400,view.h*k)),r=(view.h-h)/cv.clientHeight*2;view.t.add(V3([(x-cv.clientWidth/2)*r,-(y-cv.clientHeight/2)*r,0]).applyQuaternion(view.q));view.h=h;hl();if(cmd==='extrude')preview();dirty=true},{passive:false});
const regAt=(x,y)=>{const h=aim(x,y).intersectObjects(regs.map(r=>r.m));let b=-1;for(const q of h){const r=regs[q.object.userData.r];if(r){b=q.object.userData.r;break}}return b};
function over3(x,y){let c='default';if(mode==='plane'){const p=planeAt(x,y),n=p&&p.i!=null?p.i:null;if(n!==hp){hp=n;noOv();showPlanes();dirty=true}lit(p&&p.face?p.face.g:null);if(p)c='pointer'}
 else if(mode==='sketch'){const q=on2(f.plane,x,y);if(q&&(tool==='rect'||tool==='circle')){snap(...q);c=sn?'none':'crosshair'}else if(q){if(sn)setSn(null);const h=entAt(q),a=h&&h.i+h.k;if(a!==(hEnt&&hEnt.i+hEnt.k)){hEnt=h;hl()}c=h?'pointer':'default'}}
 else if(cmd==='fillet'){const n=edgeAt(x,y);if(n!==he){he=n;hl()}if(n>=0)c='pointer'}
 else if(cmd==='extrude'){if(nearTip(x,y))c='grab';else{const n=regAt(x,y);if(n!==hov){hov=n;showSketches();dirty=true}if(n>=0)c='pointer'}}
 else if(cmd==='hole'){const h=faceAt(x,y);lit(h&&h.g.n?h.g:null);if(h)c=h.g.n?'crosshair':'not-allowed';const s=h&&h.g.n?faceMid(h,x,y):null;if(s||sn)setSn(s);if(s)c='none'}cv.style.cursor=c}
const lit=g=>{if(g!==hf){hf=g;hl()}};
// 穴は、面のまん中に吸い付く
function faceMid(h,x,y){const a=[9e9,9e9,9e9],z=[-9e9,-9e9,-9e9];for(let i=h.g.start;i<h.g.start+h.g.count;i++)for(let j=0;j<3;j++){const v=vw.pos[vw.idx[i]*3+j];a[j]=Math.min(a[j],v);z[j]=Math.max(z[j],v)}const p=V3(a.map((v,j)=>(v+z[j])/2)),s=scr(p);return Math.hypot(s[0]-x,s[1]-y)<SNPT*(sn?HOLD:1)?{p,l:'面のまん中'}:null}
function entAt(p){const r=9/ppm();let b=null,d=r;f.ents.forEach((e,i)=>{const t=(k,v)=>{if(hEnt&&hEnt.i===i&&hEnt.k===k)v/=HOLD;if(v<d){d=v;b={i,k}}};if(e.t==='circle')t('r',Math.abs(Math.hypot(p[0]-e.x,p[1]-e.y)-e.r));else{const ix=p[0]>e.x-r&&p[0]<e.x+e.w+r,iy=p[1]>e.y-r&&p[1]<e.y+e.h+r;if(ix)t('w',Math.min(Math.abs(p[1]-e.y),Math.abs(p[1]-e.y-e.h)));if(iy)t('h',Math.min(Math.abs(p[0]-e.x),Math.abs(p[0]-e.x-e.w)))}});return b}
function click(x,y){cv.focus({preventScroll:true});
 if(mode==='plane'){const p=planeAt(x,y);if(!p)return;if(p.face){const q=facePlane(p.face);return enterSketch({id:nid++,type:'sketch',plane:q,ents:[]},-1)}const {o,x:a,n}=OP[p.i];return enterSketch({id:nid++,type:'sketch',plane:{o,x:a,n},ents:[]},-1)}
 if(mode==='sketch'){const q=on2(f.plane,x,y),h=q&&entAt(q);if(tool==='dim'){if(h)editDim(h.i,h.k)}else{sel=h?h.i:-1;all()}return}
 if(cmd==='extrude'){const n=regAt(x,y);if(n<0)return;const r=regs[n];if(f.sk!==r.s.id){f.sk=r.s.id;f.pick=[]}f.pick=f.pick.includes(r.i)?f.pick.filter(v=>v!==r.i):[...f.pick,r.i];showSketches();dialog();preview();focus1();return}
 if(cmd==='hole'){const h=faceAt(x,y);if(!h)return;if(!h.g.n)return say('穴は、平らな面にあけられます。',3000);const s=faceMid(h,x,y),p=facePlane(h),o=(s?arr(s.p):h.p).map((v,i)=>v-p.o[i]),u=[K.dot(o,p.x),K.dot(o,K.cross(p.n,p.x))].map(v=>s?v:rd(v));f.p=arr(at(p,...u));f.n=p.n;f.f=p.f;dialog();preview();focus1();return}
 if(cmd==='fillet'){const n=edgeAt(x,y);if(n<0)return;const r=vw.edges[n].rel,i=f.edges.findIndex(q=>sameE(q,r));if(i>=0)f.edges.splice(i,1);else f.edges.push(r);dialog();preview()}}
// ---- キーボード ----
addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;const k=(e.key==='Process'?e.code.replace('Key',''):e.key).toLowerCase();if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();e.shiftKey?swap(Y,U):swap(U,Y)}if(k==='y'){e.preventDefault();swap(Y,U)}if(k==='s'){e.preventDefault();if(!cmd&&mode==='solid')saveAs()}if(k==='o'){e.preventDefault();if(!cmd&&mode==='solid')openCad()}return}
 if(k==='escape'){tipOff();if(dr)stopDraw();else if(cmd||mode==='plane')cancel();else if(tool){tool=null;all()}else if(sel>=0){sel=-1;all()}return}
 if(k==='enter'&&cmd&&!e.target.closest('button')){e.preventDefault();return okCmd()}
 if(k==='delete'||k==='backspace'){if(sel<0||cmd)return;e.preventDefault();if(mode==='sketch'){skMark();f.ents.splice(sel,1);sel=-1;all()}else remove(sel);return}
 const b=BAR[mode==='sketch'?'sketch':'solid'].flatMap(g=>g[1]).find(b=>b.s&&b.s.toLowerCase()===k);if(b&&!e.altKey){e.preventDefault();if(b.k)run(b.k);else say(`「${b.n}」は、この試作品ではまだ使えません。`,3000)}});
// ---- 毎回の描画 ----
let W=0,H=0;
function frame(){requestAnimationFrame(frame);const w=$('#view').clientWidth,h=$('#view').clientHeight;if(w!==W||h!==H){W=w;H=h;rn.setPixelRatio(Math.min(2,devicePixelRatio||1));rn.setSize(w,h,false);dirty=true}if(anim){anim();if(!anim&&cmd)preview();dirty=true}if(!dirty||!w||!h)return;dirty=false;place();rn.render(sc,cam);
 {const m=$('#snap');m.hidden=!sn;if(sn){const s=scr(sn.p);m.style.left=s[0]+'px';m.style.top=s[1]+'px';m.dataset.l=sn.l;m.classList.toggle('ln',sn.l==='線の上');m.classList.toggle('nn',!ss.nm)}}
 for(const o of ovs){const s=scr(o.p);o.el.style.left=s[0]+o.dx+'px';o.el.style.top=s[1]+o.dy+'px'}
 const m=new T.Matrix4().makeRotationFromQuaternion(view.q.clone().invert()).elements;$('#cb').style.transform=`matrix3d(${[m[0],-m[1],m[2],0,-m[4],m[5],-m[6],0,m[8],-m[9],m[10],0,0,0,0,1]})`}
try{const s=JSON.parse(localStorage.cad1||'null');if(s){F=s.F;nid=s.nid;les=s.les;guide=s.guide;cfile=s.cfile||'';if(cfile)fname=Pc.name(Pc.base(cfile))}}catch(e){}title();
{let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}if(h){load(h);history.replaceState(null,'',location.pathname)}}
all();dialog();frame();say('立体の計算を準備しています…');
const boot=K.load().then(()=>{if(cmd||mode!=='solid'){calc(F);hint();return}rebuild();const [t,h]=fitBox();view.t.copy(t);view.h=h;dirty=true;let a=null;try{a=JSON.parse(sessionStorage.autoCase||'null');sessionStorage.removeItem('autoCase')}catch(e){}
 if(a&&Pc.base(cfile)===a.c){const m=$('#msg');m.style.whiteSpace='normal';say(`基板に合うケースを設計しました（${a.s.join('×')}mm）。大きさは、下の「作業の履歴」をダブルクリックで直せます。よければ「ファイル」→「エクスポート」へ。ふたは「ファイル」→「開く」の「${a.l}」です。${a.k?`作りかけの設計は「${a.k}」に残しました。`:''}`,30000);setTimeout(()=>m.style.whiteSpace='',30000)}}).catch(e=>{console.error(e);say('計算の部品を読み込めませんでした。インターネットにつないで、開き直してください。')});
window.cad={boot,get F(){return F},get vw(){return vw},get base(){return base},get f(){return f},get cmd(){return cmd},get mode(){return mode},get les(){return les},get errs(){return errs},scr,at,V3,view,OP,out,place};// 動作確認用
}
