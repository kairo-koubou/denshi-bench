// 操作・手の動き・画面表示
{
const T=THREE,{V,C}=Models,{node,pins,tok,nm,OHM}=Circuit,$=s=>document.querySelector(s),cv=$('#c'),stage=$('#stage'),Y0=.13,BT=Models.BT+Y0,H=Models.holes;
const KEY='bench-v1',KSET='bench-set',calm=matchMedia('(prefers-reduced-motion:reduce)').matches,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PARTS=[['res',330],['res',100],['res',1000],['res',10000],['res',100000],['ldr',0],['led','red'],['led','green'],['led','blue'],['npn',0],['pot',0],['btn',0],['cap',100],['cap',1000],['wire',0],['lead','a'],['lead','b'],['mcu',0]].map(([k,v])=>({k,v,key:`p:${k}:${v}`}));
const TRAY=PARTS.slice(0,15),COL=['#2f8f3e','#e0a800','#2558b8','#e8751a'],FOOT={npn:1,pot:1,btn:1,mcu:1};
const TOOLS={
 tester:{n:'テスター',s:'赤い棒を穴に当てると電圧を測れます（黒い棒は電池の−につないだ状態）'},
 iron:{n:'はんだごて',s:'約350℃で金属を溶かして部品をくっつける道具。クリックで、はんだ付けを始めます'},
 nipper:{n:'ニッパー',s:'挿してあるLEDや抵抗をクリックすると、長い足を切って低くできます'},
 plier:{n:'ラジオペンチ',s:'細い部品をつまんだり、足を曲げたりする道具です'},
 scissors:{n:'はさみ',s:'テープや熱収縮チューブを切るのに使います'},
 glue:{n:'グルーガン',s:'樹脂を溶かして、部品やケースを固定する道具です'},
 stripper:{n:'ワイヤーストリッパー',s:'電線のビニールだけをむいて、中の銅線を出す道具です'}};
const S={brd:'bb',pcb:{},comps:[],code:{},boards:{},mid:'led',done:[],held:null,tool:null,hist:[],r:{v:{},i:{},cv:{},ib:0,on:false},sim:{q:{},j:{}},view:'hand',auto:0,nid:1,aim:null,hole:null,lamp:1,press:0,note:null,x:{},all:false,flash:null};
const LV=[['やさしい',{text:1,guide:1,net:1,check:1,sheet:'wiring'}],['ふつう',{text:0,guide:0,net:1,check:1,sheet:'wiring'}],['むずかしい',{text:0,guide:0,net:0,check:0,sheet:'schematic'}]];
const DEF={rot:1,zoom:1,grab:26,snap:.24,auto:1,left:1,memo:1,dock:1,pin:0,pinW:480,stop:1,...LV[0][1]},SET={...DEF};try{Object.assign(SET,JSON.parse(localStorage.getItem(KSET)||'{}'))}catch(e){}
const mis=()=>Missions.L.find(m=>m.id===S.mid),comp=id=>S.comps.find(c=>c.id===id),batC=()=>S.comps.find(c=>c.k==='bat'),mcuC=()=>S.comps.find(c=>c.k==='mcu');
const GOAL={led:'赤いLEDを1個、光らせる',two:'赤と緑のLEDを、同時に光らせる',btn:'ボタンを押している間だけLEDを光らせる',pot:'つまみを回して、LEDの明るさを変える',npn:'ボタンとトランジスタを使ってLEDを光らせる',fade:'ボタンを離した後、LEDがゆっくり消えるようにする',night:'部屋の照明を消すと、LEDがつくようにする',blink:'赤と緑のLEDを、交互に点滅させる',mblink:'9番ピンのLEDを、くり返し点滅させる',mfade:'9番ピンのLEDの明るさを、なめらかに変える',mbtn:'2番ピンのボタンを押すたびに、9番ピンのLEDをつけたり消したりする',mnight:'A0ピンで明るさを読んで、暗いときだけ9番ピンのLEDをつける',free:'好きな部品で、好きな回路を試そう'};

// ---- 描画の準備 ----
const R=new T.WebGLRenderer({canvas:cv,antialias:true});R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const sc=new T.Scene();sc.background=C('#cfc9bd');const cam=new T.PerspectiveCamera(34,1,.5,500);
{const e=new T.Scene(),b=(c,i,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};b('#8a7a66',.34,40,30,40,0,5,0);b('#fff4e0',6,16,.5,5,0,17,-6);b('#dfeaff',4,.5,12,10,-18,8,6);const p=new T.PMREMGenerator(R);sc.environment=p.fromScene(e,.04).texture}
const hemi=new T.HemisphereLight(0xfff6e8,0x8a6a48,.42),sun=new T.DirectionalLight(0xfff0dc,1.4);sun.position.set(-26,70,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=3;sc.add(hemi,sun,sun.target);
const glows=[0,1,2].map(()=>{const p=new T.PointLight(0xff0000,0,26,1.6);sc.add(p);return p});
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const glowM=c=>new T.MeshBasicMaterial({color:C(c),transparent:true,opacity:.4,depthWrite:false,toneMapped:false,side:T.DoubleSide});
let W,partsG,prev,markG,beamG,handR={},handL,mats,dots={},smokes=[],toolObj={},pickables=[],leads=[],room,arrow,trayMcu,paper;

function trayItem(p,c){const lead=Models.M('#d6d8da',.3,.95),n={wire:4,npn:4,pot:2,btn:4,cap:p.v>=1000?2:3,ldr:4}[p.k]||5;
 for(let j=0;j<n;j++){const o=new T.Group();
  if(p.k==='res'){const b=Models.resBody(p.v);b.rotation.z=Math.PI/2;o.add(b);Models.tube(o,[[-1.5,0,0],[1.5,0,0]],.028,lead);o.position.set((j%2-.5)*.4,.14+(j>3?.2:0),-.95+j*.3);o.rotation.y=(j*37%10-5)*.05}
  else if(p.k==='led'){const b=Models.ledBody(p.v);b.rotation.z=Math.PI/2;o.add(b);Models.tube(o,[[0,.1,0],[2.7,.16,0]],.03,lead);Models.tube(o,[[0,-.1,0],[2.3,-.14,0]],.03,lead);o.position.set(-.85+(j%2)*.25,.3,-.95+j*.32);o.rotation.y=(j*53%10-5)*.03}
  else if(p.k==='wire'){Models.tube(o,[[-1.4,.1,0],[-.5,.2,.3],[.6,.15,-.25],[1.4,.1,.1]],.075,Models.M(COL[j],.45));o.position.set(0,.05,-.9+j*.42)}
  else if(p.k==='btn'||p.k==='pot'){o.add(p.k==='btn'?Models.btnBody():Models.potBody());o.position.set(-.9+(j%2)*(p.k==='btn'?1.2:1.7),.02,-.6+(j>>1)*1.05+(p.k==='pot'?.3:0));o.rotation.y=(j*31%7-3)*.12}
  else{const b=p.k==='cap'?Models.capBody(p.v):p.k==='npn'?Models.npnBody():Models.ldrBody();b.rotation.z=Math.PI/2;o.add(b);for(const s of p.k==='npn'?[-1,0,1]:[-1,1])Models.tube(o,[[0,s*.1,0],[1.6,s*.14,0]],.028,lead);o.position.set(p.k==='cap'?.1:-.6,p.k==='cap'&&p.v>=1000?.52:.3,-.75+j*(p.k==='cap'?p.v>=1000?1.15:.75:.45))}
  c.add(o)}}
function build(){
 room=Models.room();sc.add(room);W=new T.Group();W.position.y=Y0;sc.add(W);W.add(bbMesh=Models.breadboard());pcbFront=Models.pcb(false);pcbFront.position.y=BT;for(const x of[-3.7,3.7])for(const z of[-2.2,2.2])Models.cyl(pcbFront,.16,BT-.1,Models.M('#d8d4c8',.5),x,-BT/2-.08,z);W.add(pcbFront);for(const g of[partsG=new T.Group(),prev=new T.Group(),markG=new T.Group(),beamG=new T.Group()])W.add(g);
 mats=[Models.skin(),Models.nailM(),Models.cloth()];
 for(const p of['pinch','grab']){const h=Models.hand(p,mats);h.userData.hold=new T.Group();h.add(h.userData.hold);sc.add(h);handR[p]=h}
 handR.pos=V(16,3,17);handR.want=handR.pos.clone();handR.yaw=.4;
 handL=Models.hand('rest',mats);handL.scale.x=-1;handL.position.set(-9.3,1.4,9.3);handL.rotation.y=-.75;sc.add(handL);
 // 部品トレイ（3列×5段）
 {const g=new T.Group(),k=Models.M('#e9ebea',.45),CX=12.9,CZ=1.4;Models.rbox(g,12.8,.3,15.2,.4,k,0,.15,0);for(let i=0;i<4;i++)Models.box(g,.18,1.3,14.95,k,-6.3+i*4.2,.8,0);for(let i=0;i<=5;i++)Models.box(g,12.7,1.3,.18,k,0,.8,-7.44+i*2.975);
  TRAY.forEach((p,i)=>{const c=new T.Group(),x=-4.2+(i%3)*4.2,z=-5.95+(i/3|0)*2.975;c.position.set(x,.3,z);trayItem(p,c);
   const l=Models.mesh(new T.PlaneGeometry(3.6,.72),Models.label({res:OHM(p.v),led:nm(p.k,p.v),cap:p.v+'µF',npn:'トランジスタ'}[p.k]||nm(p.k,p.v),460,92,{s:60}),0,1.28,1.26,c);l.rotation.x=-1.15;l.castShadow=false;
   const hit=new T.Mesh(new T.BoxGeometry(4,1.6,2.8));hit.visible=false;hit.position.y=.6;c.add(hit);p.at=V(CX+x,1.2,CZ+z);c.userData={pick:p,label:nm(p.k,p.v),half:[2,.8,1.4],mid:p.at.clone().setY(1)};g.add(c);pickables.push(c)});g.position.set(CX,.1,CZ);sc.add(g)}
 {const b=Models.batteryBox();b.position.copy(Models.BATPOS).setY(0);W.add(b);for(const k of['a','b'])PARTS.find(p=>p.k==='lead'&&p.v===k).at=Models.LOOSE[k].clone().setY(.9)}
 const add=(id,o,pose)=>{o.updateMatrixWorld();const q=o.clone();q.position.set(0,0,0);q.rotation.set(0,0,0);const b=new T.Box3().setFromObject(q),z=b.getSize(V(0,0,0));if(id!=='iron'){const m=new T.Mesh(new T.BoxGeometry(z.x,z.y+.6,z.z+.6));b.getCenter(m.position);m.visible=false;o.add(m)}
  o.userData={tool:id,label:TOOLS[id].n,pose,home:[o.position.clone(),o.quaternion.clone()]};toolObj[id]=o;sc.add(o);pickables.push(o)};
 const wall=(id,o,x,y,s=-1)=>{o.position.set(x,y,-28.6);o.rotation.set(Math.PI/2,0,s*Math.PI/2,'ZXY');add(id,o,'grab')};
 wall('nipper',Models.plier('#1c4fc4',true),-34,44);wall('plier',Models.plier('#2443a8',false),-25,44);wall('scissors',Models.scissors(),-32,24,1);
 let o=Models.glue();o.position.set(39,49,-27);o.rotation.set(Math.PI/2,0,-.35,'ZXY');add('glue',o,'grab');
 o=Models.stripper();o.position.set(-26,.6,-8);o.rotation.y=2.6;add('stripper',o,'grab');
 o=Models.iron();o.position.set(43.4,8.6,-11);o.rotation.set(.12,0,-.92);add('iron',o,'pinch');
 o=Models.tester();o.position.set(-26,7.2,-20);o.rotation.set(1.12,.25,0,'YXZ');add('tester',o,'pinch');
 {const b=Models.nanoBody(),p=PARTS.find(p=>p.k==='mcu');b.position.set(1.4-7*Models.PITCH,.22,-6.1);b.userData={pick:p,label:nm('mcu',0),box:b};p.at=V(1.4,1.4,-5.4);const f=Models.box(b,4.7,.12,2.2,Models.M('#e48ab0',.9),7*Models.PITCH,-.06,.76);f.receiveShadow=true;sc.add(b);pickables.push(b);trayMcu=b}
 // 図面の紙（A5横）
 {const c=document.createElement('canvas');c.width=1480;c.height=1044;paper={x:c.getContext('2d'),t:new T.CanvasTexture(c)};paper.t.encoding=T.sRGBEncoding;paper.t.anisotropy=8;const m=new T.Mesh(new T.BoxGeometry(21,.04,14.8),[0,1,2,3,4,5].map(i=>i===2?new T.MeshStandardMaterial({map:paper.t,roughness:.95}):Models.M('#f4f1e8',.95)));m.position.set(-1,.06,-15.6);m.rotation.y=.05;m.receiveShadow=true;m.userData={sheet:1,label:'図面を大きく見る'};sc.add(m);pickables.push(m)}
 // 穴の目印
 const inst=(g,c,n)=>{const m=new T.InstancedMesh(g.rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:C(c),transparent:true,opacity:.9,toneMapped:false,depthTest:false}),n);m.count=0;m.frustumCulled=false;m.renderOrder=20;W.add(m);return m};
 dots.net=inst(new T.PlaneGeometry(.17,.17),'#ffc400',220);dots.net.material.depthTest=true;dots.hint=inst(new T.RingGeometry(.13,.22,28),'#ff3b1f',4);dots.aim=inst(new T.RingGeometry(.1,.165,28),'#ffffff',30);dots.flash=inst(new T.RingGeometry(.06,.2,24),'#ff2a00',220);
 arrow=new T.Group();const am=new T.MeshBasicMaterial({color:C('#ff3b1f'),depthTest:false,transparent:true,toneMapped:false});for(const[g,y]of[[new T.ConeGeometry(.42,.8,24).rotateX(Math.PI),.4],[new T.CylinderGeometry(.16,.16,.8,16),1.1]]){const m=new T.Mesh(g,am);m.position.y=y;m.renderOrder=30;arrow.add(m)}arrow.visible=false;sc.add(arrow)}
