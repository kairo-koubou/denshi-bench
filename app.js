// 操作・手の動き・画面表示
{
const T=THREE,{V,C}=Models,{isE,isX,isR,v3,mcuW,mcuR,mcuD,node,pins,tok,nm,OHM}=Circuit,$=s=>document.querySelector(s),cv=$('#c'),stage=$('#stage'),H=Models.holes;let Y0=.13,BT=Models.BT+Y0;// ケースに入れると、床の厚みだけ上がる
const KEY='bench-v1',KSET='bench-set',calm=matchMedia('(prefers-reduced-motion:reduce)').matches,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mkP=(k,v)=>({k,v,key:`p:${k}:${v}`}),TRAY0=['res:330','servo:0','res:1000','res:10000','res:100000','ldr:0','led:red','led:green','led:blue','npn:0','pot:0','btn:0','cap:100','cap:1000','wire:0'],GOODS=['led:red','led:green','led:blue','led:white','ldr:0','npn:0','pot:0','pot:1','btn:0','wire:0','servo:0','servo:1','oled:0','tmp:0','dht:0'];
// 机に置く部品（15か所）。'res:4700' のような文字で覚える。''は空き
const keyP=s=>{const[k,v]=String(s||'').split(':');return k==='res'?+v>=1&&+v<=1e7?mkP(k,Circuit.ohmFix(+v)):null:k==='cap'?Circuit.CAPS.includes(+v)?mkP(k,+v):null:k==='npn'?Circuit.TR[v]?mkP(k,+v):null:GOODS.includes(s)?mkP(k,k==='led'?v:+v):null},idP=p=>p?p.k+':'+p.v:'';
const LEADP=[mkP('lead','a'),mkP('lead','b')],MCUP={0:mkP('mcu',0),esp32:mkP('mcu','esp32'),xiao:mkP('mcu','xiao'),pico:mkP('mcu','pico')},PARTS=[...LEADP,MCUP[0]],TRAY=[],COL=['#2f8f3e','#e0a800','#2558b8','#e8751a'],FOOT={npn:1,pot:1,btn:1,mcu:1,servo:1,oled:1,tmp:1,dht:1},FLIP=/^(npn|servo|tmp|dht)$/;
const TOOLS={
 tester:{n:'テスター',s:'赤い棒を穴に当てると電圧を測れます（黒い棒は電池の−につないだ状態）'},
 iron:{n:'はんだごて',s:'約350℃で金属を溶かして部品をくっつける道具。クリックで、はんだ付けを始めます'},
 nipper:{n:'ニッパー',s:'挿してあるLEDや抵抗をクリックすると、長い足を切って低くできます'},
 plier:{n:'ラジオペンチ',s:'細い部品をつまんだり、足を曲げたりする道具です'},
 scissors:{n:'はさみ',s:'テープや熱収縮チューブを切るのに使います'},
 glue:{n:'グルーガン',s:'樹脂を溶かして、部品やケースを固定する道具です'},
 stripper:{n:'ワイヤーストリッパー',s:'電線のビニールだけをむいて、中の銅線を出す道具です'}};
const S={brd:'bb',pcb:{},comps:[],code:{},blk:{},txt:{},boards:{},mid:'free',done:[],ang:{},mv:{},sv:{},held:null,tool:null,hist:[],r:{v:{},i:{},cv:{},ib:0,on:false},sim:{q:{},j:{}},view:'hand',auto:0,nid:1,aim:null,hole:null,lamp:1,press:0,note:null,x:{},all:false,flash:null};
const LV=[['やさしい',{text:1,guide:1,net:1,check:1,sheet:'wiring'}],['ふつう',{text:0,guide:0,net:1,check:1,sheet:'wiring'}],['むずかしい',{text:0,guide:0,net:0,check:0,sheet:'schematic'}]];
const DEF={real:matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<700?0:1,/* スマホは、はじめは軽い部屋 */blk:1,rot:1,zoom:1,grab:26,snap:.24,auto:1,left:1,memo:0,dock:0,views:1,pv:3,pin:0,pinW:480,stop:1,mcu:0,tray:TRAY0,...LV[0][1]},SET={...DEF};try{const o=JSON.parse(localStorage.getItem(KSET)||'{}');if(o.pv!==3)Object.assign(o,o.pv===2?{}:{memo:0,dock:0},{views:1,pv:3});Object.assign(SET,o)}catch(e){}
// 並びを変えていない人の机には、あとから増えたサーボを出す
if(Array.isArray(SET.tray)&&SET.tray.join()===TRAY0.join().replace('servo:0','res:100'))SET.tray=[...TRAY0];
{const u=new Set();SET.tray=Array.from({length:15},(_,i)=>{const s=idP(keyP((Array.isArray(SET.tray)?SET.tray:TRAY0)[i]));if(!s||u.has(s))return'';u.add(s);return s})}
const mis=()=>Missions.L.find(m=>m.id===S.mid),stepL=()=>mis().own?[]:mis().steps/* 場所を自分で決めるお題では、手順を出さない */,comp=id=>S.comps.find(c=>c.id===id),batC=()=>S.comps.find(c=>c.k==='bat'),mcuC=()=>S.comps.find(c=>c.k==='mcu'),espC=()=>{const m=mcuC();return isE(m)?m:null},holdE=()=>!!S.held&&S.held.k==='mcu'&&S.held.v==='esp32';
// 机に出すマイコン（0＝Nano互換、'esp32'、'xiao'、'pico'）。チャレンジでは、そのお題で使う方
const mcuV=()=>{const s=mis().steps.find(s=>s.k==='mcu');return s?s.v:mis().steps.length?0:MCUP[SET.mcu]?SET.mcu:0},kindE=()=>mcuC()?!!espC():mcuV()==='esp32',kindN=()=>({esp32:1,xiao:2,pico:3})[mcuC()?mcuC().v:mcuV()]||0;
// サーボに、ひとつ目ロボットの頭を付けるか（チャレンジか、自由工作で選んだとき）
const headOn=()=>!!(mis().head||free()&&SET.head);
function headSet(){const h=Models.HEAD,s=svs()[0],l=S.comps.find(c=>c.k==='led');h.on=headOn();h.led=s&&s.a&&l?l.id:null;h.ang=s?s.ang??90:90}
const GOAL={lamp:'印刷したかさを、光っているLEDにかぶせる',dial:'印刷したつまみを軸に差して、LEDの明るさを変える',gate:'ボタンを押している間だけ、印刷した棒が開くようにする',nlamp:'暗くなると、かさの中のLEDが光るようにする',led:'赤いLEDを1個、光らせる',two:'赤と緑のLEDを、同時に光らせる',btn:'ボタンを押している間だけLEDを光らせる',pot:'つまみを回して、LEDの明るさを変える',npn:'ボタンとトランジスタを使ってLEDを光らせる',fade:'ボタンを離した後、LEDがゆっくり消えるようにする',night:'部屋の照明を消すと、LEDがつくようにする',blink:'赤と緑のLEDを、交互に点滅させる',mblink:'9番ピンのLEDを、くり返し点滅させる',mfade:'9番ピンのLEDの明るさを、なめらかに変える',mbtn:'2番ピンのボタンを押すたびに、9番ピンのLEDをつけたり消したりする',mnight:'A0ピンで明るさを読んで、暗いときだけ9番ピンのLEDをつける',msweep:'9番ピンのサーボを、左右にくり返し動かす',mknob:'つまみを回した分だけ、サーボを動かす',eon:'ESP32の3.3Vで、LEDを光らせる',eblink:'GPIO25のLEDを、くり返し点滅させる',efade:'GPIO25のLEDの明るさを、なめらかに変える',ebtn:'GPIO27のボタンを押している間だけ、GPIO25のLEDを光らせる',eser:'ボタンを押した回数を、パソコンの画面に表示する',eoled:'小さな画面に、文字を出す',eface:'画面にロボットの顔を出して、まばたきさせる',etemp:'GPIO34のセンサーで温度を測って、パソコンに表示する',ethermo:'測った温度を、小さな画面に出す',edht:'GPIO27のDHT11で温度と湿度を測って、画面に出す',eclock:'Wi-Fiで正しい時刻を調べて、画面に出す',eweb:'温度と湿度を、スマホで見られるページにする',eled:'スマホのページから、GPIO25のLEDをつけたり消したりする',espin:'GPIO25のサーボを、左回り・止まる・右回りの順に、くり返し動かす',ecar:'スマホのボタンで、左右のサーボの回る向きを変える',xeye:'ロボットの目を光らせて、キョロキョロ動かす',pboard:'Picoのボードに付いているLEDを、くり返し点滅させる',ptemp:'Picoの中のセンサーで温度を測って、パソコンに表示する',pled:'GP15のLEDを、くり返し点滅させる',pbtn:'GP14のボタンを押している間だけ、GP15のLEDを光らせる',poled:'Picoの中の温度を、小さな画面に出す',pservo:'GP15のサーボを、左右にくり返し動かす',free:'好きな部品で、好きな回路を試します'};

// ---- 描画の準備 ----
const R=new T.WebGLRenderer({canvas:cv,antialias:true});R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const sc=new T.Scene();sc.background=C('#cfc9bd');const cam=new T.PerspectiveCamera(34,1,.5,500);
{const e=new T.Scene(),b=(c,i,w,h,d,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);e.add(m)};b('#8a7a66',.34,40,30,40,0,5,0);b('#fff4e0',6,16,.5,5,0,17,-6);b('#dfeaff',4,.5,12,10,-18,8,6);const p=new T.PMREMGenerator(R);sc.environment=p.fromScene(e,.04).texture}
const hemi=new T.HemisphereLight(0xfff6e8,0x8a6a48,.42),sun=new T.DirectionalLight(0xfff0dc,1.4);sun.position.set(-26,70,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=3;sc.add(hemi,sun,sun.target);
// ---- 部屋の見た目。リアルな部屋（先に計算した光を読み込む）と、軽い部屋 ----
const env0=sc.environment,RM={job:0,want:null},isReal=()=>!!room.userData.real;
function roomUse(r){sc.remove(room);room=r;sc.add(r);const q=isReal();cam.near=q?.8:.5;cam.far=q?900:500;hemi.color.set(0xfff6e8);if(!q)sc.environment=env0;shade(true);size();cam.updateProjectionMatrix();DR.k=DR.sk=null}
async function roomTo(on,say){const n=++RM.job;RM.want=on;if(!on){roomUse(RM.s=RM.s||Models.room());return true}
 try{if(!RM.r){const g=Models.room(true);const[d,k]=await RealRoom.load(g,say);RM.eD=RealRoom.env(R,d);RM.eN=RealRoom.env(R,k);RM.r=g}}catch(e){console.warn('部屋を読み込めません',e);return n!==RM.job}
 if(n===RM.job)roomUse(RM.r);return true}
// 最初に開いたとき。読み込みが長いときは、軽い部屋で始められる
async function roomStart(){const L=$('#load');if(RM.want!==null||!SET.real){RM.want=false;return L.remove()}
 L.innerHTML='<div><p>部屋を読み込んでいます</p><progress max="1" value="0"></progress><button hidden>軽い部屋で始める</button></div>';const b=L.querySelector('button'),t=setTimeout(()=>b.hidden=false,4000);
 b.onclick=()=>{SET.real=0;applySet();L.remove();note('軽い部屋で始めました','設定の「部屋をリアルにする」で、いつでも変えられます。')};
 const ok=await roomTo(true,v=>L.querySelector('progress').value=v);clearTimeout(t);if(!ok){await roomTo(false);RM.want=true;note('軽い部屋で始めました','リアルな部屋を読み込めませんでした。次に開いたとき、もう一度読み込みます。')}L.remove()}
// 設定で切りかえたとき
async function roomSync(){const on=!!SET.real,s=$('#realS');if(RM.want===null||RM.want===on)return;s.textContent=on&&!RM.r?'読み込んでいます…':'';const ok=await roomTo(on);if(RM.want!==on)return;s.textContent='';if(!ok){RM.want=false;SET.real=0;applySet();s.textContent='読み込めませんでした'}}
const glows=[0,1,2].map(()=>{const p=new T.PointLight(0xff0000,0,26,1.6);sc.add(p);return p});
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const glowM=c=>new T.MeshBasicMaterial({color:C(c),transparent:true,opacity:.4,depthWrite:false,toneMapped:false,side:T.DoubleSide});
let lap=null,lcut=null,area=null,W,partsG,prev,markG,beamG,handR={},handL,mats,dots={},smokes=[],toolObj={},pickables=[],leads=[],room,arrow,trayMcu,trayMcus={},standG,paper;

function trayItem(p,c){const lead=Models.M('#d6d8da',.3,.95),n={wire:4,npn:4,pot:2,btn:4,cap:p.v>=1000?2:3,ldr:4,servo:1,oled:1,tmp:4,dht:1}[p.k]||5;
 for(let j=0;j<n;j++){const o=new T.Group();
  if(p.k==='res'){const b=Models.resBody(p.v);b.rotation.z=-Math.PI/2;o.add(b);Models.tube(o,[[-1.5,0,0],[1.5,0,0]],.028,lead);o.position.set((j%2-.5)*.4,.14+(j>3?.2:0),-.95+j*.3);o.rotation.y=(j*37%10-5)*.05}
  else if(p.k==='led'){const b=Models.ledBody(p.v);b.rotation.z=Math.PI/2;o.add(b);Models.tube(o,[[0,.1,0],[2.7,.16,0]],.03,lead);Models.tube(o,[[0,-.1,0],[2.3,-.14,0]],.03,lead);o.position.set(-.85+(j%2)*.25,.3,-.95+j*.32);o.rotation.y=(j*53%10-5)*.03}
  else if(p.k==='wire'){Models.tube(o,[[-1.4,.1,0],[-.5,.2,.3],[.6,.15,-.25],[1.4,.1,.1]],.075,Models.M(COL[j],.45));o.position.set(0,.05,-.9+j*.42)}
  else if(p.k==='servo'){const b=Models.servoBody(180,p.v);b.rotation.set(-Math.PI/2,0,0);b.position.set(-.2,.62,.95);o.add(b);['#7a4522','#d62a20','#ef8a1e'].forEach((k,i)=>Models.tube(o,[[-1.3,.6+i*.12,.6],[-1.7,.2,.2],[-1.2,.1,-1.0+i*.1],[1.2,.1,-1.05+i*.1]],.06,Models.M(k,.5)));o.position.z=-.1}
  else if(p.k==='oled'){const b=Models.oledBody();b.position.set(0,.03,-1.15);o.add(b);o.rotation.y=.08}
  else if(p.k==='dht'){const b=Models.dhtBody();b.rotation.x=-Math.PI/2;b.position.set(0,.12,1.3);o.add(b);o.rotation.y=-.12}
  else if(p.k==='btn'||p.k==='pot'){o.add(p.k==='btn'?Models.btnBody():Models.potBody(p.v));o.position.set(-.9+(j%2)*(p.k==='btn'?1.2:1.7),.02,-.6+(j>>1)*1.05+(p.k==='pot'?.3:0));o.rotation.y=(j*31%7-3)*.12}
  else{const b=p.k==='cap'?Models.capBody(p.v):p.k==='npn'?Models.npnBody(p.v):p.k==='tmp'?Models.tmpBody():Models.ldrBody();b.rotation.z=Math.PI/2;o.add(b);for(const s of p.k==='npn'||p.k==='tmp'?[-1,0,1]:[-1,1])Models.tube(o,[[0,s*.1,0],[1.6,s*.14,0]],.028,lead);o.position.set(p.k==='cap'?.1:-.6,p.k==='cap'&&p.v>=1000?.52:.3,-.75+j*(p.k==='cap'?p.v>=1000?1.15:.75:.45))}
  c.add(o)}}
function build(){
 if(SET.real){RealRoom.start();room=new T.Group();room.userData.lamp={material:{}}}else room=RM.s=Models.room();sc.add(room);W=new T.Group();W.position.y=Y0;sc.add(W);W.add(bbMesh=Models.breadboard());pcbFront=Models.pcb(false);pcbFront.position.y=BT;for(const x of[-3.7,3.7])for(const z of[-2.2,2.2])Models.cyl(pcbFront,.16,BT-.1,Models.M('#d8d4c8',.5),x,-BT/2-.08,z);W.add(pcbFront);bbMesh.userData={board:1,label:'ブレッドボード（83×55mm）を持ち上げる'};pcbFront.userData={board:1,label:'ユニバーサル基板（80×50mm）を持ち上げる'};for(const g of[partsG=new T.Group(),prev=new T.Group(),markG=new T.Group(),beamG=new T.Group()])W.add(g);
 mats=[Models.skin(),Models.nailM(),Models.cloth()];
 for(const p of['pinch','grab']){const h=Models.hand(p,mats);h.userData.hold=new T.Group();h.add(h.userData.hold);sc.add(h);handR[p]=h}
 handR.pos=V(16,3,17);handR.want=handR.pos.clone();handR.yaw=.4;
 handL=Models.hand('rest',mats);handL.scale.x=-1;handL.position.set(-9.3,1.4,9.3);handL.rotation.y=-.75;sc.add(handL);
 // 部品トレイ（3列×5段）
 {const g=new T.Group(),k=Models.M('#e9ebea',.45),CX=12.9,CZ=1.4;Models.rbox(g,12.8,.3,15.2,.4,k,0,.15,0);for(let i=0;i<4;i++)Models.box(g,.18,1.3,14.95,k,-6.3+i*4.2,.8,0);for(let i=0;i<=5;i++)Models.box(g,12.7,1.3,.18,k,0,.8,-7.44+i*2.975);
  mFix[0]=g;g.position.set(CX,.1,CZ);sc.add(g);setTray()}
 {const b=Models.batteryBox();b.position.copy(Models.BATPOS).setY(0);W.add(b);mFix[1]=batM=b;for(const k of['a','b'])PARTS.find(p=>p.k==='lead'&&p.v===k).at=Models.LOOSE[k].clone().setY(.9)}
 const add=(id,o,pose)=>{o.updateMatrixWorld();const q=o.clone();q.position.set(0,0,0);q.rotation.set(0,0,0);const b=new T.Box3().setFromObject(q),z=b.getSize(V(0,0,0));if(id!=='iron'){const m=new T.Mesh(new T.BoxGeometry(z.x,z.y+.6,z.z+.6));b.getCenter(m.position);m.visible=false;o.add(m)}
  o.userData={tool:id,label:TOOLS[id].n,pose,home:[o.position.clone(),o.quaternion.clone()]};toolObj[id]=o;sc.add(o);pickables.push(o)};
 const wall=(id,o,x,y,s=-1)=>{o.position.set(x,y,-28.6);o.rotation.set(Math.PI/2,0,s*Math.PI/2,'ZXY');add(id,o,'grab')};
 wall('nipper',Models.plier('#1c4fc4',true),-34,44);wall('plier',Models.plier('#2443a8',false),-25,44);wall('scissors',Models.scissors(),-32,24,1);
 let o=Models.glue();o.position.set(39,49,-27);o.rotation.set(Math.PI/2,0,-.35,'ZXY');add('glue',o,'grab');
 o=Models.stripper();o.position.set(-32,.6,-5);o.rotation.y=2.6;add('stripper',o,'grab');
 o=Models.iron();o.position.set(43.4,8.6,-11);o.rotation.set(.12,0,-.92);add('iron',o,'pinch');
 o=Models.tester();o.position.set(-26,7.2,-20);o.rotation.set(1.12,.25,0,'YXZ');add('tester',o,'pinch');
 {const g=new T.Group(),b=Models.espBody(),p=MCUP.esp32;b.position.y=.62;g.add(b);Models.box(g,5.7,.62,2.95,Models.M('#e48ab0',.9),0,.12,0);g.position.set(.13,0,-5.6);g.userData={pick:p,label:'ESP32（マイコンボード）',box:g};p.at=V(.13,1.6,-5.2);sc.add(g);pickables.push(g);trayMcus.esp32=g;standG=Models.espStand();standG.visible=false;W.add(standG)}
 {const b=Models.nanoBody(),p=MCUP[0];b.position.set(1.4-7*Models.PITCH,.22,-6.1);b.userData={pick:p,label:nm('mcu',0),box:b};p.at=V(1.4,1.4,-5.4);const f=Models.box(b,4.7,.12,2.2,Models.M('#e48ab0',.9),7*Models.PITCH,-.06,.76);f.receiveShadow=true;sc.add(b);pickables.push(b);trayMcus[0]=b}
 {const b=Models.picoBody(),p=MCUP.pico;b.position.set(1.4-9.5*Models.PITCH,.22,-6.2);b.userData={pick:p,label:'Raspberry Pi Pico（マイコンボード）',box:b};p.at=V(1.4,1.4,-5.4);const f=Models.box(b,5.5,.12,2.5,Models.M('#e48ab0',.9),9.5*Models.PITCH,-.06,.889);f.receiveShadow=true;sc.add(b);pickables.push(b);trayMcus.pico=b}
 {const b=Models.xiaoBody(),p=MCUP.xiao;b.position.set(1.4-3*Models.PITCH,.22,-6.1);b.userData={pick:p,label:'XIAO（小さなマイコンボード）',box:b};p.at=V(1.4,1.4,-5.4);const f=Models.box(b,2.6,.12,2.2,Models.M('#e48ab0',.9),3*Models.PITCH,-.06,.76);f.receiveShadow=true;sc.add(b);pickables.push(b);trayMcus.xiao=b;trayMcu=trayMcus[mcuV()]}
 // 左の机：パソコンと3Dプリンタ
 {lap=Models.laptop();lap.g.userData={app:'pc',label:'パソコン'};sc.add(lap.g);const r=Models.printer();r.P.position.copy(Models.SPOT.printer);r.P.userData={app:'print',label:'3Dプリンタ'};r.gan.position.y=r.BY+4;r.fm.color.copy(C('#f07a1a'));const x=r.lcC.getContext('2d');x.fillStyle='#0d2a3a';x.fillRect(0,0,360,220);x.fillStyle='#e9f6ff';x.font='600 34px "Yu Gothic UI",sans-serif';x.fillText('待機中',24,60);r.lcT.needsUpdate=true;sc.add(r.P);pickables.push(lap.g,r.P);lcut=Models.cutter().P;lcut.position.copy(Models.SPOT.cutter);lcut.userData={app:'laser',label:'レーザー加工機'};sc.add(lcut);pickables.push(lcut);
  // 作業マット：遠くから見ているときに選べる場所
  area=new T.Mesh(new T.BoxGeometry(34.6,1.4,22.4));area.position.set(2.2,.7,4);area.visible=false;area.userData={app:'mat',label:'作業マット'};sc.add(area)}
 // 図面の紙（A5横）
 {const c=document.createElement('canvas');c.width=1480;c.height=1044;paper={x:c.getContext('2d'),t:new T.CanvasTexture(c)};paper.t.encoding=T.sRGBEncoding;paper.t.anisotropy=8;const m=new T.Mesh(new T.BoxGeometry(21,.04,14.8),[0,1,2,3,4,5].map(i=>i===2?new T.MeshStandardMaterial({map:paper.t,roughness:.95}):Models.M('#f4f1e8',.95)));m.position.set(-1,.06,-15.6);m.rotation.y=.05;m.receiveShadow=true;m.userData={sheet:1,label:'図面を大きく見る'};sc.add(m);pickables.push(m)}
 // 穴の目印
 const inst=(g,c,n)=>{const m=new T.InstancedMesh(g.rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:C(c),transparent:true,opacity:.9,toneMapped:false,depthTest:false}),n);m.count=0;m.frustumCulled=false;m.renderOrder=20;W.add(m);return m};
 dots.net=inst(new T.PlaneGeometry(.17,.17),'#ffc400',220);dots.net.material.depthTest=true;dots.hint=inst(new T.RingGeometry(.13,.22,28),'#ff3b1f',4);dots.aim=inst(new T.RingGeometry(.1,.165,28),'#ffffff',40);dots.flash=inst(new T.RingGeometry(.06,.2,24),'#ff2a00',220);
 arrow=new T.Group();const am=new T.MeshBasicMaterial({color:C('#ff3b1f'),depthTest:false,transparent:true,toneMapped:false});for(const[g,y]of[[new T.ConeGeometry(.42,.8,24).rotateX(Math.PI),.4],[new T.CylinderGeometry(.16,.16,.8,16),1.1]]){const m=new T.Mesh(g,am);m.position.y=y;m.renderOrder=30;arrow.add(m)}arrow.visible=false;sc.add(arrow)}
// 今、机に出す部品。チャレンジの間は、足りない部品を、空きか、チャレンジで使わない部品の場所に出す
function trayNow(){const L=[...SET.tray],need=[...new Set(mis().steps.map(s=>idP(keyP(s.k+':'+s.v))).filter(Boolean))];for(const k of need)if(!L.includes(k)){let i=L.indexOf('');if(i<0)for(i=14;i>0&&need.includes(L[i]);)i--;L[i]=k}return L}
let trayK=null;function setTray(){const L=trayNow(),mv=mcuV(),k=L.join()+mv;trayMcu=trayMcus[mv];if(k===trayK)return false;trayK=k;const g=mFix[0];for(const c of[...g.children])if(c.userData.half){g.remove(c);pickables.splice(pickables.indexOf(c),1);c.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.userData.lb){m.material.map.dispose();m.material.dispose()}})}
 hover=null;S.hoverId=null;if(markG)wipe(markG);TRAY.length=0;
 L.forEach((s,i)=>{const p=keyP(s),c=new T.Group(),x=-4.2+(i%3)*4.2,z=-5.95+(i/3|0)*2.975,at=V(12.9+x+TR.t,1.2,1.4+z);c.position.set(x,.3,z);if(p){p.at=at;trayItem(p,c);TRAY.push(p)}
  const l=Models.mesh(new T.PlaneGeometry(3.6,.72),Models.label(p?{res:OHM(p.v),led:nm(p.k,p.v),cap:p.v+'µF',npn:'トランジスタ'+(Circuit.TR[p.v]||Circuit.TR[0]).m}[p.k]||nm(p.k,p.v):'空き',460,92,p?{s:p.k==='npn'?45:60}:{s:52,fg:'#777'}),0,1.28,1.26,c);l.rotation.x=-1.15;l.castShadow=false;l.userData.lb=1;
  const hit=new T.Mesh(new T.BoxGeometry(4,1.6,2.8));hit.visible=false;hit.position.y=.6;c.add(hit);c.userData={...(p?{pick:p,label:nm(p.k,p.v)}:{cell:i+1,label:'空いている場所（クリックで部品を選ぶ）'}),half:[2,.8,1.4],mid:at.clone().setY(1)};g.add(c);pickables.push(c)});
 PARTS.splice(0,PARTS.length,...TRAY,...LEADP,MCUP[mv]);last.steps='';return true}
const place=(m,L,y,s=1)=>{let n=0;for(const h of L){const q=H[h];if(q)m.setMatrixAt(n++,new T.Matrix4().makeScale(s,1,s).setPosition(q.x,q.y+y,q.z))}m.count=n;m.instanceMatrix.needsUpdate=true};

// ---- 視点 ----
const VIEWS={desk:{t:[0,25,-14],w:118,h:96,p:1.32,y:0},hand:{t:[3.6,1.2,1.6],w:39,h:24,p:.8,y:-.06},board:{t:[.3,.9,-.1],w:11,h:8.6,p:.72,y:-.12},pc:{t:[-106,18,-4],w:106,h:94,p:1.24,y:.1},lap:{t:[-81.7,10.3,-10.3],w:30,h:19,p:1.25,y:-.1},solder:{t:[0,3,.2],w:9.6,h:7.4,p:.62,y:0},face:{t:[3.25,3.2,9.4],w:15,h:12.5,p:1.36,y:-.3}};
const cur={t:V(0,24,-14),d:210,p:1.3,y:0},goal={t:V(0,24,-14),d:210,p:1.3,y:0};
// 右側に出ている物（プログラム欄・図面）の幅。その分、基板を左へ寄せる
const atPc=()=>S.view==='pc'||S.view==='lap',far=()=>atPc()||goal.d>85;// far＝机を遠くから見ている
const sideW=w=>w<561?0:!$('#code').hidden?$('#code').offsetWidth:!$('#pin').hidden?$('#pin').offsetWidth:0;
const free=()=>S.mid==='free',memoOn=()=>!!SET.memo&&!free(),memoSide=w=>w>760&&!stage.classList.contains('blk-on')&&memoOn()&&!atPc()&&!(!$('#pin').hidden&&$('#memo').offsetHeight<220);
const fit=v=>{const w=stage.clientWidth,side=memoSide(w),p=sideW(w),a=cam.aspect*(p?(w-p-(side?290:0))/w:side?.8:1),k=2*Math.tan(cam.fov*Math.PI/360);return Math.max(v.h/k,v.w/k/a)};
const shade=now=>{const wide=goal.d>165,s=wide?115:goal.d>90||goal.t.x<-55?70:26,ox=wide?-52:goal.t.x<-55?-107:0;if(!now&&sun.shadow.camera.right===s&&sun.target.position.x===ox)return;isReal()?sun.position.set(ox-40,62,-14):sun.position.set(ox-26,70,22);sun.target.position.x=ox;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:10,far:180});sun.shadow.camera.updateProjectionMatrix()};
let fit0=0;// 画面の大きさが変わっても、自分で変えた拡大率は保つ
const svs=()=>S.comps.filter(c=>c.k==='servo');
// サーボがあるときは、手前に置いたサーボも画面に入るように、少し引いて見る
const hdz=()=>Models.SVO.dz+(headOn()?3:0),wideB=()=>(VIEWS.face.t[2]=9.4+Models.SVO.dz,Object.assign(VIEWS.board,espC()||holdE()?{t:[.4,.9,-1.7+(svs().length?1.9+hdz()*.5:0)],w:svs().length?14:11.5,h:svs().length?16+hdz():12.2}:svs().length?{t:[.6,.9,1.5+hdz()*.5],w:14,h:12.4+hdz()}:{t:[.3,.9,-.1],w:11,h:8.6}),jHigh());
// 背の高いかさをかぶせたときは、上まで画面に入れる
const jHigh=()=>{const c=JN.find(j=>j.k==='led'),B=VIEWS.board;if(!c)return;const h=c.o.userData.half[1]*2;B.t=[B.t[0],B.t[1]+h*.32,B.t[2]-h*.15];B.h+=h*.85};
function view(n,snap){if(n==='face'&&!capOk())n='board';wideB();const pc=n==='pc'||n==='lap';S.view=n;capOn(n==='face');if(stage.classList.contains('atpc')!==pc){stage.classList.toggle('atpc',pc);if(pc){tipOff();openSet(false)}size();pcUi()}deskV();const v=VIEWS[n];goal.t.set(...v.t);goal.d=fit0=fit(v);goal.p=v.p;goal.y=v.y;if(snap||calm){cur.t.copy(goal.t);cur.d=goal.d;cur.p=goal.p;cur.y=goal.y}shade();
 document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===(n==='lap'?'pc':n)))}
