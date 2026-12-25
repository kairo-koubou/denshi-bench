// 回路の計算と診断。画面や3Dには依存しない。
// 部品: {id,k,v,a,b,c,d,p,burnt}  a〜dは挿した穴
//  res抵抗 led(a=＋) wire cap電解コンデンサ(a=＋) ldr光センサー / bat(a=赤,b=黒)
//  oled画面(a=GND b=VCC c=SCL d=SDA) tmp温度センサー(a=＋ b=出力 c=GND) dht温湿度センサー(a=信号 b=＋ c=GND)
//  btn(a,cが左列 b,dが右列) npn(a=E b=C c=B v=型番) pot(a,c=両端 b=つまみ p=位置0〜1) servo(a=GND b=＋ c=信号 ang=今の角度)
const Circuit=(()=>{
const LEDS={red:{n:'赤',vf:2.0,hex:'#ff1a10'},green:{n:'緑',vf:2.1,hex:'#25e04a'},blue:{n:'青',vf:3.1,hex:'#2a6bff'},white:{n:'白',vf:3.1,hex:'#fff0cf'}};
// トランジスタ。s:電流の向き（NPN=1、PNP=-1） max:流せる電流(A) bf:電流を何倍にするか。足の並びは、どれも文字の面から見て左からE・C・B
const TR={0:{n:'2SC1815',m:'C1815',s:1,max:.15,bf:190,d:'NPN・150mAまで'},2120:{n:'2SC2120',m:'C2120',s:1,max:.8,bf:160,d:'NPN・800mAまで'},1015:{n:'2SA1015',m:'A1015',s:-1,max:.15,bf:170,d:'PNP・150mAまで。向きが反対で、ベースを−側へつなぐとオン'}};
const CAPS=[1,2.2,4.7,10,22,47,100,220,470,1000,2200];
// サーボモータ（SG90の大きさ）。止まっているとき約10mA、動くとき約150mA。信号の幅544〜2400µsが0〜180度
// spin＝回り続けるサーボ（FS90Rの大きさ。v=1）の、1分間の回転数。1500で止まり、大きいと左回り、小さいと右回り。4.8Vで約110回転、6Vで約130回転
const SV={idle:500,move:33,lo:544,hi:2400,deg:us=>Math.max(0,Math.min(180,(us-544)/1856*180)),us:d=>544+Math.max(0,Math.min(180,d))/180*1856,spin:(us,v)=>{const d=us-1500,a=Math.abs(d);return a<=20?0:Math.sign(d)*Math.min(1,(a-20)/480)*Math.max(0,110+(v-4.8)*16.7)}};
// 足が3本・4本の部品の、足の名前
const LEGS={servo:['GND（茶）','＋（赤）','信号（橙）'],oled:['GND','VCC','SCL','SDA'],tmp:['＋','出力','GND'],dht:['信号（S）','＋','GND']};
const VBAT=4.5,RBAT=.5,NVT=.0517,RLED=8,VT=.02585,IS=1e-14,BR=4,POT=10000;
// Nano互換ボード（USBを左にして挿す）。g列に奥側、c列に手前側の15本
// ESP32（38ピンのDevKitC形。USBを右にして台に置く）。E1〜E19が手前の列、E20〜E38が奥の列で、どちらも左から。IN＝計算で使う名前
const EP='3V3 EN VP VN 34 35 32 33 25 26 27 14 12 GND 13 D2 D3 CMD 5V GND 23 22 TX RX 21 GND 19 18 5 17 16 4 0 2 15 D1 D0 CLK'.split(' '),EG={VP:36,VN:39,D2:9,D3:10,CMD:11,TX:1,RX:3,D1:8,D0:7,CLK:6},EN=EP.map(s=>/^(3V3|EN|GND|5V)$/.test(s)?s:'GPIO'+(EG[s]??s)),isE=c=>!!c&&c.k==='mcu'&&c.v==='esp32';
// XIAO（SAMD21・14ピン。USBを左にして挿す）。g列が奥の7本、c列が手前の7本
const XT='5V GND 3V3 D10 D9 D8 D7'.split(' '),XB='D0 D1 D2 D3 D4 D5 D6'.split(' '),XN=[...XT,...XB],isX=c=>!!c&&c.k==='mcu'&&c.v==='xiao';
// Raspberry Pi Pico（RP2040・40ピン。USBを左にして挿す）。h列が奥の20本（40〜21番ピン）、c列が手前の20本（1〜20番ピン）
const RT='VBUS VSYS GND 3V3_EN 3V3 ADC_VREF GP28 AGND GP27 GP26 RUN GP22 GND GP21 GP20 GP19 GP18 GND GP17 GP16'.split(' '),RB='GP0 GP1 GND GP2 GP3 GP4 GP5 GND GP6 GP7 GP8 GP9 GND GP10 GP11 GP12 GP13 GND GP14 GP15'.split(' '),RN=[...RT,...RB],isR=c=>!!c&&c.k==='mcu'&&c.v==='pico';
// mcuW＝片側のピンの数、mcuR＝ピンを挿す列（奥・手前）、mcuD＝2列の間隔（cm）、v3＝ピンが3.3Vのボードか
const mcuW=c=>isX(c)?7:isR(c)?20:15,mcuR=c=>isR(c)?'hc':'gc',mcuD=c=>isR(c)?1.778:1.524,v3=c=>isE(c)||isX(c)||isR(c),bdn=c=>isE(c)?'ESP32':isX(c)?'XIAO':isR(c)?'Pico':'マイコン';
// 電気を出すピン・GND。PU＝中の抵抗で、弱く引っぱられているピン［電圧, 抵抗］
const PWR=/^(A?GND|5V|3V3|VBUS|VSYS|ADC_VREF)$/,PU={'3V3_EN':[4.7,1e5],RUN:[3.3,5e4],ADC_VREF:[3.3,200]};
const NT='D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 GND RST RX TX'.split(' '),NB='D13 3V3 REF A0 A1 A2 A3 A4 A5 A6 A7 5V RST GND VIN'.split(' '),NAMES=[...NT,...NB];
const names=c=>isE(c)?EN:isX(c)?XN:isR(c)?RN:NAMES,mcuPins=c=>{if(isE(c))return EP.map((_,i)=>'E'+(i+1));const s=+c.a.slice(1),w=mcuW(c),r=mcuR(c);return names(c).map((_,i)=>r[+(i>=w)]+(s+i%w))};
const PIN=['a','b','c','d'],pins=c=>c.k==='mcu'?(c.a?mcuPins(c):[]):PIN.map(p=>c[p]).filter(Boolean);
// 穴の名前 → 内部でつながっている金具（同じ金具＝電気的に同じ場所）
function node(h){if(!h)return null;if(h[0]==='E')return h==='E14'||h==='E20'||h==='E26'?'EG':h;if(/^[TB][+-]/.test(h))return h.slice(0,2);return (h[0]<='e'?'L':'U')+h.slice(1)}
function gauss(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
 for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];if(!f)continue;for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 const x=Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x}
const lim=(w,o,nv,vc)=>w>vc&&w-o>2*nv?(o>0?o+nv*Math.log(1+(w-o)/nv):Math.min(w,vc)):w;
const ldrR=lux=>Math.exp(Math.log(5e5)+(Math.log(5e3)-Math.log(5e5))*lux);
const full=c=>c.k==='mcu'?!!c.a:/^(npn|pot|servo|tmp|dht)$/.test(c.k)?c.a&&c.b&&c.c:c.k==='btn'||c.k==='oled'?c.a&&c.b&&c.c&&c.d:c.a&&c.b;
// e:{press:押しているボタンのid|'all', lux:部屋の明るさ0〜1, dt:経過秒, st:前回の状態, io:{ピン名:{m:'out'|'in'|'pull',v:0〜255}}}  dtなし＝落ち着いた後の状態
// PWM（高速な点滅）は、オンの割合ごとに分けて計算し、平均する
function solve(comps,e={}){const D=Object.values(e.io||{}).filter(p=>p.m==='out'&&p.v>0&&p.v<255).map(p=>p.v/255);if(!D.length)return solve1(comps,e);
 const L=[...new Set([0,...D,1])].sort((a,b)=>a-b);let out=null;
 for(let k=1;k<L.length;k++){const w=L[k]-L[k-1],mid=(L[k]+L[k-1])/2,io={};for(const n in e.io){const p=e.io[n];io[n]=p.m==='out'?{m:'out',v:p.v/255>mid?255:0}:p}
  const r=solve1(comps,{...e,io,dt:e.dt?e.dt*w:e.dt});if(!out){out={...r,v:{},i:{},io:{}};out.ib=0}for(const f of['v','i','io'])for(const n in r[f])out[f][n]=(out[f][n]||0)+r[f][n]*w;out.ib=Math.max(out.ib,r.ib);out.cv=r.cv;out.peak=Math.max(out.peak||0,r.peak||0);out.tot=Math.max(out.tot||0,r.tot||0)}
 return out}
function solve1(comps,e={}){
 const bat=comps.find(c=>c.k==='bat'&&c.a&&c.b),mc=comps.find(c=>c.k==='mcu'&&c.a&&c.usb),out={v:{},i:{},cv:{},io:{},ib:0,on:!!(bat||mc)};if(!out.on)return out;
 const st=e.st||{q:{},j:{}},lux=e.lux??1,G0=bat?node(bat.b):'#g',ix={};let N=0;const id=n=>n===G0?-1:(ix[n]??(ix[n]=N++));
 let MP=[],gd=-1,v5=-1;const es=isE(mc),xi=isX(mc),ra=isR(mc),UV=v3(mc)?3.3:5,RO=xi?100:es?30:ra?40:25,RP=ra?60000:es||xi?45000:35000,NM=names(mc);if(mc){gd=id('#g');v5=id('#5');const near=new Set(comps.filter(c=>c!==mc&&full(c)).flatMap(pins).map(node));MP=mcuPins(mc).map((h,i)=>({n:NM[i],w:node(h)})).filter(p=>near.has(p.w));MP.forEach(p=>p.x=id(p.w))}
 const use=comps.filter(c=>full(c)&&!c.burnt&&c.k!=='mcu').map(c=>({c,k:c.k,p:id(node(c.a)),q:id(node(c.b)),r:c.c?id(node(c.c)):0,s:c.d?id(node(c.d)):0}));
 for(const u of use){const j=st.j[u.c.id];if(u.k==='led'){u.m=N++;u.vd=j??1.5;u.vf=LEDS[u.c.v].vf;u.is=.02*Math.exp(-(u.vf-.02*RLED)/NVT)}
  if(u.k==='npn'){[u.be,u.bc]=j??[.5,0];const t=TR[u.c.v]||TR[0];u.t=t.s;u.bf=t.bf+u.c.id*37%40}
  if(u.k==='oled'||u.k==='tmp'||u.k==='dht')u.on=j??1;
  if(u.k==='cap'){u.C=u.c.v*1e-6*(1+(u.c.id*29%7-3)*.008);u.v0=st.q[u.c.id]??0}}
 let x=[],ok=false;
 for(let it=0;it<250;it++){
  const A=Array.from({length:N},()=>new Float64Array(N)),B=new Float64Array(N);
  const vg=(p,q,a,b,s)=>{if(p>=0){if(a>=0)A[p][a]+=s;if(b>=0)A[p][b]-=s}if(q>=0){if(a>=0)A[q][a]-=s;if(b>=0)A[q][b]+=s}},g=(p,q,s)=>vg(p,q,p,q,s),j=(p,q,s)=>{if(p>=0)B[p]-=s;if(q>=0)B[q]+=s};
  for(let i=0;i<N;i++)A[i][i]+=1e-9;
  if(mc){g(v5,gd,1/.3);j(v5,gd,-5/.3);for(const p of MP){const o=(e.io||{})[p.n],s=ra&&PU[p.n];if(p.n==='GND'||p.n==='AGND')g(p.x,gd,100);else if(p.n==='5V'||p.n==='VBUS')g(p.x,v5,100);else if(p.n==='3V3'){g(p.x,gd,e.off?1e-4:1);if(!e.off)j(p.x,gd,-3.3)}else if(p.n==='VSYS'){g(p.x,gd,1);j(p.x,gd,-4.7)}else if(s){g(p.x,gd,1/s[1]);j(p.x,gd,-s[0]/s[1])}else if(o&&o.m==='out'){g(p.x,gd,1/RO);j(p.x,gd,-(o.v?UV:0)/RO)}else if(o&&o.m==='pull'){g(p.x,gd,1/RP);j(p.x,gd,-UV/RP)}else if(o&&o.m==='pd')g(p.x,gd,1/RP)}}
  for(const u of use){const{k,p,q,r,s,c}=u;
   if(k==='res')g(p,q,1/c.v);else if(k==='wire')g(p,q,100);else if(k==='ldr')g(p,q,1/ldrR(e.lx?.[c.id]??lux));else if(k==='servo'){g(p,q,1/(e.mv&&e.mv[c.id]?SV.move:SV.idle));g(r,p,1e-5)}
   else if(k==='oled'){g(q,p,u.on?1/300:1e-5);for(const w of[r,s]){g(w,p,u.on?1/4700:1e-6);if(u.on)j(w,p,-3.3/4700)}}
   else if(k==='tmp'){g(p,r,2e-6);g(q,r,u.on?1/20:1e-5);if(u.on)j(q,r,-(.5+.01*(e.tc??25))/20)}
   else if(k==='dht'){g(q,r,1/3000);g(p,q,1/10000)}
   else if(k==='bat'){g(p,q,1/RBAT);j(p,q,-VBAT/RBAT)}
   else if(k==='cap'){const G=e.dt?u.C/e.dt:1e-9;g(p,q,G);if(e.dt)j(p,q,-G*u.v0)}
   else if(k==='pot'){const w=1-(c.p??.5);g(p,q,1/(5+POT*w));g(q,r,1/(5+POT*(1-w)))}
   else if(k==='btn'){g(p,r,100);g(q,s,100);if(e.press==='all'||e.press===c.id)g(p,q,100)}
   else if(k==='led'){g(p,u.m,1/RLED);const x=u.is*Math.exp(Math.min(u.vd/NVT,300)),gd=x/NVT+1e-12;g(u.m,q,gd);j(u.m,q,x-u.is-gd*u.vd)}
   else if(k==='npn'){const E=p,K=q,b=r,z=u.t,x=IS*Math.exp(Math.min(u.be/VT,60)),y=IS*Math.exp(Math.min(u.bc/VT,60)),ge=x/VT,gc=y/VT;
    g(b,E,ge/u.bf+1e-12);j(b,E,z*((x-IS)/u.bf-ge/u.bf*u.be));g(b,K,gc/BR+1e-12);j(b,K,z*((y-IS)/BR-gc/BR*u.bc));
    vg(K,E,b,E,ge);vg(K,E,b,K,-gc);j(K,E,z*(x-y-ge*u.be+gc*u.bc))}}
  x=N?gauss(A,B):[];const V=n=>n<0?0:x[n];let d=0;
  for(const u of use){if(u.k==='led'){const w=lim(V(u.m)-V(u.q),u.vd,NVT,u.vf-.4);d=Math.max(d,Math.abs(w-u.vd));u.vd=w}
   if(u.k==='npn'){const a=lim(u.t*(V(u.r)-V(u.p)),u.be,VT,.55),b=lim(u.t*(V(u.r)-V(u.q)),u.bc,VT,.55);d=Math.max(d,Math.abs(a-u.be),Math.abs(b-u.bc));u.be=a;u.bc=b}}
  for(const u of use)if(u.on!==undefined&&it<200){const w=u.k==='oled'?V(u.q)-V(u.p):u.k==='tmp'?V(u.p)-V(u.r):V(u.q)-V(u.r),o=+(w>(u.k==='oled'?2.7:u.k==='tmp'?2.3:2.9));if(o!==u.on){u.on=o;d=1}}
  if(d<1e-6){ok=true;break}}
 out.ok=ok;const V=n=>n<0?0:x[n];out.v[G0]=0;for(const n in ix)out.v[n]=x[ix[n]];
 for(const u of use){const{k,c}=u,dv=V(u.p)-V(u.q);let i=0;
  if(k==='res')i=dv/c.v;else if(k==='wire')i=dv*100;else if(k==='ldr')i=dv/ldrR(e.lx?.[c.id]??lux);else if(k==='servo')i=-dv/(e.mv&&e.mv[c.id]?SV.move:SV.idle);else if(k==='oled'){i=u.on?-dv/300:0;st.j[c.id]=u.on}else if(k==='tmp'){i=(V(u.p)-V(u.r))*2e-6;st.j[c.id]=u.on}else if(k==='dht'){i=(V(u.q)-V(u.r))/3000;st.j[c.id]=u.on}else if(k==='bat')i=(VBAT-dv)/RBAT;
  else if(k==='led'){i=(V(u.p)-V(u.m))/RLED;st.j[c.id]=u.vd}
  else if(k==='cap'){i=e.dt?u.C/e.dt*(dv-u.v0):0;out.cv[c.id]=dv;if(e.dt)st.q[c.id]=dv}
  else if(k==='npn'){i=IS*(Math.exp(Math.min(u.be/VT,60))-Math.exp(Math.min(u.bc/VT,60)))-IS/BR*(Math.exp(Math.min(u.bc/VT,60))-1);st.j[c.id]=[u.be,u.bc]}
  else if(k==='btn')i=(e.press==='all'||e.press===c.id)?dv*100:0;
  else if(k==='pot')i=Math.max(Math.abs(dv)/(5+POT*(1-(c.p??.5))),Math.abs(V(u.q)-V(u.r))/(5+POT*(c.p??.5)));
  out.i[c.id]=i}
 out.ib=bat?out.i[bat.id]:0;
 if(mc){out.ib=Math.max(out.ib,(5-V(v5)+V(gd))/.3);out.peak=out.tot=0;for(const p of MP){out.io[p.n]=V(p.x)-V(gd);const o=(e.io||{})[p.n];if(p.n==='3V3'&&!e.off)out.ib=Math.max(out.ib,3.3-out.io[p.n]);if(p.n==='VSYS')out.ib=Math.max(out.ib,4.7-out.io[p.n]);if(o&&o.m==='out'){const a=Math.abs((o.v?UV:0)-out.io[p.n])/RO;out.peak=Math.max(out.peak,a);out.tot+=a}}
  // Pico：3V3_ENをGNDにつなぐと3.3Vが切れ、RUNをGNDにつなぐと止まる（はなすと、最初から動く）
  if(ra){out.off=out.io['3V3_EN']<.6;out.rst=out.off||out.io.RUN<.8}}
 // 本物の部品にある「わずかな差」の代わり。左右が完全に釣り合って止まった点滅回路を動かし始める
 if(e.dt){const q=use.filter(u=>u.k==='npn'&&u.be>.6&&u.bc>.4),cp=use.find(u=>u.k==='cap'&&q.some(t=>t.q===u.p)&&q.some(t=>t.r===u.q));st.stuck=q.length>1&&cp?(st.stuck||0)+e.dt:0;if(st.stuck>.4){st.q[cp.c.id]=2.2;st.stuck=0}}
 return out}

// 文中の‹印|文字›は、クリックするとその場所が光る言葉になる
const tok=(k,s)=>`‹${k}|${s}›`,OHM=v=>v>=1e6?+(v/1e6).toPrecision(4)+'MΩ':v>=1000?+(v/1000).toPrecision(4)+'kΩ':v+'Ω';
// 抵抗の色の帯。E24＝お店でふつうに売っている値。3けたの値は、本物と同じ5本帯にする
const E24=[10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91],HUE=[['黒','#111111'],['茶','#6b3a1c'],['赤','#c62820'],['橙','#e8751a'],['黄','#e8c51a'],['緑','#2f8f3e'],['青','#2558b8'],['紫','#7b3fb5'],['灰','#8a8d90'],['白','#f4f4f2']],GOLD=['金','#c9a13a'],SILVER=['銀','#b4bac0'];
const digits=v=>{let e=Math.floor(Math.log10(v)+1e-9)-2,d=Math.round(v/10**e);if(d>999){d/=10;e++}return d%10?[d,e]:[d/10,e+1]};
const ohmFix=v=>{const[d,e]=digits(Math.max(1,Math.min(1e7,v)));return+(d*10**e).toPrecision(3)};
function bands(v){const[d,e]=digits(v);return[...String(d)].map(x=>HUE[x]).concat([e>=0?HUE[e]:e===-1?GOLD:SILVER,d>99?HUE[1]:GOLD])}
const isE24=v=>{const[d]=digits(v);return E24.includes(d)},nearE24=v=>{let b=0,q=9e9;for(let e=-1;e<7;e++)for(const d of E24){const x=+(d*10**e).toPrecision(2),r=Math.abs(Math.log(x/v));if(x>=1&&x<=1e7&&r<q){q=r;b=x}}return b};
const place=n=>n==='EG'?'ESP32のGND':n&&n[0]==='E'?'ESP32の'+EN[n.slice(1)-1]:n==='T+'?'奥の＋ライン':n==='T-'?'奥の−ライン':n==='B+'?'手前の＋ライン':n==='B-'?'手前の−ライン':n.slice(1)+'列目の'+(n[0]==='L'?'手前側':'奥側');
const where=h=>tok('n:'+node(h),place(node(h)));
const nm=(k,v)=>({res:'抵抗'+OHM(v),led:(LEDS[v]||{}).n+'LED',wire:'ジャンパー線',bat:'電池',btn:'押しボタン',npn:'トランジスタ'+(v&&TR[v]?TR[v].m:''),servo:v===1?'回り続けるサーボ':'サーボモータ',oled:'画面（OLED）',tmp:'温度センサー',dht:'温湿度センサー',pot:v?'可変抵抗（軸6mm）':'可変抵抗',cap:`コンデンサ${v}µF`,ldr:'光センサー',mcu:v==='esp32'?'ESP32':v==='xiao'?'XIAO':v==='pico'?'Pico':'マイコンボード',lead:v==='a'?'電池の赤い線（＋）':'電池の黒い線（−）'})[k];
const cn=c=>tok('c:'+c.id,nm(c.k,c.v)),ma=i=>(i*1000).toFixed(i<.001?2:1)+'mA';
const LIT=.0001,SEE=.0006,MAX=.02,BURN=.05;
const flip=c=>c.k==='npn'?{...c,a:c.c,c:c.a}:{...c,a:c.b,b:c.a};
const litN=(comps,r)=>comps.filter(c=>c.k==='led'&&!c.burnt&&r.i[c.id]>LIT).length;
// 穴hから、線や小さい抵抗をたどった先にある、マイコンのピンの名前
function pinAt(comps,h){const M=comps.find(q=>q.k==='mcu'&&q.a),seen=new Set([node(h)]);if(!M)return'';for(let n=-1;n!==seen.size;){n=seen.size;for(const q of comps)if((q.k==='wire'||q.k==='res'&&q.v<=2200)&&q.a&&q.b){const a=node(q.a),b=node(q.b);if(seen.has(a)&&!/^[TB]/.test(a))seen.add(b);if(seen.has(b)&&!/^[TB]/.test(b))seen.add(a)}}
 const i=mcuPins(M).findIndex((h,i)=>/^([AD]\d|GPIO|GP\d)/.test(names(M)[i])&&seen.has(node(h)));return i<0?'':names(M)[i]}
// サーボのようす {pw:電源の電圧, pin:信号の線がつながったマイコンのピン, sig:信号の電圧（平均）}
function servo(comps,r,c){const V=h=>r.v[node(h)]||0;return{pw:V(c.b)-V(c.a),pin:pinAt(comps,c.c),sig:V(c.c)-V(c.a)}}
// 画面・センサーのようす {pw:電源の電圧, sda,scl,pin:つながったマイコンのピン, gnd:マイコンのGNDとの電圧の差}
function dev(comps,r,c){const V=h=>r.v[node(h)]||0,M=comps.find(q=>q.k==='mcu'&&q.a),g=c.k==='oled'?c.a:c.c,o={pw:V({oled:c.b,tmp:c.a,dht:c.b}[c.k])-V(g),gnd:M?Math.abs(V(g)-(r.v['#g']||0)):9};
 if(c.k==='oled'){o.scl=pinAt(comps,c.c);o.sda=pinAt(comps,c.d)}else o.pin=pinAt(comps,c.k==='tmp'?c.b:c.a);return o}
// 入力のピンが、電源にもGNDにもつながらず、宙ぶらりんになっているか（本物では、まわりの電気をひろって値がふらつく）
function floating(comps,M,name,e={}){const io=e.io||{},P=mcuPins(M),N=names(M),seen=new Set([node(P[N.indexOf(name)])]),end=new Set(),b=comps.find(c=>c.k==='bat'&&c.a&&c.b);if(b){end.add(node(b.a));end.add(node(b.b))}
 P.forEach((h,i)=>{if(N[i]===name)return;const o=io[N[i]];if(PWR.test(N[i])||o&&/^(out|pull|pd)$/.test(o.m))end.add(node(h))});
 const E=comps.filter(full).flatMap(c=>c.k==='mcu'||c.k==='bat'||c.k==='cap'||c.burnt?[]:c.k==='btn'?[[c.a,c.c],[c.b,c.d],...(e.press==='all'||e.press===c.id?[[c.a,c.b]]:[])]:c.k==='oled'?[[c.b,c.c],[c.b,c.d]]:c.c?[[c.a,c.b],[c.b,c.c]]:[[c.a,c.b]]).map(x=>x.map(node));
 for(let n=-1;n!==seen.size;){n=seen.size;for(const[a,b]of E){if(seen.has(a))seen.add(b);if(seen.has(b))seen.add(a)}}for(const x of seen)if(end.has(x))return false;return true}
// 初心者向けの診断 {t:見出し,s:説明,c:'good'|'bad'|''}
function diagnose(comps,r,o={}){
 const F=comps.filter(full),leds=F.filter(c=>c.k==='led'),burnt=leds.find(c=>c.burnt);
 if(o.short??r.ib>1)return{c:'bad',h:1,t:comps.some(c=>c.k==='mcu'&&c.usb)?'ショートしています。すぐUSBを抜いてください':'ショートしています。すぐ電池をはずします',s:'電源の＋と−が、抵抗やLEDを通らず直接つながっています。本物では電池や線がとても熱くなり危険です。'};
 if(burnt)return{c:'bad',h:1,t:cn(burnt)+'が壊れました',s:`電流が流れすぎです。LEDを取りはずし、${tok('p:res:330','抵抗330Ω')}を通る回路にして、新しいLEDを挿します。`};
 {const m=F.find(isR),v=m&&r.io['3V3_EN'];if(v>.6&&v<4.2)return{c:'bad',t:'3V3_ENは、電気をとるピンではありません',s:'3.3Vは、右どなりの「3V3」のピンからとります。3V3_ENは、ボードの電源を切るためのピンです。'}}
 {const m=F.find(v3),p=m&&Object.keys(r.io).find(n=>/^(GPIO|3V3$|EN$|D\d|GP\d|ADC_VREF|RUN)/.test(n)&&r.io[n]>3.7);if(p)return{c:'bad',h:1,t:`${bdn(m)}の${p}に、${r.io[p].toFixed(1)}Vがかかっています`,s:bdn(m)+'のピンは3.3Vまでです。本物では、こわれることがあります。5Vや電池の＋ではなく、3V3につなぎます。'}}
 const hot=F.find(c=>c.k==='res'&&r.i[c.id]**2*c.v>.26);if(hot)return{c:'bad',h:1,t:cn(hot)+'が、熱くなりすぎます',s:`約${(r.i[hot.id]**2*hot.v).toFixed(1)}Wの熱が出ています。この抵抗は0.25Wまでです。本物では、こげたり、やけどをしたりします。もっと大きいΩの抵抗にします。`};
 const tq=!F.some(c=>c.k==='cap')&&F.find(c=>c.k==='npn'&&Math.abs(r.i[c.id])>(TR[c.v]||TR[0]).max);if(tq)return{c:'bad',h:1,t:cn(tq)+'に、電流が流れすぎです',s:`約${Math.round(Math.abs(r.i[tq.id])*1000)}mA流れています。このトランジスタは${(TR[tq.v]||TR[0]).max*1000}mAまでです。抵抗を大きくするか、もっと電流を流せる種類に替えます。`};
 const rs=F.find(c=>c.k==='servo'&&servo(comps,r,c).pw<-1);if(rs)return{c:'bad',h:1,t:cn(rs)+'の＋と−が逆です',s:'赤い線が＋、茶色の線がGND（−）です。本物では、逆につなぐとこわれることがあります。'};
 for(const c of F)if(/^(oled|tmp|dht)$/.test(c.k)&&dev(comps,r,c).pw<-1)return{c:'bad',h:1,t:cn(c)+'の＋と−が逆です',s:{oled:'VCCを3V3へ、GNDをGNDへつなぎます。',tmp:'平らな面を手前にすると、左が＋、真ん中が出力、右がGNDです。',dht:'印刷の「＋」を3V3へ、「−」をGNDへつなぎます。'}[c.k]+'本物では、逆につなぐと熱くなって、こわれることがあります。'};
 const rc=F.find(c=>c.k==='cap'&&r.cv[c.id]<-.8);if(rc&&comps.filter(c=>c.k==='npn').length<2)return{c:'bad',t:cn(rc)+'の向きが逆です',s:'電解コンデンサは、帯のある側が−です。本物では逆につなぐと破裂する危険があります。'};
 for(const c of F)if((c.k==='led'||c.k==='res'||c.k==='cap'||c.k==='ldr')&&node(c.a)===node(c.b))return{c:'bad',t:cn(c)+'の両足が同じ場所につながっています',s:where(c.a)+'は、中でつながった1本の金具です。片方の足を別の列に挿します。'};
 if(!r.on)return null;
 const lit=leds.filter(c=>r.i[c.id]>LIT);
 const M=F.find(c=>c.k==='mcu');
 if(lit.length&&lit.length===leds.length&&!(M&&M.code)){const top=Math.max(...lit.map(c=>r.i[c.id]));
  if(top>MAX*1.05)return{c:'good',t:`光りました。ただし電流は多めです（${ma(top)}）`,s:'一般的なLEDの上限は20mAくらい。抵抗を大きくすると長持ちします。'};
  if(top<.002)return{c:'good',t:`うっすら光っています（${ma(top)}）`,s:'電流が少なめです。抵抗を小さくすると明るくなります。'};
  return{c:'good',t:`光っています（${ma(top)}）`,s:'ちょうどいい電流です。'}}
 const hi={};for(const n in o.io||{})hi[n]=o.io[n].m==='out'?{m:'out',v:255}:o.io[n];
 const best={press:M?0:'all',lux:0,io:hi},now=solve(comps,{lux:o.lux,io:o.io});
 const b=litN(comps,solve(comps,best));
 if(!M&&b>litN(comps,now)){if(comps.some(c=>c.k==='btn')&&litN(comps,solve(comps,{press:'all',lux:o.lux}))>litN(comps,now))return{c:'',t:`準備ができました。${tok('k:btn','押しボタン')}を押してください`,s:'ボタンの上でクリックしたまま、またはスペースキーで押せます。'};
  if(comps.some(c=>c.k==='ldr'))return{c:'',t:`準備ができました。${tok('u:lamp','部屋の照明')}を消してください`,s:'暗くなると光センサーの抵抗が大きくなり、トランジスタに電流が流れます。'}}
 for(const c of F)if((c.k==='led'&&!(r.i[c.id]>LIT))||c.k==='npn')if(litN(comps,solve(comps.map(x=>x===c?flip(c):x),best))>b)return{c:'bad',t:cn(c)+'の向きが逆です',s:c.k==='led'?'長い足が＋側です。抜いて、左右を入れ替えて挿し直します。':'文字の面を手前にすると、左からE・C・Bです。抜いて、Rキーで向きを変えて挿し直します。'};
 const G=c=>c.k==='btn'?[[c.a,c.c],[c.b,c.d]]:pins(c).map(h=>[h]);
 if(M&&b&&b===leds.length)return{c:'good',t:'プログラムが動いています',s:'数字を書きかえて、もう一度「書き込む」と動きが変わります。'};
 for(const c of F){if(c.k==='mcu')continue;const open=G(c).filter(g=>!F.some(q=>q!==c&&pins(q).some(h=>g.some(k=>node(k)===node(h)))));if(open.length>(c.k==='pot'?1:0))return{c:'',t:'まだ回路が途切れています',s:`${cn(c)}${LEGS[c.k]?`の「${LEGS[c.k][G(c).indexOf(open[0])]}」`:''}がある${where(open[0][0])}に、ほかの部品がつながっていません。`}}
 if(M)return leds.length?{c:'',t:'LEDがまだ光りません',s:'プログラムのピン番号と、線を挿したピンが合っているか、GNDまでつながっているか確かめます。'}:null;
 return leds.length?{c:'',t:'まだ電気が一周していません',s:'電池の＋から出て、部品を通り、電池の−に戻る輪になっているか確かめます。'}:null}
return{EP,EN,isE,isX,isR,v3,mcuW,mcuR,mcuD,bdn,XT,XB,XN,RT,RB,RN,names,floating,TR,CAPS,SV,LEGS,servo,dev,pinAt,bands,ohmFix,isE24,nearE24,LEDS,PIN,NT,NB,pins,node,full,solve,diagnose,where,place,tok,nm,OHM,ma,litN,LIT,SEE,BURN}})();