const place=(m,L,y,s=1)=>{let n=0;for(const h of L){const q=H[h];if(q)m.setMatrixAt(n++,new T.Matrix4().makeScale(s,1,s).setPosition(q.x,q.y+y,q.z))}m.count=n;m.instanceMatrix.needsUpdate=true};

// ---- 視点 ----
const VIEWS={desk:{t:[0,25,-14],w:118,h:96,p:1.32,y:0},hand:{t:[3.6,1.2,1.6],w:39,h:24,p:.8,y:-.06},board:{t:[.3,.9,-.1],w:11,h:8.6,p:.72,y:-.12},solder:{t:[0,3,.2],w:9.6,h:7.4,p:.62,y:0}};
const cur={t:V(0,24,-14),d:210,p:1.3,y:0},goal={t:V(0,24,-14),d:210,p:1.3,y:0};
// 右側に出ている物（プログラム欄・図面）の幅。その分、基板を左へ寄せる
const sideW=w=>w<561?0:!$('#code').hidden?$('#code').offsetWidth:!$('#pin').hidden?$('#pin').offsetWidth:0;
const memoSide=w=>w>760&&SET.memo&&!(!$('#pin').hidden&&$('#memo').offsetHeight<220);
const fit=v=>{const w=stage.clientWidth,side=memoSide(w),p=sideW(w),a=cam.aspect*(p?(w-p-(side?290:0))/w:side?.8:1),k=2*Math.tan(cam.fov*Math.PI/360);return Math.max(v.h/k,v.w/k/a)};
const shade=()=>{const s=goal.d>90?70:26;if(sun.shadow.camera.right===s)return;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:10,far:180});sun.shadow.camera.updateProjectionMatrix()};
let fit0=0;// 画面の大きさが変わっても、自分で変えた拡大率は保つ
function view(n,snap){S.view=n;const v=VIEWS[n];goal.t.set(...v.t);goal.d=fit0=fit(v);goal.p=v.p;goal.y=v.y;if(snap||calm){cur.t.copy(goal.t);cur.d=goal.d;cur.p=goal.p;cur.y=goal.y}shade();
 document.querySelectorAll('#views [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===n))}
const near=()=>{if(SET.auto&&goal.d>fit(VIEWS.board)*1.3)view('board')};
function size(){const w=stage.clientWidth,h=stage.clientHeight,c=!$('#code').hidden,pn=$('#pin');pn.hidden=!SET.pin||c;stage.classList.toggle('pinned',!pn.hidden&&w>560);pn.style.width=Math.max(260,Math.min(SET.pinW,w*(w>760?.62:.56)))+'px';const p=sideW(w)/2;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);cam.aspect=w/h;w>760?cam.setViewOffset(w,h,(memoSide(w)?-125:0)+p,18,w,h):cam.setViewOffset(w,h,w>560?p:0,0,w,h);const f=fit(VIEWS[S.view]);goal.d=fit0?goal.d*f/fit0:f;fit0=f;
 const y=w>760?'':$('#memo').offsetTop+$('#memo').offsetHeight+8+'px';$('#views').style.top=w>760||SET.memo?y:'10px';$('#code').style.top=SET.memo?y:'68px';pn.style.top=w>760?'':$('#views').offsetTop+$('#views').offsetHeight+8+'px';$('#sheetB').textContent=SET.pin?'図面をしまう':'図面を見る';const low=w<561&&!pn.hidden;if(low)cam.setViewOffset(w,h,0,-pn.offsetHeight/2,w,h)}
// お題と部品バーを隠す・出す
function panels(o){Object.assign(SET,o);applySet();size()}
$('#memoX').onclick=()=>{panels({memo:0});$('#memoO').focus({preventScroll:true})};$('#memoO').onclick=()=>{panels({memo:1});$('#memoX').focus({preventScroll:true})};$('#dockT').onclick=()=>panels({dock:SET.dock?0:1});
function zoom(f,at){const d=goal.d;goal.d=Math.max(8,Math.min(260,d*f));if(at&&f<1&&d>8.5){at.x=Math.max(-50,Math.min(50,at.x));at.z=Math.max(-28,Math.min(20,at.z));goal.t.lerp(at,1-goal.d/d)}shade()}

// ---- 回路と部品の表示 ----
const wipe=g=>{for(const o of[...g.children]){g.remove(o);o.traverse(m=>m.geometry&&m.geometry.dispose())}};
const plain=()=>S.comps.map(c=>({...c}));
function store(){S.boards[S.mid]=plain();return{v:2,brd:S.brd,pcb:S.pcb,m:S.mid,boards:S.boards,done:S.done,code:S.code}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store()))}catch(e){}}
function mark(){S.hist.push(JSON.stringify(plain()));if(S.hist.length>80)S.hist.shift()}
const model=(c,lift=0)=>Models.part(c,...pins(c).map(h=>lift?H[h].clone().setY(H[h].y+lift):H[h]));
function sync(){
 S.x={turned:S.x.turned};prune();wipe(partsG);wipe(markG);S.hoverId=null;leads=[];const bat=batC(),hl=S.held&&S.held.k==='lead'?S.held.v:'';
 for(const c of S.comps)if(c.k!=='bat'){const g=model(isP()&&CUT.includes(c.k)?{...c,cut:true}:c);Object.assign(g.userData,{comp:c.id,c});partsG.add(g);
  if(c.k==='led'&&!c.burnt){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:C(Circuit.LEDS[c.v].hex),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,toneMapped:false}));s.position.copy(g.userData.tip);s.raycast=()=>{};g.add(s);g.userData.glow=s;g.userData.q=0}}
 for(const k of['a','b']){if(hl===k)continue;const h=bat&&bat[k],g=Models.batLead(k==='a',h?H[h]:null);Object.assign(g.userData,{lead:k,label:nm('lead',k)});partsG.add(g);leads.push(g)}
 for(const id in S.sim.q)if(!comp(+id))delete S.sim.q[id];
 S.blinkLog=[];S.prevOn=undefined;S.lev=new Set();trayMcu.visible=!mcuC()&&!(S.held&&S.held.k==='mcu');trayMcu.userData.held=!trayMcu.visible;runCode();if(S.mid==='free')drawPaper();drawPin();simulate(0);save();ui(true)}
function puff(c){const p=H[c.a];for(let i=0;i<7;i++){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0x555555,transparent:true,opacity:.5,depthWrite:false}));s.position.set(p.x,p.y+1.2,p.z);s.userData={t:-i*.12,x:(i%3-1)*.4};s.scale.setScalar(.1);W.add(s);smokes.push(s)}}
let lamp=1,hot={},shortT=0;
// ---- マイコン：書き込まれたプログラムを動かす ----
let prog=null;
const ioOf=p=>{const io={};if(p)for(const n in p.pin){const q=p.pin[n],nm=Sketch.pinName(+n);io[nm]=q.m===1?{m:'out',v:q.v}:{m:q.m===2||q.v?'pull':'in',v:0}}return io};
function runCode(){const m=mcuC();if(!m||!m.usb||!m.code){prog=null;return}if(prog&&prog.id===m.id&&prog.src===m.code)return;const r=Sketch.compile(m.code);prog={id:m.id,src:m.code,pin:{},err:r.ok?null:r};$('#ser').textContent='';if(!r.ok)return;
 const P=n=>prog.pin[n]||(prog.pin[n]={m:0,v:0}),volt=n=>(S.r.io||{})[Sketch.pinName(n)];
 prog.rt=Sketch.start(r.ast,{mode:(n,m)=>P(n).m=m,dw:(n,v)=>P(n).v=v?255:0,aw:(n,v)=>{const p=P(n);p.m=1;p.v=[3,5,6,9,10,11].includes(n)?v:v>127?255:0},
  dr:n=>{const p=P(n),v=volt(n);return p.m===1?+!!p.v:v===undefined?(p.m===2?1:0):+(v>2.5)},ar:n=>{S.x.ar=true;const v=volt(n);return v===undefined?250+Math.floor(Math.random()*120):Math.max(0,Math.min(1023,Math.round(v/5*1023)))},
  print:s=>{const e=$('#ser'),end=e.scrollTop+e.clientHeight>e.scrollHeight-30;e.textContent=(e.textContent+s).slice(-3000);if(end)e.scrollTop=e.scrollHeight}})}
function stepCode(dt){if(!prog||prog.err||S.writing)return;try{prog.rt.advance(dt)}catch(e){if(!(e instanceof Sketch.Err))throw e;prog.err={msg:e.message,line:e.line};codeMsg()}}
function simulate(dt){if(dt)stepCode(dt);const M=mcuC(),env={press:S.press,lux:lamp,io:S.writing?{}:ioOf(prog)},caps=S.comps.some(c=>c.k==='cap'),cs=simC();
 if((!batC()||!batC().a||!batC().b)&&!(M&&M.usb)){S.sim={q:{},j:{}};S.r=Circuit.solve(cs,env);shortT=0;S.short=false}
 else if(caps&&dt){const n=Math.ceil(dt/.004);for(let i=0;i<n;i++)S.r=Circuit.solve(cs,{...env,dt:dt/n,st:S.sim})}
 else S.r=Circuit.solve(cs,caps?{...env,dt:1e-6,st:S.sim}:{...env,st:S.sim});
 if(!dt)return;
 shortT=S.r.ib>1?shortT+dt:0;S.short=shortT>.25;let li=0,sig='',lit=0,onN=0;
 for(const g of partsG.children){const u=g.userData,c=u.c;if(!c||!u.glow||c.burnt)continue;const i=S.r.i[c.id]||0,t=i>3e-5?Math.min(Math.sqrt(i/.02),1.6):0;u.q+=(t-u.q)*Math.min(1,dt*40);const q=u.q<.01?0:u.q;
  u.lens.emissiveIntensity=.12+q*1.05;u.lens.toneMapped=q<.02;u.lens.opacity=.82+Math.min(q,1)*.14;u.glow.material.opacity=q?Math.min(.12+q*.85,1):0;u.glow.scale.setScalar(1.2+q*3.8);
  if(q&&li<3){const p=glows[li++];p.color.copy(u.glow.material.color);p.position.copy(u.tip);p.position.y+=Y0+.7;p.intensity=q*1.5*(1+.6*(1-lamp))}
  if(i>Circuit.SEE)lit++;if(i>Circuit.LIT)onN++;sig+=i>.002?1:0;
  hot[c.id]=i>Circuit.BURN?(hot[c.id]||0)+dt:0;if(hot[c.id]>.45){c.burnt=true;puff(c);setTimeout(sync)}}
 for(;li<3;li++)glows[li].intensity=0;
 S.x.run=!!(prog&&!prog.err&&!S.writing);S.over=(S.r.peak||0)>.04?(S.over||0)+dt:0;
 {const i=Math.max(0,...S.comps.filter(c=>c.k==='led').map(c=>S.r.i[c.id]||0)),o=i>Circuit.LIT;if(S.prevOn!==undefined&&o!==S.prevOn)S.x.tog=(S.x.tog||0)+1;S.prevOn=o;S.lev.add(Math.round(i*2000));S.x.lev=S.lev.size;if(o&&lamp<.3)S.x.darkOn=true;if(!o&&lamp>.8&&S.x.ar)S.x.lightOff=true}
 if(M){const g=partsG.children.find(g=>g.userData.comp===M.id),u=g&&g.userData.mcu,d=prog&&prog.pin[13];if(u){u.on.emissiveIntensity=M.usb?1:0;u.l.emissiveIntensity=S.writing?+(performance.now()%160<80):d&&d.m===1?d.v/255:0}}
 S.x.lit=lit;S.x.on=onN;if(lit)S.x.seen=true;if(lit&&!S.press)S.x.glow=(S.x.glow||0)+dt>0?true:false;if(S.press)S.x.pressed=true;S.x.glow=S.x.glow&&S.x.pressed&&!S.press&&lit>0;
 const L=S.blinkLog||(S.blinkLog=[]),now=performance.now();if((sig==='10'||sig==='01')&&sig!==S.sig){S.sig=sig;L.push(now)}while(L.length&&now-L[0]>12000)L.shift();S.x.blink=L.length}