// 頭のから：中を組む間は外しておき、正面から見るときにかぶせる
const capOk=()=>headOn()&&!!svs()[0]&&!!svs()[0].a;let capT=0;
function capOn(v){if(Models.HEAD.shell===v)return;Models.HEAD.shell=v;capT=v&&!calm?performance.now():0;for(const g of partsG.children){const c=g.userData.cap;if(c){c.visible=v;c.position.y=capT?12:0}}}
function capGo(now){if(!capT)return;const k=Math.max(0,Math.min(1,(now-capT-450)/900)),y=12*(1-k)*(1-k);for(const g of partsG.children)if(g.userData.cap)g.userData.cap.position.y=y;if(k>=1)capT=0}
const near=()=>{if(SET.auto&&goal.d>fit(VIEWS.board)*1.3)view('board')};
// 「部屋」の構図は、横長の画面用と、せまい画面用の2つ。画面の形が変わったら選び直す（横長用のまませまくすると、カメラが遠すぎて何も映らない）
const deskV=()=>{const o=VIEWS.desk.w;Object.assign(VIEWS.desk,cam.aspect>1.15?isReal()?{t:[-86,33,-12],w:356}:{t:[-103,16,-12],w:338}:{t:[0,25,-14],w:118});return o!==VIEWS.desk.w};
function size(){const w=stage.clientWidth,h=stage.clientHeight,c=!$('#code').hidden,pn=$('#pin');if(!w||!h)return;/* 隠れていて大きさが0のときは、計算がこわれるので待つ */pn.hidden=!SET.pin||c||atPc();stage.classList.toggle('pinned',!pn.hidden&&w>560);pn.style.width=Math.max(260,Math.min(SET.pinW,w*(w>760?.62:.56)))+'px';const p=sideW(w)/2;R.setPixelRatio(DR.sharp());R.setSize(w,h,false);DR.k=null;cam.aspect=w/h;w>760?cam.setViewOffset(w,h,(memoSide(w)?-125:0)+p,18,w,h):cam.setViewOffset(w,h,w>560?p:0,0,w,h);if(deskV()&&S.view==='desk'){goal.t.set(...VIEWS.desk.t);fit0=0}const f=fit(VIEWS[S.view]);goal.d=fit0?goal.d*f/fit0:f;fit0=f;
 const y=w>760?'':$('#memo').offsetTop+$('#memo').offsetHeight+8+'px';$('#code').style.top=memoOn()?y:w>760?'':'0px';$('#sheetB').setAttribute('aria-pressed',!pn.hidden);const low=w<561&&!pn.hidden;if(low)cam.setViewOffset(w,h,0,-pn.offsetHeight/2,w,h)}
// お題と部品バーを隠す・出す
function panels(o){Object.assign(SET,o);applySet();size()}
$('#memoX').onclick=()=>{panels({memo:0});$('#memoO').focus({preventScroll:true})};$('#memoO').onclick=()=>{panels({memo:1});$('#memoX').focus({preventScroll:true})};$('#dockT').onclick=()=>panels({dock:SET.dock?0:1});// 右上のメニュー
function openMenu(o){$('#menu').classList.toggle('open',!!o);$('#menuB').setAttribute('aria-expanded',!!o);openPop(null);if(o){openSet(false);tipOff();menuUi()}}
function openPop(d){document.querySelectorAll('#bar .dd').forEach(x=>{const o=x===d;x.lastElementChild.hidden=!o;x.firstElementChild.setAttribute('aria-expanded',o)});if(d){openSet(false);tipOff()}}
const menuOn=()=>$('#menu').classList.contains('open')||!!$('#bar .dd>[aria-expanded=true]');
function menuUi(){$('#modeF').setAttribute('aria-pressed',free());$('#modeC').setAttribute('aria-pressed',!free())}
$('#menuB').onclick=()=>openMenu(!$('#menu').classList.contains('open'));document.querySelectorAll('#bar .dd').forEach(d=>d.firstElementChild.onclick=()=>openPop(d.lastElementChild.hidden?d:null));$('#barO').onclick=()=>panels({views:1});$('#trayO').onclick=()=>{openMenu(false);openTray(-1)};$('#caseB').onclick=()=>{openMenu(false);stopDemo();drop();autoCase()};
$('#modeF').onclick=()=>{openMenu(false);go('free')};$('#modeC').onclick=()=>{openMenu(false);openChal(true)};
// チャレンジ工作：ステージを選ぶ
let chT=0;// 一覧の切りかえ：0＝電子工作、1＝3D設計、2＝回路と3D設計、3＝レーザー加工
const chQ=()=>chT===1?[Missions.CADQ,cadQ]:chT===3?[Missions.LASQ,lasQ]:null;// ほかのアプリで開く課題
function openChal(o){if(o){stopDemo();drop();if(!free())chT=mis().job?2:0;drawChal()}$('#chal').hidden=!o;tipOff();if(o)($('#chalD [aria-current=true]')||$('#chalD button')).focus({preventScroll:true})}
function drawChal(){let n=0;const mj=id=>!!Missions.L.find(m=>m.id===id).job,Q=chQ(),O=Q?Q[0].flatMap(c=>c[1].map(q=>q[0])):Missions.ORDER.filter(id=>mj(id)===(chT===2)),card=(i,t,st,c,a)=>`<button class="${c}" ${a}><i>${i}</i><span class="st">${st}</span><b>${t}</b></button>`,sec=(h,s)=>`<section><h3>${h}</h3><div class="cg">${s}</div></section>`;$('#chalN').textContent=`${O.filter(x=>Q?Q[1].done[x]:S.done.includes(x)).length} / ${O.length} できた`;
 document.querySelectorAll('#chalT button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.t===chT));$('#chalP').textContent=['','パソコンの3D設計で、図面を見ながら形を作ります。回路は使いません。','回路を組み、それに合う部品を設計して、3Dプリンタで印刷します。最後に、回路へ取り付けます。','パソコンのレーザー加工で、板に形を並べます。できた形は、加工機で切り出します。'][chT];
 if(Q){const c=Q[1];$('#chalD').innerHTML=Q[0].map(([h,L])=>sec(h,L.map(([id,t])=>card(++n,t,c.done[id]?'できた':c.work&&c.work[id]?'作りかけ':'',c.done[id]?'done':'',`data-q="${id}"`)).join(''))).join('');return}
 $('#chalD').innerHTML=Missions.CH.filter(c=>mj(c[1][0])===(chT===2)).map(([h,L])=>`<section><h3>${h}</h3><div class="cg">${L.map(id=>{const m=Missions.L.find(m=>m.id===id),d=S.done.includes(id),w=id===S.mid?S.comps.length:(S.boards[id]||[]).length;return card(++n,m.t,d?'できた':w?'組みかけ':['','やさしい','やさしい','ふつう','むずかしい','むずかしい'][m.lv],d?'done':'',`data-id="${id}" aria-current="${id===S.mid}"`)}).join('')}</div></section>`).join('')+(chT?'':`<section><h3>大きな工作</h3><div class="cg">${Missions.BIG.map(([id,t])=>card(++n,t,carN()?carN()+' / 4 できた':'土台・車輪・回路',carN()>3?'done':'',`data-g="${id}"`)).join('')}</div></section>`)}
// ラジコンの、できたコースの数（ラジコンの画面が書いておく）
const carN=()=>{try{return Object.keys(JSON.parse(localStorage.car1||'{}').done||{}).length}catch(e){return 0}},toCar=()=>{stopDemo();drop();save();location.href='car.html'};
$('#misB').onclick=()=>openChal(true);$('#chalX').onclick=()=>openChal(false);$('#chal').onclick=e=>{if(e.target===e.currentTarget)return openChal(false);const t=e.target.closest('[data-t]'),q=e.target.closest('[data-q]'),b=e.target.closest('[data-id]');if(e.target.closest('[data-g]'))return toCar();if(t){chT=+t.dataset.t;drawChal()}else if(q)(chT===3?toLas:toCad)(q.dataset.q);else if(b)toChal(b.dataset.id)};
function toChal(id){openChal(false);SET.memo=1;applySet();go(id);if(far())view('hand')}
function zoom(f,at){const d=goal.d;goal.d=Math.max(8,Math.min(260,d*f));if(at&&f<1&&d>8.5){at.x=Math.max(-150,Math.min(50,at.x));at.z=Math.max(-28,Math.min(20,at.z));goal.t.lerp(at,1-goal.d/d)}shade()}

// ---- 回路と部品の表示 ----
const onE=c=>c.k==='wire'&&(String(c.a)[0]==='E'||String(c.b)[0]==='E');// ESP32につながっている線
const wipe=g=>{for(const o of[...g.children]){g.remove(o);o.traverse(m=>m.geometry&&m.geometry.dispose())}};
const plain=()=>S.comps.map(c=>({...c}));
function store(){S.boards[S.mid]=plain();return{v:3,brd:S.brd,pcb:S.pcb,m:S.mid,boards:S.boards,done:S.done,code:S.code,blk:S.blk,txt:S.txt}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(store()))}catch(e){}}
function mark(){S.hist.push(JSON.stringify(plain()));if(S.hist.length>80)S.hist.shift()}
// サーボ2個の線が交差しないように、左に挿したほうを左に置く
const svI=c=>{const L=svs(),n=L.findIndex(q=>q.id===c.id);return L.length===2&&n>=0&&!headOn()&&L.every(q=>H[q.b])&&H[L[0].b].x<H[L[1].b].x?1-n:n};
const model=(c,lift=0)=>Models.part(c.k==='servo'?{...c,i:svI(c)}:c,...pins(c).map(h=>lift?H[h].clone().setY(H[h].y+lift):H[h]));
function sync(){
 if(!espC())S.comps=S.comps.filter(c=>!onE(c));
 {/* 部品を持って戻しただけなら、確かめた結果を残す */const k=JSON.stringify(S.comps.map(({ang,p,...c})=>c)),o=S.x,s=k===S.ck&&S.mid===S.cm;S.ck=k;S.cm=S.mid;S.x={turned:o.turned,...(s?{darkOn:o.darkOn,offL:o.offL}:{})}}JN=[];prune();wipe(partsG);wipe(markG);S.hoverId=null;headSet();for(const c of S.comps)if(c.k!=='bat'){const g=model(isP()&&CUT.includes(c.k)?{...c,cut:true}:c);Object.assign(g.userData,{comp:c.id,c});partsG.add(g);
  if(c.k==='led'&&!c.burnt){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:C(Circuit.LEDS[c.v].hex),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,toneMapped:false}));s.position.copy(g.userData.tip);s.raycast=()=>{};g.add(s);g.userData.glow=s;g.userData.q=0}
  // ボードの上の小さなLED：光っているときの、光のにじみ
  const u=g.userData.mcu;if(u&&u.at){const s=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowTex,color:u.l.emissive,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,toneMapped:false}));s.rotation.x=-Math.PI/2;s.position.set(...u.at);s.raycast=()=>{};s.userData.off=1;g.userData.box.add(s);u.gl=s.material}}
 wires();joinUp();
 for(const id in S.sim.q)if(!comp(+id))delete S.sim.q[id];
 S.blinkLog=[];S.prevOn=S.prevB=undefined;S.lev=new Set();for(const v in trayMcus){const t=trayMcus[v];t.visible=t===trayMcu&&!mcuC()&&!(S.held&&S.held.k==='mcu');t.userData.held=!t.visible}standG.visible=holdE();standG.position.copy(Models.ESPC);runCode();pcUi();if(S.mid==='free')drawPaper();drawPin();simulate(0);save();ui(true)}
function puff(c){const p=H[c.a];for(let i=0;i<7;i++){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0x555555,transparent:true,opacity:.5,depthWrite:false}));s.position.set(p.x,p.y+1.2,p.z);s.userData={t:-i*.12,x:(i%3-1)*.4};s.scale.setScalar(.1);W.add(s);smokes.push(s)}}
let lamp=1,hot={},shortT=0;
// ---- マイコン：書き込まれたプログラムを動かす ----
let prog=null;const pn=n=>Sketch.pinName(+n,prog&&prog.kind);
const ioOf=p=>{const io={};if(p)for(const n in p.pin){const q=p.pin[n],nm=pn(n);io[nm]=q.sv?{m:'out',v:255*q.sv/20000}:q.m===1?{m:'out',v:q.v}:{m:q.m===3?'pd':q.m===2||q.v&&!p.esp&&p.kind!=='pico'?'pull':'in',v:0}}return io};
function runCode(){const m=mcuC();if(!m||!m.usb||!m.code){prog=null;return}if(prog&&prog.id===m.id&&prog.src===m.code)return;const r=Sketch.compile(m.code,m.v),esp=isE(m),xi=isX(m),ra=isR(m),V3=v3(m),TH=esp?[2.47,.83]:xi?[1.82,.98]:[2,.8];prog={id:m.id,src:m.code,esp,kind:m.v,v3:V3,fl:{},pin:{},err:r.ok?null:r};$('#ser').textContent='';if(!r.ok)return;
 const P=n=>prog.pin[n]||(prog.pin[n]={m:0,v:0}),volt=n=>(S.r.io||{})[pn(n)];
 // どこにもつながっていない入力は、本物と同じで、値がふらつく
 const flo=n=>{const k=pn(n);if(prog.fl[k]===undefined)prog.fl[k]=Circuit.floating(simC(),m,k,{press:S.press,io:ioOf(prog)});if(prog.fl[k])S.flo={n:k,t:performance.now()};return prog.fl[k]};
 prog.rt=Sketch.start(r.ast,{mode:(n,m)=>P(n).m=m,dw:(n,v)=>P(n).v=v?255:0,aw:(n,v)=>{const p=P(n);p.m=1;p.v=esp||ra||(xi?!(prog.sv&&(n===6||n===7)):[3,5,6,9,10,11].includes(n)&&!(prog.sv&&(n===9||n===10)))?v:v>127?255:0},servo:(n,us)=>{P(n).sv=us;prog.sv=true},
  oled:o=>{prog.oled=o;prog.oledT=performance.now()},dht:(pin,kind)=>{const cs=simC(),c=cs.find(c=>{if(c.k!=='dht'||!Circuit.full(c))return false;const d=Circuit.dev(cs,S.r,c);return d.pw>2.9&&d.gnd<.5&&d.pin===pn(pin)});prog.dhtN={pin:pn(pin),kind,ok:!!c&&kind===11};if(!prog.dhtN.ok)return null;S.x.dht=(S.x.dht||0)+1;return{t:Math.round(ENV.t),h:Math.round(ENV.h)}},
  dr:n=>{const p=P(n),v=volt(n);if(p.m===1)return+!!p.v;if(p.m===0&&!p.v&&flo(n))return+(Math.random()<.5);if(v===undefined)return p.m===2?1:0;return p.l=V3?v>TH[0]?1:v<TH[1]?0:p.l||0:+(v>2.5)},ar:n=>{S.x.ar=true;const v=volt(n);if(esp)return v===undefined||flo(n)?Math.floor(Math.random()*900):Math.max(0,Math.min(4095,Math.round(v/3.3*4095)));if(V3)return v===undefined||ra&&flo(n)?1000+Math.floor(Math.random()*480):Math.max(0,Math.min(4095,Math.round(v/3.3*4095)));return v===undefined?250+Math.floor(Math.random()*120):Math.max(0,Math.min(1023,Math.round(v/5*1023)))},tc:()=>{S.x.tc=true;return ENV.t+3.2},
  print:s=>{S.x.ser=(S.x.ser||0)+1;const e=$('#ser'),end=e.scrollTop+e.clientHeight>e.scrollHeight-30;e.textContent=(e.textContent+s).slice(-3000);if(end)e.scrollTop=e.scrollHeight}})}
function stepCode(dt){if(!prog||prog.err||S.writing||S.halt)return;prog.fl={};try{prog.rt.advance(dt)}catch(e){if(!(e instanceof Sketch.Err))throw e;prog.err={msg:e.message,line:e.line};codeMsg()}}
// ---- 部屋の温度と湿度。センサーの上で押したままにすると、指で温まる・息がかかる ----
const ENV={t:24,h:45,until:0,k:''},WARM=()=>{const n=performance.now(),d=down&&down.warm&&down.m==='click'&&n-down.t>350;return d?down.warm:n<ENV.until?ENV.k:''};
function envStep(dt){const w=WARM(),n=performance.now()/1000,T=w==='tmp'?33:w?28:24+Math.sin(n/7)*.15,Q=w==='dht'?88:45+Math.sin(n/11)*.4,a=(x,g,t)=>x+(g-x)*(1-Math.exp(-dt/t));ENV.t=a(ENV.t,T,w?2.6:9);ENV.h=a(ENV.h,Q,w?1.6:7);if(S.x.run&&ENV.t>26.5)S.x.warm=true}
const heat=k=>{ENV.k=k;ENV.until=performance.now()+5000;S.note=null;ui()};
// 画面・センサーが、正しくつながっているか。だめなら理由
function devMsg(){if(!prog||prog.err||S.writing||!prog.rt)return null;const cs=simC(),o=prog.oled,W=prog.rt.wifi,esp=prog.esp,P3=prog.v3?'3V3':'5V';
 for(const c of S.comps){if(!/^(oled|tmp|dht)$/.test(c.k))continue;const q=cs.find(x=>x.id===c.id);if(!q||!Circuit.full(q))continue;const d=Circuit.dev(cs,S.r,q),n=tok('c:'+c.id,nm(c.k));if(c.k==='oled'&&!o||c.k==='dht'&&!prog.dhtN)continue;
  if(d.pw<(c.k==='tmp'?2.3:2.7))return{t:n+'に、電気が届いていません',s:c.k==='oled'?`VCCを${P3}へ、GNDをGNDへつなぎます。`:`＋を${P3}へ、GNDをGNDへつなぎます。`,c:'bad'};
  if(d.gnd>.5)return{t:n+'のGNDと、マイコンのGNDが、つながっていません',s:'2つのGNDを、線でつなぎます。',c:'bad'};
  if(c.k==='oled'){const a=pn(o.sda),b=pn(o.scl);if(!d.sda||!d.scl)return{t:`${n}の${!d.sda?'SDA':'SCL'}の線が、つながっていません`,s:`SDAは${a}へ、SCLは${b}へつなぎます。`,c:'bad'};
   if(d.sda===b&&d.scl===a)return{t:n+'のSDAとSCLが、入れかわっています',s:`SDAは${a}へ、SCLは${b}へつなぎます。`,c:'bad'};
   if(d.sda!==a||d.scl!==b){const x=d.sda!==a;return{t:`${n}の${x?'SDA':'SCL'}は、${x?d.sda:d.scl}につながっています`,s:`プログラムでは、SDAが${a}、SCLが${b}です。線かプログラムの、どちらかを直します。`,c:'bad'}}
   if(o.addr!==0x3C)return{t:'画面の住所（アドレス）が、ちがっています',s:'この画面の住所は 0x3C です。begin(SSD1306_SWITCHCAPVCC, 0x3C) と書きます。',c:'bad'};
   if(performance.now()-prog.oledT>3500&&W!==6){if(!o.n)return{t:'画面に出す命令が、まだ動いていません',s:'print( ) は、見えない下書きに書くだけです。最後に oled.display(); と書くと、画面に出ます。',c:'bad'};if(o.n&&o.tc<0&&!o.shown.includes(1)&&o.x+o.y>0)return{t:'文字の色が、決まっていません',s:'print( ) の前に oled.setTextColor(SSD1306_WHITE); と書きます。',c:'bad'}}
   if(o.jp)return{t:'日本語は、この画面に出せません',s:'本物でも、そのままでは英語・数字・記号だけです。',c:'bad'}}
  if(c.k==='dht'&&!prog.dhtN.ok){const e=prog.dhtN;return d.pin!==e.pin?{t:d.pin?`${n}の信号の線は、${d.pin}につながっています`:n+'の信号の線が、つながっていません',s:`プログラムでは、${e.pin}を読んでいます。番号を合わせます。`,c:'bad'}:{t:'センサーの種類が、ちがっています',s:'このセンサーは DHT11 です。DHT dht(ピン, DHT11); と書きます。',c:'bad'}}}
 if(o&&!S.comps.some(c=>c.k==='oled'))return{t:'画面（OLED）が、まだつながっていません',s:'部品トレイの「画面（OLED）」を、ブレッドボードに挿します。',c:'bad'};
 if(prog.dhtN&&!S.comps.some(c=>c.k==='dht'))return{t:'温湿度センサーが、まだつながっていません',s:'部品トレイの「温湿度センサー」を、ブレッドボードに挿します。',c:'bad'};
 if(W===1||W===4)return{t:W===1?'Wi-Fiの名前が、ちがっています':'Wi-Fiのパスワードが、ちがっています',s:`アプリの中のWi-Fiは、名前が ${Dev.NET.ssid}、パスワードが ${Dev.NET.pass} です。自分の家のパスワードを、ここに書く必要はありません。`,c:'bad'};
 if(W===6)return{t:'Wi-Fiにつないでいます…',s:'本物でも、数秒かかります。'};return null}
// 画面の絵を、つながっているときだけ映す
let olK='';function olDraw(){const o=prog&&!S.writing&&prog.oled,cs=o&&simC(),c=o&&cs.find(c=>c.k==='oled'&&Circuit.full(c)),d=c&&Circuit.dev(cs,S.r,c),ok=!!d&&d.pw>2.7&&d.gnd<.5&&d.sda===pn(o.sda)&&d.scl===pn(o.scl)&&o.addr===0x3C&&o.n>0;
 if(ok&&o.shown.includes(1)){S.x.scr=true;if(o.n!==prog.olN){prog.olN=o.n;const h=o.shown.reduce((h,v,i)=>v?(h*31+i)|0:h,7);if(h!==S.x.frH){S.x.frH=h;S.x.frm=(S.x.frm||0)+1}}}
 const k=ok?prog.src.length+'/'+o.ver+'/'+o.inv:'';if(k===olK)return;olK=k;Models.setOled(ok?o:null);const x=$('#olc').getContext('2d'),I=x.createImageData(128,64);for(let i=0;i<8192;i++){const v=ok&&i<o.shown.length&&!!o.shown[i]!==!!o.inv;I.data.set(v?[191,234,255,255]:[5,7,10,255],i*4)}x.putImageData(I,0,0)}
// ---- ESP32のWebページを、スマホの形の画面で見る ----
let webN=0,webU='/',webT=0;const webOn=()=>!!(prog&&!prog.err&&prog.rt&&prog.rt.srv.on&&prog.rt.wifi===3),webUi=()=>{$('#webB').hidden=!webOn();$('#olc').hidden=!(prog&&prog.oled&&!S.writing)};
const WJS='<script>'+Dev.TMR+'(()=>{const P=m=>parent.postMessage(m,"*"),L=[];addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(a){e.preventDefault();P({bw:a.getAttribute("href")})}});addEventListener("submit",e=>{e.preventDefault();const f=e.target,q=new URLSearchParams(new FormData(f));if(e.submitter&&e.submitter.name)q.append(e.submitter.name,e.submitter.value);P({bw:(f.getAttribute("action")||"/")+"?"+q})});window.fetch=u=>new Promise(r=>{L.push(r);P({bf:String(u),n:L.length-1})});addEventListener("message",e=>{const d=e.data||{};if(d.bn!==undefined&&L[d.bn])L[d.bn](new Response(d.body||"",{status:d.code||200}))})})()</'+'script>';
const webPath=u=>{u=String(u);try{const x=new URL(u,'http://'+Dev.NET.ip+webU.split('?')[0]);return x.host===Dev.NET.ip?x.pathname+x.search:null}catch(e){return null}};
function webGet(u,cb,hop=0){let done=false;const end=r=>{if(done)return;done=true;clearTimeout(t);if(r.code>=300&&r.code<400&&r.loc&&hop<5&&webPath(r.loc)){S.x.web=(S.x.web||0)+1;return webGet(webPath(r.loc),cb,hop+1)}if(r.code===200){S.x.web=(S.x.web||0)+1}cb(r)},t=setTimeout(()=>end({err:'time'}),6000);if(!prog||prog.err||!prog.rt||S.writing)return end({err:'off'});prog.rt.request(u,end)}
function webOpen(u='/'){clearTimeout(webT);$('#web').hidden=false;webU=u;const n=++webN;$('#webU').textContent='http://'+Dev.NET.ip+u;$('#webM').textContent='読み込み中…';$('#webM').hidden=false;
 webGet(u,r=>{if(n!==webN||$('#web').hidden)return;const M=$('#webM');if(r.err){$('#webF').hidden=true;M.hidden=false;M.textContent={off:'ESP32が動いていません。USBケーブルとプログラムを確かめます。',wifi:'ページが見つかりません。ESP32が、まだWi-Fiにつながっていません。',server:'ページが見つかりません。プログラムに server.begin(); はありますか？',time:'答えが返ってきません。loop( ) の中に server.handleClient(); はありますか？',nosend:'答えが返ってきません。ページを作る関数の最後に server.send( ) はありますか？'}[r.err];return}
  M.hidden=true;const f=$('#webF');f.hidden=false;let b=r.body,m;if(!/html/i.test(r.type))b='<pre style="white-space:pre-wrap">'+b.replace(/[&<]/g,c=>c==='&'?'&amp;':'&lt;')+'</pre>';m=/<meta[^>]*http-equiv=['"]?refresh['"]?[^>]*content=['"]?(\d+)[^>]*>/i.exec(b);if(m){b=b.replace(m[0],'');webT=setTimeout(()=>{if(!$('#web').hidden)webOpen(webU)},Math.max(1,+m[1])*1000)}f.srcdoc=WJS+b})}
const webClose=()=>{$('#web').hidden=true;webN++;clearTimeout(webT);$('#webF').srcdoc=''};
addEventListener('message',e=>{const f=$('#webF');if(!f||e.source!==f.contentWindow||!e.data)return;const d=e.data;if(typeof d.bw==='string'){const p=webPath(d.bw);if(p)webOpen(p);else{$('#webM').hidden=false;$('#webM').textContent='ほかのサイトは、ここでは開けません。'}}else if(typeof d.bf==='string'){const p=webPath(d.bf);if(p)webGet(p,r=>f.contentWindow&&f.contentWindow.postMessage({bn:d.n,body:r.body||'',code:r.code||504},'*'))}});
$('#webX').onclick=webClose;$('#webR').onclick=()=>webOpen(webU);$('#webB').onclick=()=>webOpen('/');
function simulate(dt){if(dt){envStep(dt);stepCode(dt)}const M=mcuC(),env={press:S.press,lux:lamp,lx:S.lx,tc:ENV.t,io:S.writing||S.halt?{}:ioOf(prog),mv:S.mv,off:S.off},caps=S.comps.some(c=>c.k==='cap'),cs=simC();
 if((!batC()||!batC().a||!batC().b)&&!(M&&M.usb)){S.sim={q:{},j:{}};S.r=Circuit.solve(cs,env);shortT=0;S.short=false}
 else if(caps&&dt){const n=Math.ceil(dt/.004);for(let i=0;i<n;i++)S.r=Circuit.solve(cs,{...env,dt:dt/n,st:S.sim})}
 else S.r=Circuit.solve(cs,caps?{...env,dt:1e-6,st:S.sim}:{...env,st:S.sim});
 // Pico：3V3_ENやRUNをGNDにつなぐと止まる。はなすと、プログラムが最初から動く
 {const h=isR(M)&&!!S.r.rst;S.off=h&&!!S.r.off;if(h!==!!S.halt){S.halt=h;if(!h){prog=null;runCode()}}}
 olDraw();webUi();if(prog&&prog.rt&&prog.rt.clock&&prog.rt.wifi===3)S.x.clk=true;if(!dt)return;moveSv(cs,dt);jTick();
 shortT=S.r.ib>1?shortT+dt:0;S.short=shortT>.25;let li=0,sig='',lit=0,onN=0;
 for(const g of partsG.children){const u=g.userData,c=u.c;if(!c||!u.glow||c.burnt)continue;const i=S.r.i[c.id]||0,t=i>3e-5?Math.min(Math.sqrt(i/.02),1.6):0;u.q+=(t-u.q)*Math.min(1,dt*40);const q=u.q<.01?0:u.q;
  u.lens.emissiveIntensity=.12+q*1.05;u.lens.toneMapped=q<.02;u.lens.opacity=.82+Math.min(q,1)*.14;u.glow.material.opacity=q?Math.min(.12+q*.85,1):0;u.glow.scale.setScalar(1.2+q*3.8);
  if(q&&li<3){const p=glows[li++];p.color.copy(u.glow.material.color);p.position.copy(u.tip).add(W.position);p.position.y+=.7;p.intensity=q*1.5*(1+.6*(1-lamp)+3*(S.gl||0))}
  if(i>Circuit.SEE)lit++;if(i>Circuit.LIT)onN++;sig+=i>.002?1:0;
  hot[c.id]=i>Circuit.BURN?(hot[c.id]||0)+dt:0;if(hot[c.id]>.45){c.burnt=true;puff(c);setTimeout(sync)}}
 jGlow(dt);{const n=li,D=JN.filter(j=>j.k==='led'&&j.T<.5);for(let i=0;i<n&&D.length;i++)for(const j of D)if(j.L.some(t=>Math.hypot(t.x-glows[i].position.x,t.z-glows[i].position.z)<.5)){glows[i].intensity*=Math.min(1,j.T*2);break}}
 for(;li<3;li++)glows[li].intensity=0;
 S.x.run=!!(prog&&!prog.err&&!S.writing&&!S.halt);S.over=(S.r.peak||0)>(isX(M)?.005:isE(M)?.025:isR(M)?.012:.04)||isR(M)&&(S.r.tot||0)>.05?(S.over||0)+dt:0;
 {const i=Math.max(0,...S.comps.filter(c=>c.k==='led').map(c=>S.r.i[c.id]||0)),o=i>Circuit.LIT;if(S.prevOn!==undefined&&o!==S.prevOn)S.x.tog=(S.x.tog||0)+1;S.prevOn=o;S.lev.add(Math.round(i*2000));S.x.lev=S.lev.size;if(o&&lamp<.3)S.x.darkOn=true;if(!o&&lamp>.8&&S.r.on)S.x.offL=true;if(!o&&lamp>.8&&S.x.ar)S.x.lightOff=true}
 if(M){const g=partsG.children.find(g=>g.userData.comp===M.id),u=g&&g.userData.mcu,d=prog&&!S.halt&&prog.pin[isR(M)?25:13],o=!!(d&&d.m===1&&d.v);if(S.prevB!==undefined&&o!==S.prevB)S.x.bl=(S.x.bl||0)+1;S.prevB=o;if(u){u.on.emissiveIntensity=M.usb?1:0;u.l.emissiveIntensity=S.writing?+(performance.now()%160<80):d&&d.m===1?isX(M)?1-d.v/255:d.v/255:0;if(u.gl)u.gl.opacity=u.l.emissiveIntensity*.9}}
 S.x.lit=lit;S.x.on=onN;if(S.x.web>1&&onN)S.x.webL=true;if(lit)S.x.seen=true;if(lit&&!S.press)S.x.glow=(S.x.glow||0)+dt>0?true:false;if(S.press)S.x.pressed=true;S.x.glow=S.x.glow&&S.x.pressed&&!S.press&&lit>0;
 const L=S.blinkLog||(S.blinkLog=[]),now=performance.now();if((sig==='10'||sig==='01')&&sig!==S.sig){S.sig=sig;L.push(now)}while(L.length&&now-L[0]>12000)L.shift();S.x.blink=L.length}

