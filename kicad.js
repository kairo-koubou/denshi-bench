// 組んだ回路を、KiCad 7以降で開ける回路図（.kicad_sch）とプロジェクト一式（zip）にする
const Kicad=(()=>{
const{node,pins,full,NT,NB}=Circuit,G=1.27,U=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const n=v=>String(+(+v).toFixed(4)),q=s=>'"'+String(s).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\s+/g,' ')+'"';
const fx=(o='')=>`(effects (font (size 1.27 1.27))${o})`;
// ---- 記号。端子の番号と位置は、KiCad標準ライブラリと同じ（[x,y,向き,長さ,種類,名前]、上が＋y） ----
const pl=(p,w=0,f='none')=>`(polyline (pts ${p.map(a=>`(xy ${a[0]} ${a[1]})`).join(' ')}) (stroke (width ${w}) (type default)) (fill (type ${f})))`,rc=(a,b,c,d,w=0,f='none')=>`(rectangle (start ${a} ${b}) (end ${c} ${d}) (stroke (width ${w}) (type default)) (fill (type ${f})))`;
const V2=(l,h,a='~',b='~')=>({1:[0,h,270,l,'passive',a],2:[0,-h,90,l,'passive',b]}),AR=y=>pl([[-1.524,y],[-4.064,y+2.54]])+pl([[-2.286,y],[-1.524,y],[-1.524,y+.762]]);
const NANO={1:[-12.7,12.7,0,'D1/TX'],2:[-12.7,15.24,0,'D0/RX'],3:[12.7,12.7,180,'~{RESET}'],4:[0,-25.4,90,'GND'],5:[-12.7,10.16,0,'D2'],6:[-12.7,7.62,0,'D3'],7:[-12.7,5.08,0,'D4'],8:[-12.7,2.54,0,'D5'],9:[-12.7,0,0,'D6'],10:[-12.7,-2.54,0,'D7'],11:[-12.7,-5.08,0,'D8'],12:[-12.7,-7.62,0,'D9'],13:[-12.7,-10.16,0,'D10'],14:[-12.7,-12.7,0,'D11'],15:[-12.7,-15.24,0,'D12'],16:[-12.7,-17.78,0,'D13'],17:[2.54,25.4,270,'3V3'],18:[12.7,5.08,180,'AREF'],19:[12.7,0,180,'A0'],20:[12.7,-2.54,180,'A1'],21:[12.7,-5.08,180,'A2'],22:[12.7,-7.62,180,'A3'],23:[12.7,-10.16,180,'A4'],24:[12.7,-12.7,180,'A5'],25:[12.7,-15.24,180,'A6'],26:[12.7,-17.78,180,'A7'],27:[5.08,25.4,270,'+5V'],28:[12.7,15.24,180,'~{RESET}'],29:[2.54,-25.4,90,'GND'],30:[-2.54,25.4,270,'VIN']};
// ESP32（DevKitC・38ピン）：番号1〜19＝3V3の列、20〜38＝GNDの列。どちらもアンテナ側から
const ENM=Circuit.EN.map(n=>n==='5V'?'+5V':n),ESPP=Object.fromEntries(ENM.map((s,i)=>[i+1,i<19?[-15.24,22.86-i*2.54,0,s]:[15.24,22.86-(i-19)*2.54,180,s]]));
const PT={'3V3':'power_out','+5V':'power_out',GND:'power_in',VIN:'power_in',AREF:'input','~{RESET}':'input'};
const SYM={
 res:{id:'Device:R',r:'R',p:V2(1.27,3.81),g:rc(-1.016,-2.54,1.016,2.54,.254)},
 ldr:{id:'Device:R_Photo',r:'R',p:V2(1.27,3.81),g:rc(-1.016,2.54,1.016,-2.54,.254)+AR(-2.286)+AR(-.762)},
 cap:{id:'Device:C_Polarized',r:'C',p:V2(2.794,3.81),g:rc(-2.286,.508,2.286,1.016)+rc(-2.286,-1.016,2.286,-.508,0,'outline')+pl([[-1.778,2.286],[-.762,2.286]])+pl([[-1.27,2.794],[-1.27,1.778]])},
 bat:{id:'Device:Battery',r:'BT',p:V2(2.54,5.08,'+','-'),g:rc(-2.286,-1.27,2.286,-1.524,0,'outline')+rc(-2.286,1.778,2.286,1.524,0,'outline')+rc(-1.524,-2.032,1.524,-2.54,0,'outline')+rc(-1.524,1.016,1.524,.508,0,'outline')+pl([[0,-1.27],[0,.508]])+pl([[0,1.778],[0,2.54]])+pl([[.762,3.048],[1.778,3.048]],.254)+pl([[1.27,3.556],[1.27,2.54]],.254)},
 led:{id:'Device:LED',r:'D',h:1,p:{1:[-3.81,0,0,2.54,'passive','K'],2:[3.81,0,180,2.54,'passive','A']},g:pl([[-1.27,-1.27],[-1.27,1.27]],.254)+pl([[-1.27,0],[1.27,0]])+pl([[1.27,-1.27],[1.27,1.27],[-1.27,0],[1.27,-1.27]],.254)+pl([[-3.048,-.762],[-4.572,-2.286],[-3.81,-2.286],[-4.572,-2.286],[-4.572,-1.524]])+pl([[-1.778,-.762],[-3.302,-2.286],[-2.54,-2.286],[-3.302,-2.286],[-3.302,-1.524]])},
 btn:{id:'Switch:SW_Push',r:'SW',h:1,p:{1:[-5.08,0,0,2.54,'passive','1'],2:[5.08,0,180,2.54,'passive','2']},g:'(circle (center -2.032 0) (radius 0.508) (stroke (width 0) (type default)) (fill (type none)))(circle (center 2.032 0) (radius 0.508) (stroke (width 0) (type default)) (fill (type none)))'+pl([[-2.54,1.27],[2.54,1.27]])+pl([[0,1.27],[0,3.048]])},
 pot:{id:'Device:R_Potentiometer',r:'RV',p:{1:[0,3.81,270,1.27,'passive','1'],2:[3.81,0,180,1.27,'passive','2'],3:[0,-3.81,90,1.27,'passive','3']},g:rc(1.016,2.54,-1.016,-2.54,.254)+pl([[2.54,0],[1.524,0]])+pl([[1.143,0],[2.286,.508],[2.286,-.508],[1.143,0]],0,'outline')},
 npn:{id:'Transistor_BJT:2SC1815',r:'Q',p:{1:[2.54,-5.08,90,2.54,'passive','E'],2:[2.54,5.08,270,2.54,'passive','C'],3:[-5.08,0,0,5.08,'input','B']},g:pl([[0,1.905],[0,-1.905]],.508)+pl([[0,.635],[2.54,2.54]])+pl([[0,-.635],[2.54,-2.54]])+pl([[2.413,-2.413],[1.27,-2.032],[1.778,-1.397],[2.413,-2.413]],0,'outline')+'(circle (center 1.27 0) (radius 2.8194) (stroke (width 0.254) (type default)) (fill (type none)))'},
 npn2:{id:'Device:Q_NPN_ECB',r:'Q'},pnp:{id:'Transistor_BJT:2SA1015',r:'Q'},
 servo:{id:'Connector_Generic:Conn_01x03',r:'J',p:{1:[-5.08,2.54,0,3.81,'passive','Pin_1'],2:[-5.08,0,0,3.81,'passive','Pin_2'],3:[-5.08,-2.54,0,3.81,'passive','Pin_3']},g:rc(-1.27,3.81,1.27,-3.81,.254,'background')+[2.54,0,-2.54].map(y=>rc(-1.27,y+.127,0,y-.127,.1524)).join('')},
 oled:{id:'Connector_Generic:Conn_01x04',r:'J',p:Object.fromEntries([2.54,0,-2.54,-5.08].map((y,i)=>[i+1,[-5.08,y,0,3.81,'passive','Pin_'+(i+1)]])),g:rc(-1.27,3.81,1.27,-6.35,.254,'background')+[2.54,0,-2.54,-5.08].map(y=>rc(-1.27,y+.127,0,y-.127,.1524)).join('')},
 mcu:{id:'MCU_Module:Arduino_Nano_v3.x',r:'A',show:1,p:Object.fromEntries(Object.entries(NANO).map(([k,[x,y,a,t]])=>[k,[x,y,a,2.54,PT[t]||'bidirectional',t]])),g:rc(-10.16,22.86,10.16,-22.86,.254,'background')},
 esp:{id:'bench:ESP32_DevKitC_38P',r:'A',show:1,p:Object.fromEntries(Object.entries(ESPP).map(([k,[x,y,a,t]])=>[k,[x,y,a,2.54,{GND:k==='14'?'power_in':'passive','3V3':'power_out','+5V':'power_out',EN:'input'}[t]||'bidirectional',t]])),g:rc(-12.7,25.4,12.7,-25.4,.254,'background')},
 flg:{id:'power:PWR_FLAG',r:'#FLG',pw:1,p:{1:[0,0,90,0,'power_out','pwr']},g:pl([[0,0],[0,1.27],[-1.016,1.905],[0,2.54],[1.016,1.905],[0,1.27]])}};
SYM.tmp=SYM.dht=SYM.servo;SYM.npn2.p=SYM.pnp.p=SYM.npn.p;SYM.npn2.g=SYM.npn.g;SYM.pnp.g=SYM.npn.g.replace(pl([[2.413,-2.413],[1.27,-2.032],[1.778,-1.397],[2.413,-2.413]],0,'outline'),pl([[.635,-.889],[1.778,-1.27],[1.27,-1.905],[.635,-.889]],0,'outline'));
// XIAO（14ピン）：番号1〜7＝D0〜D6、8〜14＝D7〜5V。USBを上にして、左上から左回り
const XNM=[...Circuit.XB,...[...Circuit.XT].reverse()],isX=Circuit.isX;SYM.xiao={id:'bench:XIAO_SAMD21',r:'A',show:1,p:Object.fromEntries(XNM.map((s,i)=>[i+1,i<7?[-12.7,7.62-i*2.54,0,2.54,'bidirectional',s]:[12.7,-7.62+(i-7)*2.54,180,2.54,{GND:'power_in','3V3':'power_out','5V':'power_out'}[s]||'bidirectional',s==='5V'?'+5V':s]])),g:rc(-10.16,10.16,10.16,-10.16,.254,'background')};
// Raspberry Pi Pico（40ピン）：番号1〜20＝GP0〜GP15の列、21〜40＝GP16〜VBUSの列。USBを上にして、左上から左回り。番号と位置は公式の図と同じ
const isR=Circuit.isR,RNM=[...Circuit.RB,...[...Circuit.RT].reverse()];SYM.pico={id:'bench:RaspberryPi_Pico',r:'A',show:1,p:Object.fromEntries(RNM.map((s,i)=>[i+1,[i<20?-15.24:15.24,i<20?24.13-i*2.54:-24.13+(i-20)*2.54,i<20?0:180,2.54,{GND:i===2?'power_in':'passive',AGND:'passive','3V3':'power_out',VBUS:'power_out',VSYS:'passive',ADC_VREF:'passive',RUN:'input','3V3_EN':'input'}[s]||'bidirectional',s]])),g:rc(-12.7,26.67,12.7,-26.67,.254,'background')};
const isQ=x=>x.t==='npn',isJ=x=>/^(servo|oled|tmp|dht)$/.test(x.k),FP={oled:'Connector_PinSocket_2.54mm:PinSocket_1x04_P2.54mm_Vertical',tmp:'Package_TO_SOT_THT:TO-92_Inline',dht:'Connector_PinSocket_2.54mm:PinSocket_1x03_P2.54mm_Vertical',servo:'Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical',res:'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',ldr:'OptoDevice:R_LDR_5.1x4.3mm_P3.4mm_Vertical',led:'LED_THT:LED_D5.0mm',btn:'Button_Switch_THT:SW_PUSH_6mm',pot:'Potentiometer_THT:Potentiometer_Bourns_3386P_Vertical',npn:'Package_TO_SOT_THT:TO-92_Inline',bat:'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical',mcu:'Module:Arduino_Nano',esp:'bench:ESP32_DevKitC_38P',xiao:'bench:XIAO_SAMD21',pico:'bench:RaspberryPi_Pico'};
const val=c=>({res:Circuit.OHM(c.v).replace('Ω',''),led:'LED_'+({red:'Red',green:'Green',blue:'Blue',white:'White'}[c.v]),cap:c.v+'uF',btn:'SW_Push',pot:'10k',ldr:'CdS',npn:(Circuit.TR[c.v]||Circuit.TR[0]).n,servo:'Servo(GND,+,SIG)',oled:'OLED_SSD1306(GND,VCC,SCL,SDA)',tmp:'MCP9700A(+,OUT,GND)',dht:'DHT11(SIG,+,GND)',bat:'4.5V',mcu:isR(c)?'RaspberryPi_Pico':isX(c)?'XIAO_SAMD21':Circuit.isE(c)?'ESP32_DevKitC':'Arduino_Nano'})[c.k];
const lib=s=>{const nm=s.id.split(':')[1];return`    (symbol ${q(s.id)}${s.pw?' (power)':''}${s.show?'':' (pin_numbers hide)'} (pin_names (offset ${s.show?1.016:0})${s.show?'':' hide'}) (in_bom yes) (on_board yes)
      (property "Reference" ${q(s.r)} (at 0 5.08 0) ${fx(s.pw?' hide':'')})
      (property "Value" ${q(nm)} (at 0 -5.08 0) ${fx()})
      (property "Footprint" "" (at 0 0 0) ${fx(' hide')})
      (property "Datasheet" "~" (at 0 0 0) ${fx(' hide')})
      (symbol ${q(nm+'_0_1')} ${s.g})
      (symbol ${q(nm+'_1_1')}
${Object.entries(s.p).map(([k,[x,y,a,l,t,m]])=>`        (pin ${t} line (at ${n(x)} ${n(y)} ${a}) (length ${l}) (name ${q(m)} ${fx()}) (number ${q(k)} ${fx()}))`).join('\n')}
      )
    )`};
const turn=(x,y,a)=>a===90?[-y,-x]:a===180?[-x,y]:a===270?[y,x]:[x,-y];
// ---- 部品とつながり ----
function parts(comps){const up={},f=a=>up[a]===undefined||up[a]===a?a:up[a]=f(up[a]),j=(a,b)=>{up[f(a)]=f(b)},L=[],cnt={};
 const mc=comps.find(c=>c.k==='mcu'&&c.a),nn=i=>i<15?i:i,ok=comps.filter(c=>full(c));
 for(const c of ok){if(c.k==='wire')j(node(c.a),node(c.b));if(c.k==='btn'){j(node(c.a),node(c.c));j(node(c.b),node(c.d))}}
 // 物理的なピン順（左上のTX=1番から、1〜15＝TX…D12、16〜30＝D13…VIN）
 const mp=Circuit.isE(mc)?pins(mc).map((h,i)=>({no:i+1,name:Circuit.EN[i],h})):isX(mc)?pins(mc).map((h,i)=>({no:i<7?14-i:i-6,name:Circuit.XN[i],h})):isR(mc)?pins(mc).map((h,i)=>({no:i<20?40-i:i-19,name:Circuit.RN[i],h})):mc?pins(mc).map((h,i)=>({no:i<15?15-i:i+1,name:i<15?NT[i]:NB[i-15],h})):[];mp.filter(p=>/GND$/.test(p.name)).forEach((p,i,A)=>i&&j(node(A[0].h),node(p.h)));
 for(const c of ok){if(c.k==='wire')continue;const kk=c.k==='npn'?{2120:'npn2',1015:'pnp'}[c.v]||'npn':Circuit.isE(c)?'esp':isX(c)?'xiao':isR(c)?'pico':c.k,s=SYM[kk],r=s.r,N=h=>f(node(h));let p;
  if(c.k==='mcu')p=Object.fromEntries(mp.map(x=>[x.no,N(x.h)]));else if(c.k==='led')p={1:N(c.b),2:N(c.a)};else if(c.k==='npn')p={1:N(c.a),2:N(c.b),3:N(c.c)};else if(c.k==='oled')p={1:N(c.a),2:N(c.b),3:N(c.c),4:N(c.d)};else if(c.k==='pot'||isJ(c))p={1:N(c.a),2:N(c.b),3:N(c.c)};else p={1:N(c.a),2:N(c.b)};
  L.push({k:kk,t:c.k,id:c.id,ref:r+(cnt[r]=(cnt[r]||0)+1),val:val(c),fp:c.k==='cap'?c.v>=1000?'Capacitor_THT:CP_Radial_D10.0mm_P5.00mm':'Capacitor_THT:CP_Radial_D6.3mm_P2.50mm':c.k==='pot'&&c.v?'Potentiometer_THT:Potentiometer_Alps_RK09K_Single_Vertical':FP[kk]||FP[c.k],p})}
 // マイコンのピンは、外の部品とつながっている所だけ使う
 const ext=new Set(L.filter(x=>x.t!=='mcu').flatMap(x=>Object.values(x.p)));for(const x of L)if(x.t==='mcu')for(const k in x.p)if(!ext.has(x.p[k]))x.p[k]=null;
 const deg={};for(const x of L)for(const k in x.p)if(x.p[k])deg[x.p[k]]=(deg[x.p[k]]||0)+1;
 const bat=L.find(x=>x.k==='bat'),nano=L.find(x=>x.t==='mcu'),es=!!nano&&nano.k==='esp',name={},pin={},used=new Set(),set=(net,s)=>{if(net&&!name[net]&&!used.has(s)){name[net]=s;used.add(s)}};
 const gnd=bat?bat.p[2]:nano&&nano.p[{esp:14,xiao:13,pico:3}[nano.k]||4],v5=nano&&nano.p[{esp:1,xiao:14,pico:40}[nano.k]||27],vp=bat?bat.p[1]:v5||null;set(gnd,'GND');if(bat)set(vp,'+4V5');
 if(nano){for(const m of mp){const net=nano.p[m.no];if(!net)continue;pin[net]=1;set(net,{'5V':'+5V','3V3':'+3V3',GND:'GND_USB'}[m.name]||m.name)}}
 let i=1;for(const x of L)for(const k in x.p)if(x.p[k])if(!name[x.p[k]])set(x.p[k],'N'+i++);
 return{L,deg,name,pin,gnd,vp,bat,nano}}
// ---- 図にする：＋を上、GNDを下にして、直列の部品を縦に並べる ----
const THRU=x=>x.k==='pnp'?[['1','2']]:isQ(x)?[['2','1']]:x.k==='pot'?[['1','3'],['3','1']]:[['1','2'],['2','1']];
function sheet(comps,title,proj){const M=parts(comps),{L,deg,name,pin,gnd,vp,bat,nano}=M,root=U(),W=[],J=[],LB=[],NC=[],S=[],wire=(a,b,c,d)=>{if(a!==c||b!==d)W.push([a,b,c,d])};
 const label=(x,y,net,a=0)=>LB.push([x,y,a,name[net]]);
 const left=new Set(L.filter(x=>x!==bat&&x!==nano&&!isJ(x))),sv=L.filter(isJ),cols=bat?[[[bat,'1','2']]]:[];
 const score=net=>net===gnd?-5:net===vp&&vp?4:pin[net]?3:deg[net]>2?2:deg[net]===1?1:0;
 while(left.size){let best=null,bs=-99;for(const x of left)for(const[a,b]of THRU(x)){const v=score(x.p[a])-(x.p[b]===vp?3:0);if(v>bs){bs=v;best=[x,a,b]}}
  const col=[best];left.delete(best[0]);for(;;){const[x,,b]=col[col.length-1],net=x.p[b];if(!net||net===gnd||net===vp||deg[net]<2)break;let nx=null;for(const y of left)for(const[a,c]of THRU(y))if(y.p[a]===net&&y.p[c]!==vp&&(!nx||(isQ(y)&&!isQ(nx[0]))))nx=[y,a,c];if(!nx)break;col.push(nx);left.delete(nx[0])}cols.push(col)}
 const yT=30*G,x0=nano?90*G:26*G,DX=28*G,vt=[],gt=[];let low=0;
 const place=(x,cx,cy,a)=>{S.push([x,cx,cy,a]);const o={};for(const k in SYM[x.k].p){const[px,py]=SYM[x.k].p[k],[dx,dy]=turn(px,py,a);o[k]=[+(cx+dx).toFixed(4),+(cy+dy).toFixed(4)]}return o};
 cols.forEach((col,i)=>{const X=x0+i*DX;let y=yT+6*G,prev=null;
  col.forEach(([x,a,b],n)=>{const s=SYM[x.k],ang=s.h?(a==='2'?90:270):x.k==='pnp'?180:a==='1'||isQ(x)?0:180,[tx,ty]=turn(s.p[a][0],s.p[a][1],ang),P=place(x,X-tx,y-ty,ang),A=P[a],B=P[b],net=x.p[a];
   if(prev){wire(X,prev,X,A[1]);if(deg[net]>2)label(X,(prev+A[1])/2,net)}
   else if(net===vp&&vp){wire(X,yT,X,A[1]);vt.push(X)}else if(deg[net]<2)NC.push(A);else{wire(X,A[1]-4*G,X,A[1]);label(X,A[1]-4*G,net)}
   // 横に出る端子（ベース・つまみ）
   for(const k in P)if(k!==a&&k!==b){const[qx,qy]=P[k],m=x.p[k],d=qx<X?-1:1;if(deg[m]<2)NC.push(P[k]);else{wire(qx,qy,qx+d*4*G,qy);label(qx+d*4*G,qy,m,d<0?180:0)}}
   prev=B[1];y=B[1]+6*G});
  const[z,,b]=col[col.length-1],net=z.p[b];low=Math.max(low,prev);if(net===gnd&&gnd)gt.push([X,prev]);else if(deg[net]<2)NC.push([X,prev]);else{wire(X,prev,X,prev+4*G);label(X,prev+4*G,net);low=Math.max(low,prev+4*G)}});
 // サーボ・画面・センサーは、3〜4本ピンのコネクターとして右に並べる
 sv.forEach((x,i)=>{const X=x0+cols.length*DX+4*G,Y=yT+(10+i*14)*G,P=place(x,X,Y,0);for(const k in P){const[a,b]=P[k],m=x.p[k];if(deg[m]<2)NC.push(P[k]);else{wire(a,b,a-4*G,b);label(a-4*G,b,m,180)}}low=Math.max(low,Y+6*G)});
 const yB=low+6*G;for(const[X,y]of gt)wire(X,y,X,yB);
 const rail=(xs,y,net)=>{xs.sort((a,b)=>a-b);for(let i=1;i<xs.length;i++){wire(xs[i-1],y,xs[i],y);if(i<xs.length-1)J.push([xs[i],y])}if(xs.length)label(xs[0],y,net)};
 const gx=gt.map(t=>t[0]);
 let h=yB;if(nano){const cx=44*G,cy=46*G,P=place(nano,cx,cy,0);h=Math.max(h,cy+30*G);for(const k in P){const net=nano.p[k],[x,y]=P[k];if(!net){NC.push([x,y]);continue}const a=SYM[nano.k].p[k][2],d=5*G;if(a===0){wire(x,y,x-d,y);label(x-d,y,net,180)}else if(a===180){wire(x,y,x+d,y);label(x+d,y,net)}else if(k==='4'&&nano.k==='mcu'){wire(x,y,x,y+3*G);label(x,y+3*G,net,180)}else{const e=a===270?-1:1;wire(x,y,x,y+e*3*G);label(x,y+e*3*G,net)}}
  // GNDの電源元の印（KiCadの検査で警告が出ないように）
  if(gx.length){const X=Math.min(...gx)-6*G;gx.push(X);S.push([{k:'flg',ref:'#FLG01',val:'PWR_FLAG',fp:'',p:{1:gnd}},X,yB,0])}}
 rail(vt,yT,vp);rail(gx,yB,gnd);
 const w=x0+(cols.length+(sv.length?1:0))*DX,PG=[['A4',297,210],['A3',420,297],['A2',594,420],['A1',841,594],['A0',1189,841]],pg=PG.find(p=>w<p[1]-10&&h<p[2]-45)||PG[4];
 const used=[...new Set(S.map(s=>s[0].k))].map(k=>SYM[k]);
 const inst=([x,X,Y,a])=>{const s=SYM[x.k],m=x.t==='mcu',fa=a%180?90:0,o=m||x.k==='flg'?0:x.k==='pot'&&a===0?-7*G:isQ(x)?(a?-8:8)*G:6*G,ry=m?Y-(x.k==='esp'?24:25)*G:x.k==='flg'?Y-3*G:Y-G,vy=m?Y-(x.k==='esp'?22:23)*G:x.k==='flg'?Y-3*G:Y+G,ox=m?-14*G:o;
  return`  (symbol (lib_id ${q(s.id)}) (at ${n(X)} ${n(Y)} ${a}) (unit 1)
    (in_bom yes) (on_board yes) (dnp no)
    (uuid ${U()})
    (property "Reference" ${q(x.ref)} (at ${n(X+ox)} ${n(ry)} ${fa}) ${fx(x.k==='flg'?' hide':'')})
    (property "Value" ${q(x.val)} (at ${n(X+ox)} ${n(vy)} ${fa}) ${fx()})
    (property "Footprint" ${q(x.fp)} (at ${n(X)} ${n(Y)} 0) ${fx(' hide')})
    (property "Datasheet" "~" (at ${n(X)} ${n(Y)} 0) ${fx(' hide')})
${Object.keys(s.p).map(k=>`    (pin ${q(k)} (uuid ${U()}))`).join('\n')}
    (instances (project ${q(proj)} (path ${q('/'+root)} (reference ${q(x.ref)}) (unit 1))))
  )`};
 return{M,sch:`(kicad_sch (version 20230121) (generator eeschema)

  (uuid ${root})

  (paper "${pg[0]}")

  (title_block
    (title ${q(title)})
    (comment 1 "3D電子工作ベンチで組んだ回路")
  )

  (lib_symbols
${used.map(lib).join('\n')}
  )

${J.map(([x,y])=>`  (junction (at ${n(x)} ${n(y)}) (diameter 0) (color 0 0 0 0) (uuid ${U()}))`).join('\n')}
${NC.map(([x,y])=>`  (no_connect (at ${n(x)} ${n(y)}) (uuid ${U()}))`).join('\n')}
${W.map(([a,b,c,d])=>`  (wire (pts (xy ${n(a)} ${n(b)}) (xy ${n(c)} ${n(d)})) (stroke (width 0) (type default)) (uuid ${U()}))`).join('\n')}
${LB.map(([x,y,a,s])=>`  (label ${q(s)} (at ${n(x)} ${n(y)} ${a}) (fields_autoplaced) (effects (font (size 1.27 1.27)) (justify ${a===180?'right':'left'} bottom)) (uuid ${U()}))`).join('\n')}
${S.map(inst).join('\n')}

  (sheet_instances
    (path "/" (page "1"))
  )
)
`}}
// ---- zip（圧縮なし） ----
const TB=Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?i>>>1^0xEDB88320:i>>>1;return i>>>0}),crc=b=>{let c=~0;for(const x of b)c=c>>>8^TB[(c^x)&255];return~c>>>0};
function zip(files){const out=[],cd=[];let off=0,d=new Date(),tm=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,dt=(d.getFullYear()-1980)<<9|d.getMonth()+1<<5|d.getDate();const E=new TextEncoder(),le=(...a)=>{const r=[];for(const[v,k]of a)for(let i=0;i<k;i++)r.push(v>>>8*i&255);return Uint8Array.from(r)};
 for(const[nm,tx]of files){const N=E.encode(nm),D=E.encode(tx),H=[[20,2],[0x800,2],[0,2],[tm,2],[dt,2],[crc(D),4],[D.length,4],[D.length,4],[N.length,2],[0,2]];out.push(le([0x04034b50,4],...H),N,D);cd.push(le([0x02014b50,4],[20,2],...H,[0,2],[0,2],[0,2],[0,4],[off,4]),N);off+=30+N.length+D.length}
 const z=cd.reduce((s,a)=>s+a.length,0),all=[...out,...cd,le([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[z,4],[off,4],[0,2])],r=new Uint8Array(all.reduce((s,a)=>s+a.length,0));let i=0;for(const a of all){r.set(a,i);i+=a.length}return r}
// ESP32の基板用の形：2.54mm間隔×19ピンが2列、列の間隔25.4mm（1番ピンが原点）
const espFp=()=>{const bx=(l,a,b,c,d,w)=>[[a,b,c,b],[c,b,c,d],[c,d,a,d],[a,d,a,b]].map(p=>`  (fp_line (start ${p[0]} ${p[1]}) (end ${p[2]} ${p[3]}) (stroke (width ${w}) (type solid)) (layer "${l}"))`).join('\n');
 return`(footprint "ESP32_DevKitC_38P" (version 20221018) (generator bench)
  (layer "F.Cu")
  (descr "ESP32 DevKitC, 38 pins, row spacing 25.4mm")
  (attr through_hole)
  (fp_text reference "REF**" (at 12.7 -7.5) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
  (fp_text value "ESP32_DevKitC_38P" (at 12.7 49) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
  (fp_text user "USB" (at 12.7 45.5) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
${bx('F.SilkS',-1.5,-4.8,26.9,47.5,.12)}
${bx('F.CrtYd',-1.8,-5.1,27.2,47.8,.05)}
${ENM.map((s,i)=>`  (pad "${i+1}" thru_hole ${i?'oval':'rect'} (at ${i<19?0:25.4} ${n(i%19*2.54)}) (size 1.7 1.7) (drill 1) (layers "*.Cu" "*.Mask"))`).join('\n')}
)
`};
function xiFp(){const box=(l,a,b,c,d,w)=>`  (fp_rect (start ${a} ${b}) (end ${c} ${d}) (stroke (width ${w}) (type solid)) (fill none) (layer "${l}"))`,pads=XNM.map((s,i)=>`  (pad "${i+1}" thru_hole ${i?'oval':'rect'} (at ${i<7?0:15.24} ${+(i<7?i*2.54:(13-i)*2.54).toFixed(2)}) (size 1.7 1.7) (drill 1) (layers "*.Cu" "*.Mask"))`).join("\n");
 return `(footprint "XIAO_SAMD21" (version 20221018) (generator bench)
  (layer "F.Cu")
  (attr through_hole)
  (fp_text reference "REF**" (at 7.62 -5) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
  (fp_text value "XIAO_SAMD21" (at 7.62 20) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
${box("F.SilkS",-1.28,-2.88,16.52,18.12,.12)}
${box("F.CrtYd",-1.8,-4,17.1,18.7,.05)}
${pads}
)
`}
// Picoの基板用の形：2.54mm間隔×20ピンが2列、列の間隔17.78mm。基板は21×51mm
function piFp(){const box=(l,a,b,c,d,w)=>`  (fp_rect (start ${a} ${b}) (end ${c} ${d}) (stroke (width ${w}) (type solid)) (fill none) (layer "${l}"))`;
 return `(footprint "RaspberryPi_Pico" (version 20221018) (generator bench)
  (layer "F.Cu")
  (descr "Raspberry Pi Pico, 40 pins, row spacing 17.78mm, board 21x51mm")
  (attr through_hole)
  (fp_text reference "REF**" (at 8.89 -4.2) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
  (fp_text value "RaspberryPi_Pico" (at 8.89 52) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
  (fp_text user "USB" (at 8.89 0.6) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
${box('F.SilkS',-1.73,-1.49,19.51,49.75,.12)}
${box('F.Fab',-1.61,-1.37,19.39,49.63,.1)}
${box('F.Fab',4.89,-2.67,12.89,2.93,.1)}
${box('F.CrtYd',-2.65,-3.17,20.43,50.68,.05)}
${RNM.map((s,i)=>`  (pad "${i+1}" thru_hole ${i?'oval':'rect'} (at ${i<20?0:17.78} ${n((i<20?i:39-i)*2.54)}) (size 1.6 1.6) (drill 1) (layers "*.Cu" "*.Mask"))`).join('\n')}
)
`}
function project(comps,title,id){const proj='bench_'+id,s=sheet(comps,title,proj),pro=JSON.stringify({board:{},libraries:{pinned_footprint_libs:[],pinned_symbol_libs:[]},meta:{filename:proj+'.kicad_pro',version:1},schematic:{},sheets:[],text_variables:{}},null,2);
  const bk=s.M.L.map(x=>x.k).find(k=>k==='esp'||k==='xiao'||k==='pico'),bl=bk?[[`${proj}/bench.kicad_sym`,`(kicad_symbol_lib (version 20220914) (generator bench)\n${lib(SYM[bk]).replace('"bench:','"')}\n)\n`],[`${proj}/sym-lib-table`,'(sym_lib_table\n  (version 7)\n  (lib (name "bench")(type "KiCad")(uri "${KIPRJMOD}/bench.kicad_sym")(options "")(descr ""))\n)\n'],[`${proj}/fp-lib-table`,'(fp_lib_table\n  (version 7)\n  (lib (name "bench")(type "KiCad")(uri "${KIPRJMOD}/bench.pretty")(options "")(descr ""))\n)\n'],[`${proj}/bench.pretty/${FP[bk].slice(6)}.kicad_mod`,{esp:espFp,xiao:xiFp,pico:piFp}[bk]()]]:[];
 const list=s.M.L.map(x=>`${x.ref}\t${x.val}\t${x.fp}`).join('\r\n');
 return{name:proj+'.zip',sch:s.sch,M:s.M,data:zip([[`${proj}/${proj}.kicad_pro`,pro],[`${proj}/${proj}.kicad_sch`,s.sch],...bl,[`${proj}/README.txt`,`\ufeff${title}\r\n\r\n1. この zip を展開します。\r\n2. ${proj}.kicad_pro を KiCad 7 以降で開きます。\r\n3. 左の一覧から ${proj}.kicad_sch を開くと、回路図が出ます。\r\n\r\n基板を注文する前に、必ず次を確かめてください。\r\n・KiCad の「エレクトリカルルールチェック（ERC）」\r\n・部品の足の並びと間隔が、実際に使う部品と合っているか\r\n  （フットプリントは代表的な形を仮に入れてあります）\r\n\r\n部品一覧\r\n${list}\r\n`]])}}
return{project}})();
