// 回路の計算と診断。画面や3Dには依存しない。
// 部品: {id,k,v,a,b,c,d,p,burnt}  a〜dは挿した穴
//  res抵抗 led(a=＋) wire cap電解コンデンサ(a=＋) ldr光センサー / bat(a=赤,b=黒)
//  btn(a,cが左列 b,dが右列) npn(a=E b=C c=B) pot(a,c=両端 b=つまみ p=位置0〜1)
const Circuit=(()=>{
const LEDS={red:{n:'赤',vf:2.0,hex:'#ff1a10'},green:{n:'緑',vf:2.1,hex:'#25e04a'},blue:{n:'青',vf:3.1,hex:'#2a6bff'}};
const VBAT=4.5,RBAT=.5,NVT=.0517,RLED=8,VT=.02585,IS=1e-14,BR=4,POT=10000;
// Nano互換ボード（USBを左にして挿す）。g列に奥側、c列に手前側の15本
const NT='D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 GND RST RX TX'.split(' '),NB='D13 3V3 REF A0 A1 A2 A3 A4 A5 A6 A7 5V RST GND VIN'.split(' '),NAMES=[...NT,...NB];
const mcuPins=c=>{const s=+c.a.slice(1);return NAMES.map((_,i)=>(i<15?'g':'c')+(s+i%15))};
const PIN=['a','b','c','d'],pins=c=>c.k==='mcu'?(c.a?mcuPins(c):[]):PIN.map(p=>c[p]).filter(Boolean);
// 穴の名前 → 内部でつながっている金具（同じ金具＝電気的に同じ場所）
function node(h){if(!h)return null;if(/^[TB][+-]/.test(h))return h.slice(0,2);return (h[0]<='e'?'L':'U')+h.slice(1)}
function gauss(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
 for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];if(!f)continue;for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}
 const x=Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let c=i+1;c<n;c++)s-=A[i][c]*x[c];x[i]=s/A[i][i]}return x}
const lim=(w,o,nv,vc)=>w>vc&&w-o>2*nv?(o>0?o+nv*Math.log(1+(w-o)/nv):Math.min(w,vc)):w;
const ldrR=lux=>Math.exp(Math.log(5e5)+(Math.log(5e3)-Math.log(5e5))*lux);
const full=c=>c.k==='mcu'?!!c.a:c.k==='npn'||c.k==='pot'?c.a&&c.b&&c.c:c.k==='btn'?c.a&&c.b&&c.c&&c.d:c.a&&c.b;
// e:{press:押しているボタンのid|'all', lux:部屋の明るさ0〜1, dt:経過秒, st:前回の状態, io:{ピン名:{m:'out'|'in'|'pull',v:0〜255}}}  dtなし＝落ち着いた後の状態
// PWM（高速な点滅）は、オンの割合ごとに分けて計算し、平均する
function solve(comps,e={}){const D=Object.values(e.io||{}).filter(p=>p.m==='out'&&p.v>0&&p.v<255).map(p=>p.v/255);if(!D.length)return solve1(comps,e);
 const L=[...new Set([0,...D,1])].sort((a,b)=>a-b);let out=null;
 for(let k=1;k<L.length;k++){const w=L[k]-L[k-1],mid=(L[k]+L[k-1])/2,io={};for(const n in e.io){const p=e.io[n];io[n]=p.m==='out'?{m:'out',v:p.v/255>mid?255:0}:p}
  const r=solve1(comps,{...e,io,dt:e.dt?e.dt*w:e.dt});if(!out){out={...r,v:{},i:{},io:{}};out.ib=0}for(const f of['v','i','io'])for(const n in r[f])out[f][n]=(out[f][n]||0)+r[f][n]*w;out.ib=Math.max(out.ib,r.ib);out.cv=r.cv;out.peak=Math.max(out.peak||0,r.peak||0)}
 return out}