// 目のLEDを、サーボの羽根といっしょに回す
function eyeTo(a){Models.HEAD.ang=a;for(const g of partsG.children){const u=g.userData;if(!u.eye)continue;u.eye.rotation.y=(a-90)*Math.PI/180;u.tipAt();if(u.glow)u.glow.position.copy(u.tip)}}
// サーボ：信号の幅で決まる角度へ、本物と同じくらいの速さ（60度を約0.1秒）で動く
function moveSv(cs,dt){for(const g of partsG.children){const c=g.userData.c;if(!c||c.k!=='servo'||!g.userData.horn)continue;const q=cs.find(x=>x.id===c.id),s=q?Circuit.servo(cs,S.r,q):{pw:0,pin:'',sig:0},n=s.pin&&prog&&!S.writing&&!S.halt?Object.keys(prog.pin).find(n=>pn(n)===s.pin):null,us=n!=null&&prog.pin[n].sv;
  s.us=us;s.ok=!!us&&s.pw>3.3&&s.sig>us/20000*(prog.v3?3.3:5)*.5;S.sv[c.id]=s;
  // 回り続けるサーボ：信号の幅で、速さが決まる。sp＝1分間の回転数（上から見て左回りが＋）
  if(c.v===1){const w=s.ok?Circuit.SV.spin(us,s.pw):0;s.sp=(c.sp??0)+(w-(c.sp??0))*Math.min(1,dt*14);if(Math.abs(s.sp)<.2&&!w)s.sp=0;c.sp=s.sp;S.mv[c.id]=Math.abs(w)>1;if(s.sp>5)S.x.spA=true;if(s.sp<-5)S.x.spB=true;if(s.sp){c.ang=((c.ang??90)+s.sp*6*dt)%360;g.userData.horn.rotation.y=(c.ang-90)*Math.PI/180}if(svs().filter(q=>q.v===1&&Math.abs(q.sp||0)>5).length>1&&S.x.web>1)S.x.sp2=true;continue}
  const a=c.ang??90,t=s.ok?Circuit.SV.deg(us):a,d=t-a;S.mv[c.id]=Math.abs(d)>.6;if(!d)continue;c.ang=a+Math.sign(d)*Math.min(Math.abs(d),600*s.pw/4.8*dt);g.userData.horn.rotation.y=(c.ang-90)*Math.PI/180;if(c===svs()[0])eyeTo(c.ang);
  const k=S.x.svR||(S.x.svR=[c.ang,c.ang]);k[0]=Math.min(k[0],c.ang);k[1]=Math.max(k[1],c.ang);S.x.sv=k[1]-k[0];if(S.x.arm){const k=S.x.svA||(S.x.svA=[c.ang,c.ang]);k[0]=Math.min(k[0],c.ang);k[1]=Math.max(k[1],c.ang);S.x.armV=k[1]-k[0]}if(S.x.turned){const k=S.x.svT||(S.x.svT=[c.ang,c.ang]);k[0]=Math.min(k[0],c.ang);k[1]=Math.max(k[1],c.ang);S.x.svt=k[1]-k[0]}}}
// サーボが動かない理由
function svMsg(){for(const c of svs()){const s=S.sv[c.id],n=tok('c:'+c.id,'サーボ');if(!s||!prog||prog.err||S.writing||!prog.sv)continue;
  if(s.pw<=3.3)return{t:n+'に、電気が届いていません',s:'赤い線を5V（または電池の＋）へ、茶色の線をGND（または電池の−）へつなぎます。',c:'bad'};
  if(!s.pin)return{t:n+'の信号の線が、つながっていません',s:'橙色の線を、マイコンのピンへつなぎます。',c:'bad'};
  if(!s.us)return{t:`${n}の信号の線は、${s.pin}につながっています`,s:'プログラムの attach( ) の番号と、合わせます。',c:'bad'};
  if(!s.ok)return{t:'電池の−と、マイコンのGNDが、つながっていません',s:'信号の電圧は、GNDを基準に測られます。2つの−を線でつなぎます。',c:'bad'}}return null}