// ---- 文中の言葉をクリックすると、その場所が光る ----
function rich(el,s){el.textContent='';for(const t of s.split(/(‹[^›]*›)/)){const m=t.match(/^‹(.*?)\|(.*)›$/);if(!m){el.append(t);continue}const b=document.createElement('button');b.className='ref '+(m[1][0]==='n'?'loc':'prt');b.dataset.k=m[1];b.textContent=m[2];b.title='クリックで場所を表示';el.append(b)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.ref');if(b)show(b.dataset.k)});
function show(key){const[t,a,b]=key.split(':'),f={t:performance.now(),nodes:[],pos:null,obj:null};let v='board';wipe(beamG);
 if(t==='u'){if(!SET.dock&&a==='codeB')return openCode(true);if(a==='solderB')return openSolder();const el=$('#'+a);el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');return}
 if(t==='n'){f.nodes=a.split(',');const L=Object.keys(H).filter(h=>f.nodes.includes(node(h)));f.holes=L;f.pos=L.reduce((s,h)=>s.add(H[h]),V(0,0,0)).multiplyScalar(1/L.length);if(L.length<=25)f.pos.copy(H[L[L.length>>1]])}
 else{let c=t==='c'?comp(+a):t==='k'?S.comps.find(c=>c.k===a):null;
  const chip=document.querySelector(`#parts [data-k="${key}"]`);if(chip){chip.scrollIntoView({block:'nearest',inline:'center'});chip.classList.remove('pulse');void chip.offsetWidth;chip.classList.add('pulse')}
  if(c&&c.k==='bat'){f.obj=leads[0]}else if(c)f.obj=partsG.children.find(g=>g.userData.comp===c.id);
  else if(a==='lead'){f.obj=leads.find(g=>g.userData.lead===b);if(!batC()||!batC()[b])v='hand'}
  else{f.obj=pickables.find(o=>o.userData.pick&&o.userData.pick.key===key);v='hand'}
  if(!f.obj)return;const u=f.obj.userData;f.pos=u.mid?u.mid.clone().setY(1.6):u.pts[u.long?(u.pts.length*.7|0):u.pts.length-1].clone().setY(u.pts[u.pts.length>>1].y+.7);const h=halo(f.obj,'#ff5a1f');h.material.depthTest=false;h.renderOrder=25;beamG.add(h)}
 S.flash=f;if(!S.held&&!S.tool&&!S.auto)view(v)}
function halo(o,c){const u=o.userData,m=glowM(c);if(u.long)return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(u.pts),50,.17,10),m);
 if(u.mid){const b=new T.Mesh(new T.BoxGeometry(4.1,1.4,2.9),m);b.position.copy(u.mid).setY(.95);return b}
 o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(u.box||o),z=b.getSize(V(0,0,0)).addScalar(o.userData.tool?.6:.16),h=new T.Mesh(new T.BoxGeometry(z.x,z.y,z.z),m);b.getCenter(h.position);h.position.y-=Y0;return h}

// ---- お題と案内 ----
const under=h=>{const m=mcuC(),q=/^[d-f](\d+)$/.exec(h);if(!m||!q)return false;const d=q[1]-m.a.slice(1);return d>=0&&d<15},allUsed=h=>S.comps.some(c=>pins(c).includes(h))||(S.held&&S.held.a===h)||under(h);
function hintStep(){const h=S.held;return h?mis().steps.find(s=>s.k===h.k&&(!['res','cap'].includes(h.k)&&h.k!=='lead'||s.v===h.v)&&!Missions.done(s,S.comps)):null}
function hints(){if(!SET.guide)return[];const s=hintStep(),h=S.held;if(!s)return[];if(h.k==='mcu')return['f'+(+s.h[0].slice(1)+7)];if(FOOT[h.k])return s.h;if(h.k==='lead')return[s.h[0]];const t=h.a?(node(h.a)===node(s.h[1])?s.h[0]:s.h[1]):s.h[0];return allUsed(t)?[]:[t]}
const LEG={res:['片方の足','もう片方の足'],ldr:['片方の足','もう片方の足'],led:['長い足（＋）','短い足（−）'],cap:['長い足（＋）','帯のある側の足（−）'],wire:['片方の先','もう片方の先']};
let last={},uiT=0;
function msg(o){const k=JSON.stringify(o);if(k===last.msg)return;last.msg=k;rich($('#sayT'),o.t);rich($('#sayS'),o.s||'');$('#say').className=o.c||'';$('#drop').hidden=!o.b;$('#drop').textContent=o.b||'';$('#act2').hidden=!o.b2;$('#act2').textContent=o.b2||'';S.act2=o.b2}
function note(t,s='',c='',b2=''){S.note={t,s,c,b2,at:performance.now()};ui()}
function status(){if(so)return solStatus();const o=status0();if(!o.b2&&S.btnAt&&performance.now()-S.btnAt.t<6000&&!S.held&&comp(S.btnAt.id))o.b2='ボタンをはずす';return o}
function status0(){
 const h=S.held,m=mis();
 if(S.note&&performance.now()-S.note.at<4500)return{t:S.note.t,s:S.note.s,c:S.note.c,b2:S.note.b2,b:h?'しまう':S.tool?'元の場所に戻す':''};
 if(h){const s=hintStep(),how='穴をクリックで挿す、基板の外をクリックでしまう。ドラッグで視点を回せます。',n=tok(h.k==='lead'||!TRAY.some(p=>p.k===h.k&&(p.v===h.v||h.k==='wire'))?`p:${h.k}:${h.v}`:`p:${h.k}:${h.k==='wire'?0:h.v}`,nm(h.k,h.v)),H1=hints().length?'おすすめは赤い丸の穴。':'';
  if(FOOT[h.k])return{t:`${n}を挿す場所へ`,s:H1+how+(h.k==='npn'?`いま左から${h.flip?'B・C・E':'E・C・B'}（Rキーで向きを変更）。`:''),b:'しまう',b2:h.k==='npn'?'向きを変える':''};if(!SET.text)return{t:nm(h.k,h.v)+(h.a?'：もう片方を挿す穴へ':h.k==='led'||h.k==='cap'?'：長い足（＋）を挿す穴へ':'を挿す穴へ'),s:h.a?'':how,b:'しまう'};
  return{t:h.k==='lead'?`${n}を挿す穴へ`:`${n}の${LEG[h.k][h.a?1:0]}を挿す穴へ`,s:H1+(h.a?'クリックで挿します。':how),b:'しまう'}}
 if(S.tool){const t=TOOLS[S.tool];return{t:t.n+'を持っています',s:S.tool==='tester'&&!S.r.on?'先に電池をつなぐと、穴の電圧を測れます。':t.s,b:'元の場所に戻す',b2:S.tool==='nipper'?'まとめて切る':''}}
 const un=isP()?left0():[],lv=live(),need=mis().steps.length?!m.steps.some(s=>s.k!=='prog'&&!Missions.done(s,S.comps)):S.comps.length>1;
 if(un.length&&need&&!S.short)return{t:un.length===Solder.joints(S.comps).length?'部品がそろいました。次は、はんだ付け':`まだ付いていない足が、${un.length}か所あります`,s:`${tok('u:solderB','自分で1か所ずつ')}付けることもできます。`,b2:'まとめてはんだ付け'};
 const d=Circuit.diagnose(lv,S.r,{short:S.short,lux:lamp>.5?1:0,io:ioOf(prog)});if(d&&d.c==='bad'&&(SET.check||d.h))return d;
 if(S.over>.4)return{t:'マイコンのピンに電気が流れすぎています',s:'1本のピンは40mAまで。LEDと直列に抵抗を入れよう。本物ではマイコンがこわれることがあります。',c:'bad'};
 if(prog&&prog.err)return{t:'プログラムが止まりました',s:`${prog.err.line}行目：${prog.err.msg}`,c:'bad',b2:'プログラムを開く'};
 const next=m.steps.find(s=>!Missions.done(s,S.comps));
 if(m.id!=='free'&&m.ok(lv,S.x)){if(!S.done.includes(m.id)){S.done.push(m.id);save();last.mis=''}S.x.won=true}
 if(S.x.won&&S.r.on)return{t:`成功！ ${m.t}`,s:m.why+(isP()?' はんだ付けしてあるので、はずれません。':''),c:'good',b2:'次のお題へ'};
 if(m.id==='pot'&&S.x.on)return{t:'下のつまみを回してみよう',s:'回すと電流が変わり、明るさが変わります。'};
 if(S.x.blink>=3)return{t:'点滅しています！',s:'コンデンサや抵抗を替えると、点滅の速さが変わります。',c:'good'};
 if(!SET.text&&m.id!=='free')return SET.check&&d&&!next?d:{t:GOAL[m.id],s:next?(mcuC()&&!mcuC().code?'図面のとおりに組んで、プログラムを書き込もう。':'図面を見て組み立てよう。'):m.id==='night'||m.id==='mnight'?'「部屋の照明」を消して試そう。':'',b2:next&&next.k==='prog'?'プログラムを開く':next&&!SET.pin?'図面を見る':''};
 if(next&&next.k==='prog')return{t:'次は：'+Missions.text(next),s:'開いて、赤い「書き込む」を押します。USBも自動でつなぎます。',b2:'プログラムを開く'};
 if(m.id==='mbtn'&&!next&&S.x.run)return{t:'押しボタンを押してみよう',s:'押すたびに、LEDがついたり消えたりします。'};
 if(m.id==='mnight'&&!next&&S.x.run)return{t:'下の「部屋の照明」を消してみよう',s:'暗くなると、LEDがつきます。もう一度つけると消えます。'};
 if((S.comps.some(c=>c.k==='npn')||m.mcu)&&next&&m.id!=='free')return{t:'次は：'+Missions.text(next),s:'色のついた言葉をクリックすると、その場所が光ります。'};
 if(d&&SET.check)return d;
 if(next)return{t:'次は：'+Missions.text(next),s:'部品をクリックして持ちます。色のついた言葉をクリックすると場所が光ります。'};
 return{t:'自由に組んでみよう',s:'部品をクリックして持ち、穴をクリックして挿します。'}}
function ui(force){uiT=performance.now();
 const m=mis(),dn=m.steps.map(s=>Missions.done(s,S.comps)),now=dn.indexOf(false),k=S.mid+dn+S.all+S.done;
 if(k!==last.steps){last.steps=k;const ol=$('#steps');ol.textContent='';m.steps.forEach((s,i)=>{const li=document.createElement('li');li.className=dn[i]?'ok':i===now?'now':'';rich(li,Missions.text(s));ol.append(li)});if(!m.steps.length){const li=document.createElement('li');li.className='now';li.textContent='好きな部品で、好きな回路を試せます。';ol.append(li)}
  const n=ol.querySelector('.now');if(n)ol.scrollTop=n.offsetTop-ol.offsetTop-30;$('#prog').textContent=m.steps.length&&SET.check?`${dn.filter(Boolean).length} / ${dn.length}`:'';
  const use=PARTS.filter(p=>S.all||m.id==='free'||m.steps.some(s=>s.k===p.k&&(s.v===p.v)));$('#parts').innerHTML=use.map(p=>`<button data-k="${p.key}"><i style="background:${chip(p)}"></i>${p.k==='lead'?(p.v==='a'?'電池の赤（＋）':'電池の黒（−）'):nm(p.k,p.v)}</button>`).join('')+(m.id==='free'?'':`<button id="more" aria-pressed="${S.all}">${S.all?'使う部品だけ':'全部の部品'}</button>`);
  const op=f=>Missions.L.filter(f).map(q=>`<option value="${q.id}">${S.done.includes(q.id)?'✓ ':''}${q.t}${q.lv?'（難しさ'+q.lv+'）':''}</option>`).join('');$('#mis').innerHTML=`<optgroup label="電池の回路">${op(q=>q.steps.length&&!q.mcu)}</optgroup><optgroup label="マイコンとプログラム">${op(q=>q.mcu)}</optgroup><optgroup label="自由">${op(q=>q.id==='free')}</optgroup>`;$('#mis').value=S.mid}
 $('#demo').hidden=!m.steps.length;$('#demo').textContent=S.auto?'止める':'お手本';$('#memo').classList.toggle('quiet',!SET.text&&!!m.steps.length);$('#codeB').hidden=!m.mcu&&!mcuC()&&!(S.held&&S.held.k==='mcu');if(!$('#code').hidden)codeUi();$('#undo').disabled=!S.hist.length;
 const pot=S.comps.find(c=>c.k==='pot');$('#knobW').hidden=!pot||!!S.held;if(pot&&document.activeElement!==$('#knob'))$('#knob').value=Math.round((pot.p??.5)*100);
 msg(status())}
const chip=p=>({res:'#d9bd8b',led:(Circuit.LEDS[p.v]||{}).hex,wire:'#2f8f3e',lead:p.v==='a'?'#e23b2e':'#000;box-shadow:0 0 0 1.5px #888',npn:'#0d0d0f;box-shadow:0 0 0 1.5px #888',pot:'#2458c0',btn:'#e23b2e',cap:'#3a559e',ldr:'#d9b06a',mcu:'#1b6fb0'})[p.k];

// ---- 手に持つ・挿す・しまう ----
const HOLD={res:[V(-.8,-.75,.1),V(.6,-.75,0)],led:[V(-.13,-2,0),V(.13,-2,0)],ldr:[V(-.13,-1.6,0),V(.13,-1.6,0)],cap:[V(-.13,-1,0),V(.13,-1,0)],wire:[V(0,-.3,0),V(1.9,-2.2,1.4)],lead:[V(0,-.45,0)]};
const GY={res:.85,led:1.95,ldr:1.6,cap:1,wire:.5,npn:.75,btn:.45,pot:1,mcu:.75};
const setPose=p=>{S.pose=p;handR.pinch.visible=p==='pinch';handR.grab.visible=p==='grab'};
const fetchFrom=p=>{handR.from=p.clone();handR.t0=performance.now()};
const tipOff=()=>$('#tip').style.display='none';
function putTool(){const id=S.tool;if(!id)return;S.tool=null;const o=toolObj[id];if(id==='tester')wipe(handR.pinch.userData.hold);else sc.add(o);o.position.copy(o.userData.home[0]);o.quaternion.copy(o.userData.home[1]);o.userData.held=false}
const letGo=()=>{S.held=null;S.hole=null;wipe(handR.pinch.userData.hold);wipe(prev);pk='';tipOff()};
function drop(){letGo();putTool();setPose('pinch');S.note=null;sync()}
function take(p,at){if(p.k==='mcu'&&mcuC())return note('マイコンボードは、もう挿してあります','挿してあるボードをクリックすると、はずせます。');letGo();putTool();S.note=null;setPose('pinch');S.held={k:p.k,v:p.k==='wire'?p.v||COL[S.nid%4]:p.v,flip:p.flip,p:p.p,code:p.code};holdMesh();if(at)fetchFrom(at);S.aim=S.aim||V(2,BT+1,2);near();sync()}
function holdMesh(){const g=handR.pinch.userData.hold,h=S.held;wipe(g);if(!h||h.a||FOOT[h.k])return;if(h.k==='lead'){Models.cyl(g,.1,.8,Models.M(h.v==='a'?'#d62a20':'#1c1c1e',.5),0,.05,0);Models.cyl(g,.03,.3,Models.M('#d6d8da',.3,.95),0,-.45,0)}else g.add(Models.part(h,...HOLD[h.k]))}
function pickTool(id){if(id==='iron')return openSolder();letGo();putTool();S.note=null;const o=toolObj[id];S.tool=id;setPose(o.userData.pose);fetchFrom(o.userData.home[0]);S.aim=S.aim||V(2,BT,2);o.userData.held=true;
 setTimeout(()=>{if(S.tool!==id)return;const g=handR[o.userData.pose].userData.hold;
  if(id==='tester'){g.add(Models.probe());g.children[0].rotation.set(.55,0,0);o.position.set(-15.5,2,-10.5);o.rotation.set(.35,.35,0,'YXZ');Models.setLcd('0.00')}
  else{g.add(o);o.position.set(0,id==='iron'?.6:0,0);o.rotation.set(id==='iron'?.33:0,0,0)}},calm?0:620);
 tipOff();if(goal.d>60)view('hand');sync()}
function foot(k,hole,f){const m=/^([a-j])(\d+)$/.exec(hole||'');if(!m||(k!=='mcu'&&(m[2]<2||m[2]>29)))return null;const c=+m[2],r=m[1];if(k==='mcu'){let s=Math.max(1,Math.min(16,c-7));const t=SET.guide&&S.held&&hintStep(),g=t&&+t.h[0].slice(1);if(g&&Math.abs(g-s)<3)s=g;return pins({k,a:'g'+s})}if(k==='btn')return['f'+(c-1),'f'+(c+1),'e'+(c-1),'e'+(c+1)];const L=[r+(c-1),r+c,r+(c+1)];return f?L.reverse():L}
const BUSY=['その穴はもう使っています','1つの穴に挿せるのは1本だけ。同じ列のとなりの穴も、中でつながっています。'];
function plug(h){const o=S.held;if(!o)return;
 if(FOOT[o.k]){const f=foot(o.k,h,o.flip);if(!f)return note('そこには挿せません','a〜jの列の、端から少し内側に挿そう。');if(f.some(allUsed))return note(...BUSY);
  handR.dip=performance.now();mark();const c={id:S.nid++,k:o.k,v:o.v};if(o.k==='mcu'){if(S.comps.some(q=>pins(q).some(h=>/^[d-f]/.test(h)&&h.slice(1)-f[0].slice(1)>=0&&h.slice(1)-f[0].slice(1)<15))){S.hist.pop();return note('ボードの下に、ほかの部品があります','先に部品をはずすか、場所をずらそう。')}c.a=f[0];if(o.code)c.code=o.code}else f.forEach((x,i)=>c[Circuit.PIN[i]]=x);if(o.k==='pot')c.p=o.p??.5;S.comps.push(c);letGo();return sync()}
 if(allUsed(h))return note(...BUSY);handR.dip=performance.now();
 if(o.k==='lead'){mark();let b=batC();if(!b)S.comps.push(b={id:S.nid++,k:'bat',v:0});b[o.v]=h;letGo();return sync()}
 if(!o.a){o.a=h;S.hole=null;holdMesh();return ui()}
 if(o.k==='res'&&H[o.a].distanceTo(H[h])<.5)return note('抵抗を挿すには近すぎます','3つ以上はなれた穴を選ぼう。');
 mark();S.comps.push({id:S.nid++,k:o.k,v:o.v,a:o.a,b:h});letGo();sync()}
function grab(o){if(so)return;const u=o.userData;if(u.sheet)return openSheet(true);if(u.pick)return take(u.pick,u.pick.at);if(u.tool)return pickTool(u.tool);
 if(u.lead){const b=batC(),at=(b&&b[u.lead]?H[b[u.lead]]:Models.LOOSE[u.lead]).clone().setY(1.2);if(b&&b[u.lead]){mark();delete b[u.lead];if(!b.a&&!b.b)S.comps=S.comps.filter(c=>c!==b)}return take({k:'lead',v:u.lead},at)}
 const c=comp(u.comp);if(!c)return;mark();S.comps=S.comps.filter(x=>x!==c);take({k:c.k,v:c.v,p:c.p,code:c.code,flip:c.k==='npn'&&+c.a.slice(1)>+c.c.slice(1)},H[c.a].clone().setY(BT+1))}
const CUT=['led','res','ldr'];
function cut(list){if(isP())return note('ユニバーサル基板の足は、裏側で切ります','はんだ付けの画面の「足を切る」を使います。');const L=list.filter(c=>CUT.includes(c.k)&&!c.cut);if(!L.length)return note('切る足がありません','長い足のLED・抵抗・光センサーを切れます。');mark();L.forEach(c=>c.cut=true);handR.dip=performance.now();sync();note(L.length>1?`${L.length}個の足をまとめて切りました`:'余った足を切りました','背が低くなり、足どうしが触れにくくなります。')}
function turn(){if(S.held&&S.held.k==='npn'){S.held.flip=!S.held.flip;pk='';ui()}}
function click(e){// 持っていなければ持つ。持っていれば挿す・使う・しまう
 aimAt(e);if(!S.held&&!S.tool)return hover&&grab(hover);if(S.tool==='nipper'&&hover)return cut([hover.userData.c]);if(S.held&&S.hole)return plug(S.hole);
 if(onBoard())return S.held&&note('穴の近くをクリックすると挿せます');drop();aimAt(e);if(hover&&hover.userData.pick)grab(hover)}
const onBoard=()=>S.aim&&Math.abs(S.aim.x)<4.3&&Math.abs(S.aim.z)<2.95;

// ---- お題の切り替え・お手本 ----
function go(id){if(id===S.mid)return;stopDemo();openCode(false);drop();S.boards[S.mid]=plain();S.mid=id;S.comps=(S.boards[id]||[]).map(c=>({...c}));S.nid=Math.max(0,...S.comps.map(c=>c.id))+1;S.hist=[];S.sim={q:{},j:{}};S.x={};S.all=false;S.btnAt=null;sync();drawPaper();size()}
async function demo(){if(S.auto)return stopDemo();drop();if(S.comps.length)mark();S.comps=[];S.x={};const me=S.auto=Date.now(),ok=()=>S.auto===me;sync();view('hand');const st=mis().steps,f=st.length>10?.55:st.length>6?.75:1;await sleep(500);
 const to=async h=>{const p=H[h],a=S.aim.clone(),b=V(p.x,BT,p.z),n=Math.round(20*f);S.hole=null;for(let i=1;i<=n;i++){if(!ok())return;const e=i/n;S.aim=a.clone().lerp(b,e*e*(3-2*e));await sleep(24)}S.hole=h;await sleep(420*f);if(ok())plug(h)};
 for(const s of st){if(!ok())return;const p=PARTS.find(p=>p.k===s.k&&p.v===s.v)||PARTS.find(p=>p.k===s.k);if(p){take({...p,v:s.v},p.at);await sleep(850*f)}if(s.k==='prog'){openCode(true);$('#ed').value=S.code[S.mid]=Sketch.SRC[mis().mcu];codeUi();await sleep(900);if(ok())await flash();continue}
  for(const h of FOOT[s.k]?[s.k==='mcu'?'f'+(+s.h[0].slice(1)+7):s.k==='btn'?'f'+(+s.h[0].slice(1)+1):s.h[1]]:s.h){if(!ok())return;await to(h);await sleep(330*f)}}
 if(ok()){S.auto=0;S.aim=null;ui()}}
function stopDemo(){if(!S.auto)return;S.auto=0;drop()}

// ---- マウス・タッチ・キー ----
const ray=new T.Raycaster(),mp=new T.Vector2(),pl=new T.Plane(V(0,1,0),-BT),ptr=new Map(),tmp=V(0,0,0);let down=null,pinch=0,hover=null,lastE=null,pk='';
const toPx=(p,r)=>{tmp.copy(p);tmp.y+=Y0;tmp.project(cam);return[(tmp.x+1)/2*r.width,(1-tmp.y)/2*r.height]};
function aimAt(e){if(so&&solAim(e))return;lastE={clientX:e.clientX,clientY:e.clientY};const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;mp.set(mx/r.width*2-1,1-my/r.height*2);ray.setFromCamera(mp,cam);
 const p=ray.ray.intersectPlane(pl,V(0,0,0)),probe=S.tool==='tester';if(S.auto)return;S.hole=null;
 if(p&&(S.held||probe)){let bd=SET.snap;for(const k in H){const q=H[k],d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;S.hole=k}}}
 if(p&&(S.held||S.tool)){p.x=Math.max(-18,Math.min(20,p.x));p.z=Math.max(-10,Math.min(13,p.z));if(S.hole){p.x=H[S.hole].x;p.z=H[S.hole].z}S.aim=p}
 // つかむ相手：直接当たった物 → 近くにある線や部品
 hover=null;if(!S.held&&!probe){const up=o=>{while(o&&!(o.userData.sheet||o.userData.pick||o.userData.tool||o.userData.comp||o.userData.lead))o=o.parent;return o},own=S.tool?[]:pickables.filter(o=>!o.userData.held);
  const hit=ray.intersectObjects([...own,...partsG.children],true)[0],o=hit&&up(hit.object);
  const dir=o&&(o.userData.comp||o.userData.lead)?o:null,b0=batC();let bd=SET.grab;if(dir){hover=dir;bd=5}/* まだ挿していない電池の線を優先 */for(const g of partsG.children){const l=g.userData.lead,wt=l&&!(b0&&b0[l])?.35:1;for(const q of g.userData.pts){const[a,b]=toPx(q,r),px=Math.hypot(a-mx,b-my),d=px*wt;if(px<SET.grab&&d<bd){bd=d;hover=g}}}if(!hover)hover=o||null
  if(S.tool&&hover&&!hover.userData.c)hover=null}
 let t='';if(S.hole){t=/^[a-j]/.test(S.hole)?`${S.hole.slice(1)}列・${S.hole[0]}`:Circuit.place(node(S.hole));if(probe){const s=(S.r.v[node(S.hole)]||0).toFixed(2);t+=`：${s}V`;Models.setLcd(s)}}
 else if(hover){const u=hover.userData,c=u.c;t=c?nm(c.k,c.v):u.label;if(c){const i=Math.abs(S.r.i[c.id]||0);if(i>1e-5)t+=`（${Circuit.ma(i)}）`}if(S.tool)t=CUT.includes(c.k)&&!c.cut?t+'の足を切る':t;else if(c&&c.k==='btn')t+='：押す（はずすのは右クリック）'}
 const tip=$('#tip');tip.style.display=t?'block':'none';tip.textContent=t;tip.style.left=Math.max(0,Math.min(mx,r.width-tip.offsetWidth-24))+'px';tip.style.top=Math.max(46,my)+'px';cv.style.cursor=hover||S.hole?'pointer':'default'}