function solve1(comps,e={}){
 const bat=comps.find(c=>c.k==='bat'&&c.a&&c.b),mc=comps.find(c=>c.k==='mcu'&&c.a&&c.usb),out={v:{},i:{},cv:{},io:{},ib:0,on:!!(bat||mc)};if(!out.on)return out;
 const st=e.st||{q:{},j:{}},lux=e.lux??1,G0=bat?node(bat.b):'#g',ix={};let N=0;const id=n=>n===G0?-1:(ix[n]??(ix[n]=N++));
 let MP=[],gd=-1,v5=-1;if(mc){gd=id('#g');v5=id('#5');const near=new Set(comps.filter(c=>c!==mc&&full(c)).flatMap(pins).map(node));MP=mcuPins(mc).map((h,i)=>({n:NAMES[i],w:node(h)})).filter(p=>near.has(p.w));MP.forEach(p=>p.x=id(p.w))}
 const use=comps.filter(c=>full(c)&&!c.burnt&&c.k!=='mcu').map(c=>({c,k:c.k,p:id(node(c.a)),q:id(node(c.b)),r:c.c?id(node(c.c)):0,s:c.d?id(node(c.d)):0}));
 for(const u of use){const j=st.j[u.c.id];if(u.k==='led'){u.m=N++;u.vd=j??1.5;u.vf=LEDS[u.c.v].vf;u.is=.02*Math.exp(-(u.vf-.02*RLED)/NVT)}
  if(u.k==='npn'){[u.be,u.bc]=j??[.5,0];u.bf=190+u.c.id*37%40}
  if(u.k==='cap'){u.C=u.c.v*1e-6*(1+(u.c.id*29%7-3)*.008);u.v0=st.q[u.c.id]??0}}
 let x=[],ok=false;
 for(let it=0;it<250;it++){
  const A=Array.from({length:N},()=>new Float64Array(N)),B=new Float64Array(N);
  const vg=(p,q,a,b,s)=>{if(p>=0){if(a>=0)A[p][a]+=s;if(b>=0)A[p][b]-=s}if(q>=0){if(a>=0)A[q][a]-=s;if(b>=0)A[q][b]+=s}},g=(p,q,s)=>vg(p,q,p,q,s),j=(p,q,s)=>{if(p>=0)B[p]-=s;if(q>=0)B[q]+=s};
  for(let i=0;i<N;i++)A[i][i]+=1e-9;
  if(mc){g(v5,gd,1/.3);j(v5,gd,-5/.3);for(const p of MP){const o=(e.io||{})[p.n];if(p.n==='GND')g(p.x,gd,100);else if(p.n==='5V')g(p.x,v5,100);else if(p.n==='3V3'){g(p.x,gd,1);j(p.x,gd,-3.3)}else if(o&&o.m==='out'){g(p.x,gd,1/25);j(p.x,gd,-(o.v?5:0)/25)}else if(o&&o.m==='pull')g(p.x,v5,1/35000)}}
  for(const u of use){const{k,p,q,r,s,c}=u;
   if(k==='res')g(p,q,1/c.v);else if(k==='wire')g(p,q,100);else if(k==='ldr')g(p,q,1/ldrR(lux));
   else if(k==='bat'){g(p,q,1/RBAT);j(p,q,-VBAT/RBAT)}
   else if(k==='cap'){const G=e.dt?u.C/e.dt:1e-9;g(p,q,G);if(e.dt)j(p,q,-G*u.v0)}
   else if(k==='pot'){const w=1-(c.p??.5);g(p,q,1/(5+POT*w));g(q,r,1/(5+POT*(1-w)))}
   else if(k==='btn'){g(p,r,100);g(q,s,100);if(e.press==='all'||e.press===c.id)g(p,q,100)}
   else if(k==='led'){g(p,u.m,1/RLED);const x=u.is*Math.exp(Math.min(u.vd/NVT,300)),gd=x/NVT+1e-12;g(u.m,q,gd);j(u.m,q,x-u.is-gd*u.vd)}
   else if(k==='npn'){const E=p,K=q,b=r,x=IS*Math.exp(Math.min(u.be/VT,60)),y=IS*Math.exp(Math.min(u.bc/VT,60)),ge=x/VT,gc=y/VT;
    g(b,E,ge/u.bf+1e-12);j(b,E,(x-IS)/u.bf-ge/u.bf*u.be);g(b,K,gc/BR+1e-12);j(b,K,(y-IS)/BR-gc/BR*u.bc);
    vg(K,E,b,E,ge);vg(K,E,b,K,-gc);j(K,E,x-y-ge*u.be+gc*u.bc)}}
  x=N?gauss(A,B):[];const V=n=>n<0?0:x[n];let d=0;
  for(const u of use){if(u.k==='led'){const w=lim(V(u.m)-V(u.q),u.vd,NVT,u.vf-.4);d=Math.max(d,Math.abs(w-u.vd));u.vd=w}
   if(u.k==='npn'){const a=lim(V(u.r)-V(u.p),u.be,VT,.55),b=lim(V(u.r)-V(u.q),u.bc,VT,.55);d=Math.max(d,Math.abs(a-u.be),Math.abs(b-u.bc));u.be=a;u.bc=b}}
  if(d<1e-6){ok=true;break}}
 out.ok=ok;const V=n=>n<0?0:x[n];out.v[G0]=0;for(const n in ix)out.v[n]=x[ix[n]];
 for(const u of use){const{k,c}=u,dv=V(u.p)-V(u.q);let i=0;
  if(k==='res')i=dv/c.v;else if(k==='wire')i=dv*100;else if(k==='ldr')i=dv/ldrR(lux);else if(k==='bat')i=(VBAT-dv)/RBAT;
  else if(k==='led'){i=(V(u.p)-V(u.m))/RLED;st.j[c.id]=u.vd}
  else if(k==='cap'){i=e.dt?u.C/e.dt*(dv-u.v0):0;out.cv[c.id]=dv;if(e.dt)st.q[c.id]=dv}
  else if(k==='npn'){i=IS*(Math.exp(Math.min(u.be/VT,60))-Math.exp(Math.min(u.bc/VT,60)))-IS/BR*(Math.exp(Math.min(u.bc/VT,60))-1);st.j[c.id]=[u.be,u.bc]}
  else if(k==='btn')i=(e.press==='all'||e.press===c.id)?dv*100:0;
  else if(k==='pot')i=Math.max(Math.abs(dv)/(5+POT*(1-(c.p??.5))),Math.abs(V(u.q)-V(u.r))/(5+POT*(c.p??.5)));
  out.i[c.id]=i}
 out.ib=bat?out.i[bat.id]:0;
 if(mc){out.ib=Math.max(out.ib,(5-V(v5)+V(gd))/.3);out.peak=0;for(const p of MP){out.io[p.n]=V(p.x)-V(gd);const o=(e.io||{})[p.n];if(o&&o.m==='out')out.peak=Math.max(out.peak,Math.abs((o.v?5:0)-out.io[p.n])/25)}}
 // 本物の部品にある「わずかな差」の代わり。左右が完全に釣り合って止まった点滅回路を動かし始める
 if(e.dt){const q=use.filter(u=>u.k==='npn'&&u.be>.6&&u.bc>.4),cp=use.find(u=>u.k==='cap'&&q.some(t=>t.q===u.p)&&q.some(t=>t.r===u.q));st.stuck=q.length>1&&cp?(st.stuck||0)+e.dt:0;if(st.stuck>.4){st.q[cp.c.id]=2.2;st.stuck=0}}
 return out}