// ---- 文中の言葉をクリックすると、その場所が光る ----
function rich(el,s){el.textContent='';for(const t of s.split(/(‹[^›]*›)/)){const m=t.match(/^‹(.*?)\|(.*)›$/);if(!m){el.append(t);continue}const b=document.createElement('a');b.role='button';b.tabIndex=0;b.className='ref '+(m[1][0]==='n'?'loc':'prt');b.dataset.k=m[1];b.textContent=m[2];b.title='クリックで場所を表示';el.append(b)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.ref');if(b)show(b.dataset.k)});document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('.ref'))show(e.target.dataset.k)});
function show(key){if(key==='u:cad')return toCad(S.mid);const[t,a,b]=key.split(':'),f={t:performance.now(),nodes:[],pos:null,obj:null};let v='board';wipe(beamG);
 if(t==='u'){if(a==='codeB')return openCode(true);if(a==='solderB')return openSolder();if(!SET.views)panels({views:1});const el=$('#'+a);el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');return}
 if(t==='n'){f.nodes=a.split(',');const L=Object.keys(H).filter(h=>f.nodes.includes(node(h)));f.holes=L[0][0]==='E'&&!espC()?[]:L;f.pos=L.reduce((s,h)=>s.add(H[h]),V(0,0,0)).multiplyScalar(1/L.length);if(L.length<=25)f.pos.copy(H[L[L.length>>1]])}
 else if(t==='j'){const q=jTo().find(q=>q.k===a);if(!q)return note(`${Missions.JOB[a].to}が、まだ基板にありません`,'先に、回路を組みます。');f.pos=jPos(q);f.obj=q.g;const h=halo(q.g,'#ff5a1f');h.material.depthTest=false;h.renderOrder=25;beamG.add(h);v='hand'}
 else{let c=t==='c'?comp(+a):t==='k'?S.comps.find(c=>c.k===a):null;
  const chip=document.querySelector(`#parts [data-k="${key}"]`);if(chip){chip.scrollIntoView({block:'nearest',inline:'center'});chip.classList.remove('pulse');void chip.offsetWidth;chip.classList.add('pulse')}
  if(t==='w'){f.obj=partsG.children.find(g=>g.userData.usb);v='hand'}
  else if(c&&c.k==='bat'){f.obj=leads[0]}else if(c)f.obj=partsG.children.find(g=>g.userData.comp===c.id);
  else if(a==='lead'){f.obj=leads.find(g=>g.userData.lead===b);if(!batC()||!batC()[b])v='hand'}
  else{f.obj=pickables.find(o=>o.userData.pick&&o.userData.pick.key===key);v='hand';const w=keyP(a+':'+b);if(!f.obj&&t==='p'&&w){pickW=idP(w);return note(`${nm(w.k,w.v)}は、机に出ていません`,'「部品を選ぶ」から、机に置けます。','','部品を選ぶ')}}
  if(!f.obj)return;const u=f.obj.userData;f.pos=!u.mid&&!u.pts?(()=>{f.obj.updateMatrixWorld(true);const b=new T.Box3().setFromObject(f.obj),p=b.getCenter(V(0,0,0));p.y=b.max.y+.7;return p})():u.mid?u.mid.clone().setY(1.6):u.pts[u.long?(u.pts.length*.7|0):u.pts.length-1].clone().setY(u.pts[u.pts.length>>1].y+.7);const h=halo(f.obj,'#ff5a1f');h.material.depthTest=false;h.renderOrder=25;beamG.add(h)}
 S.flash=f;if(!S.held&&!S.tool&&!S.auto)view(v)}
function halo(o,c){const u=o.userData,m=glowM(c);
 if(u.app||u.board){const g=new T.Group(),b=new T.Box3();if(u.app==='mat')b.set(V(-15.1,.05,-7.2),V(19.5,1.5,15.2));else{o.updateMatrixWorld(true);b.setFromObject(o)}const z=b.getSize(V(0,0,0)),p=b.getCenter(V(0,0,0)),t=u.board?.07:u.app==='mat'?.55:.7,F=glowM(c);F.opacity=u.board?.03:.1;m.opacity=.95;const f=new T.Mesh(new T.BoxGeometry(z.x,z.y,z.z),F);g.add(f);
  for(const[i,j,k]of[[0,1,2],[1,0,2],[2,0,1]])for(const s of[-1,1])for(const r of[-1,1]){const d=[t,t,t],q=[0,0,0],Z=[z.x,z.y,z.z];d[i]=Z[i]+t;q[j]=s*Z[j]/2;q[k]=r*Z[k]/2;const e=new T.Mesh(new T.BoxGeometry(...d),m);e.position.set(...q);g.add(e)}g.position.copy(p).sub(W.position);return g}if(u.long)return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(u.pts),50,.17,10),m);
 if(u.mid){const b=new T.Mesh(new T.BoxGeometry(4.1,1.4,2.9),m);b.position.copy(u.mid).setY(.95);return b}
 o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(u.box||o),z=b.getSize(V(0,0,0)).addScalar(o.userData.tool?.6:.16),h=new T.Mesh(new T.BoxGeometry(z.x,z.y,z.z),m);b.getCenter(h.position);h.position.sub(W.position);return h}

// ---- お題と案内 ----
const under=h=>{const m=mcuC(),q=m&&(isR(m)?/^[d-g](\d+)$/:/^[d-f](\d+)$/).exec(h);if(!q||isE(m))return false;const d=q[1]-m.a.slice(1);return d>=0&&d<mcuW(m)},hid0=(h,cs=S.comps)=>/^([a-j]|B)/.test(h)&&cs.some(c=>{if(c.k!=='oled'||!c.a||!c.d)return false;const x=(H[c.a].x+H[c.d].x)/2,q=H[h],z=H[c.a].z;return Math.abs(q.x-x)<1.36&&q.z>z-.05&&q.z<z+2.5}),allUsed=h=>h[0]==='E'&&!espC()||hid0(h)||S.comps.some(c=>!isE(c)&&pins(c).includes(h))||(S.held&&S.held.a===h)||under(h);
function hintStep(){const h=S.held;return h?stepL().find(s=>s.k===h.k&&(!['res','cap','npn','lead'].includes(h.k)||s.v===h.v)&&!Missions.done(s,S.comps)):null}
function hints(){if(!SET.guide)return[];const s=hintStep(),h=S.held;if(!s||h.k==='usb')return[];if(holdE())return[];if(h.k==='mcu')return['f'+(+s.h[0].slice(1)+(mcuW(h)>>1))];if(FOOT[h.k])return s.h;if(h.k==='lead')return[s.h[0]];const t=h.a?(node(h.a)===node(s.h[1])?s.h[0]:s.h[1]):s.h[0];return allUsed(t)?[]:[t]}
const LEG={res:['片方の足','もう片方の足'],ldr:['片方の足','もう片方の足'],led:['長い足（＋）','短い足（−）'],cap:['長い足（＋）','帯のある側の足（−）'],wire:['片方の先','もう片方の先']};
let last={},uiT=0;
function msg(o){const k=JSON.stringify(o)+memoOn()+SET.text;if(k===last.msg)return;last.msg=k;rich($('#sayT'),o.t);rich($('#sayS'),o.s||'');$('#say').className=(o.c||'')+(o.t.startsWith('次は：')&&!o.b&&!o.b2&&memoOn()&&SET.text?' dup':'');$('#drop').hidden=!o.b;$('#drop').textContent=o.b||'';$('#act2').hidden=!o.b2;$('#act2').textContent=o.b2||'';S.act2=o.b2}
function note(t,s='',c='',b2=''){S.note={t,s,c,b2,at:performance.now()};ui()}
function status(){if(so)return solStatus();const o=status0();if(!o.b2&&/u:lamp/.test(o.t))o.b2='部屋の照明';if(!o.b2&&S.btnAt&&performance.now()-S.btnAt.t<6000&&!S.held&&comp(S.btnAt.id))o.b2='ボタンをはずす';return o}
function status0(){
 const h=S.held,m=mis();
 if(S.note&&performance.now()-S.note.at<(S.note.b2?10000:4500))return{t:S.note.t,s:S.note.s,c:S.note.c,b2:S.note.b2,b:h?'しまう':S.tool==='part'?'箱にしまう':S.tool?'元の場所に戻す':''};
 if(h&&h.k==='usb')return{t:'USBケーブルを、マイコンボードの差し込み口へ',s:`ボードの${espC()?'右':'左'}はしにある、銀色の四角い口をクリックします。`,b:'しまう'};
 if(holdE())return{t:'ESP32を、奥の白い台に置く',s:'幅が広く、ブレッドボードに挿すと、線を挿す穴がほとんど残りません。台に置いて、ジャンパー線でつなぎます。',b:'しまう'};
 if(h){const s=hintStep(),how='穴をクリックで挿す、基板の外をクリックでしまう。ドラッグで視点を回せます。',n=tok(h.k==='lead'||!TRAY.some(p=>p.k===h.k&&(p.v===h.v||h.k==='wire'))?`p:${h.k}:${h.v}`:`p:${h.k}:${h.k==='wire'?0:h.v}`,nm(h.k,h.v)),H1=hints().length?'おすすめは赤い丸の穴。':'';
  if(FOOT[h.k])return{t:`${n}を挿す場所へ`,s:H1+how+(h.k==='servo'?`線の先は、左から${h.flip?'信号・＋・GND':'GND（茶）・＋（赤）・信号（橙）'}です。`:'')+(h.k==='npn'?`いま左から${h.flip?'B・C・E':'E・C・B'}（Rキーで向きを変更）。`:h.k==='oled'?'足は、左からGND・VCC・SCL・SDA。奥のほうの列に挿すと、線をつなぎやすくなります。':h.k==='tmp'||h.k==='dht'?`足は、左から${(h.flip?[2,1,0]:[0,1,2]).map(i=>Circuit.LEGS[h.k][i]).join('・')}です。`:''),b:'しまう',b2:FLIP.test(h.k)?'向きを変える':''};if(!SET.text)return{t:nm(h.k,h.v)+(h.a?'：もう片方を挿す穴へ':h.k==='led'||h.k==='cap'?'：長い足（＋）を挿す穴へ':'を挿す穴へ'),s:h.a?'':how,b:'しまう'};
  return{t:h.k==='lead'?`${n}を挿す穴へ`:`${n}の${LEG[h.k][h.a?1:0]}を挿す穴へ`,s:H1+(h.a?'クリックで挿します。':how),b:'しまう'}}
 if(S.tool==='board'){const f=BH.f,n=BH.o&&BH.o.userData.m.n;return{t:!BH.o?bdName()+'を持っています':BH.lid?`${n}には、ふたがのっています`:f.ok?`${n}に入ります`:`${n}には入りません`,s:!BH.o?'印刷したケースの上へ動かします。Escキーで元の場所へ。':BH.lid?'先に、ふたをはずします。Escキーで元の場所へ。':f.ok?'クリックで、ケースに入れます。':fitText(f),c:BH.o&&!f.ok?'bad':'',b:'元の場所に戻す'}}
 if(S.tool==='part'){const n=PH.o.userData.m.n,j=PH.j,J=j&&Missions.JOB[j.t.k];if(j)return{t:j.t.k!=='led'&&j.gap>.3?`まわりの部品か線に当たって、${mm(j.gap)}浮きます`:j.t.k==='led'&&j.gap>.15&&!(j.f.rad<=.345)?`${J.to}にかぶせると、${mm(j.gap)}浮きます`:`${J.put}ことができます`,s:j.t.k==='led'?'クリックで、かぶせます。Rキーで回す。Escキーで元の場所へ。':'クリックで、取り付けます。Escキーで元の場所へ。',c:j.gap>.3?'bad':'',b:'箱にしまう',b2:j.t.k==='led'?'回す':''};if(PH.no)return{t:`${n}は、${jN().to}に合いません`,s:PH.no,c:'bad',b:'箱にしまう',b2:'たおす'};if(PH.to)return{t:`${n}を持っています`,s:`赤い矢印の、${jN().to}の上へ動かします。Rキーで回す。Escキーで元の場所へ。`,b:'箱にしまう',b2:'たおす'};return{t:PH.snap?`${n}：${PH.snap.n}の真ん中に合いました`:`${n}を持っています`,s:'クリックで置く。Rキーで回す。Escキーで元の場所へ。',b:'箱にしまう',b2:'たおす'}}
 if(S.tool){const t=TOOLS[S.tool];return{t:t.n+'を持っています',s:S.tool==='tester'&&!S.r.on?'先に電池をつなぐと、穴の電圧を測れます。':t.s,b:'元の場所に戻す',b2:S.tool==='nipper'?'まとめて切る':''}}
 if(S.view==='desk'&&far()&&!S.auto)return{t:'どこを使いますか？',s:cam.aspect>1.15?'作業マット・パソコン・3Dプリンタ・レーザー加工機を、クリックで選べます。':'作業マットをクリックします。パソコンや3Dプリンタは、左上の「メニュー」から選べます。',b2:'作業マットへ'};
 const un=isP()?left0():[],lv=live(),need=mis().steps.length?!m.steps.some(s=>!Missions.soft(s.k)&&!Missions.done(s,S.comps)):S.comps.length>1;
 if(un.length&&need&&!S.short)return{t:un.length===Solder.joints(S.comps).length?'部品がそろいました。次は、はんだ付け':`まだ付いていない足が、${un.length}か所あります`,s:`${tok('u:solderB','自分で1か所ずつ')}付けることもできます。`,b2:'まとめてはんだ付け'};
 const d=Circuit.diagnose(lv,S.r,{short:S.short,lux:lamp>.5?1:0,io:ioOf(prog)});if(d&&d.c==='bad'&&(SET.check||d.h))return d;
 if(S.view==='face'&&!S.x.won&&!(prog&&!prog.err&&S.x.run))return{t:'頭をかぶせました',s:'プログラムを書き込むと、目が光って動きます。',b:'頭をはずす'};
 if(S.over>.4&&espC())return{t:'ESP32のピンに、電気が流れすぎています',s:'1本のピンは20mAくらいまでが目安です。LEDと直列に、330Ωくらいの抵抗を入れます。',c:'bad'};
 if(S.over>.4&&isX(mcuC()))return{t:'XIAOのピンに、電気が流れすぎています',s:'XIAOのピンは、1本で数mAまでが目安です。LEDと直列に、330Ω以上の抵抗を入れます。',c:'bad'};
 if(S.over>.4&&isR(mcuC()))return(S.r.peak||0)>.012?{t:'Picoのピンに、電気が流れすぎています',s:'Picoのピンは、1本で12mA、全部を合わせて50mAまでが目安です。LEDと直列に、330Ωくらいの抵抗を入れます。',c:'bad'}:{t:`Picoのピンの電気が、全部で${Math.round(S.r.tot*1000)}mAになっています`,s:'1本ずつは大丈夫ですが、全部を合わせて50mAまでが目安です。LEDの数を減らすか、抵抗を大きくします。',c:'bad'};
 if(S.halt)return S.off?{t:'Picoの電源が切れています',s:'「3V3_EN」がGNDにつながっているので、3.3Vが止まっています。線をはずすと、また動きます。',c:'bad'}:{t:'Picoが止まっています（リセット）',s:'「RUN」がGNDにつながっています。はなすと、プログラムが最初から動きます。'};
 if(S.over>.4)return{t:'マイコンのピンに電気が流れすぎています',s:'1本のピンは40mAまで。LEDと直列に抵抗を入れます。本物ではマイコンがこわれることがあります。',c:'bad'};
 if(prog&&prog.err)return{t:'プログラムが止まりました',s:`${prog.err.line}行目：${prog.err.msg}`,c:'bad',b2:'プログラムを開く'};
 const sm=SET.check&&(svMsg()||devMsg());if(sm)return sm;
 const next=stepL().find(s=>!Missions.done(s,S.comps));
 if(SET.check&&prog&&!next&&S.flo&&performance.now()-S.flo.t<600)return{t:`${S.flo.n}が、どこにもつながっていません`,s:`つながっていない入力は、まわりの電気をひろって、値がふらつきます。10kΩの抵抗でGNDへつなぐ${/^GPIO3[4-9]$/.test(S.flo.n)?'と、落ち着きます':`か、プログラムで ${v3(mcuC())?'INPUT_PULLDOWN':'INPUT_PULLUP'} を使います`}。`,c:'bad'};
 if(m.id!=='free'&&m.ok(lv,S.x)){if(!S.done.includes(m.id)){S.done.push(m.id);save();last.mis=''}if(!S.x.won&&m.head)setTimeout(()=>S.x.won&&!S.held&&!S.tool&&view('face'),calm?0:1300);S.x.won=true}
 if(S.x.won&&S.r.on)return{t:`できました：${m.t}`,s:m.why+(isP()?' はんだ付けしてあるので、はずれません。':''),c:'good',b:capB(),b2:m.id==='ecar'?'ラジコンを組み立てる':'次のチャレンジへ'};
 if(m.own)return ownSay(m,lv,d);
 if(next&&Missions.make(next.k)&&(SET.text||next.k!=='cad'))return jSay(next);
 if(m.id==='lamp'&&!next)return lamp>.5?{t:'部屋の照明を消してください',s:'かさの中のLEDの光が、よく見えます。',b2:'部屋の照明'}:lampSay();
 if(m.id==='dial'&&!next&&S.x.on)return{t:'下のつまみを回してください',s:'印刷したつまみが回って、LEDの明るさが変わります。'};
 if(m.id==='gate'&&!next&&S.x.run)return{t:'押しボタンを押してください',s:'押している間、サーボが90度まわって、棒が開きます。スペースキーでも押せます。'};
 if(m.id==='pot'&&S.x.on)return{t:'下のつまみを回してください',s:'回すと電流が変わり、明るさが変わります。'};
 if(m.id==='mknob'&&!next&&S.x.run)return{t:'下のつまみを回してください',s:'回した分だけ、サーボの羽根が動きます。'};
 if(prog&&!prog.err&&!next&&S.x.run){const W=webOn(),has=k=>S.comps.some(c=>c.k===k),w=WARM();
  if((m.id==='eweb'||m.id==='eled')&&W)return $('#web').hidden?{t:'ページを開いてください',s:'スマホの形の画面が出て、ESP32が作ったページが見られます。',b2:'ページを開く'}:{t:m.id==='eled'?'ページの「つける」を押してください':'ESP32に、ページを見に行っています',s:m.id==='eled'?'押すと、ESP32につながったLEDが光ります。':''};
  if(m.id==='ecar'&&W)return $('#web').hidden?{t:'ページを開いてください',s:'スマホの形の画面が出て、ラジコンのボタンが見られます。',b2:'ページを開く'}:{t:'ページの「前」を押したままにしてください',s:'左右のサーボが、逆向きに回ります。向かい合わせに付けると、同じ方向へ進みます。'};
  if((m.id==='ptemp'||m.id==='poled')&&!S.x.warm)return{t:w?'温めています…':'Picoの黒いチップを、指であたためてください',s:'チップの上で押したままにしても、あたためられます。',b2:w?'':'指であたためる'};
  if((m.id==='etemp'||m.id==='ethermo')&&!S.x.warm)return{t:w?'温めています…':'温度センサーを、指であたためてください',s:'センサーの上で押したままにしても、あたためられます。',b2:w?'':'指であたためる'}
  if(free()&&W&&$('#web').hidden&&!(d&&d.c==='bad'))return{t:'ESP32のページができています',s:`住所は http://${Dev.NET.ip} です。`,b2:'ページを開く',c:'good'};
  if(free()&&S.x.tc&&!(d&&d.c==='bad'))return{t:`Picoの中の温度は、約${(ENV.t+3.2).toFixed(1)}℃`,s:'チップを指でさわると、温度が上がります。',b2:w?'':'指であたためる',c:'good'};
  if(free()&&(has('dht')&&S.x.dht||has('tmp')&&S.x.ar)){const k=has('dht')&&S.x.dht?'dht':'tmp';return{t:`センサーのまわりは、${ENV.t.toFixed(1)}℃${k==='dht'?`・湿度${Math.round(ENV.h)}％`:''}`,s:k==='dht'?'息をふきかけると、温度と湿度が上がります。':'指でつまむと、温度が上がります。',b2:w?'':k==='dht'?'息をふきかける':'指であたためる',c:'good'}}}
 if(S.x.blink>=3)return{t:'点滅しています',s:'コンデンサや抵抗を替えると、点滅の速さが変わります。',c:'good'};
 if(!SET.text&&m.id!=='free')return SET.check&&d&&!next?d:{t:GOAL[m.id],s:next?(mcuC()&&!mcuC().code?'図面のとおりに組んで、プログラムを書き込みます。':'図面を見て組み立てます。'):m.id==='night'||m.id==='mnight'?'「部屋の照明」を消して試します。':'',b2:next&&next.k==='prog'?'プログラムを開く':next&&!SET.pin?'図面を見る':''};
 if(next&&next.k==='prog')return{t:'次は：'+Missions.text(next),s:$('#code').hidden||!bOn?'パソコンの画面で、赤い「書き込む」を押します。':'右でブロックを並べて、赤い「書き込む」を押します。',b2:$('#code').hidden?'プログラムを開く':''};
 if(next&&next.k==='usb')return{t:'次は：'+Missions.text(next),s:'左の机のパソコンから来ている線です。先をクリックして持ちます。',b2:'USBケーブルを持つ'};
 if((m.id==='ebtn'||m.id==='eser'||m.id==='pbtn')&&!next&&S.x.run)return{t:'押しボタンを押してください',s:m.id!=='eser'?'押している間だけ、LEDが光ります。':'押すたびに、プログラム画面の下に、回数が出ます。',b2:m.id==='eser'&&$('#code').hidden?'プログラムを開く':''};
 if(m.id==='mbtn'&&!next&&S.x.run)return{t:'押しボタンを押してください',s:'押すたびに、LEDがついたり消えたりします。'};
 if(m.id==='mnight'&&!next&&S.x.run)return{t:'部屋の照明を消してください',b2:'部屋の照明',s:'暗くなると、LEDがつきます。もう一度つけると消えます。'};
 if(free()&&prog&&!prog.err&&svs().some(c=>S.sv[c.id]&&S.sv[c.id].ok)&&!(d&&d.c==='bad'))return svs().some(c=>c.v===1)?{t:'サーボが動いています（1分間に '+svs().map(c=>c.v===1?Math.round(Math.abs(c.sp||0))+'回転':Math.round(c.ang??90)+'°').join('・')+'）',s:'writeMicroseconds の数字が、1500から離れるほど、速く回ります。',c:'good'}:{t:'サーボが動いています（'+svs().map(c=>Math.round(c.ang??90)+'°').join('・')+'）',s:'プログラムの角度の数字を変えると、動きが変わります。',c:'good',b:capB()};
 if((S.comps.some(c=>c.k==='npn')||m.mcu)&&next&&m.id!=='free')return{t:'次は：'+Missions.text(next),s:'色のついた言葉をクリックすると、その場所が光ります。'};
 if(d&&SET.check)return d;
 if(next)return{t:'次は：'+Missions.text(next),s:'部品をクリックして持ちます。色のついた言葉をクリックすると場所が光ります。'};
 if(!free()&&S.x.run&&prog&&!prog.err)return{t:prog.rt.clock&&!S.x.clk?'時刻を調べています…':'プログラムが動いています',s:'少し待って、部品のようすを見てください。'};
 return{t:'自由に組み立てられます',s:'部品をクリックして持ち、穴をクリックして挿します。'}}
// 光らないときの理由
const lampSay=()=>{const j=JN.find(j=>j.k==='led');return!j?{t:'かさを、LEDにかぶせてください',b2:'かさを持つ'}:!j.ok?{t:`かさが、${mm(j.gap)}浮いています`,s:'下の線や部品に当たっています。向きを変えるか、LEDの足を短く切ります。',c:'bad'}:j.T<.12?{t:'このかさは、光が通りにくいです',s:'白い樹脂で、かべの厚みを1mmくらいにして、もう一度印刷します。',c:'bad',b2:'3D設計を開く'}:!S.x.lit?{t:'LEDが、光っていません',s:'電池の線と、LEDの向きを確かめます。',c:'bad'}:{t:'かさが、光っています',s:'',c:'good'}};
// 場所を自分で決めるお題：できていない条件に合わせて案内する
function ownSay(m,lv,d){const G=m.goals.map(g=>g[1](lv,S.x)),cv=JN.find(j=>j.k==='led'),ld=S.comps.some(c=>c.k==='ldr');
 if(d&&d.c==='bad'&&SET.check)return d;if(cv&&!cv.ok)return lampSay();
 if(cv&&S.x.ldrIn)return{t:'光センサーが、かさの中に入っています',s:'自分の光で「明るい」と感じて、LEDが消えたり、暗くなったりします。センサーを、かさの外へ動かします。',c:'bad'};
 if(!S.comps.length)return{t:'回路は、自分で考えて組みます',s:'左の条件を全部満たせば、部品も場所も自由です。困ったときは、図面で見本の回路を見られます。',b2:SET.pin?'':'図面を見る'};
 if(ld&&S.r.on&&!G[0])return{t:'部屋の照明を消して、LEDがつくか確かめます',s:'つかないときは、図面の見本とくらべます。',b2:lamp>.5?'部屋の照明':SET.pin?'':'図面を見る'};
 if(ld&&S.r.on&&!G[1])return{t:'部屋の照明をつけて、LEDが消えるか確かめます',s:'消えないときは、光センサーと100kΩの場所を、図面の見本とくらべます。',b2:lamp<.5?'部屋の照明':SET.pin?'':'図面を見る'};
 if(G[0]&&G[1]&&!cv)return jCan().length?{t:'次は、LEDにかさをかぶせます',s:'LEDから横へ2cmくらいまでが、かさの中に入ります。',b2:'かさを持つ'}:{t:'回路ができました。次は、かさを作ります',s:'光センサーと線の場所を見て、かさの大きさと、線を通すすき間を決めます。',b2:'3D設計を開く'};
 if(cv&&!G[4]&&S.r.on)return lamp>.5?{t:'部屋の照明を消してください',s:'かさの光り方を確かめます。',b2:'部屋の照明'}:cv.T<.12?lampSay():{t:'かさのようすを見ています…'};
 return d&&SET.check?d:{t:'左の条件を、全部満たします',s:'図面で、見本の回路を見られます。',b2:SET.pin?'':'図面を見る'}}
const capB=()=>S.view==='face'?'頭をはずす':capOk()?'頭をかぶせる':'';
function ui(force){uiT=performance.now();
 const m=mis(),G=m.goals,lv=G&&live(),dn=G?G.map(g=>!!g[1](lv,S.x)):m.steps.map(s=>Missions.done(s,S.comps)),now=dn.indexOf(false),k=S.mid+dn+S.all+S.done;
 if(k!==last.steps){last.steps=k;const ol=$('#steps');ol.textContent='';(G||m.steps).forEach((s,i)=>{const li=document.createElement('li');li.className=dn[i]?'ok':i===now?'now':'';rich(li,G?s[0]:Missions.text(s));ol.append(li)});if(!m.steps.length){const li=document.createElement('li');li.className='now';li.textContent='好きな部品で、好きな回路を試せます。';ol.append(li)}
  const n=ol.querySelector('.now');if(n)ol.scrollTop=n.offsetTop-ol.offsetTop-30;$('#prog').textContent=m.steps.length&&SET.check?`${dn.filter(Boolean).length} / ${dn.length}`:'';
  const use=PARTS.filter(p=>S.all||m.id==='free'||m.steps.some(s=>s.k===p.k&&(s.v===p.v)));$('#parts').innerHTML=use.map(p=>`<button data-k="${p.key}"><i style="background:${chip(p)}"></i>${p.k==='lead'?(p.v==='a'?'電池の赤（＋）':'電池の黒（−）'):nm(p.k,p.v)}</button>`).join('')+(m.id==='free'?'':`<button id="more" aria-pressed="${S.all}">${S.all?'使う部品だけ':'全部の部品'}</button>`);
  $('#misN').textContent=Missions.num(m.id)+(S.done.includes(m.id)?'　できた':'');$('#misB').textContent=m.t}
 $('#demo').hidden=!m.steps.length;$('#demo').textContent=S.auto?'お手本を止める':'お手本を見る';$('#memo').classList.toggle('quiet',!SET.text&&!!m.steps.length);$('#codeB').hidden=!m.mcu&&!free()&&!mcuC()&&!(S.held&&S.held.k==='mcu');if(!$('#code').hidden)codeUi();$('#undo').disabled=!S.hist.length;
 const pot=S.comps.find(c=>c.k==='pot');$('#knobW').hidden=!pot||!!S.held;if(pot&&document.activeElement!==$('#knob'))$('#knob').value=Math.round((pot.p??.5)*100);
 msg(status())}
const chip=p=>({res:'#d9bd8b',led:(Circuit.LEDS[p.v]||{}).hex,wire:'#2f8f3e',lead:p.v==='a'?'#e23b2e':'#000;box-shadow:0 0 0 1.5px #888',npn:'#0d0d0f;box-shadow:0 0 0 1.5px #888',pot:'#2458c0',btn:'#e23b2e',cap:'#3a559e',ldr:'#d9b06a',servo:p.v?'#26282c':'#2358c8',oled:'#12397a;box-shadow:inset 0 0 0 3px #05070a',tmp:'#0d0d0f;box-shadow:0 0 0 1.5px #888',dht:'#4fa3d8',mcu:p.v?'#0d0d0f;box-shadow:0 0 0 1.5px #888':'#1b6fb0'})[p.k];

// ---- 手に持つ・挿す・しまう ----
const HOLD={res:[V(-.8,-.75,.1),V(.6,-.75,0)],led:[V(-.13,-2,0),V(.13,-2,0)],ldr:[V(-.13,-1.6,0),V(.13,-1.6,0)],cap:[V(-.13,-1,0),V(.13,-1,0)],wire:[V(0,-.3,0),V(1.9,-2.2,1.4)],lead:[V(0,-.45,0)],usb:[V(.9,-1.1,0)]};
const GY={usb:.75,res:.85,led:1.95,ldr:1.6,cap:1,wire:.5,npn:.75,btn:.45,pot:1,mcu:.75,servo:1.5,oled:.7,tmp:.75,dht:2.4};
const setPose=p=>{S.pose=p;handR.pinch.visible=p==='pinch';handR.grab.visible=p==='grab'};
const fetchFrom=p=>{handR.from=p.clone();handR.t0=performance.now()};
const tipOff=()=>$('#tip').style.display='none';
function putTool(){const id=S.tool;if(!id)return;if(id==='part')return mBack();if(id==='board')return bBack();S.tool=null;const o=toolObj[id];if(id==='tester')wipe(handR.pinch.userData.hold);else sc.add(o);o.position.copy(o.userData.home[0]);o.quaternion.copy(o.userData.home[1]);o.userData.held=false}
const letGo=()=>{S.held=null;S.hole=null;wipe(handR.pinch.userData.hold);wipe(prev);pk='';tipOff()};
function drop(){letGo();putTool();setPose('pinch');S.note=null;sync()}
function take(p,at){if(p.k==='mcu'&&mcuC())return note('マイコンボードは、もう使っています','置いてあるボードをクリックすると、はずせます。');if(p.k==='servo'&&svs().length>1)return note('サーボは、2個まで置けます','いらないサーボを、先にはずしてください。');if((p.k==='oled'||p.k==='dht')&&S.comps.some(c=>c.k===p.k))return note(`${nm(p.k)}は、1個まで置けます`,'置いてある物をクリックすると、はずせます。');if(p.k==='usb'&&!mcuC())return note(kindE()?'先に、ESP32を台に置きます':'先に、マイコンボードを基板に挿します','USBケーブルは、そのあとでつなぎます。');if(far()||S.view==='face')view('hand');letGo();putTool();S.note=null;setPose('pinch');S.held={k:p.k,v:p.k==='wire'?p.v||COL[S.nid%4]:p.v,flip:p.flip,p:p.p,code:p.code,ang:p.ang,i:p.k==='servo'?svs().length:0};holdMesh();if(at)fetchFrom(at);S.aim=S.aim||V(2,BT+1,2);near();sync()}
function holdMesh(){const g=handR.pinch.userData.hold,h=S.held;wipe(g);if(!h||h.a||FOOT[h.k]||h.k==='usb')return;if(h.k==='lead'){Models.cyl(g,.1,.8,Models.M(h.v==='a'?'#d62a20':'#1c1c1e',.5),0,.05,0);Models.cyl(g,.03,.3,Models.M('#d6d8da',.3,.95),0,-.45,0)}else g.add(Models.part(h,...HOLD[h.k]))}
function pickTool(id){if(id==='iron')return openSolder();letGo();putTool();S.note=null;const o=toolObj[id];S.tool=id;setPose(o.userData.pose);fetchFrom(o.userData.home[0]);S.aim=S.aim||V(2,BT,2);o.userData.held=true;
 setTimeout(()=>{if(S.tool!==id)return;const g=handR[o.userData.pose].userData.hold;
  if(id==='tester'){g.add(Models.probe());g.children[0].rotation.set(.55,0,0);o.position.set(-15.5,2,-10.5);o.rotation.set(.35,.35,0,'YXZ');Models.setLcd('0.00')}
  else{g.add(o);o.position.set(0,id==='iron'?.6:0,0);o.rotation.set(id==='iron'?.33:0,0,0)}},calm?0:620);
 tipOff();if(goal.d>60)view('hand');sync()}
function foot(k,hole,f){if(k==='mcu'&&holdE())return hole==='esp'?['E1']:null;const m=/^([a-j])(\d+)$/.exec(hole||'');if(!m||(k!=='mcu'&&(m[2]<2||m[2]>29)))return null;const c=+m[2],r=m[1];if(k==='mcu'){const M=S.held||{k,v:0},w=mcuW(M);let s=Math.max(1,Math.min(31-w,c-(w>>1)));const t=SET.guide&&S.held&&hintStep(),g=t&&+t.h[0].slice(1);if(g&&Math.abs(g-s)<3)s=g;return pins({k,v:M.v,a:mcuR(M)[0]+s})}if(k==='btn')return['f'+(c-1),'f'+(c+1),'e'+(c-1),'e'+(c+1)];const L=[r+(c-1),r+c,r+(c+1)];if(k==='oled')return c>28?null:[...L,r+(c+2)];return f?L.reverse():L}
const BUSY=['その穴はもう使っています','1つの穴に挿せるのは1本だけ。同じ列のとなりの穴も、中でつながっています。'];
// パソコンのUSBケーブル
const loose=()=>Models.usbTip(null).setY(1.4),usbAt=()=>{const m=mcuC();return m?tipOf(m):null},hp=h=>h==='usb'?usbAt():h==='esp'?Models.ESPC:H[h],tipOf=m=>isE(m)?Models.espTip():Models.usbTip(H[m.a],m.v);
function usbTake(){const m=mcuC();openCode(false);if(m&&m.usb){mark();m.usb=false}take({k:'usb'},m&&!S.held?loose():null)}
function plug(h){const o=S.held;if(!o)return;
 if(o.k==='usb'){const m=mcuC();if(h!=='usb'||!m)return;handR.dip=performance.now();mark();m.usb=true;letGo();sync();return S.auto?0:note('パソコンとつながりました',isR(m)?'ボードの電気もUSBから届きます。Picoには電源のランプがないので、見た目は変わりません。':`ボードの電気もUSBから届きます。${espC()?'赤':'緑'}のランプがつきました。`,'good',free()||mis().mcu?'プログラムを開く':'')}
 if(h[0]==='E'&&o.k!=='wire')return note('ESP32のピンには、ジャンパー線をつなぎます',o.k==='lead'?'電池の線は、ESP32のピンにはつなぎません。電気は、USBケーブルから届きます。':'部品はブレッドボードに挿して、線でつなぎます。');
 if(FOOT[o.k]){const f=foot(o.k,h,o.flip);if(!f)return holdE()?note('ESP32は、奥の白い台に置きます','ブレッドボードの奥をクリックします。'):note('そこには挿せません','a〜jの列の、端から少し内側に挿します。');if(!holdE()&&f.some(allUsed))return note(...BUSY);if(o.k==='oled'){const t={k:'oled',a:f[0],b:f[1],c:f[2],d:f[3]};if(S.comps.some(q=>!isE(q)&&(q.k==='mcu'?pins(q):q.k==='bat'?[q.a,q.b].filter(Boolean):pins(q)).some(h=>h[0]!=='E'&&hid0(h,[t]))))return note('画面の下に、ほかの部品や線があります','先にはずすか、画面を挿す場所をずらします。')}
  handR.dip=performance.now();mark();const c={id:S.nid++,k:o.k,v:o.v};if(o.k==='mcu'&&o.v==='esp32'){c.a='E1';if(o.code)c.code=o.code}else if(o.k==='mcu'){if(S.comps.some(q=>pins(q).some(h=>(isR(c)?/^[d-g]/:/^[d-f]/).test(h)&&h.slice(1)-f[0].slice(1)>=0&&h.slice(1)-f[0].slice(1)<mcuW(c)))){S.hist.pop();return note('ボードの下に、ほかの部品があります','先に部品をはずすか、場所をずらします。')}c.a=f[0];if(o.code)c.code=o.code}else f.forEach((x,i)=>c[Circuit.PIN[i]]=x);if(o.k==='pot')c.p=o.p??.5;if(o.k==='servo')c.ang=o.ang??90;S.comps.push(c);letGo();sync();if(c.a==='E1'&&S.view==='board')view('board');if(o.k==='servo'){svRoom();if(S.view==='board')view('board')}return}
 if(hid0(h))return note('そこは、画面の下にかくれています','画面より奥の列の穴を使います。');if(allUsed(h))return note(...BUSY);handR.dip=performance.now();
 if(o.k==='lead'){mark();let b=batC();if(!b)S.comps.push(b={id:S.nid++,k:'bat',v:0});b[o.v]=h;letGo();return sync()}
 if(!o.a){o.a=h;S.hole=null;holdMesh();return ui()}
 if(o.k==='res'&&H[o.a].distanceTo(H[h])<.5)return note('抵抗を挿すには近すぎます','3つ以上はなれた穴を選びます。');
 mark();S.comps.push({id:S.nid++,k:o.k,v:o.v,a:o.a,b:h});letGo();sync()}
function grab(o){if(so)return;const u=o.userData;if(u.part)return mTake(o);if(u.board)return bTake();if(u.madeBin)return openMade(true);if(u.cell)return openTray(u.cell-1);if(u.sheet)return openSheet(true);if(u.pick)return take(u.pick,u.pick.at);if(u.app)return useApp(u);if(u.tool)return pickTool(u.tool);if(u.usb)return usbTake();if(u.app)return useApp(u);
 if(u.lead){const b=batC(),at=(b&&b[u.lead]?H[b[u.lead]]:Models.LOOSE[u.lead]).clone().setY(1.2);if(b&&b[u.lead]){mark();delete b[u.lead];if(!b.a&&!b.b)S.comps=S.comps.filter(c=>c!==b)}return take({k:'lead',v:u.lead},at)}
 const c=comp(u.comp);if(!c)return;mark();S.comps=S.comps.filter(x=>x!==c);const ew=isE(c)&&S.comps.some(onE);if(isE(c)){take({k:'mcu',v:'esp32',code:c.code},Models.ESPC.clone().setY(3));if(ew)note('ESP32を持ちました','つながっていたジャンパー線は、はずれました。「元に戻す」で戻せます。');return}take({k:c.k,v:c.v,p:c.p,code:c.code,ang:c.ang,flip:FLIP.test(c.k)&&+c.a.slice(1)>+c.c.slice(1)},H[c.a].clone().setY(BT+1))}
// サーボを置く場所に印刷した部品があったら、空いている所へ動かす
function svRoom(){for(const g of partsG.children){if(!g.userData.horn)continue;const b=new T.Box3().setFromObject(g.userData.box);for(const o of[...MADE])if(o!==(BX&&BX.o)&&o.userData.p&&!o.userData.p.j&&o.position.x+o.userData.half[0]>b.min.x-.4&&o.position.x-o.userData.half[0]<b.max.x+.4&&o.position.z+o.userData.half[2]>b.min.z-.9&&o.position.z-o.userData.half[2]<b.max.z+.9)mFree(o)}if(MADE.length){mMap(null);mSave()}}
const CUT=['led','res','ldr'];
function cut(list){if(isP())return note('ユニバーサル基板の足は、裏側で切ります','はんだ付けの画面の「足を切る」を使います。');const L=list.filter(c=>CUT.includes(c.k)&&!c.cut);if(!L.length)return note('切る足がありません','長い足のLED・抵抗・光センサーを切れます。');mark();L.forEach(c=>c.cut=true);handR.dip=performance.now();sync();note(L.length>1?`${L.length}個の足をまとめて切りました`:'余った足を切りました','背が低くなり、足どうしが触れにくくなります。')}
function turn(){if(PH)return mTurn('r');if(S.held&&FLIP.test(S.held.k)){S.held.flip=!S.held.flip;pk='';ui()}}
function click(e){// 持っていなければ持つ。持っていれば挿す・使う・しまう
 if(SL)return;aimAt(e);if(S.tool==='board')return bPut();if(S.tool==='part')return mPut();if(!S.held&&!S.tool)return hover&&grab(hover);if(S.tool==='nipper'&&hover)return cut([hover.userData.c]);if(S.held&&S.hole)return plug(S.hole);
 if(S.held&&S.held.k==='usb'&&onBoard())return note(`ボードの${espC()?'右':'左'}はしの差し込み口へ`,'銀色の四角い口をクリックするとつながります。');
 if(onBoard())return S.held&&(holdE()?plug('a1'):note(S.aim.z<-2.95?'ピンの近くをクリックすると、つなげます':'穴の近くをクリックすると挿せます'));drop();aimAt(e);if(hover&&hover.userData.pick)grab(hover)}
const onBoard=()=>S.aim&&(Math.abs(S.aim.x)<4.3&&Math.abs(S.aim.z)<2.95||!!espC()&&!!S.held&&Math.abs(S.aim.x-Models.ESPC.x)<3.4&&Math.abs(S.aim.z-Models.ESPC.z-.7)<2.2);

// ---- お題の切り替え・お手本 ----
function go(id){if(id===S.mid)return;stopDemo();webClose();ENV.t=24;ENV.h=45;ENV.until=0;S.ang={};S.sv={};S.mv={};openCode(false);drop();jLeave();S.boards[S.mid]=plain();S.mid=id;S.comps=(S.boards[id]||[]).map(c=>({...c}));S.nid=Math.max(0,...S.comps.map(c=>c.id))+1;S.hist=[];S.sim={q:{},j:{}};S.x={};S.all=false;S.btnAt=null;setTray();applySet();jList();sync();jBack();svRoom();drawPaper();size()}
async function demo(){if(S.auto)return stopDemo();drop();if(S.comps.length)mark();S.comps=[];S.x={};const me=S.auto=Date.now(),ok=()=>S.auto===me;sync();view('hand');const st=mis().steps,f=st.length>10?.55:st.length>6?.75:1;await sleep(500);
 const to=async h=>{const p=hp(h),a=S.aim.clone(),b=V(p.x,BT,p.z),n=Math.round(20*f);S.hole=null;for(let i=1;i<=n;i++){if(!ok())return;const e=i/n;S.aim=a.clone().lerp(b,e*e*(3-2*e));await sleep(24)}S.hole=h;await sleep(420*f);if(ok())plug(h)};
 for(const s of st){if(!ok())return;if(Missions.make(s.k))continue;const p=PARTS.find(p=>p.k===s.k&&p.v===s.v)||PARTS.find(p=>p.k===s.k);if(p){take({...p,v:s.v},p.at);await sleep(850*f)}if(s.k==='usb'){take({k:'usb'},loose());await sleep(850*f);const a=S.aim.clone(),b=usbAt();for(let i=1;i<=20&&b;i++){if(!ok())return;const e=i/20;S.aim=a.clone().lerp(b,e*e*(3-2*e));await sleep(24)}S.hole='usb';await sleep(450*f);if(ok())plug('usb');await sleep(500*f);continue}if(s.k==='prog'){openCode(true);if(SET.blk&&!mis().txt&&await blkGo(true)){if(!ok())return;Blk.load(null,kindN());blkChange();await sleep(700*f);while(ok()&&Blk.step(mis().mcu))await sleep(650*f);if(!ok())return}else $('#ed').value=S.code[S.mid]=Sketch.SRC[mis().mcu];codeUi();await sleep(900);if(ok())await flash();continue}
  for(const h of FOOT[s.k]?[s.v==='esp32'?'esp':s.k==='mcu'?'f'+(+s.h[0].slice(1)+(mcuW(s)>>1)):s.k==='btn'?'f'+(+s.h[0].slice(1)+1):s.h[1]]:s.h){if(!ok())return;await to(h);await sleep(330*f)}}
 if(ok()){await sleep(500*f);if(!ok())return;S.auto=0;S.aim=null;jAuto();ui()}}
function stopDemo(){if(!S.auto)return;S.auto=0;drop()}

// ---- マウス・タッチ・キー ----
const ray=new T.Raycaster(),mp=new T.Vector2(),pl=new T.Plane(V(0,1,0),-BT),ptr=new Map(),tmp=V(0,0,0);let down=null,pinch=0,hover=null,lastE=null,pk='';
const toPx=(p,r)=>{tmp.copy(p);tmp.y+=Y0;tmp.project(cam);return[(tmp.x+1)/2*r.width,(1-tmp.y)/2*r.height]};
function aimAt(e){if(so&&solAim(e))return;lastE={clientX:e.clientX,clientY:e.clientY};const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;mp.set(mx/r.width*2-1,1-my/r.height*2);ray.setFromCamera(mp,cam);
 const p=ray.ray.intersectPlane(pl,V(0,0,0)),probe=S.tool==='tester';if(S.auto)return;S.hole=null;
 if(p&&S.held&&S.held.k==='usb'){const q=usbAt();if(q&&Math.hypot(q.x-p.x,q.z-p.z)<1.7)S.hole='usb'}
 else if(p&&holdE()){const c=Models.ESPC;if(Math.abs(p.x-c.x)<4.2&&p.z<-3&&p.z>c.z-3)S.hole='esp'}
 else if(p&&(S.held||probe)){let bd=SET.snap;if(espC()){const y=H.E1.y+Y0,t=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-y),V(0,0,0));if(t)for(let i=1;i<39;i++){const q=H['E'+i],d=Math.hypot(q.x-t.x,q.z-t.z);if(d<bd){bd=d;S.hole='E'+i}}}if(!S.hole)for(const k in H){if(k[0]==='E')continue;const q=H[k],d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;S.hole=k}}}
 if(p&&(S.held||S.tool)){p.x=Math.max(-18,Math.min(20,p.x));p.z=Math.max(-10,Math.min(13,p.z));if(S.hole){const q=hp(S.hole);p.x=q.x;p.z=q.z}S.aim=p}
 if(SL){hover=null;S.hole=null;return tipOff()}
 if(S.tool==='board'){hover=null;bAim();tipOff();cv.style.cursor='grabbing';return}
 if(S.tool==='part'){hover=null;mAim();tipOff();cv.style.cursor='grabbing';return}
 // つかむ相手：直接当たった物 → 近くにある線や部品
 hover=null;const ah=!S.held&&!S.tool&&far()&&ray.intersectObjects([area,...pickables.filter(o=>o.userData.app)],true)[0];if(ah){let o=ah.object;while(o&&!o.userData.app)o=o.parent;hover=o}
 else if(!S.held&&!probe){const up=o=>{while(o&&!(o.userData.sheet||o.userData.pick||o.userData.cell||o.userData.tool||o.userData.comp||o.userData.lead||o.userData.usb||o.userData.app||o.userData.part||o.userData.madeBin||o.userData.board))o=o.parent;return o},own=S.tool?[]:pickables.filter(o=>!o.userData.held).concat(MADE.length?isP()?pcbFront:bbMesh:[]);
  const hit=ray.intersectObjects([...own,...partsG.children],true)[0],o=hit&&up(hit.object);
  const dir=o&&(o.userData.comp||o.userData.lead)?o:null,b0=batC();let bd=SET.grab;if(dir){hover=dir;bd=5}else if(o&&o.userData.part&&!(BX&&BX.o===o)){hover=o;bd=0}/* まだ挿していない電池の線を優先 */for(const g of partsG.children){const l=g.userData.lead,wt=l&&!(b0&&b0[l])?.35:1;for(const q of g.userData.pts){const[a,b]=toPx(q,r),px=Math.hypot(a-mx,b-my),d=px*wt;if(px<SET.grab&&d<bd){bd=d;hover=g}}}if(!hover)hover=o||null
  if(S.tool&&hover&&!hover.userData.c)hover=null}
 let t='';if(S.hole==='usb')t='USBの差し込み口';else if(S.hole==='esp')t='ESP32の台';else if(S.hole){t=S.hole[0]==='E'?Circuit.EN[S.hole.slice(1)-1]:/^[a-j]/.test(S.hole)?`${S.hole.slice(1)}列・${S.hole[0]}`:Circuit.place(node(S.hole));if(probe){const s=(S.r.v[node(S.hole)]||0).toFixed(2);t+=`：${s}V`;Models.setLcd(s)}}
 else if(hover){const u=hover.userData,c=u.c;t=c?nm(c.k,c.v):u.label;if(c){const i=Math.abs(S.r.i[c.id]||0);if(c.k==='servo')t+=c.v===1?`（1分間に${Math.round(Math.abs(c.sp||0))}回転）`:`（${Math.round(c.ang??90)}°）`;else if(c.k==='tmp')t+=`（${ENV.t.toFixed(1)}℃）`;else if(c.k==='dht')t+=`（${ENV.t.toFixed(1)}℃・${Math.round(ENV.h)}％）`;else if(isR(c)&&S.x.tc)t+=`（チップは約${(ENV.t+3.2).toFixed(1)}℃）`;else if(i>1e-5)t+=`（${Circuit.ma(i)}）`}if(S.tool)t=CUT.includes(c.k)&&!c.cut?t+'の足を切る':t;else if(c&&c.k==='btn')t+='：押す（はずすのは右クリック）'}
 const tip=$('#tip');tip.style.display=t?'block':'none';tip.textContent=t;tip.style.left=Math.max(0,Math.min(mx,r.width-tip.offsetWidth-24))+'px';tip.style.top=Math.max(46,my)+'px';cv.style.cursor=hover||S.hole?'pointer':'default'}
const orbit=(dx,dy)=>{const k=.007*SET.rot;goal.y=cur.y=Math.max(-1.25,Math.min(1.25,cur.y-dx*k));goal.p=cur.p=Math.max(.12,Math.min(1.42,cur.p-dy*k));tipOff()};
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{cv.focus({preventScroll:true});ptr.set(e.pointerId,e);cv.setPointerCapture(e.pointerId);pinch=0;if(ptr.size>1){S.press=0;down={m:'multi'};return}
 if(so)return solDown(e);
 aimAt(e);down={x:e.clientX,y:e.clientY,m:'click',right:e.button===2};if(S.auto){down.m='stop';return}
 const c=hover&&!S.held&&!S.tool&&hover.userData.c;down.t=performance.now();if(c&&!down.right)if(c.k==='tmp'||c.k==='dht')down.warm=c.k;else if(isR(c)&&S.x.tc)down.warm='tmp';if(c&&c.k==='btn'&&!down.right){down.m='press';S.press=c.id;S.btnAt={id:c.id,t:performance.now()+1e9}}});
cv.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId);if(!o||!down)return aimAt(e);const dx=e.clientX-o.clientX,dy=e.clientY-o.clientY;ptr.set(e.pointerId,e);
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pinch)zoom(pinch/d);pinch=d;return}
 lastE={clientX:e.clientX,clientY:e.clientY};if((down.m==='click'||down.m==='sol')&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)down.m='orbit';
 if(down.m==='orbit'){if(S.held||S.tool)aimAt(e);orbit(dx,dy);cv.style.cursor='grabbing'}});
const up=e=>{ptr.delete(e.pointerId);const d=down;if(ptr.size)return;down=null;S.press=0;if(so&&d&&(d.m==='sol'||d.m==='feed'))return solUp(e,d);if(!d||e.type==='pointercancel')return;
 if(d.m==='press'&&S.btnAt)S.btnAt.t=performance.now();if(d.m==='stop')return stopDemo();if(d.m==='orbit')return aimAt(e);if(d.m==='click'){if(d.warm&&performance.now()-d.t>350)return ui();click(e)}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{tipOff();if(!down)hover=null});