const orbit=(dx,dy)=>{const k=.007*SET.rot;goal.y=cur.y=Math.max(-1.25,Math.min(1.25,cur.y-dx*k));goal.p=cur.p=Math.max(.12,Math.min(1.42,cur.p-dy*k));tipOff()};
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});ptr.set(e.pointerId,e);cv.setPointerCapture(e.pointerId);pinch=0;if(ptr.size>1){S.press=0;down={m:'multi'};return}
 if(so)return solDown(e);
 aimAt(e);down={x:e.clientX,y:e.clientY,m:'click',right:e.button===2};if(S.auto){down.m='stop';return}
 const c=hover&&!S.held&&!S.tool&&hover.userData.c;if(c&&c.k==='btn'&&!down.right){down.m='press';S.press=c.id;S.btnAt={id:c.id,t:performance.now()+1e9}}});
cv.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o||!down)return aimAt(e);const dx=e.clientX-o.clientX,dy=e.clientY-o.clientY;ptr.set(e.pointerId,e);
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch)zoom(pinch/d);pinch=d;return}
 lastE={clientX:e.clientX,clientY:e.clientY};if((down.m==='click'||down.m==='sol')&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)down.m='orbit';
 if(down.m==='orbit'){if(S.held||S.tool)aimAt(e);orbit(dx,dy);cv.style.cursor='grabbing'}});