// 文中の‹印|文字›は、クリックするとその場所が光る言葉になる
const tok=(k,s)=>`‹${k}|${s}›`,OHM=v=>v>=1000?v/1000+'kΩ':v+'Ω';
const place=n=>n==='T+'?'奥の＋ライン':n==='T-'?'奥の−ライン':n==='B+'?'手前の＋ライン':n==='B-'?'手前の−ライン':n.slice(1)+'列目の'+(n[0]==='L'?'手前側':'奥側');
const where=h=>tok('n:'+node(h),place(node(h)));
const nm=(k,v)=>({res:'抵抗'+OHM(v),led:(LEDS[v]||{}).n+'LED',wire:'ジャンパー線',bat:'電池',btn:'押しボタン',npn:'トランジスタ',pot:'可変抵抗',cap:`コンデンサ${v}µF`,ldr:'光センサー',mcu:'マイコンボード',lead:v==='a'?'電池の赤い線（＋）':'電池の黒い線（−）'})[k];
const cn=c=>tok('c:'+c.id,nm(c.k,c.v)),ma=i=>(i*1000).toFixed(i<.001?2:1)+'mA';
const LIT=.0001,SEE=.0006,MAX=.02,BURN=.05;
const flip=c=>c.k==='npn'?{...c,a:c.c,c:c.a}:{...c,a:c.b,b:c.a};
const litN=(comps,r)=>comps.filter(c=>c.k==='led'&&!c.burnt&&r.i[c.id]>LIT).length;
// 初心者向けの診断 {t:見出し,s:説明,c:'good'|'bad'|''}
function diagnose(comps,r,o={}){
 const F=comps.filter(full),leds=F.filter(c=>c.k==='led'),burnt=leds.find(c=>c.burnt);
 if(o.short??r.ib>1)return{c:'bad',h:1,t:comps.some(c=>c.k==='mcu'&&c.usb)?'ショートしています！すぐUSBを抜こう':'ショートしています！すぐ電池をはずそう',s:'電源の＋と−が、抵抗やLEDを通らず直接つながっています。本物では電池や線がとても熱くなり危険です。'};
 if(burnt)return{c:'bad',h:1,t:cn(burnt)+'が壊れました',s:`電流が流れすぎです。LEDを取りはずし、${tok('p:res:330','抵抗330Ω')}を通る回路にして、新しいLEDを挿そう。`};
 const rc=F.find(c=>c.k==='cap'&&r.cv[c.id]<-.8);if(rc&&comps.filter(c=>c.k==='npn').length<2)return{c:'bad',t:cn(rc)+'の向きが逆です',s:'電解コンデンサは、帯のある側が−です。本物では逆につなぐと破裂する危険があります。'};
 for(const c of F)if((c.k==='led'||c.k==='res'||c.k==='cap'||c.k==='ldr')&&node(c.a)===node(c.b))return{c:'bad',t:cn(c)+'の両足が同じ場所につながっています',s:where(c.a)+'は、中でつながった1本の金具です。片方の足を別の列に挿そう。'};
 if(!r.on)return null;
 const lit=leds.filter(c=>r.i[c.id]>LIT);
 const M=F.find(c=>c.k==='mcu');
 if(lit.length&&lit.length===leds.length&&!M){const top=Math.max(...lit.map(c=>r.i[c.id]));
  if(top>MAX*1.05)return{c:'good',t:`光りました！ただし電流は多めです（${ma(top)}）`,s:'一般的なLEDの上限は20mAくらい。抵抗を大きくすると長持ちします。'};
  if(top<.002)return{c:'good',t:`うっすら光っています（${ma(top)}）`,s:'電流が少なめです。抵抗を小さくすると明るくなります。'};
  return{c:'good',t:`光っています（${ma(top)}）`,s:'ちょうどいい電流です。'}}
 const hi={};for(const n in o.io||{})hi[n]=o.io[n].m==='out'?{m:'out',v:255}:o.io[n];
 const best={press:M?0:'all',lux:0,io:hi},now=solve(comps,{lux:o.lux,io:o.io});
 const b=litN(comps,solve(comps,best));
 if(!M&&b>litN(comps,now)){if(comps.some(c=>c.k==='btn')&&litN(comps,solve(comps,{press:'all',lux:o.lux}))>litN(comps,now))return{c:'',t:`準備OK！${tok('k:btn','押しボタン')}を押してみよう`,s:'ボタンの上でクリックしたまま、またはスペースキーで押せます。'};
  if(comps.some(c=>c.k==='ldr'))return{c:'',t:`準備OK！${tok('u:lamp','部屋の照明')}を消してみよう`,s:'暗くなると光センサーの抵抗が大きくなり、トランジスタに電流が流れます。'}}
 for(const c of F)if((c.k==='led'&&!(r.i[c.id]>LIT))||c.k==='npn')if(litN(comps,solve(comps.map(x=>x===c?flip(c):x),best))>b)return{c:'bad',t:cn(c)+'の向きが逆です',s:c.k==='led'?'長い足が＋側です。抜いて、左右を入れ替えて挿し直そう。':'文字の面を手前にすると、左からE・C・Bです。抜いて、Rキーで向きを変えて挿し直そう。'};
 const G=c=>c.k==='btn'?[[c.a,c.c],[c.b,c.d]]:pins(c).map(h=>[h]);
 if(M&&b&&b===leds.length)return{c:'good',t:'プログラムが動いています',s:'数字を書きかえて、もう一度「書き込む」と動きが変わります。'};
 for(const c of F){if(c.k==='mcu')continue;const open=G(c).filter(g=>!F.some(q=>q!==c&&pins(q).some(h=>g.some(k=>node(k)===node(h)))));if(open.length>(c.k==='pot'?1:0))return{c:'',t:'まだ回路が途切れています',s:`${cn(c)}がある${where(open[0][0])}に、ほかの部品がつながっていません。`}}
 if(M)return leds.length?{c:'',t:'LEDがまだ光りません',s:'プログラムのピン番号と、線を挿したピンが合っているか、GNDまでつながっているか確かめよう。'}:null;
 return leds.length?{c:'',t:'まだ電気が一周していません',s:'電池の＋から出て、部品を通り、電池の−に戻る輪になっているか確かめよう。'}:null}
return{LEDS,PIN,NT,NB,pins,node,full,solve,diagnose,where,place,tok,nm,OHM,ma,litN,LIT,SEE,BURN}})();