cv.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?e.deltaY*30:e.deltaY,d=Math.max(-160,Math.min(160,u))*(e.ctrlKey?.014:.0032)*SET.zoom;aimAt(e);const p=ray.ray.intersectPlane(pl,V(0,0,0));zoom(Math.exp(Math.max(-.6,Math.min(.6,d))),p)},{passive:false});
let hid=null;// Hキーで隠した物
function undo(){if(S.auto)return stopDemo();if(PH||BH)return drop();if(!S.hist.length)return;if(S.held||S.tool)drop();S.comps=JSON.parse(S.hist.pop());S.note=null;sync()}
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('#bkW,#cmode'))return;if(e.key==='Escape'){if(!$('#sheet').hidden)return openSheet(false);if(!$('#shop').hidden)return openShop(false);if(!$('#head').hidden)return openHead(false);if(!$('#made').hidden)return openMade(false);if(!$('#tray').hidden)return openTray(null);if(!$('#chal').hidden)return openChal(false);if(menuOn())return openMenu(false)}if(!$('#chal').hidden||!$('#made').hidden||!$('#tray').hidden||!$('#sheet').hidden||!$('#shop').hidden||(e.target.matches('input,select,textarea')&&e.key!=='Escape'))return;const k=e.key.toLowerCase();
 if(so){if(k==='escape')so.cur?lift():closeSolder();else if(k===' '&&!e.target.closest('button')){e.preventDefault();if(so.cur&&!so.auto)so.feed=true}return}
 if(k==='escape'){if(!$('#set').hidden)return openSet(false);if(atPc())return view('hand');S.auto?stopDemo():drop()}
 else if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo()}else if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 else if(k==='e'||e.code==='KeyE'){if(S.auto)return stopDemo();if(PH)return mPut();if(BH)return bPut();if(S.held||S.tool)return drop();if(lastE)aimAt(lastE);if(hover)grab(hover);else note('つかみたい物にカーソルを合わせて、Eキーを押します')}
 else if(k==='h'||e.code==='KeyH'){if(memoOn()||SET.dock||SET.views){hid={dock:SET.dock,views:SET.views,...(free()?{}:{memo:SET.memo})};panels({dock:0,views:0,...(free()?{}:{memo:0})})}else{panels({dock:1,...(free()?{}:{memo:1}),...hid});hid=null}}
 else if(k==='r'||e.code==='KeyR')turn();
 else if(k===' '&&!e.target.closest('button')){e.preventDefault();const b=S.comps.find(c=>c.k==='btn');if(b)S.press=b.id}});
addEventListener('keyup',e=>{if(e.key===' '){S.press=0;if(so)so.feed=false}});addEventListener('blur',()=>S.press=0);

// ---- ボタン・設定 ----
{const find=b=>PARTS.find(p=>p.key===b.dataset.k),lead=p=>{if(p.k==='lead'){const g=leads.find(g=>g.userData.lead===p.v);if(g)return grab(g)}take(p,p.at)};
$('#parts').addEventListener('click',e=>{if(e.target.id==='more'){S.all=!S.all;return ui()}const b=e.target.closest('[data-k]');if(!b)return;stopDemo();lead(find(b));b.blur()})}
$('#drop').onclick=()=>S.auto?stopDemo():S.tool==='part'?mStow():!S.held&&!S.tool&&capOk()?view(S.view==='face'?'board':'face'):drop();$('#undo').onclick=undo;$('#demo').onclick=demo;
const ACT={'ページを開く':()=>webOpen('/'),'ラジコンを組み立てる':()=>toCar(),'指であたためる':()=>heat('tmp'),'息をふきかける':()=>heat('dht'),'部品を選ぶ':()=>openTray(SET.tray.indexOf(''),pickW),'向きを変える':turn,'基板を入れる':()=>boardInto(lastO),'たおす':()=>mTurn('f'),'回す':()=>mTurn('r'),'3D設計を開く':()=>toCad(S.mid),'かさを持つ':jTake,'つまみを持つ':jTake,'棒を持つ':jTake,'まとめて切る':()=>cut(S.comps),'次のチャレンジへ':()=>{const n=Missions.ORDER[Missions.ORDER.indexOf(S.mid)+1];n?go(n):openChal(true)},'図面を見る':()=>{openCode(false);setPin(true)},'プログラムを開く':()=>openCode(true),'USBケーブルを持つ':usbTake,'部屋の照明':()=>$('#lamp').click(),'作業マットへ':()=>view('hand'),'ボタンをはずす':()=>{const g=partsG.children.find(g=>g.userData.comp===S.btnAt.id);S.btnAt=null;if(g)grab(g)}};
$('#act2').onclick=()=>ACT[S.act2]&&ACT[S.act2]();

// ---- 印刷した部品：箱から出す・持つ・置く・しまう（実寸） ----
const MADE=[],MS=.05,matBox={x0:-13.2,x1:16.8,z0:-6.8,z1:14.8};let madeBin=null,hm0=null,PH=null;// PH=いま持っている部品
const mObj=id=>MADE.find(o=>o.userData.part===id);
function mSpawn(m){const g=Made.geo(m),o=new T.Group(),b=new T.Mesh(g,Made.mat(m));b.scale.setScalar(.1);b.castShadow=b.receiveShadow=true;o.add(b);Object.assign(o.userData,{part:m.id,m,label:`${m.n}（${Made.size(m)}）`,tri:Made.tris(m),b});sc.add(o);MADE.push(o);pickables.push(o);return o}
function mPose(o,p){const u=o.userData;u.p={...p};u.b.quaternion.copy(Made.quat(p.r,p.f));o.position.set(p.x,0,p.z);o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(u.b);u.lo=b.min.y;u.half=[(b.max.x-b.min.x)/2,(b.max.y-b.min.y)/2,(b.max.z-b.min.z)/2]}
const mGone=o=>{JN=JN.filter(j=>j.o!==o);sc.remove(o);o.userData.b.geometry.dispose();MADE.splice(MADE.indexOf(o),1);pickables.splice(pickables.indexOf(o),1)};
const mAdd=(M,g,on,ax)=>g.traverse(q=>{if(!q.isMesh||!q.visible||on&&q.userData.off||ax&&q.userData.ax||!q.geometry.attributes.position)return;q.updateWorldMatrix(true,false);const a=q.geometry.attributes.position,x=q.geometry.index,n=x?x.count:a.count,t=new Float32Array(n*3);for(let i=0;i<n;i++){const k=x?x.getX(i):i;t[i*3]=a.getX(k);t[i*3+1]=a.getY(k);t[i*3+2]=a.getZ(k)}Made.raise(M,t,q.matrixWorld)});
// 机の上の高さ（置いてある物を全部のせる）。skipの部品は数えない。ax=1：つまみの軸とサーボの羽根を数えない、2：マットと基板だけ
function mMap(skip,ax){const M=Made.map(-30,-24,30,20,MS,.02),B=matBox;const put=(x0,z0,x1,z1,y)=>{for(let r=Math.floor((z0-M.z0)/MS);r<(z1-M.z0)/MS;r++)for(let c=Math.floor((x0-M.x0)/MS);c<(x1-M.x0)/MS;c++)if(M.a[r*M.w+c]<y)M.a[r*M.w+c]=y};put(B.x0,B.z0,B.x1,B.z1,YM);
 const add=g=>mAdd(M,g,0,ax);if(ax===2){add(isP()?pcbFront:bbMesh);return M}
 if(BX&&BX.o!==skip){const o=BX.o;o.updateMatrixWorld(true);Made.raise(M,o.userData.tri,o.userData.b.matrixWorld)}
 add(isP()?pcbFront:bbMesh);add(partsG);if(trayMcu.visible)add(trayMcu);if(espC())add(standG);for(const g of mFix)add(g);
 for(const o of[...MADE].filter(o=>o!==skip&&!(BX&&BX.o===o)&&o.userData.p).sort((a,b)=>a.position.y-b.position.y)){if(o.userData.p.j!==1)mSettle(o,M);Made.raise(M,o.userData.tri,o.userData.b.matrixWorld)}return M}
let mFix=[];
function mY(o,M){o.position.y=0;o.updateMatrixWorld(true);const y=Made.rest(M,o.userData.tri,o.userData.b.matrixWorld);return y<-1e3?.02-o.userData.lo:y}
function mSettle(o,M){o.position.y=mY(o,M);o.updateMatrixWorld(true)}
const mSave=()=>{for(const o of MADE)if(o.userData.p&&(!PH||PH.o!==o))Made.set(o.userData.part,{...o.userData.p,y:o.position.y,...(BX&&BX.o===o?{b:1}:{}),...(o.userData.at&&Object.keys(o.userData.at).length?{at:o.userData.at}:{})})};
const mClamp=p=>{p.x=Math.max(-22,Math.min(24,p.x));p.z=Math.max(-20,Math.min(15,p.z));return p};
// 空いている所をさがす（作業マットの手前から）
function mFree(o){if(o.userData.p.j){delete o.userData.p.j;o.rotation.y=0;JN=JN.filter(j=>j.o!==o)}const M=mMap(o);let best=null,bd=9e9;for(let z=-5;z<=12.5;z+=1)for(let x=-14;x<=6;x+=1){const[hx,,hz]=o.userData.half;if(x+hx>6.4||z+hz>14.6||x-hx<-18)continue;const d=Math.hypot(x-.5,z-7.5)+(z+hz>10?20:0);if(d>=bd)continue;mPose(o,{...o.userData.p,x,z});if(mY(o,M)+o.userData.lo<=YM+.01){bd=d;best={x,z}}}mPose(o,{...o.userData.p,...(best||{x:.5,z:9})});mSettle(o,M)}
function madeInit(){{const b=new T.Group(),k=Models.M('#5b7f95',.6);for(const[w,h,d,x,y,z]of[[11,.3,8,0,.15,0],[11,3,.3,0,1.5,3.85],[11,3,.3,0,1.5,-3.85],[.3,3,8,5.35,1.5,0],[.3,3,8,-5.35,1.5,0]])Models.box(b,w,h,d,k,x,y,z);const l=Models.mesh(new T.PlaneGeometry(8.4,1.7),Models.label('作った部品',460,92,{s:60}),0,1.6,4.02,b);l.castShadow=false;b.position.set(-21.5,0,-12);b.rotation.y=.25;const h=new T.Mesh(new T.BoxGeometry(11,3.4,8));h.visible=false;h.position.y=1.6;b.add(h);b.userData={madeBin:1,label:'作った部品の箱'};sc.add(b);pickables.push(b);madeBin=b}
 let nw=null;for(const m of Made.list())if(m.o){const o=mSpawn(m);if(m.o==='new'){mPose(o,{x:0,z:9,r:0,f:0});nw=o}else{mPose(o,{...mClamp({x:+m.o.x||0,z:+m.o.z||0,r:m.o.r|0,f:m.o.f|0}),...(m.o.j?{j:m.o.j}:{})});o.position.y=+m.o.y||0;if(m.o.at&&typeof m.o.at==='object')o.userData.at=m.o.at}}
 {const m=Made.list().find(m=>m.o&&m.o.b),o=m&&mObj(m.id),f=o&&fitOf(o);if(f){if(f.ok)boxIn(o,f);else mFree(o)}}if(nw)mFree(nw);joinUp();if(MADE.length){mMap(null);mSave()}mUi();return nw}
function mUi(){jList();const n=Made.list().length;madeBin.userData.n=n;madeBin.visible=!!n;$('#madeB').hidden=false}
const mShow=o=>{S.flash={t:performance.now(),pos:o.position.clone().setY(o.position.y+o.userData.half[1]),holes:[],obj:o}};
function mOut(id){const m=Made.list().find(m=>m.id===id);if(!m||mObj(id))return;stopDemo();drop();const o=mSpawn(m);mPose(o,{x:0,z:9,r:0,f:0});mFree(o);mSave();mUi();if(S.view!=='hand')view('hand');mShow(o);const f=fitOf(o).ok;if(f)lastO=o;note('作った部品を、机に置きました',f?`${bdName()}が入る大きさです。${inBox()}`:'クリックで持ち、もう一度クリックで置きます。','',f?'基板を入れる':'')}
const inBox=()=>BX?`今は「${BX.o.userData.m.n}」に入っています。`:'';// 基板がほかのケースに入っているとき、ボタンで入れかえられる
function mTake(o){if(PH||SL)return;letGo();putTool();S.note=null;const u=o.userData,bx=!!BX&&BX.o===o;if(bx){unbox();sync()}PH={o,bx,old:{...u.p},y:o.position.y,y0:o.position.y,off:null};if(u.p.j){const y=o.position.y,a=u.p.j===1?Math.round(o.rotation.y/Math.PI*4):0;o.rotation.y=0;delete u.p.j;mPose(o,{...u.p,r:(u.p.r+a+16)%8});o.position.y=y}S.tool='part';u.held=true;joinUp();PH.to=jTo().find(t=>t.k===mis().job);setPose('pinch');tipOff();S.aim=V(o.position.x,BT,o.position.z);hm0=mMap(o);if(lastE)mAim();handR.from=null;ui()}
// 置く場所：近くにある物の真ん中へ吸い付く
// カーソルが、箱の口（いちばん上）の上にあるか。背の高い箱は、机の高さではかると、見た目より奥にずれる
const overTop=(k,off)=>{const u=k.userData,t=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-(k.position.y+u.lo+u.half[1]*2)),V(0,0,0));return!!t&&Math.abs(t.x+off[0]-k.position.x)<u.half[0]&&Math.abs(t.z+off[1]-k.position.z)<u.half[2]};
function mAim(){const p=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-YM),V(0,0,0));if(!p||!PH)return;const o=PH.o,u=o.userData;if(!PH.off)PH.off=[u.p.x-p.x,u.p.z-p.z];const q=mClamp({...u.p,x:p.x+PH.off[0],z:p.z+PH.off[1]});o.rotation.y=0;if(jAim(o,q))return;
 PH.snap=null;let bd=1;/* 同じ大きさのケースには、少し遠くからでも吸い付く（背の高いケースは、見た目の位置がずれるため） */const same=k=>{const a=k.userData.half,b=u.half;return Math.abs(a[0]-b[0])<.3&&Math.abs(a[2]-b[2])<.3},wide=k=>{const a=k.userData.half;return same(k)?Math.max(.9,Math.min(a[1]*2.3+.5,Math.min(a[0],a[2])*1.9)):.9};for(const[x,z,n,r]of[[0,0,'基板',.9],...MADE.filter(k=>k!==o).map(k=>[k.position.x,k.position.z,k.userData.m.n,wide(k)])]){const d=Math.hypot(q.x-x,q.z-z)/r;if(d<bd){bd=d;PH.snap={x,z,n}}}{const k=MADE.find(k=>k!==o&&same(k)&&overTop(k,PH.off));if(k)PH.snap={x:k.position.x,z:k.position.z,n:k.userData.m.n}}if(PH.snap){q.x=PH.snap.x;q.z=PH.snap.z}
 mPose(o,q);PH.y=mY(o,hm0);o.position.y=PH.y+.7;S.aim=V(q.x,BT,q.z)}
function mTurn(k){if(!PH)return;const u=PH.o.userData;mPose(PH.o,{...u.p,...(k==='f'?{f:(u.p.f+1)%6}:{r:(u.p.r+1)%8})});PH.y=mY(PH.o,hm0);PH.o.position.y=PH.y+.7;PH.jt=PH.j?PH.jt:0;if(lastE)mAim();ui()}
function mPut(){const h=PH;if(!h)return;PH=null;S.tool=null;h.o.userData.held=false;if(h.j)return jPut(h);h.o.rotation.y=0;h.o.position.y=h.y;mMap(null);joinUp();mSave();tipOff();handR.dip=performance.now();{const j=JN.find(j=>j.o===h.o);if(j)return jNote(j)}const on=h.y+h.o.userData.lo>YM+.05;if(on&&BX&&topOf(BX.o)===h.o){if(!h.snap&&Math.hypot(h.o.position.x-BX.o.position.x,h.o.position.z-BX.o.position.z)>.05)return note('ふたが、ずれてのっています','もう一度持って、箱のまん中に近づけると、ぴったり合います。','bad');const M=Made.map(-30,-24,30,20,MS,.02);Made.raise(M,BX.o.userData.tri,BX.o.userData.b.matrixWorld);const p=h.o.position.y,y=mY(h.o,M),g=p-y;for(const c of partsG.children)if(c.userData.c)mAdd(M,c,true);const hit=mY(h.o,M)-y>.05;h.o.position.y=p;h.o.updateMatrixWorld(true);return g>.05?note(`ふたが、${mm(g)}浮いています`,hit?'基板の部品に当たっています。ケースのかべを高くするか、足を切って低くします。':'電池・USB・サーボの線に当たっています。ケースのかべに穴を開けると、線を通せます。','bad'):note('ケースの上に、のせました','中の基板には当たっていません。','good')}
 if(!on&&!BX){const f=fitOf(h.o);if(f.cup&&h.o.userData.half[1]>.5){lastO=h.o;return f.ok?note('置きました',`このケースには、${bdName()}が入ります。`,'','基板を入れる'):note('置きました',`${bdName()}を入れるには、${fitText(f)}`)}}
 note(h.snap&&on?`${h.snap.n}の真ん中に合わせて、のせました`:on?'ほかの物の上に、のせました':'置きました','クリックすると、また持てます。')}
function mBack(){const h=PH;if(!h)return;PH=null;S.tool=null;h.o.userData.held=false;h.o.rotation.y=0;mPose(h.o,h.old);if(h.old.j===1)h.o.position.y=h.y0;if(h.bx){h.o.position.y=YM-h.o.userData.lo;return boxIn(h.o,fitOf(h.o))}joinUp();mMap(null);mSave()}
function mStow(){const h=PH;if(!h)return;PH=null;S.tool=null;mGone(h.o);Made.set(h.o.userData.part,null);mMap(null);mSave();mUi();tipOff();note('作った部品の箱に、しまいました','左奥の箱か、メニューの「作った部品」から、また出せます。')}
let mAsk=0;function drawMade(){const L=Made.list();const[w,d]=bdSize(),bi=o=>o&&!(BX&&BX.o===o)&&fitOf(o).ok;$('#madeD').innerHTML=`<p class="bdz"><b>今の基板：横${w*10}×奥行き${d*10}×高さ${Math.ceil(bdTop()*10)}mm</b>（のせた部品をふくむ）<br>ケースの内側は、横${w*10+1}×奥行き${d*10+1}mm以上にすると、ゆとりをもって入ります。</p>`+(L.length?L.map(m=>`<div class="mr"><i style="background:${/^#[0-9a-f]{6}$/i.test(m.c)?m.c:'#888'}"></i><div><b></b><small>${mAsk===m.id?'捨てますか？ 元に戻せません。':Made.size(m)+'　'+(m.lz?({ply:'シナ合板',mdf:'MDF',acr:'アクリル',card:'段ボール'}[m.lz.m]||'板')+'　':'')+(m.o?BX&&BX.o===mObj(m.id)?'基板が入っています':'机に出ています':'箱の中')}</small></div>${mAsk===m.id?`<button data-d="${m.id}" class="red">捨てる</button><button data-n="1">やめる</button>`:`${bi(mObj(m.id))?`<button data-b="${m.id}">基板を入れる</button>`:''}${m.o?`<button data-i="${m.id}">箱にしまう</button>`:`<button data-o="${m.id}">机に出す</button>`}<button data-q="${m.id}">捨てる…</button>`}</div>`).join(''):'<p>まだありません。パソコンで設計して、3Dプリンタで印刷するか、レーザー加工機で切ると、ここに入ります。</p>');$('#madeD').querySelectorAll('.mr b').forEach((e,i)=>e.textContent=L[i].n)}
function openMade(o){if(o){stopDemo();drop();mAsk=0;drawMade()}$('#made').hidden=!o;tipOff();if(o)$('#madeX').focus({preventScroll:true})}
$('#madeB').onclick=()=>{openMenu(false);openMade(true)};$('#madeX').onclick=()=>openMade(false);$('#made').onclick=e=>{if(e.target===e.currentTarget)return openMade(false);const d=e.target.dataset;if(d.o){openMade(false);return mOut(+d.o)}if(d.b){openMade(false);return boardInto(mObj(+d.b))}if(d.q)mAsk=+d.q;else if(d.n)mAsk=0;else if(d.i||d.d){const id=+(d.i||d.d),o=mObj(id);if(o&&BX&&BX.o===o){unbox();sync()}if(o)mGone(o);if(d.d)Made.del(id);else Made.set(id,null);mAsk=0;mMap(null);mSave();mUi()}else return;drawMade()};

// ---- 印刷した部品を、回路の部品に取り付ける（LEDにかぶせる・可変抵抗の軸に差す・サーボの羽根にのせる） ----
// JN＝今、付いている部品。jOwn＝今のお題に使える、印刷した部品の番号。置き方のp.j：1＝軸や羽根といっしょに回る、2＝かぶせてある
let JN=[],jOwn=[],flM=null,flK='';const jSuit=new Map(),JK={led:'led',pot:'pot',horn:'servo'},jN=()=>Missions.JOB[mis().job]||{n:'部品',to:''},r1=v=>(Math.round(v*100)/10).toFixed(1);
const jOk=(m,k)=>{if(m.lz&&k==='led')return 0;const q=m.id+k;if(!jSuit.has(q)){const f=Join[k](Made.tris(m));jSuit.set(q,!f?0:k==='led'?f.roof?f.in:0:+f.ok)}return jSuit.get(q)};
const jCan=()=>{const h=mis().job==='led'&&(jTo().find(t=>t.k==='led')||{h:Join.LED.top}).h-.02;return jOwn.filter(q=>h===false||q.v>=h).map(q=>q.id)};// 今のLEDの高さで使える物（足を切ると、低いかさも使える）
let jRun=0;const jList=()=>{const k=mis().job,n=++jRun,L=k?Made.list():[];jOwn=[];const go=()=>{if(n!==jRun)return;const t=performance.now();while(L.length&&performance.now()-t<50){const m=L.shift(),v=jOk(m,k);if(v)jOwn.push({id:m.id,v})}if(L.length)setTimeout(go,0)};go()};// 数が多くても止まらないように、少しずつ調べる
// 取り付けられる相手（机の上の場所）。led：根もと・先までの高さ、pot：軸の先、horn：羽根の下
const jTo=()=>{const L=[],w=W.position;for(const g of partsG.children){const u=g.userData,c=u.c;if(!c||!u.box)continue;const p=u.box.position,a=u.ax;
 if(c.k==='led'){if(u.glow&&!u.eye)L.push({k:'led',c,g,x:p.x+w.x,y:p.y+w.y,z:p.z+w.z,h:p.y+.81-Models.BT})}else if(a)L.push({k:'pot',c,g,x:a.x+w.x,y:a.y+w.y,z:a.z+w.z});else if(c.k==='servo'&&u.horn&&!Models.HEAD.on)L.push({k:'horn',c,g,x:p.x+.55+w.x,y:p.y+2.86+w.y,z:p.z+w.z})}return L};
const jPos=t=>V(t.x,t.y-Y0+{led:.95,pot:.15,horn:.45}[t.k],t.z);// 矢印を出す場所（相手の真上）
const jFit=(o,t,p=o.userData.p)=>{const u=o.userData,k=[t.k,p.r,p.f,t.k==='led'?t.h.toFixed(2):''].join();u.jc??={};return k in u.jc?u.jc[k]:u.jc[k]=Join[t.k](u.tri,p.r,p.f,t.h)};
const jP=o=>{const u=o.userData,k=u.p.r+'/'+u.p.f;if(u.tk!==k){u.tk=k;u.tp=Join.turn(u.tri,u.p.r,u.p.f)}return u.tp};
const flat=()=>{const k=[isP(),W.position.x,W.position.y,W.position.z].join();if(k!==flK){flK=k;flM=mMap(null,2)}return flM};
const rise=(o,M)=>{const y=o.position.y,v=mY(o,M);o.position.y=y;o.updateMatrixWorld(true);return v};// 置いたときの高さ（場所は動かさない）
// 軸や羽根の回転に合わせて回す
function jTurn(o,t,f,d){const a=t.k==='pot'?t.g.userData.knob.rotation.y:f.a-Math.PI/2+t.g.userData.horn.rotation.y,c=Math.cos(a),s=Math.sin(a);o.rotation.y=a;o.position.x=t.x+(d?d.x:0)-(f.x*c+f.z*s);o.position.z=t.z+(d?d.z:0)-(f.z*c-f.x*s)}
// 相手に合わせた置き方と高さ。turnなら、まわりの線をよける向きも探す
function jSeat(o,t,p,turn){const u=o.userData,f=jFit(o,t,p),at=(r,g)=>({...p,x:t.x-g.x,z:t.z-g.z,r,f:g.f});if(!f||(t.k==='led'?!f.roof:!f.ok))return null;
 if(t.k==='led'){let b=null;for(const d of turn?[0,2,-2,4,1,-1,3,-3]:[0]){const r=(p.r+d+8)%8,g=jFit(o,t,{...p,r});if(!g||!g.roof)continue;const q=at(r,g);mPose(o,q);const y=mY(o,hm0),gap=y-mY(o,flat());if(!b||gap<b.gap-.05)b={t,f:g,p:q,y,gap};if(gap<.1)break}return b}
 const q=at(p.r,f);mPose(o,q);const top=t.k==='pot'?t.y:t.y+Join.HORN.top,y=Math.max(mY(o,PH.ax??=mMap(o,1))+u.lo,top-f.dep);return{t,f,p:q,y:y-u.lo,gap:y-top+f.dep}}
function jAim(o,q){PH.j=PH.no=null;let t=null,bd=99;if(BX&&BX.o===o)return false;
 // 相手の根もとを指しても、先を指しても吸い付くように、高さを変えて近さを調べる。カーソル・部品のまん中・穴やくぼみの、どれかが近ければよい。合う相手と、お題の相手を先に選ぶ
 const job=mis().job,cs=y=>{const p=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-y),V(0,0,0));return p?[p.x,p.z]:[99,99]};
 for(const k of jTo()){const f=jFit(o,k,q),ok=!!f&&(k.k==='led'?f.roof&&(f.rad>=.6||f.in>=k.h-.02):f.ok),fx=f?f.x:0,fz=f?f.z:0,D=(x,z)=>Math.hypot(x-k.x,z-k.z);let d=D(q.x+fx,q.z+fz);for(const y of[k.y,k.y+(k.k==='led'?.45:0)]){const[x,z]=cs(y),a=x+PH.off[0],b=z+PH.off[1];d=Math.min(d,D(x,z),D(a,b),D(a+fx,b+fz))}if(d>=2.4)continue;const v=d+(ok?0:1)+(!job||k.k===job?0:.8);if(v<bd){bd=v;t=k}}if(!t){PH.jt=0;return false}
 const s=jSeat(o,t,q,PH.jt!==t.c.id);PH.jt=t.c.id;if(!s){if(t.k===mis().job)PH.no=jWhy(t.k,jFit(o,t,q));mPose(o,q);return false}
 PH.j=s;PH.snap=null;mPose(o,s.p);PH.y=s.y;o.position.y=s.y+.7;if(t.k!=='led')jTurn(o,t,s.f);S.aim=V(t.x,BT,t.z);return true}
// 付かない理由
const jWhy=(k,f)=>k==='pot'?!f?'軸を差す穴が、見つかりません。裏に、直径6.2mmの穴を開けます。':f.rad<.297?`穴の直径が${(f.rad*20).toFixed(1)}mmで、軸（6mm）より小さいので、入りません。`:f.rad>.322?`穴の直径が${(f.rad*20).toFixed(1)}mmで、軸（6mm）より大きいので、空回りします。`:`穴の深さが${r1(f.dep)}mmしかなく、すぐに抜けます。`:k==='horn'?!f?'羽根が入るくぼみが、見つかりません。裏に、幅7.2mm・深さ3.2mmのくぼみを作ります。':f.dep<.298?`くぼみの深さが${r1(f.dep)}mmしかなく、羽根が入りきりません。`:'くぼみの大きさが、羽根に合っていません。':f&&f.few?'まわりのかべが少なく、LEDの光の半分以上が、そのまま出てしまいます。':'LEDにかぶせるには、下が開いていて、上がふさがった形にします。';
function jPut(h){const o=h.o,s=h.j;mPose(o,{...s.p,j:s.t.k==='led'?2:1});o.position.y=s.y;joinUp();mMap(null);if(s.t.k==='led')joinUp();mSave();tipOff();handR.dip=performance.now();const j=JN.find(j=>j.o===o);j?jNote(j,s.gap):note(`${o.userData.m.n}が、${Missions.JOB[s.t.k].to}に届いていません`,'ほかの物の上にのっています。先に、まわりの物をどけます。','bad')}
// お題を変えるときは、付いている部品を机のわきへよけておき、戻ってきたら、また付ける
function jLeave(){for(const j of[...JN]){const o=j.o,u=o.userData;u.at={...u.at,[S.mid]:{...u.p,y:o.position.y}};mFree(o)}}
function jBack(){let n=0;for(const o of MADE){const u=o.userData,a=u.at&&u.at[S.mid];if(!a||u.held)continue;delete u.at[S.mid];if(u.p.j||BX&&BX.o===o)continue;const was={...u.p},y=o.position.y;o.rotation.y=0;mPose(o,{x:a.x,z:a.z,r:a.r,f:a.f,j:a.j});o.position.y=a.y;joinUp();if(JN.some(j=>j.o===o))n++;else{mPose(o,was);o.position.y=y}}if(n){joinUp();mMap(null)}mSave()}
function jNote(j,g=0){const n=j.o.userData.m.n;if(j.k==='led'){if(!j.ok)return note(`かさが、${mm(j.gap)}浮いています`,j.f&&j.f.in<j.t.h+.02?`LEDの先（高さ約${Math.round(j.t.h*10)}mm）が、かさの天井（高さ${r1(j.f.in)}mm）に当たっています。ニッパーで足を短く切るか、かさを高くします。`:'下の線や部品に当たっています。向きを変えるか、線の場所を変えます。かさに、線を通す切り欠きを付ける方法もあります。','bad');
  if(j.T<.12)return note('このかさは、光が通りにくいです',`${lum(j.o)<.12?'色が暗いので':'かべが約'+r1(j.th/10)+'mmと厚いので'}、LEDがついても、あまり光りません。白い樹脂で、厚みを1mmくらいにすると、よく光ります。`,'bad');return note('LEDに、かさをかぶせました',Circuit.litN(live(),S.r)?'部屋の照明を消すと、光り方がよく分かります。':'LEDがつくと、中から光ります。','good','部屋の照明')}
 if(g>.3)return note(`${n}が、奥まで入っていません`,`まわりの部品か線に当たって、${mm(g)}浮いています。`,'bad');note(j.k==='pot'?'軸に、つまみを差しました':'羽根に、棒をのせました',j.k==='pot'?'可変抵抗を回すと、いっしょに回ります。':'サーボが動くと、いっしょに動きます。','good')}