const up=e=>{ptr.delete(e.pointerId);const d=down;if(ptr.size)return;down=null;S.press=0;if(so&&d&&(d.m==='sol'||d.m==='feed'))return solUp(e,d);if(!d||e.type==='pointercancel')return;
 if(d.m==='press'&&S.btnAt)S.btnAt.t=performance.now();if(d.m==='stop')return stopDemo();if(d.m==='orbit')return aimAt(e);if(d.m==='click')click(e)};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{tipOff();if(!down)hover=null});
cv.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?e.deltaY*30:e.deltaY,d=Math.max(-160,Math.min(160,u))*(e.ctrlKey?.014:.0032)*SET.zoom;aimAt(e);const p=ray.ray.intersectPlane(pl,V(0,0,0));zoom(Math.exp(Math.max(-.6,Math.min(.6,d))),p)},{passive:false});
function undo(){if(S.auto)return stopDemo();if(!S.hist.length)return;if(S.held||S.tool)drop();S.comps=JSON.parse(S.hist.pop());S.note=null;sync()}
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#sheet').hidden)return openSheet(false);if(!$('#shop').hidden)return openShop(false)}if(!$('#sheet').hidden||!$('#shop').hidden||(e.target.matches('input,select,textarea')&&e.key!=='Escape'))return;const k=e.key.toLowerCase();
 if(so){if(k==='escape')so.cur?lift():closeSolder();else if(k===' '&&!e.target.closest('button')){e.preventDefault();if(so.cur&&!so.auto)so.feed=true}return}
 if(k==='escape'){if(!$('#set').hidden)return openSet(false);S.auto?stopDemo():drop()}
 else if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo()}else if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 else if(k==='e'||e.code==='KeyE'){if(S.auto)return stopDemo();if(S.held||S.tool)return drop();if(lastE)aimAt(lastE);if(hover)grab(hover);else note('つかみたい物にカーソルを合わせて、Eキーを押そう')}
 else if(k==='h'||e.code==='KeyH'){const v=SET.memo||SET.dock?0:1;panels({memo:v,dock:v})}
 else if(k==='r'||e.code==='KeyR')turn();
 else if(k===' '&&!e.target.closest('button')){e.preventDefault();const b=S.comps.find(c=>c.k==='btn');if(b)S.press=b.id}});
addEventListener('keyup',e=>{if(e.key===' '){S.press=0;if(so)so.feed=false}});addEventListener('blur',()=>S.press=0);

// ---- ボタン・設定 ----
{const find=b=>PARTS.find(p=>p.key===b.dataset.k),lead=p=>{if(p.k==='lead'){const g=leads.find(g=>g.userData.lead===p.v);if(g)return grab(g)}take(p,p.at)};
$('#parts').addEventListener('click',e=>{if(e.target.id==='more'){S.all=!S.all;return ui()}const b=e.target.closest('[data-k]');if(!b)return;stopDemo();lead(find(b));b.blur()})}
$('#drop').onclick=()=>S.auto?stopDemo():drop();$('#undo').onclick=undo;$('#demo').onclick=demo;
const ACT={'向きを変える':turn,'まとめて切る':()=>cut(S.comps),'次のお題へ':()=>go(Missions.L[(Missions.L.indexOf(mis())+1)%Missions.L.length].id),'図面を見る':()=>{openCode(false);setPin(true)},'プログラムを開く':()=>openCode(true),'ボタンをはずす':()=>{const g=partsG.children.find(g=>g.userData.comp===S.btnAt.id);S.btnAt=null;if(g)grab(g)}};
$('#act2').onclick=()=>ACT[S.act2]&&ACT[S.act2]();

// ---- 図面（机の紙と、大きな表示） ----
const partsNow=()=>S.comps.flatMap(c=>c.k==='bat'?['a','b'].filter(k=>c[k]).map(k=>({k:'lead',v:k,h:[c[k]]})):[{k:c.k,v:c.v,h:c.k==='mcu'?[c.a]:pins(c)}]);
const sheetSvg=k=>k==='schematic'&&Diagram.schematic(S.mid)||Diagram.wiring(mis().steps.length?mis().steps:partsNow());
let paperN=0;function drawPaper(){const n=++paperN,x=paper.x,i=new Image(),done=()=>{if(n!==paperN)return;x.fillStyle='#fdfcf6';x.fillRect(0,0,1480,1044);x.fillStyle='#222';x.font='900 54px "Zen Maru Gothic","Segoe UI","Yu Gothic UI",sans-serif';x.fillText(mis().t,60,92);x.fillRect(60,118,1360,4);if(i.width){const s=Math.min(1380/i.width,860/i.height);x.drawImage(i,740-i.width*s/2,150+(860-i.height*s)/2,i.width*s,i.height*s)}paper.t.needsUpdate=true};i.onload=i.onerror=done;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sheetSvg(SET.sheet))}
const SYMB={res:'抵抗：ギザギザの線。電流をおさえる。',led:'LED：三角に棒。三角の先が−（短い足）の側。外向きの矢印は光を表す。',cap:'電解コンデンサ：2本の線。＋の印がある側が長い足。',btn:'押しボタン：離れた2つの丸。押すとつながる。',npn:'トランジスタ：丸の中に矢印。左の横線がB、矢印の足がE、残りがC。',pot:'可変抵抗：ギザギザに斜めの矢印。',ldr:'光センサー：丸の中にギザギザ、外から光の矢印。',lead:'電池：長短の線の組。長い線の側が＋。',mcu:'マイコン：四角い箱。まわりの文字がピンの名前。'};
let sheetK='wiring';function showSheet(k){sheetK=k;const one=!Diagram.schematic(S.mid);if(one)sheetK='wiring';$('#sheetD').innerHTML=sheetSvg(sheetK);$('#sheetT').textContent=mis().t;document.querySelectorAll('#sheet [data-s]').forEach(b=>{b.hidden=one;b.setAttribute('aria-pressed',b.dataset.s===sheetK)});
 const L=$('#sheetL');L.hidden=sheetK!=='schematic';L.lastElementChild.innerHTML=[...new Set(mis().steps.map(s=>s.k))].filter(k=>SYMB[k]).map(k=>`<p>${SYMB[k]}</p>`).join('')+'<p>黒い点は、線どうしがつながっている所。点のない交差はつながっていない。</p>'}
function openSheet(o){if(o){stopDemo();showSheet(SET.sheet);kiSay(kiInfo())}$('#sheet').hidden=!o;tipOff();if(o)$('#sheetX').focus({preventScroll:true})}
// ---- 横に出した図面（見ながら組み立てる） ----
let pinK=null;function drawPin(){if(!SET.pin)return;const st=mis().steps,one=!Diagram.schematic(S.mid),k=one?'wiring':pinK||SET.sheet;
 let dn=SET.check?st.flatMap((s,i)=>Missions.done(s,S.comps)?[i]:[]):[];if(dn.length===st.length)dn=[];
 $('#pinD').innerHTML=k==='schematic'?Diagram.schematic(S.mid):Diagram.wiring(st.length?st:partsNow(),{crop:true,done:dn});
 document.querySelectorAll('#pin [data-s]').forEach(b=>{b.hidden=one;b.setAttribute('aria-pressed',b.dataset.s===k)})}
function setPin(o,k){if(k)pinK=k;SET.pin=o?1:0;applySet();drawPin();size()}
$('#pinX').onclick=()=>setPin(false);$('#pinB').onclick=()=>{openSheet(true);showSheet(pinK||SET.sheet)};$('#sheetP').onclick=()=>{openCode(false);openSheet(false);setPin(true,sheetK)};
$('#pin').addEventListener('click',e=>{if(e.target.dataset.s){pinK=e.target.dataset.s;drawPin();size()}});
{const r=$('#pinR');let on=null;r.onpointerdown=e=>{on={x:e.clientX,w:$('#pin').offsetWidth};r.setPointerCapture(e.pointerId)};r.onpointermove=e=>{if(!on)return;SET.pinW=Math.max(260,Math.min(1000,on.w+on.x-e.clientX));size()};r.onpointerup=r.onpointercancel=()=>{on=null;applySet()}}
$('#sheetB').onclick=()=>{if(SET.pin)return setPin(false);openCode(false);setPin(true)};$('#sheetX').onclick=()=>openSheet(false);$('#sheet').onclick=e=>{if(e.target===e.currentTarget)openSheet(false);else if(e.target.dataset.s)showSheet(e.target.dataset.s)};

// ---- プログラム ----
const EMPTY=()=>`// 目標：${GOAL[S.mid]}
void setup() {
  // 最初に1回だけ動く

}

void loop() {
  // ずっとくり返す

}
`;
const codeNow=()=>S.code[S.mid]??(SET.text||!mis().mcu?Sketch.SRC[mis().mcu||'blink']:EMPTY()),ed=$('#ed');
const lines=()=>{$('#edN').textContent=ed.value.split('\n').map((_,i)=>i+1).join('\n');$('#edN').scrollTop=ed.scrollTop};
function codeMsg(){const m=mcuC(),e=prog&&prog.err,t=S.writing?['書き込み中…','']:S.cerr?[`${S.cerr.line}行目：${S.cerr.msg}`,'bad']:e?[`${e.line}行目：${e.msg}`,'bad']:!m?['先に、マイコンボードを基板に挿そう','']:!m.usb?['USBを抜いてあります','']:!m.code?['まだ何も書き込まれていません','']:m.code===ed.value?['動いています','good']:['書きかえた内容は、まだ書き込まれていません',''];$('#codeM').textContent=t[0];$('#codeM').className=t[1]}
function codeUi(){codeMsg();const m=mcuC();$('#flash').disabled=!!S.writing;$('#usb').hidden=!m;$('#usb').textContent=m&&m.usb?'USBを抜く':'USBをつなぐ'}
function openCode(o){const c=$('#code');if(c.hidden===!o)return;c.hidden=!o;stage.classList.toggle('coding',!!o);if(o){openSet(false);ed.value=codeNow();ed.scrollTop=0;lines();S.cerr=null;codeUi()}size();if(o)view('board')}
function mark1(n){const L=ed.value.split('\n'),a=L.slice(0,n-1).join('\n').length+(n>1?1:0);ed.focus();ed.setSelectionRange(a,a+(L[n-1]||'').length);ed.scrollTop=Math.max(0,(n-4)*21)}
async function flash(){const m=mcuC();S.cerr=null;if(!m){codeUi();return note('先に、マイコンボードを基板に挿そう','下の部品の「マイコンボード」をクリックします。')}
 const src=ed.value,r=Sketch.compile(src);if(!r.ok){S.cerr=r;codeUi();mark1(r.line);return}
 if(!m.usb){m.usb=true;sync()}S.writing=true;codeUi();await sleep(calm?200:1300);S.writing=false;const q=mcuC();if(!q||q.id!==m.id)return codeUi();mark();q.code=src;prog=null;sync();codeUi()}
ed.oninput=()=>{S.code[S.mid]=ed.value;S.cerr=null;lines();codeMsg();save()};ed.onscroll=()=>$('#edN').scrollTop=ed.scrollTop;
ed.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();ed.setRangeText('  ',ed.selectionStart,ed.selectionEnd,'end');ed.oninput()}};
$('#smp').onchange=e=>{const v=e.target.value;if(!v)return;ed.value=v==='new'?EMPTY():Sketch.SRC[v];ed.oninput();e.target.value=''};
$('#flash').onclick=flash;$('#codeB').onclick=()=>openCode($('#code').hidden);$('#codeX').onclick=()=>openCode(false);
$('#usb').onclick=()=>{const m=mcuC();if(!m)return;m.usb=!m.usb;sync();codeUi()};

