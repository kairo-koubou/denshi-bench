// 今の基板に合うケースとふたを、3D設計の履歴（あとから直せる形）で作る。長さはmm、上がZ、奥がY
window.AutoCase=(()=>{
const T=2,GAP=1,LIP=3,FIT=.3,AIR=2;// かべと底の厚み、基板のまわりのすきま、ふたの差し込み、差し込みのゆるさ、部品の上のゆとり
const rect=(w,d,x=0,y=0)=>({t:'rect',x:x-w/2,y:y-d/2,w,h:d}),R=v=>Math.round(v*10)/10;
const TOP=f=>({o:[0,0,0],x:[1,0,0],n:[0,0,1],...(f==null?{}:{f})}),CORNER=[[0,0,.5],[1,0,.5],[0,1,.5],[1,1,.5]];
// b:{w,d,top 基板と部品の高さ, bat 電池の線があるか, usb:{z,y}|null 端子の中心（手前が＋、基板の底から）, sv:サーボの線の横位置|null, es:ESP32へ行く線の横位置|null}
function make(b){const iw=b.w+GAP*2,id=b.d+GAP*2,W=iw+T*2,D=id+T*2,H=Math.ceil(b.top)+AIR+LIP+T;let n=1;const F=[],L=[];
 const add=(A,o)=>{A.push({id:n++,...o});return n-1},sk=(A,plane,ents)=>add(A,{type:'sketch',plane,ents}),ex=(A,s,d,op,pick=[0])=>add(A,{type:'extrude',sk:s,pick,d,op});
 ex(F,sk(F,TOP(),[rect(W,D)]),H,'new');add(F,{type:'fillet',r:3,edges:CORNER});
 ex(F,sk(F,TOP(1),[rect(iw,id)]),-(H-T),'cut');
 const left=(w,h,z,y)=>ex(F,sk(F,{o:[-W/2,0,0],x:[0,-1,0],n:[-1,0,0],f:1},[rect(w,h,R(z),R(Math.min(y+T,H-LIP-h/2-.5)))]),-T,'cut');
 if(b.bat)left(10,5,-9,14);if(b.usb)left(14,9,b.usb.z,b.usb.y);
 if(b.sv!=null){const h=6,x=Math.max(-iw/2+12,Math.min(iw/2-12,b.sv));ex(F,sk(F,{o:[0,-D/2,0],x:[1,0,0],n:[0,-1,0],f:1},[rect(12,h,R(x),R(Math.min(16+T,H-LIP-h/2-.5)))]),-T,'cut')}
 // ESP32へ行くジャンパー線の穴（奥のかべ）
 if(b.es!=null){const h=6,x=Math.max(-iw/2+14,Math.min(iw/2-14,b.es));ex(F,sk(F,{o:[0,D/2,0],x:[-1,0,0],n:[0,1,0],f:1},[rect(24,h,R(-x),R(Math.min(15+T,H-LIP-h/2-.5)))]),-T,'cut')}
 const nf=n;n=1;ex(L,sk(L,TOP(),[rect(W,D)]),T,'new');add(L,{type:'fillet',r:3,edges:CORNER});
 ex(L,sk(L,TOP(1),[rect(iw-FIT*2,id-FIT*2),rect(iw-FIT*2-3,id-FIT*2-3)]),LIP,'join');
 return{F,nf,L,nl:n,size:[W,D,H],inner:[iw,id]}}
const enc=(F,nid)=>new TextEncoder().encode(JSON.stringify({v:1,F,nid}));
const free=a=>{for(let i=1;;i++){const s=i>1?i:'';if(a.every(n=>!Pc.find(`${Pc.HOME}/${n}${s}.cad`)))return a.map(n=>`${Pc.HOME}/${n}${s}.cad`)}};
// 保存していない設計が残っていたら、消えないように別のファイルにする
function keep(){let c;try{c=JSON.parse(localStorage.cad1||'null')}catch(e){}if(!c||!c.F||!c.F.length)return'';
 if(c.cfile&&Pc.find(c.cfile))try{if(JSON.stringify(JSON.parse(new TextDecoder().decode(Pc.get(c.cfile))).F)===JSON.stringify(c.F))return''}catch(e){}
 const[p]=free(['作りかけ']);Pc.put(p,enc(c.F,c.nid));return p}
function save(b){const m=make(b),k=keep(),[c,l]=free(['ぴったりケース','ぴったりふた']);Pc.put(c,enc(m.F,m.nf));Pc.put(l,enc(m.L,m.nl));
 sessionStorage.autoCase=JSON.stringify({c:Pc.base(c),l:Pc.base(l),k:k&&Pc.base(k),s:m.size});return c}
return{make,save}})();