const lum=o=>{const c=C(o.userData.m.c);return Math.max(c.r,c.g,c.b)};
function jCover(o,L){const u=o.userData,P=jP(o),q=L.filter(t=>t.k==='led'&&Math.abs(t.x-o.position.x)<u.half[0]&&Math.abs(t.z-o.position.z)<u.half[2]).filter(t=>{const y=t.y+.45-o.position.y;return y<P.hi[1]&&y>P.lo[1]-.6&&Join.shade(P.p,[t.x-o.position.x,y,t.z-o.position.z])>=.5});if(!q.length)return null;
 const t=q[0],f=jFit(o,t);if(!f||!f.roof)return null;/* 中に入れる所がない形は、上にのっているだけ */const gap=Math.max(0,o.position.y-rise(o,flat())),grip=!!f&&f.rad<=.345&&f.in>=.5,th=u.th??=Join.thick(u.tri);return{o,t,k:'led',f,L:q,gap,grip,th,T:Join.thru(u.m.c,th),ok:gap<.15||grip}}
// 付いているかを、今の場所から調べ直す
function joinUp(){if(!partsG)return;const L=jTo(),had=MADE.filter(o=>o.userData.p&&o.userData.p.j);if(had.some(o=>o.userData.p.j===2))mMap(PH&&PH.o);JN=[];
 for(const o of MADE){const u=o.userData;if(!u.p||u.held||BX&&BX.o===o)continue;let j=jCover(o,L);
  if(!j)for(const t of L){if(t.k==='led')continue;const f=jFit(o,t),yb=o.position.y+u.lo;if(!f||!f.ok||f.f!==u.p.f||Math.hypot(t.x-f.x-u.p.x,t.z-f.z-u.p.z)>.06)continue;if(t.k==='pot'?t.y-yb>.25&&t.y-yb<1.6:yb-t.y>-.3&&yb-t.y<.2){j={o,t,k:t.k,f};break}}
  if(!j&&u.p.j===1){o.rotation.y=0;o.position.x=u.p.x;o.position.z=u.p.z}if(j)u.p.j=j.k==='led'?2:1;else delete u.p.j;
  if(j){j.w=W.position.clone();j.at=o.position.clone();JN.push(j)}
  const b=u.b.material;if(j&&j.k==='led'){o.updateMatrixWorld(true);b.userData.G.value.copy(u.b.worldToLocal(V(j.t.x,j.t.y+.45,j.t.z)))}else b.emissiveIntensity=0}
 if(had.some(o=>!o.userData.p.j&&!o.userData.held)){mMap(null);mSave()}
 for(const t of L)if(t.k==='led')t.g.userData.glow.material.depthTest=!JN.some(j=>j.L&&j.L.includes(t));
 DR.k=null;const cv=JN.filter(j=>j.k==='led');S.x.cover=cv.some(j=>j.ok);S.x.knob=JN.some(j=>j.k==='pot');S.x.arm=JN.some(j=>j.k==='horn');S.in={};
 for(const g of partsG.children){const c=g.userData.c;if(c&&c.k==='ldr'){const p=g.userData.box.position,a=cv.find(({o})=>Math.abs(p.x+W.position.x-o.position.x)<o.userData.half[0]&&Math.abs(p.z+W.position.z-o.position.z)<o.userData.half[2]&&Join.shade(jP(o).p,[p.x+W.position.x-o.position.x,p.y+.15+W.position.y-o.position.y,p.z+W.position.z-o.position.z])>.5);if(a)S.in[c.id]=a}}S.x.ldrIn=Object.keys(S.in).length>0;jTick()}
// 毎こま：回す部品を回し、基板を持ち上げたらいっしょに動かす
function jTick(){for(const j of JN){const o=j.o,d=W.position.clone().sub(j.w),m=d.lengthSq()>1e-8;if(m||j.mv)o.position.copy(j.at).add(d);j.mv=m;if(j.k!=='led')jTurn(o,j.t,j.f,d)}}
// かさの中のLEDの光を、かさの色と厚みに合わせて見せる
const jC=C('#000'),jD=C('#000');function jGlow(dt){let gl=0;for(const j of JN){if(j.k!=='led')continue;const m=j.o.userData.b.material;let s=0;jC.setRGB(0,0,0);for(const t of j.L){const u=t.g.userData,q=u.q||0;if(q>.01){jC.add(jD.copy(u.glow.material.color).multiplyScalar(q));s=Math.max(s,q)}}
  m.emissive.copy(jC).multiply(m.color);m.emissiveIntensity=s?j.T*(1+13*(1-lamp)):0;gl=Math.max(gl,Math.min(1,s*j.T*3));for(const t of j.L){const g=t.g.userData.glow;g.material.opacity*=j.T*(.15+.3*(1-lamp));g.scale.multiplyScalar(2+2*(1-lamp))}/* 光のにじみを、かさのまわりに見せる */if(j.ok&&s>.15&&j.T>=.12&&lamp<.3){S.x.shT=(S.x.shT||0)+dt;if(S.x.shT>.6)S.x.shine=true}}
 S.gl=(S.gl||0)+(gl*(1-lamp)-(S.gl||0))*Math.min(1,dt*3);// 暗い部屋で光っている間は、明るさに目が慣れたように、まわりを暗く見せる
 S.lx={};for(const id in S.in||{}){const j=S.in[id],q=Math.max(0,...j.L.map(t=>t.g.userData.q||0)),v=Math.min(1,lamp*j.T*.5+q*1.2);S.lp??={};S.lp[id]=S.lx[id]=(S.lp[id]??v)+(v-(S.lp[id]??v))*Math.min(1,dt*14)}}
Missions.ext=(k,v)=>{const p=JN.some(j=>j.k===v&&j.ok!==false);return p||(k==='put'?false:jCan().length>0||k==='cad'&&!!cadQ.done[S.mid])};
const cadQ={done:{}};try{Object.assign(cadQ,JSON.parse(localStorage.cadQuiz||'{}'));cadQ.done??={}}catch(e){}
const lasQ={done:{}};try{Object.assign(lasQ,JSON.parse(localStorage.laserQuiz||'{}'));lasQ.done??={}}catch(e){}
const toCad=id=>{stopDemo();drop();save();location.href='cad.html#quiz='+id};
const toLas=id=>{stopDemo();drop();save();bdKeep();location.href='laser.html#quiz='+id};
// お題に使う部品を持つ（箱の中なら、机に出してから）
function jTake(){const L=jCan(),id=[...L].reverse().find(i=>mObj(i))??L[L.length-1];if(id==null)return toCad(S.mid);if(!mObj(id))mOut(id);S.note=null;const o=mObj(id);if(S.view!=='hand')view('hand');mTake(o);if(PH)PH.off=[0,0];/* ボタンで持ったときは、カーソルの所へ来る */return o}
// お手本の終わり：使える部品があれば、付けて見せる
function jAuto(){const k=mis().job;if(!k||JN.some(j=>j.k===k))return;const j=jN();if(!jCan().length)return note('回路は、ここまでです',`次は、パソコンで${j.n}を設計して、3Dプリンタで印刷します。`,'','3D設計を開く');const o=jTake(),t=o&&jTo().find(t=>t.k===k),s=t&&jSeat(o,t,o.userData.p,true);if(s){PH.j=s;mPut()}else drop()}
// お題の部品の手順で出す案内
const JS={led:'LEDの先まで、ブレッドボードから約22mmあります。中が見えないと光も通りません。白い樹脂で、かべの厚みは1mmくらいにします。',pot:'軸は、太さが6mmで、長さが約13mm出ています。穴は、印刷すると少し小さくなるので、直径6.2mmにします。',horn:'羽根は、根もとの幅が6.6mm、先の幅が3.4mm、長さが約20mm、ねじの頭までの高さが約3mmです。'};
const jSay=s=>{const j=Missions.JOB[s.v],t='次は：'+Missions.text(s);return s.k==='cad'?{t,s:JS[s.v],b2:'3D設計を開く'}:s.k==='prt'?{t,s:'設計の画面で「印刷する」を押すと、印刷準備へ進めます。印刷が終わると、この机に届きます。',b2:'3D設計を開く'}:{t,s:JN.some(q=>q.k===s.v)?`今は、${j.n}が浮いています。上の手順どおりか、確かめます。`:`${j.n}をクリックで持ち、${j.to}の上で、もう一度クリックします。`,b2:j.n+'を持つ'}};

// ---- 基板を持ち上げて、印刷したケースに入れる ----
// 基板は元の場所を基準に計算しているので、入れたあとはケースごと元の場所へすべらせる
const YM=.13,bdSize=()=>isP()?[8,5]:[8.3,5.5],bdName=()=>isP()?'ユニバーサル基板':'ブレッドボード';let BX=null,BH=null,SL=null,batM=null;const TR={t:0,b:0,m:0};// BX=入っている状態、BH=基板を持っている、SL=すべらせる途中
function wAt(x,y,z){W.position.set(x,YM+y,z);Models.OFF.set(x,y,z);Models.espMove(TR.m);if(batM)batM.position.set(Models.BATPOS.x-TR.b-x,-y,Models.BATPOS.z-z);jTick()}
function wires(){for(const g of partsG.children.filter(g=>g.userData.lead||g.userData.usb)){partsG.remove(g);g.traverse(m=>m.geometry&&m.geometry.dispose())}leads=[];const bat=batC(),hl=S.held&&S.held.k==='lead'?S.held.v:'';
 const X=Models.BATPOS.x;Models.BATPOS.x-=TR.b;for(const k of['a','b']){if(hl===k)continue;const h=bat&&bat[k],g=Models.batLead(k==='a',h?H[h]:null);Object.assign(g.userData,{lead:k,label:nm('lead',k)});partsG.add(g);leads.push(g)}Models.BATPOS.x=X;
 const m=mcuC();if((m||mis().mcu)&&!(S.held&&S.held.k==='usb'))partsG.add(Models.usbCable(m&&m.usb?tipOf(m):Models.usbTip(null),m&&m.usb,m&&m.usb&&isE(m)));
 // 基板だけが動いたとき、ESP32とその線を、机の上の元の場所に描き直す
 const k=Models.ESPC.toArray().map(v=>v.toFixed(3)).join();if(k!==espK){espK=k;for(const g of[...partsG.children]){const c=g.userData.c;if(!c||!isE(c)&&!onE(c))continue;partsG.remove(g);g.traverse(m=>m.geometry&&m.geometry.dispose());const n=model(c);Object.assign(n.userData,{comp:c.id,c});partsG.add(n)}}}
let espK='';
function setLift(l){Y0=YM+l;BT=Models.BT+Y0;wAt(0,l,0);if(!so)pl.constant=-BT}
// 大きいケースのときは、部品トレイ・電池・マイコンを外へよける
function room4(o){let t=0,b=0,m=0;Models.SVO.dz=o?Math.max(0,o.position.z+o.userData.half[2]+1-4.4):0;if(o){const u=o.userData,x=o.position.x,z=o.position.z;t=Math.max(0,x+u.half[0]+.5-6.5);b=Math.max(0,-6.4-(x-u.half[0]));m=Math.max(0,-4.5-(z-u.half[2]))}
 const d=t-TR.t;if(d){mFix[0].position.x+=d;for(const p of TRAY)p.at.x+=d;for(const c of mFix[0].children)if(c.userData.mid)c.userData.mid.x+=d}const e=m-TR.m;if(e)for(const v in trayMcus){trayMcus[v].position.z-=e;MCUP[v].at.z-=e}TR.t=t;TR.b=b;TR.m=m;Models.espMove(m)}
// 部品をのせた基板の高さ（電池とUSBの線は数えない）
function bdTop(){let y=Models.BT;const b=new T.Box3();for(const g of partsG.children)if(g.userData.c){g.updateMatrixWorld(true);g.traverse(q=>{if(q.isMesh&&!q.userData.off){b.setFromObject(q);y=Math.max(y,b.max.y-W.position.y)}})}return y}
// 入る向きと場所を求める（結果は、同じ部品・同じ向きなら使い回す）
function fitOf(o){const u=o.userData,[w,d]=bdSize(),k=[u.p.r,u.p.f,w].join();if(u.fk===k)return u.fv;const old={...u.p},y=o.position.y;let best=null;
 for(const r of[...new Set([Math.round(old.r/2)*2%8,(Math.round(old.r/2)*2+2)%8])]){mPose(o,{...old,r,x:0,z:0});o.position.y=-u.lo;o.updateMatrixWorld(true);const f=Made.fit(u.tri,u.b.matrixWorld,u.half,w,d);f.r=r;f.lack=f.cup?[Math.max(0,w-f.in[0]),Math.max(0,d-f.in[1])]:[9,9];if(!best||f.ok&&!best.ok||!best.ok&&!f.ok&&f.lack[0]+f.lack[1]<best.lack[0]+best.lack[1]-1e-6)best=f}
 mPose(o,old);o.position.y=y;o.updateMatrixWorld(true);u.fk=k;return u.fv=best}
const mm=v=>{const n=Math.round(v*100)/10;return(n<1?n.toFixed(1):Math.ceil(n-.05))+'mm'};
function fitText(f){if(f.ok)return'';if(!f.cup)return'中が空いたケースを、口を上にして置いてください。';const[a,b]=f.lack,[w,d]=bdSize();if(a<.02&&b<.02)return'中の出っぱりに当たります。または、かべが低すぎます。';return`${a>=.02?'横があと'+mm(a):''}${a>=.02&&b>=.02?'、':''}${b>=.02?'奥行きがあと'+mm(b):''}足りません。内側を ${w*10+1}×${d*10+1}mm 以上にすると、ゆとりをもって入ります。`}
const topOf=o=>MADE.find(k=>k!==o&&k.position.y+k.userData.lo>o.position.y+o.userData.lo+.1&&Math.abs(k.position.x-o.position.x)<k.userData.half[0]+o.userData.half[0]-.3&&Math.abs(k.position.z-o.position.z)<k.userData.half[2]+o.userData.half[2]-.3);
function bTake(){if(SL)return;letGo();putTool();S.note=null;BH={from:BX&&BX.o,o:null,off:null,px:0,pz:0,mv:0};if(BX)unbox();S.tool='board';setPose('pinch');tipOff();S.aim=V(0,BT,0);handR.from=null;hover=null;if(goal.d<fit(VIEWS.hand)*.9||S.view!=='hand'){view('hand');BH.mv=performance.now()+900}if(lastE)bAim();ui()}
function bAim(){const p=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-YM),V(0,0,0));if(!p||!BH)return;if(!BH.off||performance.now()<BH.mv)BH.off=[BH.px-p.x,BH.pz-p.z];else if(Math.hypot(...BH.off)>5)BH.off=BH.off.map(v=>v*.9);/* 視点が動く間は、その場に浮かせておく。そのあとは、カーソルへ寄せる */const q=mClamp({x:p.x+BH.off[0],z:p.z+BH.off[1]});let o=null,bd=9e9;for(const k of MADE){if(k.userData.p&&k.userData.p.j)continue;const h=k.userData.half,d=overTop(k,BH.off)?0:Math.hypot(k.position.x-q.x,k.position.z-q.z);if(d<Math.max(2.2,Math.min(h[0],h[2])*.8)&&d<bd&&!(topOf(k)&&!fitOf(k).ok)&&(fitOf(k).cup||!o)){bd=d;o=k}}
 if(BH.turn&&BH.turn[0]!==o){const[k,p]=BH.turn,y=k.position.y+k.userData.lo;mPose(k,p);k.position.y=y-k.userData.lo;BH.turn=null}
 BH.o=o;BH.f=o&&fitOf(o);BH.lid=o&&BH.f.cup&&topOf(o);let y=1.6;if(o){const u=o.userData,f=BH.f;if(f.ok&&!BH.lid){if(u.p.r!==f.r){if(!BH.turn)BH.turn=[o,{...u.p}];const Y=o.position.y+u.lo;mPose(o,{...u.p,r:f.r});o.position.y=Y-u.lo;u.fk=[f.r,u.p.f,bdSize()[0]].join()}q.x=o.position.x+f.x;q.z=o.position.z+f.z;y=f.lift+1.1}else y=o.position.y+u.lo+u.half[1]*2+.7+(BH.lid?1.5:0)}
 wAt(q.x,y,q.z);wires();S.aim=V(q.x,BT,q.z)}
// ケースの中に入った状態にする（ケースの場所は、基板が元の場所に来るように決まる）
function boxIn(o,f,slide){const u=o.userData,sx=o.position.x+f.x,sz=o.position.z+f.z;mPose(o,{...u.p,r:f.r,x:-f.x,z:-f.z});o.position.y=YM-u.lo;o.updateMatrixWorld(true);BX={o,f};room4(o);setLift(f.lift);
 const m=u.b.matrixWorld.clone();m.elements[13]-=YM;const C=Models.CASE,[w]=bdSize(),e=.02;C.on=true;C.xo=o.position.x-u.half[0];C.xi=-w/2;C.rim=f.top-f.lift;const hz=(z,y,r)=>{const h=Made.hole(u.tri,m,-w/2+e,f.top,z,y,r);return h&&{y:h.y-f.lift,z:h.z}},M=mcuC(),t=M&&!isE(M)?tipOf(M):V(0,1.7,0);
 C.a=hz(-1,1.4+f.lift,.1);C.b=C.a&&(hz(C.a.z+.22,C.a.y+f.lift,.1)||C.a);C.usb=hz(t.z,t.y+f.lift,.18);
 C.zb=o.position.z-u.half[2];C.es=null;if(isE(M)){const h=Made.holeB(u.tri,m,-bdSize()[1]/2+e,f.top,0,1.5+f.lift,.22);if(h)C.es={x:-h.z,y:h.y-f.lift}}
 C.zi=bdSize()[1]/2;C.zo=o.position.z+u.half[2];C.sv=null;{const s=svs()[0],h=s&&Made.holeF(u.tri,m,C.zi-e,f.top,H[s.b].x,1.6+f.lift,.22);if(h)C.sv={x:h.z,y:h.y-f.lift}}
 for(const k of[...MADE])if(k!==o&&!k.userData.p.j&&(slide||k.position.y+k.userData.lo<YM+f.top-.6)&&Math.abs(k.position.x-o.position.x)<k.userData.half[0]+u.half[0]&&Math.abs(k.position.z-o.position.z)<k.userData.half[2]+u.half[2])mFree(k);
 if(slide&&!calm&&Math.hypot(sx,sz)>.05)SL={t:performance.now(),x:sx,z:sz,p:o.position.clone()};sync();mMap(null);mSave()}
function unbox(){const o=BX&&BX.o;BX=null;SL=null;Models.CASE.on=false;room4(null);setLift(0);return o}
function boxMsg(f){const[a,b]=f.gap,t=Math.max(0,bdTop()+f.lift-f.top),C=Models.CASE,s=Math.min(a,b)<.05?`すきまが${(Math.min(a,b)*10).toFixed(1)}mmしかありません。本物は少しふくらむので、内側をあと1mm広げると安心です。`:`すきまは、横${mm(a)}・奥行き${mm(b)}です。${t>.05?`部品は、かべより${mm(t)}高く出ています。`:C.a&&batC()?'電池の線は、かべの穴を通りました。':C.sv&&svs().length?'サーボの線は、手前のかべの穴を通りました。':C.es?'ESP32への線は、奥のかべの穴を通ります。':C.usb&&mcuC()?'USBケーブルは、かべの穴を通ります。':''}`;note('基板が、ケースに入りました',s,'good')}
function bPut(){const h=BH;if(!h)return;if(h.lid)return note('先に、上の部品をはずします',`${h.lid.userData.m.n}が、ふたになっています。`);if(h.o&&!h.f.ok)return note('このケースには、入りません',fitText(h.f),'bad');
 BH=null;S.tool=null;tipOff();handR.dip=performance.now();if(h.o){boxIn(h.o,h.f,true);return boxMsg(h.f)}
 wAt(0,0,0);home(h);sync();note('基板を、元の場所に戻しました','ケースに入れるときは、ケースの上でクリックします。')}
// ケースが基板の場所に残っていたら、手前へ動かす
function home(h){if(h.from&&!h.back)mFree(h.from);mMap(null);mSave()}
function bBack(){const h=BH;if(!h)return;BH=null;S.tool=null;if(h.turn)mPose(...h.turn);wAt(0,0,0);if(h.from&&MADE.includes(h.from))boxIn(h.from,fitOf(h.from));else{mMap(null);mSave()}}
function boardInto(o){if(!o||BX&&BX.o===o)return;if(S.view==='desk'||atPc())view('hand');stopDemo();drop();const f=fitOf(o),l=f.cup&&topOf(o);if(l)return note('先に、上の部品をはずします',`${l.userData.m.n}が、ふたになっています。`);if(!f.ok)return note('このケースには、入りません',fitText(f),'bad');if(BX){const b=unbox();mFree(b)}boxIn(o,f,true);boxMsg(f)}
// 今の基板に合うケースとふたを設計して、3D設計の机で開く
function autoCase(){const[w,d]=bdSize(),m=mcuC(),t=m&&!isE(m)&&tipOf(m);let p;try{p=AutoCase.save({w:w*10,d:d*10,top:bdTop()*10+(svs().length?5:0),bat:!!batC()||!m,sv:svs().length?H[svs()[0].b].x*10:null,usb:t&&{z:t.z*10,y:t.y*10},es:isE(m)?0:null})}catch(e){openMade(false);return note('ケースの設計を保存できませんでした','ゲームの中のパソコンがいっぱいです。「ファイル」で、いらない物を削除してください。','bad')}save();location.href='cad.html#'+encodeURIComponent(p)}
// 基板の種類が変わったとき、まだ入るか調べ直す
function reBox(){if(!BX)return;const o=BX.o,f=fitOf(o);unbox();if(f.ok){boxIn(o,f);return false}mFree(o);mMap(null);mSave();sync();note('基板を、ケースから出しました',bdName()+'は、このケースには入りません。'+fitText(f));return true}
let clr=false;function clear3(now){// 手を使う間は、ケースと、その上の物を透かす
 const c=(!!BX||JN.some(j=>j.k==='led'))&&!so&&(!!S.held||S.tool==='tester'||S.tool==='nipper'||!!S.auto);if(c!==clr||c){clr=c;for(const o of MADE){const g=c&&(!!o.userData.p&&!!o.userData.p.j||BX&&o===BX.o||!!BX&&Math.abs(o.position.x)<o.userData.half[0]+4&&Math.abs(o.position.z)<o.userData.half[2]+2.6),m=o.userData.b.material,a=!!m.userData.tr;if(!!m.userData.cl!==g){m.userData.cl=g;m.transparent=g||a;m.opacity=g?.22:1;m.depthWrite=!g&&!a;m.needsUpdate=true;o.userData.b.castShadow=!g}}}
 if(SL){const e=Math.min(1,(now-SL.t)/650),k=1-e*e*(3-2*e),o=BX.o,l=BX.f.lift;o.position.set(SL.p.x+SL.x*k,SL.p.y,SL.p.z+SL.z*k);wAt(SL.x*k,l+Math.max(0,1-e*4)*1.1,SL.z*k);if(e>=1){SL=null;o.position.copy(SL?SL.p:V(-BX.f.x,YM-o.userData.lo,-BX.f.z));setLift(l);o.updateMatrixWorld(true)}wires()}}