// ---- 現実で作る ----
let own=[];try{own=JSON.parse(localStorage.getItem('bench-own')||'[]')}catch(e){}
const yen=(a,b)=>a===b?a.toLocaleString()+'円':a.toLocaleString()+'〜'+b.toLocaleString()+'円';
function drawShop(){const cur=partsNow(),use=mis().steps.length?mis().steps:cur,p=Shop.plan(use,own,isP());$('#shopT').textContent='現実で作る：'+mis().t;$('#shopC').hidden=!use.length;
 if(!use.length){$('#shopD').innerHTML='<p>まだ部品がありません。基板に部品を挿すと、その回路の買い物リストができます。</p>';return}
 $('#shopD').innerHTML=`<div class="sum"><div><strong>${yen(p.lo,p.hi)}</strong>買う物の合計の目安（送料は別）</div><div><strong>${p.build[0]}〜${p.build[1]}分</strong>組み立ての目安（初めての人）</div>${p.setup?`<div><strong>${p.setup[0]}〜${p.setup[1]}分</strong>パソコンの準備（最初の1回だけ）</div>`:''}</div>
 <table><thead><tr><th>ある</th><th>部品</th><th>数と値段の目安</th><th>探す</th></tr></thead><tbody>${p.L.map(x=>`<tr class="${own.includes(x.id)?'own':''}"><td><input type="checkbox" data-own="${x.id}" aria-label="${x.n}を持っている" ${own.includes(x.id)?'checked':''}></td><td><b>${x.n}</b>${x.s}</td><td>使う数 ${x.c}<br>${x.buy}${x.u} ${yen(x.y[0]*x.buy,x.y[1]*x.buy)}</td><td><a href="${x.ak}" target="_blank" rel="noopener">秋月電子で探す</a> <a href="${x.am}" target="_blank" rel="${p.ad?'sponsored ':''}noopener">Amazonで探す</a></td></tr>`).join('')}</tbody></table>
 <p>持っている物に印を付けると、合計から引かれます。値段は${p.asof}に主に秋月電子で調べた例です。マイコンボードは、別の店の互換品から純正品までの幅です。買う前に、店のページで値段と在庫を確かめてください。${p.ad?'Amazonのリンクは広告（アフィリエイト）です。':''}</p>
 ${p.solder?`<h3>はんだ付けの道具</h3><p>道具は一度そろえれば、次からも使えます。上の合計には入っていません。</p><table><tbody>${p.solder.map(x=>`<tr><td><b>${x.n}</b>${x.s}</td><td></td><td>${yen(...x.y)}</td><td><a href="${x.ak}" target="_blank" rel="noopener">秋月電子で探す</a> <a href="${x.am}" target="_blank" rel="${p.ad?'sponsored ':''}noopener">Amazonで探す</a></td></tr>`).join('')}</tbody></table><ul><li>こて先は約350℃。金属の部分にはさわらず、使わない間は必ずこて台に置く。</li><li>煙を吸わないように、換気しながら作業する。終わったら手を洗う。</li></ul>`:''}
 <h3>自分専用の基板を作りたいとき</h3><p>無料の基板設計ソフト「KiCad」（7以降）で開ける、回路図のファイルを保存できます。KiCadで部品の置き場所と線を決めると、製造会社に基板を注文できます。</p><p><button class="kiB">KiCad用に保存</button> <span class="kiS" role="status">${kiInfo()}</span></p>
 <h3>あると便利な道具</h3><ul>${p.tools.map(t=>`<li>${t}</li>`).join('')}</ul><h3>本物で作るときの注意</h3><ul>${p.tips.map(t=>`<li>${t}</li>`).join('')}</ul><textarea id="shopX2" hidden readonly aria-label="買い物リスト"></textarea>`}
// ---- KiCad：組んだ回路を、回路図のファイルとして保存する ----
let DL=null;if(window.claude&&claude.use)claude.use('downloads').then(d=>DL=d).catch(()=>{});
const kiN=()=>S.comps.filter(c=>Circuit.full(c)&&!['wire','bat'].includes(c.k)).length;
const kiSay=t=>document.querySelectorAll('.kiS').forEach(e=>e.textContent=t);
const kiInfo=()=>{const n=kiN(),part=mis().steps.some(s=>s.k!=='prog'&&!Missions.done(s,S.comps));return!n?'まだ基板に部品がありません。先に回路を組もう。':`今、基板にある部品${n}個の回路を保存します。${part&&mis().steps.length?'お題はまだ組みかけです。':''}`};
// 保存が使えない画面（共有リンクで開いた人など）では、回路図の文字をコピーして渡す
async function kiCopy(sch){const how='メモ帳に貼り付けて、名前を「kairo.kicad_sch」、ファイルの種類を「すべてのファイル」にして保存すると、KiCadで開けます。';
 document.querySelectorAll('.kiT').forEach(e=>e.remove());try{await navigator.clipboard.writeText(sch);kiSay('この画面では直接保存できないので、回路図の文字をコピーしました。'+how)}
 catch(e){kiSay('この画面では直接保存できません。下の文字を全部コピーしてください。'+how);const s=[...document.querySelectorAll('.kiS')].find(e=>e.offsetParent);if(!s)return;const a=document.createElement('textarea');a.className='kiT';a.readOnly=true;a.value=sch;a.setAttribute('aria-label','回路図の文字');s.parentNode.after(a);a.focus();a.select()}}
async function kiSave(){if(!kiN())return kiSay(kiInfo());const p=Kicad.project(plain(),mis().t,S.mid);
 if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([p.data]));a.download=p.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return kiSay(p.name+' を保存しました。')}
 if(!DL)return kiCopy(p.sch);
 try{await DL.save({filename:p.name,data:p.data});kiSay(p.name+' を保存しました。展開して、中の .kicad_pro をKiCadで開きます。')}
 catch(e){const c=e&&e.code;kiSay(c==='declined'?'保存をやめました。':c==='rate_limited'?'少し待ってから、もう一度押してください。':c==='host_unavailable'?'このアプリでは保存できません。パソコンのブラウザで開いてください。':'保存できませんでした。ページを開き直して、もう一度試してください。')}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.kiB'))kiSave()});
function openShop(o){if(o){stopDemo();drawShop()}$('#shop').hidden=!o;tipOff();if(o)$('#shopX').focus({preventScroll:true})}
$('#shopB').onclick=()=>openShop(true);$('#shopX').onclick=()=>openShop(false);$('#shop').onclick=e=>{if(e.target===e.currentTarget)openShop(false)};
$('#shop').onchange=e=>{const id=e.target.dataset.own;if(!id)return;own=e.target.checked?[...own,id]:own.filter(x=>x!==id);try{localStorage.setItem('bench-own',JSON.stringify(own))}catch(e){}drawShop();const n=$(`[data-own="${id}"]`);if(n)n.focus({preventScroll:true})};
$('#shopC').onclick=async()=>{const p=Shop.plan(mis().steps.length?mis().steps:partsNow(),own,isP()),t=`【${mis().t}】買い物リスト\n`+p.L.filter(x=>!own.includes(x.id)).map(x=>`・${x.n} ${x.buy}${x.u}（${yen(x.y[0]*x.buy,x.y[1]*x.buy)}）\n  ${x.ak}`).join('\n')+`\n合計の目安 ${yen(p.lo,p.hi)}（送料は別）`,b=$('#shopC');try{await navigator.clipboard.writeText(t);b.textContent='コピーしました'}catch(e){const a=$('#shopX2');a.hidden=false;a.value=t;a.focus();a.select();b.textContent='下の文字をコピーしてください'}setTimeout(()=>b.textContent='リストをコピー',2500)};

$('#mis').onchange=e=>{go(e.target.value);e.target.blur()};
$('#clear').onclick=()=>{S.auto=0;if(S.comps.length)mark();S.comps=[];S.x={};drop();note('全部はずしました','「元に戻す」で復活できます。')};
let ghostOn=false,ghostNow=false;function ghost(){const g=ghostOn||!!(down&&down.m==='orbit'&&(S.held||S.tool));if(g===ghostNow)return;ghostNow=g;mats.forEach(m=>{m.transparent=g;m.opacity=g?.3:1;m.depthWrite=!g;m.needsUpdate=true})}
$('#ghost').onclick=e=>{ghostOn=!ghostOn;e.currentTarget.setAttribute('aria-pressed',ghostOn)};
$('#lamp').onclick=e=>{S.lamp=S.lamp?0:1;e.currentTarget.setAttribute('aria-pressed',!!S.lamp)};
$('#knob').oninput=e=>{const c=S.comps.find(c=>c.k==='pot');if(!c)return;c.p=e.target.value/100;S.x.turned=true;const g=partsG.children.find(g=>g.userData.comp===c.id);if(g)g.userData.knob.rotation.y=(.5-c.p)*4.6;save()};
document.querySelectorAll('#views [data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));$('#zin').onclick=()=>zoom(1/(1+.3*SET.zoom));$('#zout').onclick=()=>zoom(1+.3*SET.zoom);
const FIELDS=['rot','zoom','grab','snap'],CHK=['text','guide','net','check','auto','left','memo','dock','stop'],reLv=()=>{pinK=null;applySet();drawPin();size();last.steps='';drawPaper();ui()};
$('#lvs').onclick=e=>{const l=LV[e.target.dataset.l];if(l){Object.assign(SET,l[1]);reLv()}};$('#shs').onclick=e=>{const s=e.target.dataset.s;if(s){SET.sheet=s;reLv()}};
function applySet(){for(const k of FIELDS){const i=$('#s-'+k);i.value=SET[k];$('#o-'+k).textContent=k==='grab'?SET[k]+'px':k==='snap'?(SET[k]*10).toFixed(1)+'mm':SET[k].toFixed(1)+'倍'}$('#memo').hidden=!SET.memo;$('#memoO').hidden=!!SET.memo;$('#dock').classList.toggle('off',!SET.dock);$('#dockT').textContent=SET.dock?'▼ 部品バーを隠す':'▲ 部品バーを出す';$('#dockT').setAttribute('aria-expanded',!!SET.dock);for(const k of CHK)$('#s-'+k).checked=!!SET[k];const lv=LV.findIndex(l=>Object.keys(l[1]).every(k=>SET[k]==l[1][k]));document.querySelectorAll('#lvs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===lv));document.querySelectorAll('#shs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===SET.sheet));$('#setB').textContent='レベル・設定';if(handL)handL.visible=!!SET.left&&!so;try{localStorage.setItem(KSET,JSON.stringify(SET))}catch(e){}}
function openSet(o){$('#set').hidden=!o;$('#setB').setAttribute('aria-expanded',o);if(o){openCode(false);$('#set').scrollTop=0;$('#lvs button').focus({preventScroll:true})}}
$('#setB').onclick=()=>openSet($('#set').hidden);$('#setX').onclick=()=>openSet(false);$('#setD').onclick=()=>{Object.assign(SET,DEF);reLv()};
FIELDS.forEach(k=>$('#s-'+k).oninput=e=>{SET[k]=+e.target.value;applySet()});for(const k of CHK)$('#s-'+k).onchange=e=>{SET[k]=+e.target.checked;reLv()};

// ---- はんだ付け ----
// 基板の種類：S.brd 'bb'＝ブレッドボード（挿すだけ）/ 'pcb'＝ユニバーサル基板（はんだ付けが必要）
let so=null,SG=null,handS=null,bbMesh,pcbFront=null;const SY=3,TARGET=1,isP=()=>S.brd==='pcb',pst=()=>S.pcb[S.mid]||(S.pcb[S.mid]={st:{}}),live=()=>isP()?Solder.real(S.comps,pst().st,H):S.comps,simC=()=>so?[]:live();
const sxyz=(h,y=0)=>V(-H[h].x,SY+.004+y,H[h].z),TIP0=V(0,-9.4,0).applyAxisAngle(V(1,0,0),.62).add(V(0,.6,0)).multiplyScalar(.6);
// 部品をはずした所のはんだは、いっしょに消す
function prune(){const p=pst(),w={};for(const j of Solder.joints(S.comps))w[j.h]=j.id+j.h;for(const h in p.st)if(p.st[h].who!==w[h])delete p.st[h]}
const left0=()=>{const p=pst().st,J=Solder.joints(S.comps);return J.filter(j=>['none','cold'].includes(Solder.rate(j,p[j.h],J,H)))};
function showBrd(){const P=isP();bbMesh.visible=!P;pcbFront.visible=P;$('#brdB').setAttribute('aria-pressed',!P);$('#brdP').setAttribute('aria-pressed',P);$('#solderB').hidden=!P}
function setBrd(k){if(S.brd===k)return;stopDemo();S.brd=k;S.sim={q:{},j:{}};showBrd();sync();k==='pcb'?note('ユニバーサル基板に変えました','部品は同じ場所に挿します。最後に、はんだ付けをすると動きます。'):note('ブレッドボードに変えました','挿すだけで動きます。はんだ付けはいりません。')}
$('#brdB').onclick=()=>setBrd('bb');$('#brdP').onclick=()=>setBrd('pcb');
function openSolder(){if(so)return true;
 if(!isP()){note('はんだ付けは、ユニバーサル基板で使います','ブレッドボードは、挿すだけで動きます。','','ユニバーサル基板に変える');return false}
 if(!Solder.joints(S.comps).length){note('先に、基板に部品を挿そう');return false}
 stopDemo();drop();openCode(false);openSet(false);S.note=null;const comps=S.comps.map(c=>({...c,usb:false,burnt:false,...(CUT.includes(c.k)?{cut:true}:{})}));
 so={comps,js:Solder.joints(comps),p:pst(),tool:'iron',cur:null,bj:null,hov:null,feed:false,auto:0,msg:null,aim:V(1.5,SY+1.2,1.5)};
 stage.classList.add('soldering');document.body.classList.add('soldering');buildSolder();
 S.sim={q:{},j:{}};S.press=0;SG.visible=true;W.visible=false;handS.visible=true;handL.visible=false;pl.constant=-SY;hover=null;tipOff();setPose('pinch');handR.pinch.scale.setScalar(.6);const o=toolObj.iron;o.userData.held=true;handR.pinch.userData.hold.add(o);o.position.set(0,.6,0);o.rotation.set(.62,0,0);size();view('solder');simulate(0);solUi();return true}
function closeSolder(){if(!so)return;lift();so=null;document.body.classList.remove('soldering');stage.classList.remove('soldering','touching');wipe(SG);SG.visible=false;handS.visible=false;handR.pinch.scale.setScalar(1);W.visible=true;pl.constant=-BT;backIron();handL.visible=!!SET.left;S.x={turned:S.x.turned};S.sim={q:{},j:{}};S.note=null;sync();size();view('board')}
function backIron(){const o=toolObj.iron;if(o.parent===sc)return;sc.add(o);o.position.copy(o.userData.home[0]);o.quaternion.copy(o.userData.home[1]);o.userData.held=false}
function buildSolder(){if(!SG){SG=new T.Group();sc.add(SG);handS=Models.hand('pinch',mats);handS.scale.set(-.6,.6,.6);sc.add(handS)}
 wipe(SG);SG.add(Models.pcbStand(SY));const b=Models.pcb(true);b.position.y=SY;SG.add(b);
 const U=new T.Group();U.rotation.z=Math.PI;U.position.y=SY-.15+BT;for(const c of so.comps)if(c.k!=='bat')U.add(model(c));SG.add(U);
 const tin=Models.M('#dfe3e6',.3,.35);so.m={};
 for(const j of so.js){const g=new T.Group(),q=sxyz(j.h);g.position.copy(q);j.t=0;const wire=j.k==='wire'||j.k==='bat',s=FOOT[j.k]?.32:wire?.42:.72;const pin=Models.cyl(g,.03,1,tin,0,.5,0);pin.scale.y=s;
  const blob=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:C('#e6eaed'),roughness:.2,metalness:.3}));blob.castShadow=true;g.add(blob);
  const br=new T.Mesh(new T.SphereGeometry(1,16,10),blob.material);br.visible=false;g.add(br);const soot=new T.Mesh(new T.CircleGeometry(.24,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowTex,color:C('#1a0d05'),transparent:true,opacity:0,depthWrite:false}));soot.position.y=.004;g.add(soot);SG.add(g);so.m[j.h]={g,pin,s,blob,br,soot,key:''};
  if(j.k==='bat'){const r=j.n.includes('赤');Models.tube(SG,[q.clone().setY(SY-.2),q.clone().setY(SY-1),V(-3-(r?0:.5),.6,-2.5),V(-9,.2,-3.5),V(-20,.2,-5)],.075,Models.M(r?'#d62a20':'#1c1c1e',.5),60)}
  look(j)}
 const ring=c=>{const m=new T.Mesh(new T.RingGeometry(.17,.22,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:C(c),transparent:true,opacity:.95,toneMapped:false,depthTest:false}));m.renderOrder=20;m.visible=false;SG.add(m);return m};so.ringH=ring('#ffffff');so.ringG=ring('#ff3b1f');so.bad=[];
 so.wire=new T.Mesh(new T.CylinderGeometry(.04,.04,1,10).translate(0,.5,0),tin);so.wire.castShadow=true;SG.add(so.wire);
 so.braid=Models.box(SG,.24,.03,3,Models.M('#b8692e',.6,.6),0,0,0);so.braid.visible=false}