// ---- 図面（机の紙と、大きな表示） ----
const partsNow=()=>S.comps.flatMap(c=>c.k==='bat'?['a','b'].filter(k=>c[k]).map(k=>({k:'lead',v:k,h:[c[k]]})):[{k:c.k,v:c.v,h:c.k==='mcu'?[c.a]:pins(c)}]);
const sheetSvg=k=>k==='schematic'&&Diagram.schematic(S.mid)||Diagram.wiring(mis().steps.length?mis().steps:partsNow());
let paperN=0;function drawPaper(){const n=++paperN,x=paper.x,i=new Image(),done=()=>{if(n!==paperN)return;x.fillStyle='#fdfcf6';x.fillRect(0,0,1480,1044);x.fillStyle='#222';x.font='700 54px "BIZ UDPGothic","Segoe UI","Yu Gothic UI",sans-serif';x.fillText(mis().t+(mis().own?'（見本）':''),60,92);x.fillRect(60,118,1360,4);if(i.width){const s=Math.min(1380/i.width,860/i.height);x.drawImage(i,740-i.width*s/2,150+(860-i.height*s)/2,i.width*s,i.height*s)}paper.t.needsUpdate=true};i.onload=i.onerror=done;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sheetSvg(SET.sheet))}
const SYMB={res:'抵抗：ギザギザの線。電流をおさえる。',led:'LED：三角に棒。三角の先が−（短い足）の側。外向きの矢印は光を表す。',cap:'電解コンデンサ：2本の線。＋の印がある側が長い足。',btn:'押しボタン：離れた2つの丸。押すとつながる。',npn:'トランジスタ：丸の中に矢印。左の横線がB、矢印の足がE、残りがC。',pot:'可変抵抗：ギザギザに斜めの矢印。',ldr:'光センサー：丸の中にギザギザ、外から光の矢印。',lead:'電池：長短の線の組。長い線の側が＋。',mcu:'マイコン：四角い箱。まわりの文字がピンの名前。',servo:'サーボモータ：四角い箱にMの丸。信号・＋・−の3本の線がある。',oled:'画面（OLED）：四角い箱。VCC・GND・SDA・SCLの4本の線がある。',tmp:'温度センサー：四角い箱。＋・出力・GNDの3本の足がある。',dht:'温湿度センサー：四角い箱。＋・信号・GNDの3本の足がある。'};
let lastO=null,sheetK='wiring';function showSheet(k){sheetK=k;const one=!Diagram.schematic(S.mid);if(one)sheetK='wiring';$('#sheetD').innerHTML=sheetSvg(sheetK);$('#sheetT').textContent=mis().t+(mis().own?'（見本）':'');document.querySelectorAll('#sheet [data-s]').forEach(b=>{b.hidden=one;b.setAttribute('aria-pressed',b.dataset.s===sheetK)});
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
$('#sheetB').onclick=()=>{openMenu(false);if(!$('#pin').hidden)return setPin(false);openCode(false);if(far())view('hand');setPin(true)};$('#sheetX').onclick=()=>openSheet(false);$('#sheet').onclick=e=>{if(e.target===e.currentTarget)openSheet(false);else if(e.target.dataset.s)showSheet(e.target.dataset.s)};

// ---- プログラム ----
const EMPTY=()=>`// 目標：${GOAL[S.mid]}
void setup() {
  // 最初に1回だけ動く

}

void loop() {
  // ずっとくり返す

}
`;
const codeNow=()=>S.code[S.mid]??(SET.text||!mis().mcu?Sketch.SRC[mis().mcu||['blink','eblink','xblink','pboard'][kindN()]]:EMPTY()),ed=$('#ed');
const lines=()=>{$('#edN').textContent=ed.value.split('\n').map((_,i)=>i+1).join('\n');$('#edN').scrollTop=ed.scrollTop};
function codeMsg(){const m=mcuC(),e=prog&&prog.err,t=S.writing?['書き込み中…','']:S.cerr?[`${S.cerr.line}行目：${S.cerr.msg}`,'bad']:e?[`${e.line}行目：${e.msg}`,'bad']:!m?[kindE()?'先に、ESP32を台に置きます':'先に、マイコンボードを基板に挿します','']:!m.usb?['パソコンとつながっていません。先にUSBケーブルをつなぎます','']:!m.code?['まだ何も書き込まれていません','']:m.code===ed.value?['動いています','good']:['書きかえた内容は、まだ書き込まれていません',''];$('#codeM').textContent=t[0];$('#codeM').className=t[1];if(bOn){const k=t[1]==='bad'?t[0]:'';if(k!==bErr){bErr=k;blkDraw()}}}
// 見本は、いま使うマイコンの物だけを出す
const SMP=[[['blink','チカチカ'],['fade','ふわっと光る'],['button','ボタンで切りかえ'],['night','自動ライト'],['sweep','サーボを左右に'],['knob','つまみでサーボ'],['gate','ボタンでゲート']],[['eblink','チカチカ'],['efade','ふわっと光る'],['ebtn','ボタンで光らせる'],['eser','押した回数を表示'],['enight','自動ライト'],['eoled','画面に文字'],['eface','ロボットの顔'],['etemp','温度を測る'],['ethermo','温度計'],['edht','温度と湿度'],['eclock','ネットで合わせる時計'],['eweb','スマホで見る温湿度計'],['eled','スマホでLED'],['espin','車輪を回すサーボ'],['ecar','スマホで動かすラジコン'],['eauto','四角く走るラジコン']],[['xblink','チカチカ'],['xeye','ロボットの目']],[['pboard','ボードのLEDをチカチカ'],['pled','つないだLEDをチカチカ'],['pfade','ふわっと光る'],['pbtn','ボタンで光らせる'],['ptemp','中の温度を測る'],['poled','画面に温度'],['pservo','サーボを左右に'],['pknob','つまみでサーボ']]];let smpK=-1;
function codeUi(){codeMsg();const m=mcuC();{const k=kindN();if(k!==smpK){smpK=k;$('#smp').innerHTML='<option value="">見本を読み込む…</option>'+SMP[k].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')+'<option value="new">空から書く</option>'}}$('#flash').disabled=!!S.writing;$('#usb').hidden=!m;$('#usb').textContent=m&&m.usb?'USBを抜く':'USBケーブルを持つ';$('#usb').classList.toggle('need',!!m&&!m.usb);$('#conn').textContent=!m?'':m.usb?'USB：マイコンボードとつながっています':'USB：つながっていません';pcUi()}
function openCode(o){const c=$('#code');if(c.hidden===!o)return;c.hidden=!o;stage.classList.toggle('coding',!!o);if(o){S.note=null;openSet(false);ed.value=codeNow();ed.scrollTop=0;lines();S.cerr=null;codeUi();blkShow(false);if(SET.blk&&!mis().txt&&(S.blk[bKey()]||S.code[S.mid]===undefined||!S.code[S.mid].trim()))blkGo();else modeUi()}else{Blk.hide();blkShow(false)}size();if(o)view('board')}
function mark1(n){if(bOn){blkDraw();return}const L=ed.value.split('\n'),a=L.slice(0,n-1).join('\n').length+(n>1?1:0);ed.focus();ed.setSelectionRange(a,a+(L[n-1]||'').length);ed.scrollTop=Math.max(0,(n-4)*21)}
async function flash(){const m=mcuC();S.cerr=null;if(!m){codeUi();return kindE()?note('先に、ESP32を台に置きます','作業マットの奥にある、黒い「ESP32」をクリックします。'):note('先に、マイコンボードを基板に挿します','作業マットの奥にある、'+['青い「マイコンボード」','','小さな黒い「XIAO」','緑色の「Pico」'][kindN()]+'をクリックします。')}
 const src=ed.value,r=Sketch.compile(src,m.v);if(!r.ok){S.cerr=r;codeUi();mark1(r.line);return}
 if(!m.usb){codeUi();return note('パソコンとマイコンが、まだつながっていません','プログラムは、USBケーブルを通って届きます。','','USBケーブルを持つ')}S.writing=true;codeUi();await sleep(calm?200:1300);S.writing=false;const q=mcuC();if(!q||q.id!==m.id)return codeUi();mark();q.code=src;prog=null;S.note=null;sync();codeUi()}
ed.oninput=()=>{S.code[S.mid]=ed.value;S.cerr=null;lines();codeMsg();save()};ed.onscroll=()=>$('#edN').scrollTop=ed.scrollTop;
ed.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();ed.setRangeText('  ',ed.selectionStart,ed.selectionEnd,'end');ed.oninput()}};
$('#smp').onchange=e=>{const v=e.target.value;if(!v)return;if(bOn&&v!=='new'&&!Blk.SAM[v]){e.target.value='';return note('この見本は、文字のプログラムだけです','「文字」に切りかえてから、もう一度選びます。')}if(bOn){e.target.value='';Blk.load(v==='new'?null:Blk.sample(v),kindN());return blkChange()}ed.value=v==='new'?EMPTY():Sketch.SRC[v];ed.oninput();e.target.value=''};
$('#flash').onclick=flash;$('#codeB').onclick=()=>openCode($('#code').hidden);$('#codeX').onclick=()=>openCode(false);
$('#usb').onclick=()=>{const m=mcuC();if(!m)return;if(!m.usb)return usbTake();mark();m.usb=false;sync();codeUi()};
// ---- ブロックでプログラミング（blocks.js）。置いたブロックの行が、右の本物のプログラムに増える ----
let bOn=false,bErr='',bAt='',bL=[],bSel=null,bLine=-1,bNew=new Set();const bKey=()=>S.mid+['',':e',':x',':p'][kindN()];
const modeUi=()=>document.querySelectorAll('#cmode button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===+bOn));
function blkShow(o){bOn=o;$('#code').classList.toggle('blk',o);stage.classList.toggle('blk-on',o);$('#bkW').hidden=!o;$('#edW').hidden=o;$('#bkA').hidden=true;if(!o)$('#bkH').hidden=true;modeUi()}
async function blkGo(quiet){const k=bKey();blkShow(true);size();$('#bkE').textContent='ブロックを準備しています…';bL=[];$('#bkC').innerHTML='';
 try{await Blk.init($('#bk'),{change:blkChange,sel:id=>{bSel=id;bLine=-1;blkDraw()}})}catch(e){if(!$('#code').hidden){blkShow(false);size();$('#codeM').textContent='ブロックを読み込めませんでした。通信を確認して、もう一度「ブロック」を押してください。';$('#codeM').className='bad'}return false}
 if($('#code').hidden||!bOn||k!==bKey())return false;bAt=k;bSel=null;bLine=-1;Blk.load(S.blk[k],kindN());bL=Blk.gen();bNew.clear();ed.value=bL.map(l=>l.t).join('\n')+'\n';if(S.blk[k])S.code[S.mid]=ed.value;blkDraw();codeUi();return true}
function blkChange(){if(!bOn)return;const old=new Set(bL.map(l=>l.t.trim()+'|'+l.ids[0])),n=Blk.gen();bNew=new Set(n.filter(l=>l.ids.length&&!old.has(l.t.trim()+'|'+l.ids[0])).map(l=>l));bL=n;const fresh=n.find(l=>bNew.has(l)&&!l.k);if(fresh){bSel=fresh.ids[0];bLine=-1}else if(bSel&&!Blk.ws.getBlockById(bSel))bSel=null;
 S.blk[bAt]=Blk.save();ed.value=n.map(l=>l.t).join('\n')+'\n';ed.oninput();blkDraw();codeUi()}
function blkDraw(){if(!bOn)return;const c=$('#bkC'),E=S.cerr||(prog&&prog.err&&mcuC()&&mcuC().code===ed.value?prog.err:null);c.innerHTML='';let to=null;bL.forEach((l,i)=>{const b=document.createElement('button');b.innerHTML='<i>'+(i+1)+'</i>';b.append(l.t||' ');const on=bLine>=0?bLine===i:bSel&&l.ids.includes(bSel);if(on)b.className='sel';if(bNew.has(l))b.className+=' new';if(E&&E.line===i+1)b.className='err';if((on||E&&E.line===i+1)&&!to)to=b;b.onclick=()=>{if(!l.ids.length)return;bNew.clear();Blk.pick(l.ids[0]);bSel=l.ids[0];bLine=i;blkDraw()};c.append(b)});bNew.clear();
 if(to){const y=to.offsetTop-c.offsetTop;if(y<c.scrollTop||y>c.scrollTop+c.clientHeight-24)c.scrollTop=Math.max(0,y-c.clientHeight/2)}
 const l=bLine>=0?bL[bLine]:null,t=bSel?Blk.why(bSel,l&&l.k):'',lo=Blk.loose();$('#bkE').textContent=t||(lo?`どこにもつながっていないブロックが、${lo}個あります。つながるまで、プログラムには入りません。`:bL.length<6?'左からブロックを選んで、「最初に1回だけ」か「ずっとくり返す」の中へ入れます。ここに、本物のプログラムの行が増えます。':'ブロックか行をクリックすると、対応する所が光って、意味が出ます。');blkHint()}
function blkHint(){const e=$('#bkH'),id=mis().mcu,h=bOn&&SET.text&&id&&!mis().txt&&!S.done.includes(S.mid)&&!S.auto?Blk.hint(id):null;e.hidden=!h;if(!h)return;e.innerHTML='<span></span><button>代わりに置く</button>';const s=e.firstChild,chip=(t,c)=>{const b=document.createElement('b');b.textContent=t;b.style.background=c;return b};if(h.fix)s.append('「'+h.t+'」を、「'+h.to+'」に変えます');else s.append('次は：',chip(h.n,h.c),`から「${h.t}」を、${h.to}へ`);e.lastChild.textContent=h.fix?'代わりに直す':'代わりに置く';e.lastChild.onclick=()=>Blk.step(id)}
$('#cmode').onclick=e=>{const m=e.target.dataset.m;if(m===undefined||+m===+bOn)return;stopDemo();const k=bKey();if(+m){const t=ed.value,had=S.code[S.mid]!==undefined&&t.trim()&&t!==EMPTY()&&!Object.values(Sketch.SRC).includes(t),go=()=>{if(had)S.txt[k]={t,g:null};SET.blk=1;applySet();blkGo().then(r=>{if(r){if(had){S.txt[k].g=ed.value}S.code[S.mid]=ed.value;save()}})};if(!had||S.bg===t)return go();
  const a=$('#bkA');a.hidden=false;a.querySelector('p').textContent=S.blk[k]?'文字で直した所は、ブロックには入りません。前に作ったブロックに戻しますか？':'文字のプログラムは、ブロックに直せません。空のブロックから始めますか？ ブロックを動かすまでは、「文字」に戻すと今のプログラムも戻ります。';const[y,n]=a.querySelectorAll('button');y.textContent=S.blk[k]?'ブロックに戻す':'ブロックで始める';y.onclick=go;n.onclick=()=>a.hidden=true;return}
 SET.blk=0;applySet();Blk.hide();const x=S.txt[k],g=ed.value;if(x&&x.g===g){ed.value=x.t;delete S.txt[k]}S.bg=ed.value;S.code[S.mid]=ed.value;blkShow(false);lines();S.cerr=null;codeUi();save();size()};
// ---- パソコンと3Dプリンタの机 ----
const jobName=()=>{const j=Pc.job();return j?Pc.base(j.name):''},laserName=()=>{try{const j=JSON.parse(localStorage.getItem('laserJob')||'null');return j&&j.D&&j.D.items.length?j.file?Pc.base(j.file):'新しいデータ':''}catch(e){return''}};
function pcUi(){if(!lap)return;const m=mcuC(),c=!$('#code').hidden;lap.show(S.writing?'write':c&&m&&m.usb&&m.code===ed.value?'ok':c?'code':'home',c?ed.value:'');if(!atPc())return;
 const j=jobName();$('#pcU').textContent=!m?'マイコンボードは、まだ基板にありません':m.usb?'USB：マイコンボードとつながっています':'USB：マイコンボードとつながっていません';$('#pcUb').hidden=!m||!!m.usb;$('#pcG [data-a=print]').disabled=!j;$('#pcG [data-a=print] small').textContent=j?`${j}を印刷する`:'印刷準備から送ると使えます';const l=laserName();$('#pcG [data-a=laser]').disabled=!l;$('#pcG [data-a=laser] small').textContent=l?`${l}を加工する`:'レーザー加工のソフトから送ると使えます'}
// プログラムのアプリ。使えないときは、デスクトップに出す説明を返す
const codeApp=()=>free()||mis().mcu||mcuC()?(view('board'),openCode(true),null):['このチャレンジでは、マイコンを使いません。','自由工作にする',()=>{go('free');Desk.close();view('hand')}];
let deskT=0;function deskOn(h){Desk.open({app:'bench',hint:h&&h[0],act:h&&h.slice(1),code:codeApp,status:()=>{const m=mcuC();return m?m.usb?'USB：接続中':'USB：未接続':''},close:()=>{if(S.view==='lap')view('pc')}})}
// 箱を作るときに使う、今の基板の大きさを書いておく
function bdKeep(){try{const[w,d]=bdSize();localStorage.setItem('benchBox',JSON.stringify({w:w*10,d:d*10,h:Math.ceil(bdTop()*10),n:bdName()}))}catch(e){}}
function usePc(){stopDemo();drop();bdKeep();openCode(false);view('lap');clearTimeout(deskT);deskT=setTimeout(()=>{if(S.view==='lap'&&!Desk.on)deskOn()},calm?0:750)}
function useApp(u){hover=null;tipOff();if(u.app==='mat')return view('hand');if(u.app==='pc')return usePc();if(u.app==='laser'){if(laserName())return useLaser();view('pc');return pulse($('#pcG [data-a=laser]'))}if(!atPc())return view('pc');jobName()?usePrint():pulse($('#pcG [data-a=print]'))}
const pulse=e=>{e.classList.remove('pulse');void e.offsetWidth;e.classList.add('pulse')},usePrint=()=>{save();location.href='print.html'},useLaser=()=>{save();location.href='cutter.html'};
$('#pcG').onclick=e=>{const b=e.target.closest('[data-a]');if(b)({pc:usePc,print:usePrint,laser:useLaser})[b.dataset.a]()};$('#pcUb').onclick=usbTake;$('#pcB').onclick=()=>view('hand');

// ---- 現実で作る ----
let own=[];try{own=JSON.parse(localStorage.getItem('bench-own')||'[]');if(!Array.isArray(own))own=[]}catch(e){}
const yen=(a,b)=>a===b?a.toLocaleString()+'円':a.toLocaleString()+'〜'+b.toLocaleString()+'円';
function drawShop(){const cur=partsNow(),use=mis().steps.length?mis().steps:cur,p=Shop.plan(use,own,isP());$('#shopT').textContent='現実で作る：'+mis().t;$('#shopC').hidden=!use.length;
 if(!use.length){$('#shopD').innerHTML='<p>まだ部品がありません。基板に部品を挿すと、その回路の買い物リストができます。</p>';return}
 $('#shopD').innerHTML=`<div class="sum"><div><strong>${yen(p.lo,p.hi)}</strong>現実のお店で部品を買うときの目安（送料は別）</div><div><strong>${p.build[0]}〜${p.build[1]}分</strong>組み立ての目安（初めての人）</div>${p.setup?`<div><strong>${p.setup[0]}〜${p.setup[1]}分</strong>パソコンの準備（最初の1回だけ）</div>`:''}</div>
 <table><thead><tr><th>ある</th><th>部品</th><th>数と値段の目安</th><th>探す</th></tr></thead><tbody>${p.L.map(x=>`<tr class="${own.includes(x.id)?'own':''}"><td><input type="checkbox" data-own="${x.id}" aria-label="${x.n}を持っている" ${own.includes(x.id)?'checked':''}></td><td><b>${x.n}</b>${x.s}</td><td>使う数 ${x.c}<br>${x.buy}${x.u} ${yen(x.y[0]*x.buy,x.y[1]*x.buy)}</td><td><a href="${x.ak}" target="_blank" rel="noopener">秋月電子で探す</a> <a href="${x.am}" target="_blank" rel="${p.ad?'sponsored ':''}noopener">Amazonで探す</a></td></tr>`).join('')}</tbody></table>${headOn()&&use.some(q=>q.k==='servo')?'<h3>ロボットの頭</h3><p>頭と土台は、3Dプリンタで作ります。上の合計には入っていません。</p><p><button class="hdB add">頭を3Dプリンタで作る</button></p>':''}
 <p>持っている物に印を付けると、合計から引かれます。値段は${p.asof}に主に秋月電子で調べた例です。マイコンボードは、別の店の互換品から純正品までの幅です。買う前に、店のページで値段と在庫を確かめてください。${p.ad?'Amazonのリンクは広告（アフィリエイト）です。':''}</p>
 ${p.solder?`<h3>はんだ付けの道具</h3><p>道具は一度そろえれば、次からも使えます。上の合計には入っていません。</p><table><tbody>${p.solder.map(x=>`<tr><td><b>${x.n}</b>${x.s}</td><td></td><td>${yen(...x.y)}</td><td><a href="${x.ak}" target="_blank" rel="noopener">秋月電子で探す</a> <a href="${x.am}" target="_blank" rel="${p.ad?'sponsored ':''}noopener">Amazonで探す</a></td></tr>`).join('')}</tbody></table><ul><li>こて先は約350℃。金属の部分にはさわらず、使わない間は必ずこて台に置く。</li><li>煙を吸わないように、換気しながら作業する。終わったら手を洗う。</li></ul>`:''}
 ${p.mcu?`<h3 id="real">本物の${p.esp?'ESP32':p.xi?'XIAO':p.pi?'Raspberry Pi Pico':'マイコンボード'}に、プログラムを書き込む</h3><p>このアプリのプログラムは、本物と同じ書き方です。Arduino IDEに貼り付けて使えます。</p><ol class="gd">${Shop.guide(p.esp,use.some(q=>q.k==='servo'),use.some(q=>q.k==='oled'),use.some(q=>q.k==='dht'),/WiFi\.h/.test(realSrc()),p.xi,p.pi).map(g=>`<li><b>${g.t}</b>${g.s}${g.u?` <a href="${g.u[1]}" target="_blank" rel="noopener">${g.u[0]}</a>`:''}${g.c?`<code>${g.c}</code><button class="gcp" data-c="${g.c}">この文字をコピー</button>`:''}${g.b?`<br><button class="gcp">今のプログラムをコピー</button> <button class="ino">ファイル（.ino）で保存</button>`:''}</li>`).join('')}</ol>`:''}
 <h3>自分専用の基板を作りたいとき</h3><p>無料の基板設計ソフト「KiCad」（7以降）で開ける、回路図のファイルを保存できます。KiCadで部品の置き場所と線を決めると、製造会社に基板を注文できます。</p><p><button class="kiB">KiCad用に保存</button> <span class="kiS" role="status">${kiInfo()}</span></p>
 <h3>あると便利な道具</h3><ul>${p.tools.map(t=>`<li>${t}</li>`).join('')}</ul><h3>本物で作るときの注意</h3><ul>${p.tips.map(t=>`<li>${t}</li>`).join('')}</ul><textarea id="shopX2" hidden readonly aria-label="買い物リスト"></textarea>`}
// ---- ロボットの頭を3Dプリンタで作る ----
function openHead(o){if(o){stopDemo();const D=HeadParts.DIR;$('#headD').innerHTML=`<p>下の5種類を印刷すると、本物のサーボ（SG90）とLEDを入れて組み立てられます。時間と材料は、0.2mmの厚みで印刷したときの目安です。</p>
 <table><thead><tr><th>部品</th><th>時間</th><th>材料</th><th></th></tr></thead><tbody>${HeadParts.L.map(([k,n,t,g])=>`<tr><td><b>${n.slice(2)}</b>${({shell:'支え（サポート）を付けて印刷する',base:'サーボを、付属のねじで2か所留める',eye:'5mmのLEDを、後ろから差す',ear:'同じ物を2個印刷する',pane:'透明なフィラメントで。ふち（ブリム）を付ける'})[k]}</td><td>${t}</td><td>${g}</td><td><button class="add" data-hp="${D}/${n}.stl">印刷の準備へ</button> <button data-hs="${D}/${n}.stl">パソコンに保存</button></td></tr>`).join('')}</tbody></table>
 <h3>組み立てる順番</h3><ol class="gd"><li><b>サーボを土台に付ける</b>2本の柱に、サーボの耳をのせてねじで留めます。線は後ろの穴から出します。</li><li><b>羽根をまっすぐ前に向ける</b>プログラムでサーボを90°にしてから、羽根を前向きに差します。手で無理に回すと、中の歯車がこわれることがあります。</li><li><b>目を付ける</b>LEDをホルダーに差し、羽根の上に両面テープで留めます。線は、目が左右に動けるようにゆるめておきます。</li><li><b>窓と耳を付ける</b>透明の窓を頭の内側から貼り、耳の軸を左右の穴に入れます。</li><li><b>頭をかぶせる</b>土台のふちに合わせて、上からのせます。</li></ol>
 <h3>印刷する前に</h3><ul><li>先に「土台」と「目のホルダー」だけを印刷して、自分のサーボとLEDが入るか確かめます。サーボの大きさは、店によって少しちがいます。</li><li>形を変えたいときは、STLを保存して、使い慣れたソフトで開きます。</li><li>板の部分は1mm高くしてあるので、あとから色を塗り分けやすくなっています。</li></ul>`}$('#head').hidden=!o;tipOff();if(o)$('#headX').focus({preventScroll:true})}
$('#headX').onclick=()=>openHead(false);$('#head').onclick=e=>{const b=e.target.closest('button');if(e.target===e.currentTarget)return openHead(false);if(!b)return;if(b.dataset.hp)location.href='slicer.html#'+encodeURIComponent(b.dataset.hp);if(b.dataset.hs)Pc.save(Pc.base(b.dataset.hs),Pc.get(b.dataset.hs))};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.hdB')){openTray(null);openShop(false);openHead(true)}});
// ---- KiCad：組んだ回路を、回路図のファイルとして保存する ----
let DL=null;if(window.claude&&claude.use)claude.use('downloads').then(d=>DL=d).catch(()=>{});
const kiN=()=>S.comps.filter(c=>Circuit.full(c)&&!['wire','bat'].includes(c.k)).length;
const kiSay=t=>document.querySelectorAll('.kiS').forEach(e=>e.textContent=t);
const kiInfo=()=>{const n=kiN(),part=mis().steps.some(s=>!Missions.soft(s.k)&&!Missions.done(s,S.comps));return!n?'まだ基板に部品がありません。先に回路を組みます。':`今、基板にある部品${n}個の回路を保存します。${part&&mis().steps.length?'チャレンジは、まだ組みかけです。':''}`};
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
$('#shopB').onclick=()=>{openMenu(false);openShop(true)};$('#shopX').onclick=()=>openShop(false);$('#shop').onclick=e=>{if(e.target===e.currentTarget)openShop(false)};
// 本物に書き込むためのプログラム：画面で書いている物 → 書き込んだ物 → 見本
const realSrc=()=>!$('#code').hidden?ed.value:(mcuC()||{}).code||codeNow();
$('#realB').onclick=()=>{const s=ed.value;if(!mcuC()&&!mis().steps.some(s=>s.k==='mcu')){codeUi();return note('先に、マイコンボードを机に出します','使うボードに合わせて、書き込み方を案内します。')}S.code[S.mid]=s;save();openShop(true);const h=$('#real');if(h)h.scrollIntoView({block:'start'})};
$('#shopD').addEventListener('click',async e=>{const b=e.target;if(b.classList.contains('gcp')){const t=b.dataset.c||realSrc(),o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='コピーしました'}catch(x){let a=b.parentNode.querySelector('textarea');if(!a){a=document.createElement('textarea');a.readOnly=true;a.setAttribute('aria-label','コピーする文字');b.parentNode.append(a)}a.value=t;a.focus();a.select();b.textContent='下の文字をコピーしてください'}setTimeout(()=>b.textContent=o,2500)}
 else if(b.classList.contains('ino')){const n='kairo_'+S.mid+'.ino',t=realSrc();try{if(window.claude){if(!DL)throw 0;await DL.save({filename:n,data:t})}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}b.textContent='保存しました：'+n}catch(x){b.textContent='保存できませんでした。コピーを使ってください'}}});
$('#shop').onchange=e=>{const id=e.target.dataset.own;if(!id)return;own=e.target.checked?[...own,id]:own.filter(x=>x!==id);try{localStorage.setItem('bench-own',JSON.stringify(own))}catch(e){}drawShop();const n=$(`[data-own="${id}"]`);if(n)n.focus({preventScroll:true})};
$('#shopC').onclick=async()=>{const p=Shop.plan(mis().steps.length?mis().steps:partsNow(),own,isP()),t=`【${mis().t}】買い物リスト\n`+p.L.filter(x=>!own.includes(x.id)).map(x=>`・${x.n} ${x.buy}${x.u}（${yen(x.y[0]*x.buy,x.y[1]*x.buy)}）\n  ${x.ak}`).join('\n')+`\n合計の目安 ${yen(p.lo,p.hi)}（送料は別）`,b=$('#shopC');try{await navigator.clipboard.writeText(t);b.textContent='コピーしました'}catch(e){const a=$('#shopX2');a.hidden=false;a.value=t;a.focus();a.select();b.textContent='下の文字をコピーしてください'}setTimeout(()=>b.textContent='リストをコピー',2500)};


$('#clear').onclick=()=>{openMenu(false);S.auto=0;if(S.comps.length)mark();S.comps=[];S.x={};drop();note('全部はずしました','「元に戻す」で復活できます。')};
let ghostOn=false,ghostNow=false;function ghost(){const g=ghostOn||!!(down&&down.m==='orbit'&&(S.held||S.tool));if(g===ghostNow)return;ghostNow=g;mats.forEach(m=>{m.transparent=g;m.opacity=g?.3:1;m.depthWrite=!g;m.needsUpdate=true})}
$('#ghost').onclick=e=>{ghostOn=!ghostOn;e.currentTarget.setAttribute('aria-pressed',ghostOn)};
$('#lamp').onclick=e=>{S.note=null;S.lamp=S.lamp?0:1;e.currentTarget.setAttribute('aria-pressed',!!S.lamp)};
$('#knob').oninput=e=>{const c=S.comps.find(c=>c.k==='pot');if(!c)return;c.p=e.target.value/100;S.x.turned=true;const g=partsG.children.find(g=>g.userData.comp===c.id);if(g)g.userData.knob.rotation.y=(.5-c.p)*4.6;if(S.x.knob)S.x.knobT=true;jTick();DR.k=null;save()};
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{openMenu(false);if(b.dataset.v!=='board')openCode(false);if(S.held||S.tool)drop();view(b.dataset.v);b.blur()});document.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>zoom(b.dataset.z==='in'?1/(1+.3*SET.zoom):1+.3*SET.zoom));
document.addEventListener('pointerdown',e=>{if(menuOn()&&!e.target.closest('#menu.open,#menuB,.dd'))openMenu(false)});
const FIELDS=['rot','zoom','grab','snap'],CHK=['text','guide','net','check','auto','left','memo','dock','views','stop','real'],reLv=()=>{pinK=null;applySet();drawPin();size();last.steps='';drawPaper();ui()};
$('#lvs').onclick=e=>{const l=LV[e.target.dataset.l];if(l){Object.assign(SET,l[1]);reLv()}};$('#shs').onclick=e=>{const s=e.target.dataset.s;if(s){SET.sheet=s;reLv()}};
function applySet(){for(const k of FIELDS){const i=$('#s-'+k);i.value=SET[k];$('#o-'+k).textContent=k==='grab'?SET[k]+'px':k==='snap'?(SET[k]*10).toFixed(1)+'mm':SET[k].toFixed(1)+'倍'}$('#memo').hidden=!memoOn();$('#memoO').hidden=free()||!!SET.memo;$('#bar').hidden=!SET.views;$('#barO').hidden=!!SET.views;menuUi();$('#dock').classList.toggle('off',!SET.dock);$('#dockT').textContent=SET.dock?'部品の一覧を閉じる':'部品の一覧';$('#dockT').setAttribute('aria-expanded',!!SET.dock);for(const k of CHK)$('#s-'+k).checked=!!SET[k];const lv=LV.findIndex(l=>Object.keys(l[1]).every(k=>SET[k]==l[1][k]));document.querySelectorAll('#lvs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===lv));document.querySelectorAll('#shs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===SET.sheet));if(handL)handL.visible=!!SET.left&&!so;roomSync();try{localStorage.setItem(KSET,JSON.stringify(SET))}catch(e){}}
function openSet(o){$('#set').hidden=!o;$('#setB').setAttribute('aria-expanded',o);if(o){openMenu(false);openCode(false);$('#set').scrollTop=0;$('#lvs button').focus({preventScroll:true})}}
$('#setB').onclick=()=>openSet($('#set').hidden);$('#setX').onclick=()=>openSet(false);$('#setD').onclick=()=>{Object.assign(SET,DEF,{tray:SET.tray});reLv()};

// ---- 机に置く部品を選ぶ ----
let pickW='',tSel=-1;const bandSvg=(v,w=120)=>{const B=Circuit.bands(v),n=B.length;return`<svg viewBox="0 0 120 34" width="${w}" aria-hidden="true"><path d="M0 17H120" stroke="#9aa0a4" stroke-width="4"/><rect x="18" y="4" width="84" height="26" rx="9" fill="${n>4?'#8fb6c9':'#d9bd8b'}"/>${B.map((b,i)=>`<rect x="${i===n-1?86:(n>4?28+i*13:30+i*16)}" y="4" width="7" height="26" fill="${b[1]}"/>`).join('')}</svg>`};
const readOhm=()=>{const s=$('#ohm').value.normalize('NFKC').replace(/[\s,Ωω]|ohm/gi,''),m=/^(\d*\.?\d+|\d+\.)([kKmM]?)$/.exec(s);if(!m)return NaN;return+m[1]*(m[2]?/k/i.test(m[2])?1e3:1e6:+$('#ohmU').value)};
function setOhm(v){const u=v>=1e6?1e6:v>=1e3?1e3:1;$('#ohmU').value=u;$('#ohm').value=+(v/u).toPrecision(4)}
const onDesk=s=>SET.tray.includes(s),pic=p=>p.k==='res'?bandSvg(p.v,58):`<i style="background:${chip(p)}"></i>`,pnm=p=>p.k==='res'?OHM(p.v):p.k==='npn'?'トランジスタ'+(Circuit.TR[p.v]||Circuit.TR[0]).m:nm(p.k,p.v);
function drawOhm(){const r=readOhm(),ok=r>=1&&r<=1e7,v=ok&&Circuit.ohmFix(r),b=$('#ohmB'),on=ok&&onDesk('res:'+v);b.disabled=!ok||on;b.textContent=!ok?'抵抗を追加':on?`抵抗${OHM(v)}は、もう机にあります`:`抵抗${OHM(v)}を追加`;$('#ohmV').innerHTML=ok?bandSvg(v):'';$('#ohmC').textContent=ok?'色の帯：'+Circuit.bands(v).map(x=>x[0]).join('・')+(Math.abs(v-r)>r*1e-6?`（${OHM(v)}にそろえます）`:''):$('#ohm').value.trim()?'1Ω〜10MΩの数字を入れてください。':'数字を入れてください。';
 const n=ok&&!Circuit.isE24(v)?Circuit.nearE24(v):0;$('#ohmN').hidden=!n;if(n){$('#ohmN span').textContent=`本物で作るときの注意：${OHM(v)}の抵抗は、ふつうのお店ではあまり売られていません。${OHM(n)}なら、すぐ買えます。`;$('#ohmE').dataset.v=n;$('#ohmE').textContent=`${OHM(n)}に変える`}}
$('#mcuS').onclick=e=>{const v=e.target.dataset.m;if(!v)return;SET.mcu=MCUP[v]&&v!=='0'?v:0;setTray();applySet();sync();drawTray()};
$('#headS').onclick=e=>{const v=e.target.dataset.h;if(v===undefined)return;SET.head=+v;applySet();sync();svRoom();if(S.view==='board')view('board');drawTray()};
function drawTray(){document.querySelectorAll('#mcuS button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===String(MCUP[SET.mcu]?SET.mcu:0)));document.querySelectorAll('#headS button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===String(+!!SET.head)));const T0=SET.tray,cnt=T0.filter(Boolean).length,full=cnt>=15;$('#trayG').innerHTML=T0.map((s,i)=>{const p=keyP(s);return`<button data-c="${i}" aria-pressed="${i===tSel}">${p?pic(p)+`<span>${pnm(p)}</span>`:'<span class="e">空き</span>'}</button>`}).join('');
 $('#trayN').textContent=`${cnt} / 15`;const now=tSel>=0&&keyP(T0[tSel]);$('#trayE').disabled=!now;$('#trayE span').textContent=now?`「${pnm(now)}」をはずす`:'はずす（部品をここへドラッグ）';
 const opt=(el,b,L,f)=>{const v=el.value;el.innerHTML=L.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')||'<option value="">全部、机にあります</option>';if(L.some(l=>l[0]===v))el.value=v;el.disabled=b.disabled=!L.length};
 opt($('#capS'),$('#capB'),Circuit.CAPS.map(v=>['cap:'+v,`コンデンサ ${v}µF`]).filter(a=>!onDesk(a[0])));opt($('#npnS'),$('#npnB'),[0,2120,1015].map(v=>['npn:'+v,`${Circuit.TR[v].n}（${Circuit.TR[v].d.split('。')[0]}）`]).filter(a=>!onDesk(a[0])));
 $('#trayL').innerHTML=GOODS.filter(s=>!onDesk(s)).map(s=>{const p=keyP(s);return`<button data-g="${s}"><i style="background:${chip(p)}"></i>${nm(p.k,p.v)}</button>`}).join('')||'<small>全部、机にあります。</small>';drawOhm();
 $('#trayM').textContent=full?'いっぱいです。追加するときは、使わない部品をはずしてください。':trayNow().join()!==T0.join()?'今のチャレンジで使う部品は、チャレンジの間だけ自動で机に出ます。':''}
const saveTray=L=>{SET.tray=L;setTray();applySet();ui(true);drawTray()};
// 机に追加する。iを指定するとその場所、なければ選んでいる空き→最初の空き
function addCell(s,i){if(!s||onDesk(s))return;const L=[...SET.tray];if(i==null){i=tSel>=0&&!L[tSel]?tSel:L.indexOf('');if(i<0){const m=$('#trayM');m.classList.remove('pulse');void m.offsetWidth;m.classList.add('pulse');return}}L[i]=s;tSel=-1;saveTray(L);$(`#trayG [data-c="${i}"]`).classList.add('pulse')}
function offCell(i){if(!SET.tray[i])return;const L=[...SET.tray];L[i]='';tSel=-1;saveTray(L)}
function swapCell(a,b){if(a===b)return;const L=[...SET.tray];[L[a],L[b]]=[L[b],L[a]];tSel=-1;saveTray(L)}
function openTray(i,w){const o=i!==null;if(o){stopDemo();drop();tipOff();tSel=i??-1;if(w&&w.startsWith('res:'))setOhm(+w.slice(4));drawTray();if(w){const e=w.startsWith('cap')?$('#capS'):w.startsWith('npn')?$('#npnS'):null;if(e)e.value=w;const g=$(`#trayL [data-g="${w}"]`);if(g)pulse(g)}}$('#tray').hidden=!o;if(o)$('#trayX').focus({preventScroll:true})}
$('#trayX').onclick=()=>openTray(null);
// ドラッグ：机の部品を「はずす」や別の場所へ、右の部品を机の場所へ
let td=null,tdEnd=0;{const at=e=>{const x=document.elementFromPoint(e.clientX,e.clientY);return x&&x.closest('#trayE,#trayG [data-c]')},clear=()=>{if(!td)return;td.g&&td.g.remove();document.querySelectorAll('#tray .over,#tray .on,#tray .src').forEach(x=>x.classList.remove('over','on','src'));td=null},T1=$('#tray');
T1.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-c],[data-g]');if(!b||e.button)return;const c=b.dataset.c,s=c!=null?SET.tray[c]:b.dataset.g;if(!s||c==null&&e.pointerType!=='mouse')return;td={b,s,c:c!=null?+c:null,x:e.clientX,y:e.clientY,id:e.pointerId}});
addEventListener('pointermove',e=>{if(!td||e.pointerId!==td.id)return;if(!td.g){if(Math.hypot(e.clientX-td.x,e.clientY-td.y)<6)return;td.g=document.createElement('div');td.g.id='trayD';const p=keyP(td.s);td.g.innerHTML=(p.k==='res'?bandSvg(p.v,58):'')+`<span>${pnm(p)}</span>`;document.body.append(td.g);td.b.classList.add('src')}
 td.g.style.left=e.clientX+'px';td.g.style.top=e.clientY+'px';document.querySelectorAll('#tray .over,#tray .on').forEach(x=>x.classList.remove('over','on'));const t=at(e);if(t)if(t.id==='trayE'){if(td.c!=null)t.classList.add('on')}else t.classList.add('over')});
addEventListener('pointerup',e=>{if(!td||e.pointerId!==td.id)return;const d=td,t=d.g&&at(e);clear();if(!d.g)return;tdEnd=performance.now();if(!t)return;if(t.id==='trayE'){if(d.c!=null)offCell(d.c)}else d.c!=null?swapCell(d.c,+t.dataset.c):addCell(d.s,+t.dataset.c)});addEventListener('pointercancel',clear)}
$('#tray').onclick=e=>{if(performance.now()-tdEnd<80)return;if(e.target===e.currentTarget)return openTray(null);const b=e.target.closest('[data-c],[data-g]'),d=b&&b.dataset;if(!d)return;if(d.c){tSel=tSel===+d.c?-1:+d.c;drawTray();$(`#trayG [data-c="${d.c}"]`).focus({preventScroll:true})}else addCell(d.g)};
$('#trayG').onkeydown=e=>{if((e.key==='Delete'||e.key==='Backspace')&&e.target.dataset.c){e.preventDefault();const i=+e.target.dataset.c;offCell(i);$(`#trayG [data-c="${i}"]`).focus()}};
$('#ohm').oninput=$('#ohmU').onchange=drawOhm;$('#ohm').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!$('#ohmB').disabled)$('#ohmB').click()};$('#ohmB').onclick=()=>{const v=Circuit.ohmFix(readOhm());setOhm(v);addCell('res:'+v)};$('#ohmE').onclick=e=>{setOhm(+e.currentTarget.dataset.v);drawOhm()};
$('#capB').onclick=()=>addCell($('#capS').value);$('#npnB').onclick=()=>addCell($('#npnS').value);
$('#trayE').onclick=()=>{if(performance.now()-tdEnd>80&&tSel>=0)offCell(tSel)};$('#trayR').onclick=()=>{tSel=-1;saveTray([...TRAY0])};
FIELDS.forEach(k=>$('#s-'+k).oninput=e=>{SET[k]=+e.target.value;applySet()});for(const k of CHK)$('#s-'+k).onchange=e=>{SET[k]=+e.target.checked;reLv()};

// ---- はんだ付け ----
// 基板の種類：S.brd 'bb'＝ブレッドボード（挿すだけ）/ 'pcb'＝ユニバーサル基板（はんだ付けが必要）
let so=null,SG=null,handS=null,bbMesh,pcbFront=null;const SY=3,TARGET=1,isP=()=>S.brd==='pcb',pst=()=>S.pcb[S.mid]||(S.pcb[S.mid]={st:{}}),live=()=>isP()?Solder.real(S.comps,pst().st,H):S.comps,simC=()=>so?[]:live();
const sxyz=(h,y=0)=>V(-H[h].x,SY+.004+y,H[h].z),TIP0=V(0,-9.4,0).applyAxisAngle(V(1,0,0),.62).add(V(0,.6,0)).multiplyScalar(.6);
// 部品をはずした所のはんだは、いっしょに消す
function prune(){const p=pst(),w={};for(const j of Solder.joints(S.comps))w[j.h]=j.id+j.h;for(const h in p.st)if(p.st[h].who!==w[h])delete p.st[h]}
const left0=()=>{const p=pst().st,J=Solder.joints(S.comps);return J.filter(j=>['none','cold'].includes(Solder.rate(j,p[j.h],J,H)))};
function showBrd(){const P=isP();bbMesh.visible=!P;pcbFront.visible=P;$('#brdB').setAttribute('aria-pressed',!P);$('#brdP').setAttribute('aria-pressed',P);$('#solderB').hidden=!P}
function setBrd(k){if(S.brd===k)return;stopDemo();if(BH||PH)drop();S.brd=k;S.sim={q:{},j:{}};showBrd();sync();if(reBox())return;k==='pcb'?note('ユニバーサル基板に変えました','部品は同じ場所に挿します。最後に、はんだ付けをすると動きます。'):note('ブレッドボードに変えました','挿すだけで動きます。はんだ付けはいりません。')}
$('#brdB').onclick=()=>{openMenu(false);setBrd('bb')};$('#brdP').onclick=()=>{openMenu(false);setBrd('pcb')};
function openSolder(){if(so)return true;
 if(!isP()){note('はんだ付けは、ユニバーサル基板で使います','ブレッドボードは、挿すだけで動きます。','','ユニバーサル基板に変える');return false}
 if(!Solder.joints(S.comps).length){note('先に、基板に部品を挿します');return false}
 stopDemo();drop();openCode(false);openSet(false);S.note=null;const comps=S.comps.map(c=>({...c,usb:false,burnt:false,...(CUT.includes(c.k)?{cut:true}:{})}));
 so={comps,js:Solder.joints(comps),p:pst(),tool:'iron',cur:null,bj:null,hov:null,feed:false,auto:0,msg:null,aim:V(1.5,SY+1.2,1.5)};
 stage.classList.add('soldering');document.body.classList.add('soldering');buildSolder();
 S.sim={q:{},j:{}};S.press=0;SG.visible=true;W.visible=false;handS.visible=true;handL.visible=false;pl.constant=-SY;hover=null;tipOff();setPose('pinch');handR.pinch.scale.setScalar(.6);const o=toolObj.iron;o.userData.held=true;handR.pinch.userData.hold.add(o);o.position.set(0,.6,0);o.rotation.set(.62,0,0);size();view('solder');simulate(0);solUi();return true}
function closeSolder(){if(!so)return;lift();so=null;document.body.classList.remove('soldering');stage.classList.remove('soldering','touching');wipe(SG);SG.visible=false;handS.visible=false;handR.pinch.scale.setScalar(1);W.visible=true;pl.constant=-BT;backIron();handL.visible=!!SET.left;S.x={turned:S.x.turned};S.sim={q:{},j:{}};S.note=null;sync();size();view('board')}
function backIron(){const o=toolObj.iron;if(o.parent===sc)return;sc.add(o);o.position.copy(o.userData.home[0]);o.quaternion.copy(o.userData.home[1]);o.userData.held=false}
function buildSolder(){if(!SG){SG=new T.Group();sc.add(SG);handS=Models.hand('pinch',mats);handS.scale.set(-.6,.6,.6);sc.add(handS)}
 wipe(SG);SG.add(Models.pcbStand(SY));const b=Models.pcb(true);b.position.y=SY;SG.add(b);
 const U=new T.Group();U.rotation.z=Math.PI;U.position.y=SY-.15+Models.BT+YM;for(const c of so.comps)if(c.k!=='bat')U.add(model(c.k==='servo'?{...c,nobody:1}:c));SG.add(U);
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
  if(s.burn>5)return{t:'長く当てすぎです。離します',s:'',c:'bad'};if(s.a<.05)return{t:!G?q:s.T<235?`${q}を温めています…`:'今です。画面を押し続けて、はんだを流します',s:!G?'':s.T<235?'足と銅の部分の両方に、こて先を当てます。':'スペースキーを押し続けてもOK。'};
  if(so.feed)return{t:!G?q:s.a<.7?SET.stop?'流しています… ちょうどいい量で、自動で止まります':'流しています…':s.a<1.4?'ちょうどいい量です。指を離します':'多すぎます。指を離します',s:''};
  return{t:!G?q:s.w<.95?'なじむまで、少し待つ…':'短くクリックして、こてを離します',s:''}}
 if(so.msg&&performance.now()-so.msg.at<7000)return so.msg;
 if(so.tool==='wick')return{t:'吸取線を当てる所をクリック',s:'付けたはんだを取って、やり直せます。'};
 if(c.on===c.n&&!nextJ()&&so.js.some(j=>!stOf(j).cut))return{t:'全部付きました。 次は、余分な足を切ります',s:'',b2:'足を切る'};
 if(c.on===c.n&&!nextJ())return{t:'裏返して、動くか試します',s:SET.check&&c.bad?`気になる所が${c.bad}か所あります。`:'',b2:'裏返して試す'};
 const n=nextJ();return{t:n?(SET.text?`次は：${n.n}`:'足を1本ずつ、はんだ付けします'):'気になる所を直します',s:SET.text?'光っている所をクリックすると、こてが当たります。ドラッグで視点を回せます。':'クリックでこてを当てる。押し続けると、はんだが流れる。',b2:'まとめて付ける'}}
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
// ---- 描く量をへらす。見た目が変わったときだけ描き、動いている間は、遅いパソコンでは少し粗く描く。止まったら、くっきり描き直す ----
// ek＝前の絵の印、sk＝影の印、q＝動いている間の細かさ（遅いと下がる）、n＝続けて描いた回数
const DR={k:null,sk:null,q:0,n:0,last:0,low:false,b:0,amp:0,touch:0,sharp:()=>Math.min(devicePixelRatio,2),
 bob(now){const on=now-DR.touch<300||S.auto?1:0;DR.amp+=(on-DR.amp)*.12;if(DR.amp<.01)DR.amp=0;return Math.sin(now/900)*.03*DR.amp}};
for(const t of['pointermove','pointerdown','wheel','keydown'])addEventListener(t,()=>{DR.touch=performance.now()},{passive:true,capture:true});
R.shadowMap.autoUpdate=false;cv.addEventListener('webglcontextrestored',()=>{DR.k=DR.sk=null});
function sig(){let a=7,b=7;const f=(h,v)=>(h*31+Math.round(v*1000))|0,mt=m=>{if(m.length!==undefined){for(const x of m)mt(x);return}a=(a*31+m.id)|0;a=f(a,m.opacity);if(m.color)a=f(a,m.color.r+m.color.g*3.1+m.color.b*7.3);if(m.emissive)a=f(a,m.emissiveIntensity*(1+m.emissive.r+m.emissive.g*3.1+m.emissive.b*7.3));if(m.map)a=(a*31+m.map.version*7+m.map.id)|0},go=o=>{if(!o.visible)return;const e=o.matrixWorld.elements;if(o.isMesh||o.isSprite||o.isLine||o.isPoints){let h=o.id;for(const i of[0,1,2,4,5,6,8,9,10,12,13,14])h=f(h,e[i]);if(o.geometry){const p=o.geometry.attributes.position;h=(h*31+o.geometry.id+(p?p.version*17:0))|0}if(o.isInstancedMesh){const q=o.instanceMatrix.array,n=o.count;h=(h*31+n)|0;for(let i=0;i<n;i++){const j=i*16;h=f(h,q[j]);h=f(h,q[j+12]);h=f(h,q[j+13]);h=f(h,q[j+14])}}a=(a*31+h)|0;if(o.castShadow)b=(b*31+h)|0;if(o.material)mt(o.material)}else if(o.isLight){a=f(a,o.intensity);a=f(a,e[12]+e[13]*3.1+e[14]*7.3);if(o.color)a=f(a,o.color.r+o.color.g*3.1+o.color.b*7.3)}for(const c of o.children)go(c)};go(sc);
 for(const v of cam.matrixWorld.elements)a=f(a,v*9);for(const v of cam.projectionMatrix.elements)a=f(a,v);a=f(a,R.toneMappingExposure);
 {const q=sun.shadow.camera;for(const v of[sun.position.x,sun.position.y,sun.position.z,sun.target.position.x,sun.target.position.y,sun.target.position.z,q.right,q.top])b=f(b,v)}return[(a*31+b)|0,b]}
function draw(now){sc.updateMatrixWorld();const[a,b]=sig(),ch=a!==DR.k,gap=now-DR.last;
 if(!ch&&!DR.low)return void(DR.n=0);if(!ch&&gap<220)return;// 止まったら、少し待ってくっきり描く
 const s=DR.sharp();if(ch&&gap<250){DR.n++;if(DR.n>8){DR.ms=(DR.ms||17)*.93+gap*.07;if(DR.n>24&&DR.ms>20.5&&(DR.q||s)>1){DR.q=Math.max(1,(DR.q||s)*.85);DR.ms=17;DR.n=9}}}else if(ch)DR.n=0;
 const w=ch&&DR.n>3&&DR.q?Math.min(DR.q,s):s;if(Math.abs(R.getPixelRatio()-w)>.01)R.setPixelRatio(w);DR.low=w<s-.01;
 if(b!==DR.sk){DR.sk=b;R.shadowMap.needsUpdate=true}DR.k=a;DR.last=now;DR.count=(DR.count||0)+1;R.render(sc,cam)}
let tkT=0;function frame(now){requestAnimationFrame(frame);if(!$('#web').hidden&&now-tkT>40){tkT=now;$('#webF').contentWindow.postMessage({tk:1},'*')}/* スマホの枠の中のタイマーへの合図 */const raw=Math.min((now-lastT)/1000,.25),dt=Math.min(raw,.05);lastT=now;const e=1-Math.exp(-raw*7),mv=Math.abs(goal.d-cur.d)/cur.d+goal.t.distanceTo(cur.t)*.05;
 cur.t.lerp(goal.t,e);cur.d+=(goal.d-cur.d)*e;cur.p+=(goal.p-cur.p)*e;cur.y+=(goal.y-cur.y)*e;
 cam.position.set(cur.t.x+cur.d*Math.sin(cur.p)*Math.sin(cur.y),cur.t.y+cur.d*Math.cos(cur.p),cur.t.z+cur.d*Math.sin(cur.p)*Math.cos(cur.y));cam.lookAt(cur.t);cam.updateMatrixWorld();
 if(mv>.004&&lastE&&(S.held||S.tool)&&!S.auto)aimAt(lastE);
 lamp+=(S.lamp-lamp)*e;if(isReal()){sun.intensity=.03+1.15*lamp;hemi.intensity=.05+.4*lamp;RealRoom.set(lamp,lamp);const v=lamp>.5?RM.eD:RM.eN;if(sc.environment!==v){sc.environment=v;DR.k=null}hemi.color.setRGB(.55+.45*lamp,.68+.26*lamp,1-.16*lamp)}else{sun.intensity=.05+1.35*lamp;hemi.intensity=.06+.36*lamp}room.userData.lamp.material.emissiveIntensity=1.6*lamp;R.toneMappingExposure=.52+.34*lamp-.3*(S.gl||0);
 simulate(Math.max(dt,.001));capGo(now);if(now-uiT>250)ui();
 if(S.tool==='tester'&&S.hole&&now%200<17)Models.setLcd((S.r.v[node(S.hole)]||0).toFixed(2));
 ghost();const work=!!so;if(work)solFrame(now,dt,e);
 // 右手
 const h=S.held,w=handR.want,busy=handR.from&&now-handR.t0<(calm?1:560),bp=S.press&&comp(S.press);
 if(work)w.copy(solW);else if(busy)w.copy(handR.from).setY(handR.from.y+.5);else if(h){const a=S.aim||V(2,BT,2),lift=S.hole?.35:.9,hiE=S.hole&&S.hole[0]==='E'?H.E1.y+Y0-BT:0;if(!h.a&&!FOOT[h.k]){const o=HOLD[h.k][0];w.set(a.x-o.x,BT-o.y+lift+hiE,a.z-o.z)}else w.set(a.x+(h.k==='res'?.2:.05),BT+GY[h.k]+lift+(holdE()?1.4:0),(h.k==='btn'||h.k==='mcu'&&!holdE())&&S.hole?0:a.z)}
 else if(BH)w.set(W.position.x+4.1,W.position.y+1.15,W.position.z+.9);
 else if(PH){const q=PH.o,u=q.userData;w.set(q.position.x+Math.min(u.half[0],6)*.9,q.position.y+u.half[1]+.15,q.position.z+Math.min(u.half[2],4)*.3)}
 else if(S.tool==='tester')w.set(S.aim.x,BT+1.25+(S.hole?.12:.8),S.aim.z+.75);else if(S.tool)w.set(Math.max(-2,Math.min(9,S.aim.x+3)),S.tool==='iron'?8.6:7.5,Math.max(-1,Math.min(6,S.aim.z+1)));
 else if(bp)w.set((H[bp.a].x+H[bp.b].x)/2+.1,BT+1,.1);else w.set(15.5,3.1,17.5);
 const d=handR.dip?(now-handR.dip)/260:2,dip=d<1?-Math.sin(d*Math.PI)*.45:0,act=h||S.tool||busy||bp||work;handR.yaw+=((act?(S.pose==='grab'?.75:1.02):.38)-handR.yaw)*e;handR.pos.lerp(w,1-Math.exp(-raw*(busy?11:18)));
 for(const p of['pinch','grab']){handR[p].position.copy(handR.pos);handR[p].position.y+=dip+(calm?0:DR.bob(now));const v=act?cur.y:0;handR.tw=(handR.tw||0)+(v-(handR.tw||0))*e*.5;handR[p].rotation.y=handR.yaw+handR.tw;handR[p].userData.hold.rotation.y=work?0:-handR.tw}
 for(const g of partsG.children)if(g.userData.cap){const q=S.press===g.userData.comp?.36:.45;g.userData.cap.position.y+=(q-g.userData.cap.position.y)*.4}
 {const k=svs().length>1||MADE.some(o=>o.userData.p&&o.position.x-o.userData.half[0]<-2&&o.position.z+o.userData.half[2]>2.5),a=1-Math.exp(-raw*5);handL.position.x+=((k?-19:-9.3)-handL.position.x)*a;handL.position.z+=((k?15:9.3)-handL.position.z)*a}
 // 部屋を遠くから見ている間は、手を出さない。場所を選ぶと手が出る
 {const hs=!!so||!far()||!!S.held||!!S.tool;handR.pinch.visible=hs&&S.pose==='pinch';handR.grab.visible=hs&&S.pose==='grab';handL.visible=hs&&!!SET.left&&!so}
 lcut.visible=far();for(const o of MADE)o.visible=!so;madeBin.visible=!!madeBin.userData.n&&!so;
 clear3(now);
 // 挿しかけの部品
 if(h&&(h.a||h.k==='lead'||h.k==='usb'||FOOT[h.k])&&!(busy&&!h.a&&h.k!=='lead'&&h.k!=='usb')){const ft=FOOT[h.k]&&foot(h.k,S.hole,h.flip),Y=handR.pos.y-Y0+dip-(h.k==='lead'?.5:GY[h.k]),k=[handR.pos.x.toFixed(2),Y.toFixed(2),handR.pos.z.toFixed(2),h.a,h.flip].join();
  if(k!==pk){pk=k;wipe(prev);if(holdE()){const E=Models.ESPC,q=ft?H.E1:V(handR.pos.x-9*Models.PITCH,Y+.5,handR.pos.z+1.27);prev.add(Models.part({k:'mcu',v:'esp32',bare:1},q,q,q,q))}else if(h.k==='mcu'){const x=ft?H[ft[0]].x:handR.pos.x-(mcuW(h)>>1)*Models.PITCH,z=ft?H[ft[0]].z:handR.pos.z-mcuD(h)/2;{const q=V(x,Y,z);prev.add(Models.part({k:'mcu',v:h.v},q,q,q,q))}}else if(h.k==='usb')prev.add(Models.usbCable(V(handR.pos.x+(espC()?-.9:.9),Y,handR.pos.z),false,!!espC()));else if(h.k==='lead')prev.add(Models.batLead(h.v==='a',V(handR.pos.x,Y,handR.pos.z),true));else if(FOOT[h.k]){const s=.254*(h.flip?-1:1),q=ft?H[S.hole]:handR.pos,z=h.k==='btn'&&ft?0:q.z,L=h.k==='btn'?[[-s,-.381],[s,-.381],[-s,.381],[s,.381]]:h.k==='oled'?[[-.254,0],[0,0],[.254,0],[.508,0]]:[[-s,0],[0,0],[s,0]];prev.add(Models.part(h,...L.map(([a,b])=>V(q.x+a,Y,z+b))))}
   else prev.add(Models.part(h,H[h.a],V(handR.pos.x,Y,handR.pos.z)))}}else if(prev.children.length){wipe(prev);pk=''}
 // 穴の目印・光る案内
 const tg=S.hole&&!holdE()?(h&&FOOT[h.k]?foot(h.k,S.hole,h.flip)||[]:[S.hole]):[],nd=tg.map(node);if(h&&h.k==='usb'&&SET.guide&&!S.hole&&!S.auto){const q=usbAt();if(q)S.flash={t:now-now%3267,pos:q.clone().setX(q.x+(espC()?-.3:.3)),holes:[]}}else if(holdE()&&SET.guide&&!S.hole&&!S.auto)S.flash={t:now-now%3267,pos:Models.ESPC.clone().setY(Models.ESPC.y+2.1),holes:[]};else if(PH&&PH.to&&!PH.j&&SET.guide&&!S.auto)S.flash={t:now-now%3267,pos:jPos(PH.to),holes:[]};else if(S.flash&&S.flash.holes&&!S.flash.holes.length&&!S.flash.obj&&!S.flash.nodes)S.flash=null,dots.flash.count=0;place(dots.aim,tg,.03);place(dots.hint,h?hints():[],.025,calm?1:1+.22*Math.sin(now/170));place(dots.net,tg.length&&SET.net?Object.keys(H).filter(k=>nd.includes(node(k))&&!tg.includes(k)):[],.012);
 const f=S.flash,on=f&&now-f.t<4200;arrow.visible=!!on;if(on){const s=1+.35*Math.sin((now-f.t)/130);place(dots.flash,f.holes||[],.03,calm?1:s);arrow.position.copy(f.pos);arrow.position.y+=Y0+.35+(calm?0:Math.abs(Math.sin((now-f.t)/260))*.6);arrow.scale.setScalar(Math.max(.6,cur.d/42));beamG.children.forEach(m=>m.material.opacity=.38+.25*Math.sin((now-f.t)/130))}else if(f){S.flash=null;dots.flash.count=0;wipe(beamG)}
 const hv=!S.auto&&hover&&(!S.tool||CUT.includes((hover.userData.c||{}).k))&&!S.held?hover:null;if(hv!==S.hoverId){S.hoverId=hv;wipe(markG);if(hv)markG.add(halo(hv,'#ffd21f'))}
 for(const s of[...smokes]){const u=s.userData;u.t+=dt;if(u.t<0)continue;s.position.y+=dt*1.7;s.position.x+=dt*u.x;s.scale.setScalar(.4+u.t*1.3);s.material.opacity=Math.max(0,.5-u.t*.3);if(u.t>1.7){s.parent&&s.parent.remove(s);smokes.splice(smokes.indexOf(s),1)}}
 draw(now)}

function start(d){try{d=d&&(d.boards||d.c)?d:JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){d={}}
 d=d||{};if(d.c)d={m:'led',boards:{led:d.c},done:[]};build();const good=c=>c&&pins(c).every(h=>H[h])&&(c.k==='bat'||Circuit.full(c));
 for(const k in d.boards||{})S.boards[k]=(d.boards[k]||[]).filter(good);S.mid=d.v>=3&&Missions.L.some(m=>m.id===d.m)?d.m:'free';/* 前の版のデータは残したまま、自由工作から始める */S.done=d.done||[];S.code=d.code||{};S.blk=d.blk||{};S.txt=d.txt||{};S.pcb={};for(const k in d.pcb||{})S.pcb[k]={st:d.pcb[k].st||{}};S.brd=d.brd==='pcb'?'pcb':'bb';showBrd();S.comps=(S.boards[S.mid]||[]).map(c=>({...c}));S.nid=Math.max(0,...S.comps.map(c=>c.id))+1;setTray();
 setPose('pinch');S.aim=V(2,BT,2);applySet();size();view('desk',true);const ro=new ResizeObserver(size);ro.observe(stage);ro.observe($('#memo'));sync();const nw=madeInit();drawPaper();if(document.fonts)document.fonts.ready.then(drawPaper);requestAnimationFrame(frame);roomStart();svRoom();if(location.hash==='#part'){history.replaceState(null,'',location.pathname);view('hand',true);if(nw){mShow(nw);const k=fitOf(nw).ok;lastO=nw;const J=Missions.JOB[mis().job];if(J&&jCan().includes(nw.userData.part))note(`印刷した${J.n}が、届きました`,`${J.n}を持って、${J.to}の上でクリックすると、取り付けられます。`,'good',J.n+'を持つ');else note('作った部品を、作業マットに置きました',k?`本物と同じ大きさです。${bdName()}が入ります。${inBox()}`:'本物と同じ大きさです。クリックで持ち、もう一度クリックで置きます。','good',k?'基板を入れる':'')}}else if(/^#go=/.test(location.hash)){const id=location.hash.slice(4);history.replaceState(null,'',location.pathname);if(Missions.L.some(m=>m.id===id))toChal(id)}else if(location.hash==='#pc'){view('pc',true);history.replaceState(null,'',location.pathname)}else if(location.hash==='#code'){history.replaceState(null,'',location.pathname);if(free()||mcuC()||mis().mcu)openCode(true);else{view('pc',true);deskOn(codeApp())}}}
window.bench={get JN(){return JN},jSeat,jTake,jAuto,jTo,jFit,joinUp,mTake,mPut,mTurn,mOut,mAim,toCad,status,live,DR,draw,ENV,heat,webOpen,webClose,espC,mcuV,isE,openMenu,openChal,toChal,svs,moveSv,autoCase,svRoom,H,PARTS,TRAY,openTray,setTray,MADE,get BX(){return BX},get BH(){return BH},get SL(){return SL},fitOf,boardInto,bTake,bdTop,topOf,W:()=>W,get PH(){return PH},mFree,mMap,mY,openMade,kiSave,openSolder,closeSolder,setBrd,solAll,left0,touch,lift,solDemo,get so(){return so},openCode,openSheet,openShop,flash,get prog(){return prog},R,sc,S,SET,sync,demo,view,take,plug,drop,pickTool,go,show,cur,goal,cam,toolObj,mis,get leads(){return leads},get parts(){return partsG.children},get hover(){return hover}};// 動作確認用
window.claude?.hot?.snapshot?.(store);
// 文字の形がそろってから始める（最大2秒待つ）
const boot=async d=>{try{await Promise.race([Promise.all([400,700].map(w=>document.fonts.load(w+' 40px "BIZ UDPGothic"','抵抗0123456789.ΩkMµF線赤緑青光可変押電池空き'))),sleep(2000)])}catch(e){}setTimeout(()=>start(d),30)};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}