const stOf=j=>so.p.st[j.h],rateOf=j=>Solder.rate(j,stOf(j),so.js,H);
// はんだの見た目を、量・温度・出来ばえに合わせる
function look(j){const s=stOf(j),m=so.m[j.h],a=s?s.a:0,hot=s&&(s.T||25)>Solder.MELT-20,key=s?[s.cut,a.toFixed(2),s.w.toFixed(1),hot,so.cur===j,s.burn>5].join():'';m.pin.scale.y=s&&s.cut?.2:m.s;m.pin.position.y=m.pin.scale.y/2;if(key===m.key)return;m.key=key;
 m.blob.visible=a>.03;if(a>.03){m.blob.geometry.dispose();m.blob.geometry=Models.blobGeo(a,s.w,0)}
 const mt=m.blob.material;mt.color.copy(C(hot?'#ffffff':s&&s.w<.7?'#8b8f92':'#e2e7ea'));mt.roughness=hot?.04:s&&s.w<.7?.75:.2;mt.metalness=.3;m.soot.material.opacity=s?Math.max(0,Math.min(.85,(s.burn-4)/5)):0;
 const r=so.cur!==j&&s&&rateOf(j)==='bridge',q=r&&Solder.near(j,so.js,H);m.br.visible=!!q;if(q){const d=sxyz(q.h).sub(sxyz(j.h)),L=d.length();m.br.position.copy(d).multiplyScalar(.5);m.br.position.y=.06;m.br.scale.set(L*.55,.1,.11);m.br.rotation.y=-Math.atan2(d.z,d.x)}}
function touch(j){if(!j)return;if(so.cur)lift();so.cur=j;const s=so.p.st[j.h]||(so.p.st[j.h]={...Solder.fresh(),who:j.id+j.h});s.T=s.T||25;s.burn=0;so.t0=performance.now();so.msg=null;if(SET.auto){goal.t.copy(sxyz(j.h));goal.d=Math.min(goal.d,17);shade()}solUi()}
function lift(){const j=so.cur;if(!j)return;so.feed=false;so.cur=null;const s=stOf(j);if(s.a<.05)delete so.p.st[j.h];look(j);const r=rateOf(j);so.msg=SET.check||r==='none'?{t:r==='none'?'はんだを流さずに離しました':`${Solder.R[r][0]}：${j.n}`,s:Solder.R[r][1],c:r==='good'?'good':r==='none'||r==='few'?'':'bad',at:performance.now()}:null;save();solUi()}
function wick(j){const s=j&&stOf(j);if(!s)return;so.wk={j,t:performance.now()};so.msg=null;setTimeout(()=>{if(!so||!so.wk||so.wk.j!==j)return;delete so.p.st[j.h];look(j);so.wk=null;so.msg={t:'はんだを吸い取りました',s:'きれいになったので、もう一度はんだ付けできます。',at:performance.now()};save();solUi()},calm?200:1300)}
const nextJ=()=>so.js.find(j=>rateOf(j)==='none')||so.js.find(j=>['cold','bridge'].includes(rateOf(j)));
// お手本：1か所を、ちょうどいい時間で付けて見せる
async function solDemo(){if(so.auto){so.auto=0;return lift()}const me=so.auto=Date.now(),me0=so,ok=()=>so===me0&&so.auto===me,j=nextJ()||so.js[0];so.tool='iron';so.hov=j;if(stOf(j)){delete so.p.st[j.h];look(j)}solUi();await sleep(700);if(!ok())return;touch(j);
 const until=async f=>{while(ok()&&so.cur===j&&!f(stOf(j)))await sleep(30);return ok()&&so.cur===j};if(await until(s=>s.T>250)){so.feed=true;if(await until(s=>s.a>=TARGET||!so.feed)){so.feed=false;if(await until(s=>s.w>=1)){await sleep(250);if(ok())lift()}}}if(ok()){so.auto=0;so.feed=false;solUi()}}
// まとめて付ける：全部の足を、ちょうどいい温度と量で順に仕上げて、足も切る
async function solAll(){if(!openSolder())return;lift();const me=so.auto=Date.now(),me0=so,ok=()=>so===me0&&so.auto===me,L=so.js.filter(j=>rateOf(j)!=='good').sort((a,b)=>H[a.h].z-H[b.h].z||H[b.h].x-H[a.h].x),t=calm?0:Math.max(70,Math.min(260,3200/L.length));so.tool='iron';so.msg=null;so.all=[0,L.length];view('solder');solUi();await sleep(calm?100:900);
 for(const j of L){if(!ok())return;so.bj=so.hov=j;so.p.st[j.h]={a:TARGET,w:1,burn:0,T:330,who:j.id+j.h};look(j);so.all[0]++;solUi();await sleep(t)}
 if(!ok())return;so.bj=null;await sleep(calm?0:500);if(!ok())return;for(const j of so.js){stOf(j).cut=true;look(j)}save();await sleep(calm?0:700);if(!ok())return;so.auto=0;so.all=null;const n=L.length;closeSolder();note(n?`${n}か所をまとめて、はんだ付けしました`:'全部、きれいに付いています',n?'余分な足も切りました。':'')}
const stopAuto=()=>{so.auto=0;so.bj=null;so.all=null;lift();save();solUi()};
const count=()=>{const r=so.js.map(rateOf);return{n:r.length,on:r.filter(x=>x!=='none').length,ok:r.filter(x=>x==='good').length,bad:r.filter(x=>['cold','bridge','much','burnt'].includes(x)).length}};
function solStatus(){const c=count(),j=so.cur,s=j&&stOf(j),G=SET.text;
 if(so.all)return{t:`まとめて、はんだ付けしています… ${so.all[0]} / ${so.all[1]}`,s:'クリックすると止まります。'};
 if(so.wk)return{t:'はんだを吸い取っています…',s:''};
 if(j){const q=j.n;if(so.auto)return{t:s.a>1?'はんだを止めて、全体になじむまで待つ':s.T<250?'お手本：まず、足と銅の部分を温める':'はんだを、こて先ではなく温めた所に当てる',s:''};
  if(s.burn>5)return{t:'長く当てすぎです。離そう',s:'',c:'bad'};if(s.a<.05)return{t:!G?q:s.T<235?`${q}を温めています…`:'今です。画面を押し続けて、はんだを流そう',s:!G?'':s.T<235?'足と銅の部分の両方に、こて先を当てます。':'スペースキーを押し続けてもOK。'};
  if(so.feed)return{t:!G?q:s.a<.7?SET.stop?'流しています… ちょうどいい量で、自動で止まります':'流しています…':s.a<1.4?'ちょうどいい量です。指を離そう':'多すぎ！ 指を離そう',s:''};
  return{t:!G?q:s.w<.95?'なじむまで、少し待つ…':'短くクリックして、こてを離そう',s:''}}
 if(so.msg&&performance.now()-so.msg.at<7000)return so.msg;
 if(so.tool==='wick')return{t:'吸取線を当てる所をクリック',s:'付けたはんだを取って、やり直せます。'};
 if(c.on===c.n&&!nextJ()&&so.js.some(j=>!stOf(j).cut))return{t:'全部付きました！ 次は、余分な足を切ろう',s:'',b2:'足を切る'};
 if(c.on===c.n&&!nextJ())return{t:'裏返して、動くか試そう',s:SET.check&&c.bad?`気になる所が${c.bad}か所あります。`:'',b2:'裏返して試す'};
 const n=nextJ();return{t:n?(SET.text?`次は：${n.n}`:'足を1本ずつ、はんだ付けしよう'):'気になる所を直そう',s:SET.text?'光っている所をクリックすると、こてが当たります。ドラッグで視点を回せます。':'クリックでこてを当てる。押し続けると、はんだが流れる。',b2:'まとめて付ける'}}
let solT=0;function solUi(){if(!so)return;solT=performance.now();const c=count(),A=!!so.auto;$('#solN').textContent=`${c.on} / ${c.n}`;stage.classList.toggle('touching',!!so.cur&&!A);for(const b of document.querySelectorAll('#solTools [data-t]'))b.setAttribute('aria-pressed',b.dataset.t===so.tool);$('#solFeed').hidden=$('#solOff').hidden=!so.cur||A;$('#solAll').hidden=A||!!so.cur;$('#solAll').disabled=c.ok===c.n;$('#solDemo').textContent=A?'止める':'お手本';$('#solCut').disabled=!so.js.some(j=>stOf(j)&&!stOf(j).cut);ui()}
function gauges(){const s=so.cur&&stOf(so.cur),T0=s?s.T:25,a=s?s.a:0;$('#solT').style.width=Math.min(100,(T0-25)/3.25)+'%';$('#solT').className=s&&s.burn>4?'hot':T0>=235?'ok':'';$('#solA').style.width=Math.min(100,a/Solder.MAX*100)+'%';$('#solA').className=a>Solder.GOOD[1]?'hot':a>=.7?'ok':'';$('#solTv').textContent=s?Math.round(T0/5)*5+'℃':'';document.querySelectorAll('.zone').forEach(z=>z.style.visibility=SET.guide?'':'hidden')}
function solAim(e){lastE={clientX:e.clientX,clientY:e.clientY};hover=null;const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;mp.set(mx/r.width*2-1,1-my/r.height*2);ray.setFromCamera(mp,cam);const p=ray.ray.intersectPlane(pl,V(0,0,0));
 let b=null,bd=SET.grab+14;for(const j of so.js){tmp.copy(sxyz(j.h,.1)).project(cam);const d=Math.hypot((tmp.x+1)/2*r.width-mx,(1-tmp.y)/2*r.height-my);if(d<bd){bd=d;b=j}}if(!so.auto)so.hov=b;if(p)so.aim=V(Math.max(-7,Math.min(7,p.x)),SY,Math.max(-5,Math.min(6,p.z)));
 const tip=$('#tip'),q=b&&!so.cur?b.n+(SET.check&&stOf(b)?'：'+Solder.R[rateOf(b)][0]:''):'';tip.style.display=q?'block':'none';tip.textContent=q;tip.style.left=Math.max(0,Math.min(mx,r.width-tip.offsetWidth-24))+'px';tip.style.top=Math.max(46,my)+'px';cv.style.cursor=b?'pointer':'default';return true}
function solDown(e){solAim(e);down={x:e.clientX,y:e.clientY,m:'sol',right:e.button===2};if(so.auto)return stopAuto();const d=down;if(so.cur&&!down.right)d.w=setTimeout(()=>{if(so&&down===d&&d.m==='sol'&&so.cur){d.m='feed';so.feed=true;solUi()}},190)}
function solUp(e,d){clearTimeout(d.w);if(d.m==='feed'){so.feed=false;return solUi()}if(d.m!=='sol'||d.right)return;solAim(e);const j=so.hov;if(so.cur){const c=so.cur;lift();if(j&&j!==c&&so.tool==='iron')touch(j);return}if(!j)return;so.tool==='wick'?wick(j):touch(j)}
// 毎フレーム：温度を進め、両手と道具を動かす
const solW=V(0,0,0),solL=V(0,0,0),wA=V(0,0,0),up1=V(0,1,0);let smT=0;
function solFrame(now,dt,e){for(const j of so.js){const s=stOf(j);if(!s)continue;const on=so.cur===j;if(on||(s.T||25)>26){Solder.step(s,dt,on,on&&so.feed);if(on&&so.feed&&SET.stop&&s.a>=TARGET){so.feed=false;solUi()}look(j)}}
 const c=so.cur||so.bj,fd=so.feed||!!so.bj,s=c&&stOf(c);if(c&&s.a>.05&&s.T>Solder.MELT&&now-smT>(s.burn>5?70:200)&&!calm){smT=now;const p=sxyz(c.h),k=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:s.burn>5?0x444444:0xdddddd,transparent:true,opacity:.3,depthWrite:false}));k.position.set(p.x,p.y+.25,p.z);k.userData={t:0,x:Math.random()*.6-.3};k.scale.setScalar(.1);sc.add(k);smokes.push(k)}
 const j=c||(so.wk&&so.wk.j)||so.hov,q=j?sxyz(j.h):so.aim,yaw=handR.yaw+(handR.tw||0);
 // こて先は足の根元の右手前に当てる。左手のはんだは反対側から
 const side=V(Math.cos(cur.y),0,-Math.sin(cur.y)),fr=V(Math.sin(cur.y),0,Math.cos(cur.y)),tip=V(q.x,SY+.03,q.z).addScaledVector(side,.07).addScaledVector(fr,.03);if(!c&&!so.wk){tip.y+=.75;tip.addScaledVector(side,.35).addScaledVector(fr,.3)}
 solW.copy(tip).sub(TIP0.clone().applyAxisAngle(up1,yaw));
 const L=V(q.x,SY+.09,q.z).addScaledVector(side,-.07);if(!fd){L.y+=.45;L.addScaledVector(side,-.55).addScaledVector(fr,.2)}solL.lerp(L,1-Math.exp(-dt*(so.bj?45:so.feed?22:12)));
 const hp=solL.clone().addScaledVector(side,-3.5).addScaledVector(fr,1.7);hp.y+=1.5;handS.position.copy(hp);handS.rotation.y=cur.y-.85;
 const useW=so.tool==='wick';so.wire.visible=!useW;so.braid.visible=useW;wA.copy(hp).sub(solL);if(useW){so.braid.position.copy(solL).addScaledVector(wA,.35);so.braid.scale.z=wA.length()/3*.72;so.braid.lookAt(hp)}else{so.wire.position.copy(solL);so.wire.scale.y=wA.length()*1.12;so.wire.quaternion.setFromUnitVectors(up1,wA.normalize())}
 const n=SET.guide&&!c&&!so.wk&&nextJ();so.ringG.visible=!!n;if(n){so.ringG.position.copy(sxyz(n.h,.02));so.ringG.scale.setScalar(calm?1:1.05+.2*Math.sin(now/170))}so.ringH.visible=!!so.hov&&!c;if(so.hov)so.ringH.position.copy(sxyz(so.hov.h,.02));
 gauges();if(now-solT>250)solUi()}
$('#solderB').onclick=openSolder;$('#solX').onclick=closeSolder;$('#solFlip').onclick=closeSolder;$('#solAll').onclick=solAll;$('#solOff').onclick=()=>lift();$('#solDemo').onclick=()=>so.auto?stopAuto():solDemo();
const solCut=()=>{for(const j of so.js){const s=stOf(j);if(s)s.cut=true;look(j)}so.msg={t:'余分な足を切りました',s:'本物では、切った足が飛ばないように、指で押さえて切ります。',at:performance.now()-3000};save();solUi()};$('#solCut').onclick=solCut;
$('#solRe').onclick=()=>{so.auto=0;so.bj=so.cur=so.all=null;so.feed=false;so.p.st={};so.js.forEach(look);so.msg={t:'新しい基板に替えました',s:'',at:performance.now()};save();solUi()};
$('#solTools').onclick=e=>{const t=e.target.dataset.t;if(t){lift();so.auto=0;so.tool=t;so.msg=null;solUi()}};
{const f=$('#solFeed'),off=()=>{if(so&&so.feed){so.feed=false;solUi()}};f.onpointerdown=e=>{if(so.cur){f.setPointerCapture(e.pointerId);so.feed=true}};f.onpointerup=f.onpointercancel=off;addEventListener('blur',off)}
Object.assign(ACT,{'足を切る':solCut,'裏返して試す':closeSolder,'まとめて付ける':solAll,'まとめてはんだ付け':solAll,'ユニバーサル基板に変える':()=>setBrd('pcb')});

// ---- 毎フレーム ----
let lastT=performance.now();
function frame(now){requestAnimationFrame(frame);const raw=Math.min((now-lastT)/1000,.25),dt=Math.min(raw,.05);lastT=now;const e=1-Math.exp(-raw*7),mv=Math.abs(goal.d-cur.d)/cur.d+goal.t.distanceTo(cur.t)*.05;
 cur.t.lerp(goal.t,e);cur.d+=(goal.d-cur.d)*e;cur.p+=(goal.p-cur.p)*e;cur.y+=(goal.y-cur.y)*e;
 cam.position.set(cur.t.x+cur.d*Math.sin(cur.p)*Math.sin(cur.y),cur.t.y+cur.d*Math.cos(cur.p),cur.t.z+cur.d*Math.sin(cur.p)*Math.cos(cur.y));cam.lookAt(cur.t);cam.updateMatrixWorld();
 if(mv>.004&&lastE&&(S.held||S.tool)&&!S.auto)aimAt(lastE);
 lamp+=(S.lamp-lamp)*e;sun.intensity=.05+1.35*lamp;hemi.intensity=.06+.36*lamp;room.userData.lamp.material.emissiveIntensity=1.6*lamp;R.toneMappingExposure=.52+.34*lamp;
 simulate(Math.max(dt,.001));if(now-uiT>250)ui();
 if(S.tool==='tester'&&S.hole&&now%200<17)Models.setLcd((S.r.v[node(S.hole)]||0).toFixed(2));
 ghost();const work=!!so;if(work)solFrame(now,dt,e);
 // 右手
 const h=S.held,w=handR.want,busy=handR.from&&now-handR.t0<(calm?1:560),bp=S.press&&comp(S.press);
 if(work)w.copy(solW);else if(busy)w.copy(handR.from).setY(handR.from.y+.5);else if(h){const a=S.aim,lift=S.hole?.35:.9;if(!h.a&&!FOOT[h.k]){const o=HOLD[h.k][0];w.set(a.x-o.x,BT-o.y+lift,a.z-o.z)}else w.set(a.x+(h.k==='res'?.2:.05),BT+GY[h.k]+lift,(h.k==='btn'||h.k==='mcu')&&S.hole?0:a.z)}
 else if(S.tool==='tester')w.set(S.aim.x,BT+1.25+(S.hole?.12:.8),S.aim.z+.75);else if(S.tool)w.set(Math.max(-2,Math.min(9,S.aim.x+3)),S.tool==='iron'?8.6:7.5,Math.max(-1,Math.min(6,S.aim.z+1)));
 else if(bp)w.set((H[bp.a].x+H[bp.b].x)/2+.1,BT+1,.1);else w.set(15.5,3.1,17.5);
 const d=handR.dip?(now-handR.dip)/260:2,dip=d<1?-Math.sin(d*Math.PI)*.45:0,act=h||S.tool||busy||bp||work;handR.yaw+=((act?(S.pose==='grab'?.75:1.02):.38)-handR.yaw)*e;handR.pos.lerp(w,1-Math.exp(-raw*(busy?11:18)));
 for(const p of['pinch','grab']){handR[p].position.copy(handR.pos);handR[p].position.y+=dip+(calm?0:Math.sin(now/900)*.03);const v=act?cur.y:0;handR.tw=(handR.tw||0)+(v-(handR.tw||0))*e*.5;handR[p].rotation.y=handR.yaw+handR.tw;handR[p].userData.hold.rotation.y=work?0:-handR.tw}
 for(const g of partsG.children)if(g.userData.cap){const q=S.press===g.userData.comp?.36:.45;g.userData.cap.position.y+=(q-g.userData.cap.position.y)*.4}
 // 挿しかけの部品
 if(h&&(h.a||h.k==='lead'||FOOT[h.k])&&!(busy&&!h.a&&h.k!=='lead')){const ft=FOOT[h.k]&&foot(h.k,S.hole,h.flip),Y=handR.pos.y-Y0+dip-(h.k==='lead'?.5:GY[h.k]),k=[handR.pos.x.toFixed(2),Y.toFixed(2),handR.pos.z.toFixed(2),h.a,h.flip].join();
  if(k!==pk){pk=k;wipe(prev);if(h.k==='mcu'){const x=ft?H[ft[0]].x:handR.pos.x-7*Models.PITCH,z=ft?H[ft[0]].z:handR.pos.z-.762;{const q=V(x,Y,z);prev.add(Models.part({k:'mcu'},q,q,q,q))}}else if(h.k==='lead')prev.add(Models.batLead(h.v==='a',V(handR.pos.x,Y,handR.pos.z),true));else if(FOOT[h.k]){const s=.254*(h.flip?-1:1),q=ft?H[S.hole]:handR.pos,z=h.k==='btn'&&ft?0:q.z,L=h.k==='btn'?[[-s,-.381],[s,-.381],[-s,.381],[s,.381]]:[[-s,0],[0,0],[s,0]];prev.add(Models.part(h,...L.map(([a,b])=>V(q.x+a,Y,z+b))))}
   else prev.add(Models.part(h,H[h.a],V(handR.pos.x,Y,handR.pos.z)))}}else if(prev.children.length){wipe(prev);pk=''}
 // 穴の目印・光る案内
 const tg=S.hole?(h&&FOOT[h.k]?foot(h.k,S.hole,h.flip)||[]:[S.hole]):[],nd=tg.map(node);place(dots.aim,tg,.03);place(dots.hint,h?hints():[],.025,calm?1:1+.22*Math.sin(now/170));place(dots.net,tg.length&&SET.net?Object.keys(H).filter(k=>nd.includes(node(k))&&!tg.includes(k)):[],.012);
 const f=S.flash,on=f&&now-f.t<4200;arrow.visible=!!on;if(on){const s=1+.35*Math.sin((now-f.t)/130);place(dots.flash,f.holes||[],.03,calm?1:s);arrow.position.copy(f.pos);arrow.position.y+=Y0+.35+(calm?0:Math.abs(Math.sin((now-f.t)/260))*.6);arrow.scale.setScalar(Math.max(.6,cur.d/42));beamG.children.forEach(m=>m.material.opacity=.38+.25*Math.sin((now-f.t)/130))}else if(f){S.flash=null;dots.flash.count=0;wipe(beamG)}
 const hv=!S.auto&&hover&&(!S.tool||CUT.includes((hover.userData.c||{}).k))&&!S.held?hover:null;if(hv!==S.hoverId){S.hoverId=hv;wipe(markG);if(hv)markG.add(halo(hv,'#ffd21f'))}
 for(const s of[...smokes]){const u=s.userData;u.t+=dt;if(u.t<0)continue;s.position.y+=dt*1.7;s.position.x+=dt*u.x;s.scale.setScalar(.4+u.t*1.3);s.material.opacity=Math.max(0,.5-u.t*.3);if(u.t>1.7){s.parent&&s.parent.remove(s);smokes.splice(smokes.indexOf(s),1)}}
 R.render(sc,cam)}

function start(d){try{d=d&&(d.boards||d.c)?d:JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){d={}}
 if(d.c)d={m:'led',boards:{led:d.c},done:[]};build();const good=c=>c&&pins(c).every(h=>H[h])&&(c.k==='bat'||Circuit.full(c));
 for(const k in d.boards||{})S.boards[k]=(d.boards[k]||[]).filter(good);S.mid=Missions.L.some(m=>m.id===d.m)?d.m:'led';S.done=d.done||[];S.code=d.code||{};S.pcb={};for(const k in d.pcb||{})S.pcb[k]={st:d.pcb[k].st||{}};S.brd=d.brd==='pcb'?'pcb':'bb';showBrd();S.comps=(S.boards[S.mid]||[]).map(c=>({...c}));S.nid=Math.max(0,...S.comps.map(c=>c.id))+1;
 setPose('pinch');S.aim=V(2,BT,2);applySet();size();view('desk',true);const ro=new ResizeObserver(size);ro.observe(stage);ro.observe($('#memo'));sync();drawPaper();if(document.fonts)document.fonts.ready.then(drawPaper);requestAnimationFrame(frame);$('#load').remove();setTimeout(()=>{if(S.view==='desk'&&!S.held&&!S.tool)view('hand')},calm?0:1300)}
window.bench={kiSave,openSolder,closeSolder,setBrd,solAll,left0,touch,lift,solDemo,get so(){return so},openCode,openSheet,openShop,flash,get prog(){return prog},R,sc,S,SET,sync,demo,view,take,plug,drop,pickTool,go,show,cur,goal,cam,toolObj,mis,get leads(){return leads},get parts(){return partsG.children},get hover(){return hover}};// 動作確認用
window.claude?.hot?.snapshot?.(store);
// 文字の形がそろってから始める（最大2秒待つ）
const boot=async d=>{try{await Promise.race([Promise.all([500,700,900].map(w=>document.fonts.load(w+' 40px "Zen Maru Gothic"','抵抗330Ωk線赤緑青光可変押電池'))),sleep(2000)])}catch(e){}setTimeout(()=>start(d),30)};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}
