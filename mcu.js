// Arduino言語の小さな実行エンジン。ここで動いたプログラムは、本物のArduino IDEにも貼り付けられる。
const Sketch=(()=>{
const TYPES=new Set('void int long float double bool boolean byte char unsigned signed short const static volatile uint8_t uint16_t uint32_t int8_t int16_t int32_t word String Servo Adafruit_SSD1306 DHT WebServer struct tm time_t size_t IPAddress'.split(' '));
const{CLS,TMF,NET}=Dev,OBJ=t=>t==='Servo'||!!(CLS[t]&&CLS[t].c);
const CONST={HIGH:1,LOW:0,OUTPUT:1,INPUT:0,INPUT_PULLUP:2,LED_BUILTIN:13,true:1,false:0,PI:Math.PI,A0:14,A1:15,A2:16,A3:17,A4:18,A5:19,A6:20,A7:21,NAN:NaN,SSD1306_WHITE:1,SSD1306_BLACK:0,SSD1306_INVERSE:2,WHITE:1,BLACK:0,INVERSE:2,SSD1306_SWITCHCAPVCC:2,SSD1306_EXTERNALVCC:1,DHT11:11,DHT22:22,DHT21:21};
const FN={pinMode:2,digitalWrite:2,digitalRead:1,analogWrite:2,analogRead:1,delay:1,delayMicroseconds:1,millis:0,micros:0,map:5,constrain:3,random:-1,randomSeed:1,abs:1,min:2,max:2,sqrt:1,pow:2,sin:1,cos:1,int:1,float:1,long:1,isnan:1,round:1,floor:1,ceil:1,String:[1,2],F:1,snprintf:[3,20],sprintf:[2,20]};
// ESP32だけの名前と命令。E＝いまの相手がESP32かどうか（compile と start で決まる）
// X＝いまの相手がXIAO（SAMD21）かどうか。命令はNanoとほぼ同じで、番号と数の大きさが違う
// RP＝いまの相手がRaspberry Pi Pico（RP2040）かどうか。Earle Philhowerさんの「arduino-pico」の決まりに合わせてある
let E=false,X=false,RP=false;const CE={...CONST,INPUT_PULLDOWN:3,A0:36,A3:39,A4:32,A5:33,A6:34,A7:35,HTTP_ANY:255,HTTP_GET:1,HTTP_POST:3,WIFI_STA:1,WIFI_AP:2,WIFI_OFF:0,WL_IDLE_STATUS:0,WL_NO_SSID_AVAIL:1,WL_CONNECTED:3,WL_CONNECT_FAILED:4,WL_DISCONNECTED:6,ADC_0db:0,ADC_2_5db:1,ADC_6db:2,ADC_11db:3},FE={...FN,configTime:[3,5],getLocalTime:[1,2],strftime:4,analogSetPinAttenuation:2,analogSetAttenuation:1,analogReadResolution:1,ledcAttach:3,ledcWrite:2,ledcDetach:1,ledcRead:1,analogReadMilliVolts:1};delete CE.LED_BUILTIN;delete CE.A1;delete CE.A2;const CX={...CONST,INPUT_PULLDOWN:3,SDA:4,SCL:5};for(let i=0;i<11;i++)CX['A'+i]=i;
const CR={...CONST,INPUT_PULLDOWN:3,LED_BUILTIN:25,A0:26,A1:27,A2:28,A3:29,SDA:4,SCL:5,OUTPUT_2MA:1,OUTPUT_4MA:1,OUTPUT_8MA:1,OUTPUT_12MA:1};for(const n of['A4','A5','A6','A7'])delete CR[n];
const FX={...FN,analogReadResolution:1,analogWriteResolution:1},FR={...FX,analogWriteFreq:1,analogWriteRange:1,analogReadTemp:[0,1]};
const cs=()=>E?CE:X?CX:RP?CR:CONST,fs=()=>E?FE:X?FX:RP?FR:FN,W32=()=>E||X||RP;// W32＝intが32ビットのマイコン
const SER=()=>['Serial.begin','Serial.print','Serial.println',...(E||RP?['Serial.printf']:[])];
// その名前を使えるマイコン
const whose=n=>[['Nano互換',CONST,FN],['ESP32',CE,FE],['XIAO',CX,FX],['Pico',CR,FR]].filter(([b,c,f])=>n in c||n in f||n==='Serial.printf'&&/E|c/.test(b)).map(x=>x[0]).join('・');
const ADC=[32,33,34,35,36,39,0,2,4,12,13,14,15,25,26,27];
// Picoのピンの番号を確かめる
function gp(n,l){if(n<0||n>29)throw new Err(`GP${n}は、ありません`,l);if(n===23||n===24||n===29)throw new Err(`GP${n}は、Picoの中で使っていて、外の足には出ていません。足の順番ではなく、「GP」の後の番号を書きます`,l);return n}
// ESP32のピンの番号を確かめる
function gpio(n,l){if(n>=6&&n<=11)throw new Err(`GPIO${n}は、ESP32の中のメモリが使っているので、使えません`,l);if(n<0||n>39||[20,24,28,29,30,31,37,38].includes(n))throw new Err(`GPIO${n}は、ありません`,l);return n}
function fmt(a){let i=1;return String(a[0]).replace(/%([-0]*)(\d*)(?:\.(\d+))?(?:l|ll|h)?([diufFscxX%])/g,(m,f,w,p,t)=>{if(t==='%')return'%';let v=a[i++];if(v===undefined)return m;if(typeof v==='number'&&isNaN(v))return'nan'.padStart(+w||0);let s=t==='s'?String(v):t==='c'?String.fromCharCode(v):/f/i.test(t)?Number(v).toFixed(p===undefined?6:+p):t==='x'?(v>>>0).toString(16):t==='X'?(v>>>0).toString(16).toUpperCase():String(t==='u'?Math.trunc(v)>>>0:Math.trunc(v));w=+w;return f.includes('-')?s.padEnd(w):f.includes('0')&&t!=='s'?(s[0]==='-'?'-'+s.slice(1).padStart(w-1,'0'):s.padStart(w,'0')):s.padStart(w)})}
// 電圧を読む細かさの設定（0db,2.5db,6db,11db）で、読める上限（mV）
const ATT=[950,1250,1750,3300];
class Err extends Error{constructor(m,l){super(m);this.line=l}}
function lex(src){const T=[],def={};let i=0,l=1;const inc=new Set();const s=src.replace(/\r/g,'');
 while(i<s.length){const r=s.slice(i);let m;
  if(s[i]==='\n'){l++;i++;continue}if(m=/^[ \t]+/.exec(r)){i+=m[0].length;continue}
  if(m=/^\/\/[^\n]*/.exec(r)){i+=m[0].length;continue}if(m=/^\/\*[\s\S]*?\*\//.exec(r)){l+=m[0].split('\n').length-1;i+=m[0].length;continue}
  if(m=/^#([^\n]*)/.exec(r)){const d=/^#define\s+(\w+)\s+([^\n]+?)\s*(\/\/.*)?$/.exec(m[0]);if(d)def[d[1]]=lex(d[2]).slice(0,-1);{const q=/^#include\s*[<"](\w*Servo)\.h[>"]/.exec(m[0]);if(q){if(E&&q[1]==='Servo')throw new Err('ESP32では、<Servo.h> の代わりに <ESP32Servo.h> と書きます',l);if(q[1]===(E?'ESP32Servo':'Servo'))inc.add('Servo')}const h=/^#include\s*[<"]([\w]+)\.h[>"]/.exec(m[0]);if(h){if(!E&&/^(WiFi|WebServer)$/.test(h[1]))throw new Err(`<${h[1]}.h> は、Wi-Fiが付いているESP32で使います`,l);inc.add(h[1])}else if(/^#include/.test(m[0]))throw new Err('#include の行は、#include <名前.h> の形で書きます',l)}i+=m[0].length;continue}
  if(m=/^(0[xX][\da-fA-F]+|0b[01]+|\d+\.\d*|\.\d+|\d+)([uUlLfF]*)/.exec(r)){T.push({t:'n',v:Number(m[1]),f:m[1].includes('.'),l});i+=m[0].length;continue}
  if(m=/^(?!R")[A-Za-z_]\w*/.exec(r)){if(def[m[0]])T.push(...def[m[0]].map(x=>({...x,l})));else T.push({t:'i',v:m[0],l});i+=m[0].length;continue}
  if(m=/^R"\(([\s\S]*?)\)"/.exec(r)){T.push({t:'s',v:m[1],l});l+=m[1].split('\n').length-1;i+=m[0].length;continue}
  if(m=/^"((?:[^"\\\n]|\\.)*)"/.exec(r)){const k=T[T.length-1];if(k&&k.t==='s'){k.v+=m[1].replace(/\\n/g,'\n').replace(/\\t/g,'\t').replace(/\\(.)/g,'$1');i+=m[0].length;continue}T.push({t:'s',v:m[1].replace(/\\n/g,'\n').replace(/\\t/g,'\t').replace(/\\(.)/g,'$1'),l});i+=m[0].length;continue}
  if(m=/^'(\\?.)'/.exec(r)){T.push({t:'n',ch:1,v:m[1]==='\\n'?10:m[1]==='\\0'?0:m[1].charCodeAt(m[1].length-1),l});i+=m[0].length;continue}
  if(m=/^(<<=|>>=|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|==|!=|<=|>=|&&|\|\||<<|>>|[-+*\/%=<>!&|^~?:;,.(){}\[\]])/.exec(r)){T.push({t:'p',v:m[0],l});i+=m[0].length;continue}
  if(/[^\x00-\x7f]/.test(s[i]))throw new Err(`全角の文字「${s[i]}」があります。半角に直そう（説明は // の後なら全角でOK）`,l);
  throw new Err(s[i]==='"'?'文字を囲む " が閉じていません':`「${s[i]}」が読み取れません`,l)}
 T.push({t:'e',v:'',l});T.inc=inc;return T}
const PREC=[['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>='],['<<','>>'],['+','-'],['*','/','%']];
function parse(src){const T=lex(src);let p=0;const pk=(o=0)=>T[Math.min(p+o,T.length-1)],is=v=>pk().t==='p'&&pk().v===v,isT=(o=0)=>pk(o).t==='i'&&TYPES.has(pk(o).v),nx=()=>T[p++];
 const need=v=>{if(is(v))return nx();const a=T[p-1]||pk();if(v===';')throw new Err('行の終わりに ;（セミコロン）がありません',a.l);if(v==='}')throw new Err('} が足りません。{ と } の数を確かめます',a.l);throw new Err(`「${v}」がありません`,pk().t==='e'?a.l:pk().l)};
 const type=()=>{let t='int',u=false;while(isT()){const v=nx().v;if(v==='unsigned')u=true;else if(!['const','static','volatile','signed','struct'].includes(v))t=v}while(is('*')||is('&'))nx();if(t==='boolean')t='bool';if(t==='double')t='float';if(t==='uint8_t')t='byte';if(t==='word'||t==='uint16_t')t='uint';if(t==='uint32_t'||t==='size_t'||t==='time_t')t='ulong';if(t==='IPAddress')t='String';if(t==='int32_t')t='long';if(/int16_t|short|int8_t/.test(t))t=W32()?'short':'int';return u?(t==='long'?'ulong':t==='char'?'byte':'uint'):t};
 const id=()=>{if(pk().t!=='i')throw new Err('名前がありません',pk().l);return nx().v};
 const args=()=>{const a=[];if(!is(')'))do a.push(ex());while(is(',')&&nx());need(')');return a};
 const prim=()=>{let n=prim0();while(is('.')){const l=nx().l,m=id();n=is('(')?(nx(),{k:'meth',e:n,m,a:args(),l}):{k:'mem',e:n,m,l}}return n};
 const prim0=()=>{const t=nx();if(t.t==='n')return{k:'num',v:t.v,f:t.f,ch:t.ch,l:t.l};if(t.t==='s')return{k:'str',v:t.v,l:t.l};
  if(t.t==='p'&&t.v==='['){while(is('&')||is('='))nx();need(']');need('(');need(')');return{k:'fn',b:block(),l:t.l}}
  if(t.t==='i'&&t.v==='sizeof'){need('(');const n={k:'sz',l:t.l};if(isT())n.ty=type();else n.e=ex();need(')');return n}
  if(t.v==='('&&t.t==='p'){if(isT()&&!(pk(1).v==='(')){const ty=type();need(')');return{k:'cast',ty,a:un(),l:t.l}}const e=ex();need(')');return e}
  if(t.t==='i'){let n={k:'id',v:t.v,l:t.l};if(t.v.toLowerCase()==='serial'&&is('.')){nx();n.v+='.'+id()}if(is('('))return nx(),{k:'call',v:n.v,a:args(),l:t.l};if(is('[')){nx();const i=ex();need(']');n={k:'idx',v:t.v,i,l:t.l}}return n}
  throw new Err(t.t==='e'?'プログラムが途中で終わっています。} が足りないかも':`「${t.v}」の前後の書き方がおかしいようです`,t.l)};
 const post=()=>{const e=prim();if(is('++')||is('--')){const o=nx();return{k:'inc',e,d:o.v==='++'?1:-1,post:1,l:o.l}}return e};
 const un=()=>{const t=pk();if(t.t==='p'){if(t.v==='&'){nx();return{k:'ref',e:post(),l:t.l}}if(['!','-','~','+'].includes(t.v)){nx();return{k:'un',o:t.v,a:un(),l:t.l}}if(t.v==='++'||t.v==='--'){nx();return{k:'inc',e:un(),d:t.v==='++'?1:-1,l:t.l}}}return post()};
 const bin=n=>{if(n===PREC.length)return un();let a=bin(n+1);while(pk().t==='p'&&PREC[n].includes(pk().v)){const o=nx();a={k:'bin',o:o.v,a,b:bin(n+1),l:o.l}}return a};
 const ex=()=>{const a=bin(0);if(is('?')){const l=nx().l,b=ex();need(':');return{k:'tern',a,b,c:ex(),l}}if(pk().t==='p'&&/^(=|\+=|-=|\*=|\/=|%=|&=|\|=)$/.test(pk().v)){const o=nx();if(a.k!=='id'&&a.k!=='idx')throw new Err('= の左側には変数を書きます',o.l);return{k:'set',o:o.v,e:a,b:ex(),l:o.l}}return a};
 // ライブラリの読み込みを忘れていないか
 const obj=(ty,l)=>{const c=CLS[ty];if(c.esp&&!E)throw new Err(`「${ty}」は、ESP32だけで使える名前です`,l);if(!c.inc.some(x=>T.inc.has(x)))throw new Err(`${c.n}を使うときは、いちばん上に #include <${c.inc[0]}.h> と書きます`,l)};
 const decl=()=>{const l=pk().l,ty=type(),L=[];if(CLS[ty]&&CLS[ty].inc)obj(ty,l);if(ty==='Servo'&&!T.inc.has('Servo'))throw new Err('サーボを使うときは、いちばん上に #include <'+(E?'ESP32Servo':'Servo')+'.h> と書きます',l);do{while(is('*'))nx();const n=id();let len=null,init=null;if(CLS[ty]&&CLS[ty].c){const a=is('(')?(nx(),args()):[],c=CLS[ty];if(a.length<c.c[0]||a.length>c.c[1])throw new Err(`${ty} は、${c.ce} のように書きます`,l);L.push({n,len:null,init:null,args:a});continue}if(is('[')){nx();len=is(']')?-1:ex();need(']')}if(is('=')){nx();if(is('{')){nx();init=[];while(!is('}')){init.push(ex());if(is(','))nx();else break}need('}')}else init=ex()}L.push({n,len,init})}while(is(',')&&nx());need(';');return{k:'decl',ty,L,l}};
 const st=()=>{const t=pk();if(is('{'))return block();if(is(';')){nx();return{k:'blk',b:[],l:t.l}}if(isT()&&pk(1).v!=='(')return decl();
  if(t.t==='i')switch(t.v){
   case'if':{nx();need('(');const c=ex();need(')');if(is(';'))throw new Err('if (…) のすぐ後ろに ; は付けません',t.l);const a=st();let b=null;if(pk().t==='i'&&pk().v==='else'){nx();b=st()}return{k:'if',c,a,b,l:t.l}}
   case'while':{nx();need('(');const c=ex();need(')');return{k:'for',c,b:st(),l:t.l}}
   case'for':{nx();need('(');let i=null;if(is(';'))nx();else if(isT())i=decl();else{i={k:'ex',e:ex()};need(';')}const c=is(';')?null:ex();need(';');const s=is(')')?null:ex();need(')');return{k:'for',i,c,s,b:st(),l:t.l}}
   case'return':{nx();const e=is(';')?null:ex();need(';');return{k:'ret',e,l:t.l}}case'break':case'continue':nx();need(';');return{k:t.v,l:t.l}}
  const e=ex();need(';');return{k:'ex',e,l:t.l}};
 const block=()=>{const l=need('{').l,b=[];while(!is('}')){if(pk().t==='e')need('}');b.push(st())}nx();return{k:'blk',b,l}};
 const G=[],F={};while(pk().t!=='e'){if(is(';')){nx();continue}if(!isT()&&String(pk().v).toLowerCase()==='servo')throw new Err('Servo は、はじめのSを大文字にします',pk().l);if(!isT())throw new Err(`「${pk().v}」は関数の外には書けません。{ } の数も確かめます`,pk().l);const s=p;const ty=type(),n=id();if(is('(')&&!(CLS[ty]&&CLS[ty].c)){nx();const P=[];while(!is(')')){if(!isT())throw new Err('( ) の中の書き方がおかしいようです',pk().l);const t=type();if(t==='void')break;P.push({t,n:id()});if(is(','))nx();else break}need(')');F[n]={ty,P,b:block()}}else{p=s;G.push(decl())}}
 for(const n of['setup','loop'])if(!F[n])throw new Err(`void ${n}() { } がありません`,1);
 const go={};for(const n of['WiFi','Wire'])if(CLS[n].inc.some(x=>T.inc.has(x))&&(E||!CLS[n].esp))go[n]=1;check(G,F,go);return{G,F,go}}
// 知らない名前（つづり間違い）を、実行前に見つける
function check(G,F,go){const OT={},all=()=>[...Object.keys(fs()),...Object.keys(cs()),...Object.keys(F),...SER()];
 const bad=(n,l,sc)=>{if(n==='WiFi'||n==='Wire'){if(CLS[n].esp&&!E)throw new Err('Wi-Fiは、ESP32だけで使えます',l);throw new Err(`${n} を使うときは、いちばん上に #include <${n}.h> と書きます`,l)}if(E&&/^ledc(Setup|AttachPin)$/.test(n))throw new Err('いまのArduino IDEでは、この書き方は使えません。ledcAttach(ピン, 周波数, 8) と書きます',l);if(E&&n==='LED_BUILTIN')throw new Err('このESP32には、プログラムで光らせるLEDが付いていません。ピンにLEDをつなぎます',l);{const w=/^(?:GPIO|GP|D)(\d+)$/.exec(n);if(w)throw new Err(`「${n}」は、数字だけで ${w[1]} と書きます`,l)}{const w=whose(n);if(w)throw new Err(`「${n}」は、${w}で使える名前です`,l)}const s=[...all(),...sc].find(x=>x.toLowerCase()===n.toLowerCase());throw new Err(`「${n}」は知らない名前です。`+(s?`大文字・小文字を直して ${s} にします`:'つづりを確かめます'),l)};
 const w=(n,sc)=>{if(!n||typeof n!=='object')return;if(Array.isArray(n))return n.forEach(x=>w(x,sc));
  switch(n.k){case'blk':{const s=new Set(sc);n.b.forEach(x=>w(x,s));return}case'decl':n.L.forEach(d=>{w(d.len===-1?null:d.len,sc);w(d.init,sc);w(d.args,sc);sc.add(d.n);OT[d.n]=n.ty});return;case'fn':{const s=new Set(sc);w(n.b,s);return}
   case'mem':w(n.e,sc);if(!(n.e.k==='id'&&OT[n.e.v]==='tm'))throw new Err(`「.${n.m}」の書き方がおかしいようです。( ) を忘れていませんか？`,n.l);if(!TMF.includes(n.m))throw new Err(`「.${n.m}」はありません。時刻には tm_hour・tm_min・tm_sec などが使えます`,n.l);return;case'for':{const s=new Set(sc);w(n.i,s);w(n.c,s);w(n.s,s);w(n.b,s);return}
   case'id':if(!sc.has(n.v)&&!(n.v in cs())&&!F[n.v])bad(n.v,n.l,sc);return;case'idx':if(!sc.has(n.v))bad(n.v,n.l,sc);w(n.i,sc);return;
   case'meth':{w(n.e,sc);const T=n.e.k==='id'||n.e.k==='idx'?OT[n.e.v]:'String',C=CLS[T]||CLS.String,q=C.m[n.m];if(!q){const s=Object.keys(C.m).find(x=>x.toLowerCase()===n.m.toLowerCase());throw new Err(`「.${n.m}」は知らない命令です。`+(s?`大文字・小文字を直して .${s} にします`:`${C.n}には ${C.ex} などが使えます`),n.l)}const L=n.a.length;if(T==='Servo'?!q.includes(L):L<q[0]||L>(q[1]??q[0]))throw new Err(`.${n.m}( ) の中は、${q[0]}${q[1]>q[0]?'〜'+q[1]:''}個の値が必要です（いま${L}個）`,n.l);return w(n.a,sc)}
   case'call':{const f=F[n.v];if(!f&&!(n.v in fs())&&!SER().includes(n.v))bad(n.v,n.l,sc);const c=f?f.P.length:fs()[n.v];if(!f&&Array.isArray(c)&&(n.a.length<c[0]||n.a.length>c[1]))throw new Err(`${n.v}( ) の中は、${c[0]}〜${c[1]}個の値が必要です（いま${n.a.length}個）`,n.l);if(c>=0&&!Array.isArray(c)&&n.a.length!==c)throw new Err(`${n.v}( ) の中は、${c}個の値が必要です（いま${n.a.length}個）`,n.l);return w(n.a,sc)}}
  for(const k of['a','b','c','e','s','i'])w(n[k],sc)};
 const g=new Set(Object.keys(go));for(const n in go)OT[n]=n;G.forEach(d=>w(d,g));for(const f of Object.values(F)){const s=new Set(g);f.P.forEach(p=>{s.add(p.n);OT[p.n]=p.t});w(f.b,s)}}
const cast=(t,v)=>{if(typeof v==='string'||v&&typeof v==='object')return v;if(t==='String')return String(v);switch(t){case'float':case'String':case'Servo':return v;case'bool':return v?1:0;case'byte':return v&255;case'uint':return W32()?Math.trunc(v)>>>0:Math.trunc(v)&65535;case'int':if(W32())return Math.trunc(v)|0;return(Math.trunc(v)<<16)>>16;case'ulong':return Math.trunc(v)>>>0;case'long':return Math.trunc(v)|0;case'char':return(Math.trunc(v)<<24)>>24;default:return(Math.trunc(v)<<16)>>16}};
const BRK={},CNT={};
function start(ast,host){// host:{mode,dw,dr,aw,ar,print,servo,oled,dht}
 E=!!ast.E;X=!!ast.X;RP=!!ast.RP;let now=0,wake=0,n=0;const led={},F=ast.F,g=Object.create(null),att={},bus=E?{sda:21,scl:22}:X||RP?{sda:4,scl:5}:{sda:18,scl:19},net={t0:null,ssid:'',pass:''},clk={off:null,at:0},srv={rt:{},nf:null,on:false,q:[],cur:null,seen:-1e9};let dAtt=3,bits=E?12:10,rng=255;const sc=v=>bits<12?v>>12-bits:v*2**(bits-12);// 12ビットで読んだ値を、決めた細かさに直す
 const TM=()=>wake>now-300?Math.max(wake,0):now,hold=ms=>{wake=Math.max(now,wake)+ms};
 // Wi-Fiのようす：0つなぐ前 3つながった 1名前がちがう 4パスワードがちがう 6つなぎ中
 const wifi=()=>net.t0===null?6:TM()-net.t0<(net.ssid===NET.ssid&&net.pass===NET.pass?1800:3000)?6:net.ssid!==NET.ssid?1:net.pass!==NET.pass?4:3;
 const timeOk=()=>{if(clk.off===null)return false;if(!clk.at&&wifi()===3)clk.at=TM()+600;return!!clk.at&&TM()>=clk.at};
 for(const c in ast.go||{})g[c]={t:c,v:{cls:c}};
 // 文字として扱う式か、文字に直すとどうなるか
 const isS=(e,s)=>{switch(e.k){case'id':case'idx':return!!s[e.v]&&s[e.v].t==='String';case'call':return e.v==='String'||e.v==='F'||!!F[e.v]&&F[e.v].ty==='String';case'meth':return/^(substring|toString|arg|uri|SSID|localIP|macAddress)$/.test(e.m);case'bin':return e.o==='+'&&(isS(e.a,s)||isS(e.b,s));case'tern':return isS(e.b,s)||isS(e.c,s)}return false};
 const isC=(e,s)=>e.k==='num'?!!e.ch:e.k==='id'?!!s[e.v]&&s[e.v].t==='char':e.k==='idx'?!!s[e.v]&&/^chars?$/.test(s[e.v].t):e.k==='meth'&&e.m==='charAt';
 const txt=(v,e,s,d)=>{if(typeof v!=='number')return v&&typeof v==='object'?'':String(v??'');if(e&&isC(e,s))return String.fromCharCode(v);if(e&&isF(e,s))return isNaN(v)?'nan':v.toFixed(d===undefined?2:Math.max(0,Math.min(10,d)));return d>=2&&d<=36?(v<0?v>>>0:v).toString(d).toUpperCase():String(v)};
 const isF=(e,s)=>{switch(e.k){case'num':return e.f;case'id':return s[e.v]?s[e.v].t==='float':e.v==='PI'||e.v==='NAN';case'idx':return s[e.v].t==='float';case'cast':return e.ty==='float';case'bin':return/^[-+*\/]$/.test(e.o)&&(isF(e.a,s)||isF(e.b,s));case'un':return e.o==='-'&&isF(e.a,s);case'tern':return isF(e.b,s)||isF(e.c,s);case'set':case'inc':return isF(e.e,s);case'meth':return/^(readTemperature|readHumidity|toFloat)$/.test(e.m);case'call':return F[e.v]?F[e.v].ty==='float':['sqrt','pow','sin','cos','float','round','floor','ceil','analogReadTemp'].includes(e.v)||(/^(abs|min|max|constrain)$/.test(e.v)&&e.a.some(x=>isF(x,s)))}return false};
 const op=(o,a,b,f,l)=>{switch(o){case'+':return a+b;case'-':return a-b;case'*':return a*b;case'/':if(!b&&!f)throw new Err('0で割り算しています',l);return f?a/b:Math.trunc(a/b);case'%':if(!b)throw new Err('0で割り算しています',l);return a%b;case'==':return+(a===b);case'!=':return+(a!==b);case'<':return+(a<b);case'>':return+(a>b);case'<=':return+(a<=b);case'>=':return+(a>=b);case'&':return a&b;case'|':return a|b;case'^':return a^b;case'<<':return a<<b;case'>>':return a>>b}};
 const cell=(e,s,i)=>{const c=s[e.v];if(!c)throw new Err(`「${e.v}」には代入できません`,e.l);if(e.k==='idx'&&(i<0||i>=c.v.length))throw new Err(`配列 ${e.v} の範囲（0〜${c.v.length-1}）を超えています`,e.l);return c};
 function*put(e,s,f){const i=e.k==='idx'?yield*ev(e.i,s):0,c=cell(e,s,i),o=e.k==='idx'?c.v[i]:c.v,v=cast(c.t,yield*f(o));if(e.k==='idx'){if(typeof c.v==='string')c.v=c.v.slice(0,i)+(v?String.fromCharCode(v):'')+(v?c.v.slice(i+1):'');else c.v[i]=v}else c.v=v;return[o,v]}
 function*ev(e,s){if(++n%600===0)yield 0;switch(e.k){case'num':case'str':return e.v;case'id':return s[e.v]?s[e.v].v:F[e.v]?{fn:F[e.v]}:cs()[e.v];case'idx':{const i=yield*ev(e.i,s),q=cell(e,s,i).v;return typeof q==='string'?q.charCodeAt(i):q[i]}
  case'fn':return{fn:{ty:'void',P:[],b:e.b}};case'ref':{const o=yield*ev(e.e,s);if(!o||typeof o!=='object')throw new Err('& は、ここでは使えません',e.l);return o}case'mem':return(yield*ev(e.e,s))[e.m];
  case'sz':{const c=e.e&&s[e.e.v],Z={float:4,long:4,ulong:4,int:W32()?4:2,uint:W32()?4:2,byte:1,char:1,bool:1,short:2};return!c?Z[e.ty]||4:c.t==='chars'?c.n:(Z[c.t]||4)*(Array.isArray(c.v)?c.v.length:1)}
  case'cast':return cast(e.ty,yield*ev(e.a,s));case'un':{const a=yield*ev(e.a,s);return e.o==='!'?+!a:e.o==='-'?-a:e.o==='~'?~a:a}
  case'bin':{const a=yield*ev(e.a,s);if(e.o==='&&')return a?+!!(yield*ev(e.b,s)):0;if(e.o==='||')return a?1:+!!(yield*ev(e.b,s));const b=yield*ev(e.b,s);if(e.o==='+'&&(typeof a==='string'||typeof b==='string')){if(!isS(e.a,s)&&!isS(e.b,s))throw new Err('文字と数（文字と文字）は、+ だけではつなげません。String("文字") + 値 のように書きます',e.l);return txt(a,e.a,s)+txt(b,e.b,s)}return op(e.o,a,b,e.o==='/'&&isF(e,s),e.l)}
  case'tern':return(yield*ev(e.a,s))?yield*ev(e.b,s):yield*ev(e.c,s);
  case'inc':{const r=yield*put(e.e,s,function*(o){return o+e.d});return e.post?r[0]:r[1]}
  case'set':return(yield*put(e.e,s,function*(o){const b=yield*ev(e.b,s),S=s[e.e.v]&&s[e.e.v].t==='String';return e.o==='='?S?txt(b,e.b,s):b:S&&e.o==='+='?o+txt(b,e.b,s):op(e.o[0],o,b,isF(e.e,s)||isF(e.b,s),e.l)}))[1];
  case'meth':{const o=yield*ev(e.e,s),a=[];for(const x of e.a)a.push(yield*ev(x,s));if(typeof o==='string')return strm(e,o,a);if(!o||typeof o!=='object'||!('us'in o)&&!o.cls)throw new Err(`「${e.e.v||''}」では、.${e.m} は使えません`,e.l);return o.cls?yield*lib(e,o,a,s):meth(e,o,a)}
  case'call':{const a=[];for(const x of e.a)a.push(yield*ev(x,s));return yield*call(e,a,s)}}}
 const strm=(e,o,a)=>{switch(e.m){case'length':return o.length;case'toInt':return parseInt(o,10)||0;case'toFloat':return parseFloat(o)||0;case'substring':return o.substring(a[0],a[1]);case'indexOf':return o.indexOf(typeof a[0]==='number'?String.fromCharCode(a[0]):a[0],a[1]);case'charAt':return o.charCodeAt(a[0])||0;case'startsWith':return+o.startsWith(a[0]);case'endsWith':return+o.endsWith(a[0]);case'equals':return+(o===a[0])}return o};
 // 画面・センサー・Wi-Fi・Webサーバーの命令
 function*lib(e,o,a,s){const P=(d=1)=>e.a.length?txt(a[0],e.a[0],s,a.length>d?a[1]:undefined):'';switch(o.cls){
  case'Wire':if(e.m==='setSDA'||e.m==='setSCL'){const D=e.m==='setSDA',k=D?'sda':'scl';if(!RP)throw new Err(E?'ESP32では、Wire.setPins(21, 22); のように、SDAとSCLの番号を1行で書きます':`このマイコンでは、SDAは${X?'D4':'A4'}、SCLは${X?'D5':'A5'}に決まっています。この行は使いません`,e.l);const n=gp(a[0],e.l);if(n%4!==(D?0:1))throw new Err(`GP${n}は、${D?'SDA':'SCL'}に使えません。${D?'GP0・4・8・12・16・20・28':'GP1・5・9・13・17・21'} のどれかにします`,e.l);if(bus.on&&bus[k]!==n)throw new Err(`Wire.${e.m} は、画面の begin より前に書きます`,e.l);bus[k]=n;return 1}
   if(e.m==='begin')bus.on=1;if(e.m==='setPins'||e.m==='begin'&&a.length>1){if(RP)throw new Err('Picoでは、Wire.setSDA(16); と Wire.setSCL(17); の2行に分けて書きます',e.l);if(!E)throw new Err(`このマイコンでは、SDAは${X?'D4':'A4'}、SCLは${X?'D5':'A5'}に決まっています。setPins は使いません`,e.l);gpio(a[0],e.l);gpio(a[1],e.l);if(a[0]>33||a[1]>33)throw new Err(`GPIO${Math.max(a[0],a[1])}は入力専用なので、画面の線には使えません`,e.l);bus.sda=a[0];bus.scl=a[1]}return 1;
  case'Adafruit_SSD1306':if(e.m==='begin'){o.began=1;bus.on=1;o.addr=a[1]||(o.h===32?0x3C:0x3D);o.sda=bus.sda;o.scl=bus.scl;o.tc=-1;o.buf.fill(0);host.oled(o);hold(60);yield 1;return 1}
   if(!o.began&&!/^(width|height)$/.test(e.m))throw new Err(`先に setup() の中で、${e.e.v}.begin(SSD1306_SWITCHCAPVCC, 0x3C); を書いて、画面の準備をします`,e.l);
   if(e.m==='display'){o.shown.set(o.buf);o.ver++;o.n++;hold(25);yield 1;return 0}if(e.m==='print'||e.m==='println'){Dev.write(o,P()+(e.m==='println'?'\n':''));return 0}if(e.m==='printf'){Dev.write(o,fmt(a));return 0}return Dev.draw(o,e.m,a)??0;
  case'DHT':if(e.m==='begin'){o.on=1;return 0}{if(!o.on)throw new Err(`先に setup() の中で、${e.e.v}.begin(); と書きます`,e.l);if(o.at===undefined||TM()-o.at>=2000){o.at=TM();o.val=host.dht(o.pin,o.kind);hold(25);yield 1}const v=o.val;if(!v)return NaN;return e.m==='readHumidity'?v.h:a[0]?v.t*1.8+32:v.t}
  case'WiFi':switch(e.m){case'begin':net.t0=TM();net.ssid=String(a[0]);net.pass=String(a[1]??'');return 6;case'disconnect':net.t0=null;return 1;case'status':return wifi();case'isConnected':return+(wifi()===3);case'localIP':return wifi()===3?NET.ip:'0.0.0.0';case'RSSI':return wifi()===3?-48:0;case'SSID':return wifi()===3?net.ssid:'';case'macAddress':return'24:6F:28:12:34:56'}return 1;
  case'WebServer':switch(e.m){case'on':case'onNotFound':{const f=a[a.length-1];if(!f||!f.fn)throw new Err('server.on の最後には、ページを作る関数の名前を書きます',e.l);if(e.m==='on')srv.rt[a[0]]=f.fn;else srv.nf=f.fn;return 0}
   case'begin':srv.on=true;return 0;case'sendHeader':if(srv.cur&&/^location$/i.test(a[0]))srv.cur.loc=String(a[1]);return 0;case'uri':return srv.cur?srv.cur.path:'';case'method':return 1;case'arg':return srv.cur&&srv.cur.args[a[0]]||'';case'hasArg':return+!!(srv.cur&&a[0]in srv.cur.args);
   case'send':if(srv.cur&&!srv.cur.done){srv.cur.done=true;srv.cur.cb({code:a[0],loc:srv.cur.loc,type:String(a[1]??'text/plain'),body:txt(a[2]??'',e.a[2],s)})}return 0;
   case'handleClient':{srv.seen=TM();const q=srv.on&&wifi()===3&&srv.q.shift();if(!q)return 0;srv.cur=q;const f=srv.rt[q.path]||srv.nf;if(f)yield*run(f.b,Object.create(g));if(!q.done)q.cb(f?{err:'nosend'}:{code:404,type:'text/plain',body:'Not found: '+q.path});srv.cur=null;hold(8);yield 1;return 0}}}return 0}
 // サーボ：つないだピンへ、20ミリ秒ごとに決まった幅の信号を出し続ける
 const send=o=>{if(o.pin>=0)host.servo(o.pin,o.us)};
 // lo・hi＝0度と180度の信号の長さ（マイクロ秒）。attach(ピン, 最小, 最大) で変えられる。Picoだけは、書かないと1000〜2000になる
 const sus=(o,v)=>{o.us=Math.max(o.lo,Math.min(o.hi,v));send(o);return 0};
 function meth(e,o,a){switch(e.m){case'attach':if(E){if(gpio(a[0],e.l)>33)throw new Err(`GPIO${a[0]}は入力専用なので、サーボを使えません`,e.l)}else if(RP)gp(a[0],e.l);else if(a[0]<0||a[0]>(X?10:19))throw new Err(`${a[0]}番ピンでは、サーボを使えません`,e.l);if(o.pin>=0&&o.pin!==a[0])host.servo(o.pin,null);o.pin=a[0];o.hi=Math.max(250,Math.min(3000,a[2]??(RP?2000:2400)));o.lo=Math.max(200,Math.min(o.hi,a[1]??(RP?1000:544)));sus(o,o.us);return 1;
   case'write':return sus(o,a[0]<(RP?200:544)?o.lo+Math.max(0,Math.min(180,Math.trunc(a[0])))*(o.hi-o.lo)/180:a[0]);case'writeMicroseconds':return sus(o,a[0]);
   case'read':return Math.round((o.us-o.lo)*180/Math.max(1,o.hi-o.lo));case'readMicroseconds':return Math.round(o.us);case'attached':return+(o.pin>=0);case'detach':if(o.pin>=0)host.servo(o.pin,null);o.pin=-1;return 0}}
 const mv=p=>{if(!ADC.includes(p))return null;if(net.t0!==null&&p<32)return-1;return Math.min(ATT[att[p]??dAtt],host.ar(p)*3300/4095)},rdV=(p,l)=>{const v=mv(p);if(v===null)throw new Err(`GPIO${p}では、電圧を読めません。GPIO34などを使います`,l);if(v<0)throw new Err(`Wi-Fiを使っている間は、GPIO${p}の電圧は読めません。GPIO32〜39を使います`,l);return v};
 function*call(e,a,s){const f=F[e.v];if(f){const c=Object.create(g);f.P.forEach((p,i)=>c[p.n]={t:p.t,v:cast(p.t,a[i])});const r=yield*run(f.b,c);return r&&r.r!==undefined?cast(f.ty,r.r):0}
  const pin=()=>{if(E)return gpio(a[0],e.l);if(RP)return gp(a[0],e.l);if(a[0]<0||a[0]>(X?13:21))throw new Err(`${a[0]}番ピンはありません`,e.l);return a[0]};
   const out=()=>{if(pin()>33&&E)throw new Err(`GPIO${a[0]}は入力専用なので、出力には使えません`,e.l);return a[0]};
  switch(e.v){case'pinMode':if(E&&pin()>33&&a[1]){if(a[1]===1)out();throw new Err(`GPIO${a[0]}には、中の抵抗（プルアップ・プルダウン）がありません`,e.l)}delete led[a[0]];host.mode(pin(),a[1]);return 0;case'ledcAttach':out();if(a[2]<1||a[2]>20||a[1]<1||a[1]*2**a[2]>80e6)throw new Err('ledcAttach( ) の周波数と細かさの組み合わせが、大きすぎます',e.l);led[a[0]]={k:2**a[2],v:0};host.aw(a[0],0);return 1;
   case'ledcWrite':{const c=led[pin()];if(!c)throw new Err(`先に ledcAttach(${a[0]}, 1000, 8); で、GPIO${a[0]}の準備をします`,e.l);c.v=Math.max(0,Math.min(c.k,a[1]));host.aw(a[0],c.v>=c.k-1?255:c.v/c.k*255);return 1}
   case'ledcRead':return led[pin()]?led[a[0]].v:0;case'ledcDetach':if(led[pin()]){delete led[a[0]];host.mode(a[0],0)}return 1;case'analogReadMilliVolts':return Math.round(rdV(pin(),e.l));case'analogSetPinAttenuation':pin();att[a[0]]=Math.max(0,Math.min(3,a[1]));return 0;case'analogSetAttenuation':dAtt=Math.max(0,Math.min(3,a[0]));return 0;case'analogReadResolution':bits=E?Math.max(9,Math.min(12,a[0])):Math.max(1,Math.min(16,a[0]));return 0;case'analogWriteResolution':rng=2**Math.max(1,Math.min(16,a[0]))-1;return 0;case'analogWriteRange':if(a[0]>=16&&a[0]<=65535)rng=Math.trunc(a[0]);return 0;case'analogWriteFreq':return 0;
   // チップの中のセンサー。1目もりが約0.47度なので、本物と同じで、とびとびの値になる
   case'analogReadTemp':{const v=Math.round((.706-(host.tc()-27)*.001721)*4096/3.3)+Math.round(Math.random()*1.4-.7);return 27-(v*3.3/4096-.706)/.001721}
   case'configTime':clk.off=a[0]+a[1];clk.at=0;return 0;case'getLocalTime':{if(!a[0]||typeof a[0]!=='object'||a[0].cls)throw new Err('getLocalTime(&now) のように、& を付けて書きます',e.l);if(!timeOk()){const w=a[1]??5000,t=TM();while(TM()-t<w&&!timeOk()){hold(Math.min(10,w));yield 1}if(!timeOk())return 0}Object.assign(a[0],Dev.tmOf(Date.now()+clk.off*1000));return 1}
   case'strftime':case'snprintf':case'sprintf':{const c=e.a[0].k==='id'&&s[e.a[0].v];if(!c||c.t!=='chars')throw new Err(`${e.v} の1つ目には、char text[20]; のように作った入れ物を書きます`,e.l);const t=e.v==='strftime'?Dev.strftime(a[2],a[3]):fmt(a.slice(e.v==='sprintf'?1:2)),k=e.v==='sprintf'?c.n:Math.min(c.n,a[1]);if(t.length>=k){if(e.v==='strftime'){c.v='';return 0}if(e.v==='sprintf')throw new Err(`文字が長すぎて、${e.a[0].v} に入りません。[ ] の数を大きくします`,e.l)}c.v=t.slice(0,k-1);return t.length}
   case'isnan':return+isNaN(a[0]);case'String':return txt(a[0],e.a[0],s,a[1]);case'F':return a[0];case'round':case'floor':case'ceil':return Math[e.v](a[0]);
   case'digitalWrite':if(E){out();if(led[a[0]])return 0}host.dw(pin(),a[1]);return 0;case'digitalRead':return host.dr(pin());case'analogWrite':if(E)out();host.aw(pin(),Math.max(0,Math.min(rng,a[1]))/rng*255);return 0;case'analogRead':if(E)return Math.min(2**bits-1,Math.round(rdV(pin(),e.l)/ATT[att[a[0]]??dAtt]*(2**bits-1)));if(RP){if(a[0]===29)return sc(Math.round(4.7/3/3.3*4095));if(gp(a[0],e.l)<26)throw new Err(`GP${a[0]}では、電圧を読めません。GP26（A0）・GP27（A1）・GP28（A2）を使います`,e.l);return sc(host.ar(a[0]))}return X?sc(host.ar(pin())):host.ar(a[0]<8?a[0]+14:a[0]);
   case'delay':wake=(now-wake>50?now:wake)+Math.max(0,a[0]);yield 1;return 0;case'delayMicroseconds':wake=Math.max(now,wake)+a[0]/1000;yield 1;return 0;case'millis':return Math.floor(wake>now-300?Math.max(wake,0):now);case'micros':return Math.floor(now*1000);
   case'map':return a[2]===a[1]?a[3]:Math.trunc((a[0]-a[1])*(a[4]-a[3])/(a[2]-a[1]))+a[3];case'constrain':return Math.min(Math.max(a[0],a[1]),a[2]);case'random':{const lo=a.length>1?a[0]:0,hi=a.length>1?a[1]:a[0];return lo+Math.floor(Math.random()*(hi-lo))}
   case'abs':return Math.abs(a[0]);case'min':return Math.min(...a);case'max':return Math.max(...a);case'sqrt':case'pow':case'sin':case'cos':return Math[e.v](...a);case'int':case'long':case'float':return cast(e.v,a[0]);
   case'Serial.print':case'Serial.println':{host.print((a.length?txt(a[0],e.a[0],s,a[1]):'')+(e.v==='Serial.println'?'\n':''));return 0}case'Serial.printf':host.print(fmt(a));return 0}return 0}
 function*run(x,s){switch(x.k){case'blk':{const c=Object.create(s);for(const y of x.b){const r=yield*run(y,c);if(r)return r}return}
  case'ex':yield*ev(x.e,s);return;case'decl':if(x.ty==='Servo'){const N=()=>({pin:-1,us:1500,lo:RP?1000:544,hi:RP?2000:2400});for(const d of x.L){if(d.len!==null&&d.len===-1)throw new Err('[ ] の中に、サーボの数を書きます',x.l);s[d.n]={t:'Servo',v:d.len!==null?Array.from({length:Math.max(0,Math.min(20,yield*ev(d.len,s)))},N):N()}}return}
   if(CLS[x.ty]&&CLS[x.ty].c){for(const d of x.L){const a=[];for(const y of d.args)a.push(yield*ev(y,s));let v={cls:x.ty};if(x.ty==='Adafruit_SSD1306'){if(!(a[0]===128&&(a[1]===64||a[1]===32)))throw new Err('この画面の大きさは、横128・縦64です。oled(128, 64, &Wire, -1) と書きます',x.l);v=Dev.oled(a[0],a[1])}else if(x.ty==='DHT'){if(E)gpio(a[0],x.l);if(RP)gp(a[0],x.l);v.pin=a[0];v.kind=a[1]}else v.port=a[0]??80;s[d.n]={t:x.ty,v}}return}
   if(x.ty==='tm'){for(const d of x.L)s[d.n]={t:'tm',v:Object.fromEntries(TMF.map(k=>[k,0]))};return}
   for(const d of x.L){if(d.len!==null&&x.ty==='char'&&(!d.init||d.init.k==='str')){const v=d.init?d.init.v:'',n=d.len===-1?v.length+1:yield*ev(d.len,s);if(v.length>=n)throw new Err(`文字が長すぎます。最後の印の分も入れて、[${v.length+1}] 以上にします`,x.l);s[d.n]={t:'chars',v,n};continue}if(d.len===null&&x.ty==='String'){s[d.n]={t:'String',v:d.init?txt(yield*ev(d.init,s),d.init,s):''};continue}if(d.len!==null){const L=[];for(const y of d.init||[])L.push(cast(x.ty,yield*ev(y,s)));const N=d.len===-1?L.length:yield*ev(d.len,s);while(L.length<N)L.push(0);s[d.n]={t:x.ty,v:L}}else s[d.n]={t:x.ty,v:d.init?cast(x.ty,yield*ev(d.init,s)):0}}return;
  case'if':if(yield*ev(x.c,s))return yield*run(x.a,Object.create(s));if(x.b)return yield*run(x.b,Object.create(s));return;
  case'for':{const c=Object.create(s);if(x.i)yield*run(x.i,c);while(x.c?yield*ev(x.c,c):true){const r=yield*run(x.b,Object.create(c));if(r===BRK)break;if(r&&r!==CNT)return r;if(x.s)yield*ev(x.s,c);if(++n%200===0)yield 0}return}
  case'ret':return{r:x.e?yield*ev(x.e,s):undefined};case'break':return BRK;case'continue':return CNT}}
 function*main(){for(const d of ast.G)yield*run(d,g);yield*run(F.setup.b,Object.create(g));for(;;){yield*run(F.loop.b,Object.create(g));yield 2}}
 const it=main();return{net,srv,get wifi(){return net.t0===null?-1:wifi()},get clock(){return clk.off!==null},
  // ブラウザからページを見に行く。cbに {code,type,body} か {err} が返る
  request(url,cb){const[path,qs]=url.split('?'),args={};for(const p of(qs||'').split('&')){if(!p)continue;const[k,v='']=p.split('=');try{args[decodeURIComponent(k)]=decodeURIComponent(v.replace(/\+/g,' '))}catch(e){}}if(net.t0===null||wifi()!==3)return cb({err:'wifi'});if(!srv.on)return cb({err:'server'});srv.q.push({path:path||'/',args,cb})},
  advance(dt){now+=dt*1000;const t=performance.now();let k=0;if(wake<now-400)wake=now-400;while(wake<=now){const r=it.next();if(r.value===2&&++k>400){break}if(performance.now()-t>4)break}}}}
const SRC={
blink:`// LEDをチカチカさせる（Lチカ）
const int LED = 9;        // LEDをつないだピン

void setup() {            // 最初に1回だけ動く
  pinMode(LED, OUTPUT);   // 9番ピンを「出力」にする
}

void loop() {             // ずっとくり返す
  digitalWrite(LED, HIGH); // 光らせる
  delay(500);              // 500ミリ秒（0.5秒）待つ
  digitalWrite(LED, LOW);  // 消す
  delay(500);
}
`,fade:`// ふわっと明るく、ふわっと暗く
const int LED = 9;        // ~の付くピン（3,5,6,9,10,11）を使う

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int i = 0; i <= 255; i += 5) {   // だんだん明るく
    analogWrite(LED, i);                // 0〜255で明るさを決める
    delay(20);
  }
  for (int i = 255; i >= 0; i -= 5) {   // だんだん暗く
    analogWrite(LED, i);
    delay(20);
  }
}
`,button:`// ボタンを押すたびに、LEDをつけたり消したり
const int LED = 9;
const int BUTTON = 2;
bool on = false;          // LEDがついているか
bool before = HIGH;       // 前回のボタンの状態

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP); // 押していない＝HIGH
}

void loop() {
  bool now = digitalRead(BUTTON);
  if (before == HIGH && now == LOW) { // 押した瞬間
    on = !on;                         // つく・消えるを切り替え
    digitalWrite(LED, on);
  }
  before = now;
  delay(20);
}
`,night:`// 暗くなったら自動でつくライト
const int LED = 9;
const int SENSOR = A0;
const int LIMIT = 300;    // これより小さければ「暗い」

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(SENSOR); // 明るさを0〜1023で読む
  Serial.println(light);          // 数字を画面に出す
  if (light < LIMIT) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(200);
}
`,xeye:`// ひとつ目ロボットの目を、キョロキョロ動かす
#include <Servo.h>

const int LED_PIN = 5;    // 目のLEDをつないだピン（D5）
const int SERVO_PIN = 6;  // サーボの信号の線（D6）

Servo eye;                // 目を動かすサーボ

void setup() {
  pinMode(LED_PIN, OUTPUT);
  eye.attach(SERVO_PIN);
  eye.write(90);          // 90度＝まっすぐ前
}

void loop() {
  digitalWrite(LED_PIN, HIGH);     // 目を覚ます
  delay(600);
  for (int i = 0; i < 3; i++) {    // 3回、見回す
    eye.write(random(50, 131));    // 50〜130度の、どこか
    delay(700);
  }
  eye.write(90);                   // 前を向く
  delay(500);
  digitalWrite(LED_PIN, LOW);      // 目を閉じる
  delay(3000);                     // 休む時間（ミリ秒）
}
`,pboard:`// Picoのボードに付いているLEDを、チカチカさせる
void setup() {                     // 最初に1回だけ動く
  pinMode(LED_BUILTIN, OUTPUT);    // ボードのLED（GP25）を「出力」にする
}

void loop() {                      // ずっとくり返す
  digitalWrite(LED_BUILTIN, HIGH); // 光らせる
  delay(500);                      // 500ミリ秒（0.5秒）待つ
  digitalWrite(LED_BUILTIN, LOW);  // 消す
  delay(500);
}
`,ptemp:`// Picoの中にあるセンサーで、温度を測る
void setup() {
  Serial.begin(115200);
}

void loop() {
  float temp = analogReadTemp();   // チップの中の温度（℃）
  Serial.print(temp, 1);           // 小数1けたまで
  Serial.println(" C");
  delay(1000);
}
`,pled:`// PicoにつないだLEDを、チカチカさせる
const int LED_PIN = 15;        // LEDをつないだピン（GP15）

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH); // 3.3Vを出す（光る）
  delay(500);
  digitalWrite(LED_PIN, LOW);  // 0Vにする（消える）
  delay(500);
}
`,pfade:`// ふわっと明るく、ふわっと暗く（Pico）
const int LED_PIN = 15;        // Picoは、どのGPのピンでも使える

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  for (int i = 0; i <= 255; i += 5) {   // だんだん明るく
    analogWrite(LED_PIN, i);            // 0〜255で明るさを決める
    delay(20);
  }
  for (int i = 255; i >= 0; i -= 5) {   // だんだん暗く
    analogWrite(LED_PIN, i);
    delay(20);
  }
}
`,pbtn:`// 押している間だけ、LEDが光る（Pico）
const int LED_PIN = 15;
const int BUTTON_PIN = 14;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT_PULLDOWN); // 離している間は、中の抵抗で0Vにする
}

void loop() {
  int state = digitalRead(BUTTON_PIN); // 押すとHIGH、離すとLOW
  digitalWrite(LED_PIN, state);
  delay(10);
}
`,poled:`// Picoの中の温度を、小さな画面に出す
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  Wire.setSDA(16);                            // SDAの線は、GP16
  Wire.setSCL(17);                            // SCLの線は、GP17
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);     // 0x3C は、画面の住所
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(3);
}

void loop() {
  float temp = analogReadTemp();              // チップの中の温度（℃）
  oled.clearDisplay();
  oled.setCursor(0, 24);
  oled.print(temp, 1);
  oled.print(" C");
  oled.display();
  delay(1000);
}
`,pservo:`// サーボモータを、左右にゆっくり動かす（Pico）
#include <Servo.h>

const int SERVO_PIN = 15;      // 橙色の線（信号）をつないだピン
Servo myservo;

void setup() {
  // 544と2400は、0度と180度の信号の長さ。Picoでは、書かないと半分くらいしか動かない
  myservo.attach(SERVO_PIN, 544, 2400);
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 2) {  // 0度から180度へ
    myservo.write(angle);                          // この角度まで動く
    delay(15);
  }
  delay(300);
  for (int angle = 180; angle >= 0; angle -= 2) {  // 180度から0度へ
    myservo.write(angle);
    delay(15);
  }
  delay(300);
}
`,pknob:`// つまみを回した分だけ、サーボが動く（Pico）
#include <Servo.h>

const int KNOB = A0;           // 可変抵抗の真ん中の足（A0は、GP26）
const int SERVO_PIN = 15;
Servo myservo;

void setup() {
  myservo.attach(SERVO_PIN, 544, 2400);
}

void loop() {
  int value = analogRead(KNOB);              // つまみの位置を0〜1023で読む
  int angle = map(value, 0, 1023, 0, 180);   // 0〜180度に直す
  myservo.write(angle);
  delay(15);
}
`,xblink:`// XIAOでLEDをチカチカさせる
const int LED_PIN = 5;    // LEDをつないだピン（D5）

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`,sweep:`// サーボモータを、左右にゆっくり動かす
#include <Servo.h>        // サーボを使うための準備

Servo myservo;            // サーボに名前を付ける

void setup() {
  myservo.attach(9);      // 橙色の線（信号）をつないだピン
}

void loop() {
  for (int angle = 0; angle <= 180; angle += 2) {  // 0度から180度へ
    myservo.write(angle);                          // この角度まで動く
    delay(15);
  }
  delay(300);
  for (int angle = 180; angle >= 0; angle -= 2) {  // 180度から0度へ
    myservo.write(angle);
    delay(15);
  }
  delay(300);
}
`,knob:`// つまみを回した分だけ、サーボが動く
#include <Servo.h>

const int KNOB = A0;      // 可変抵抗の真ん中の足
Servo myservo;

void setup() {
  myservo.attach(9);
}

void loop() {
  int value = analogRead(KNOB);              // つまみの位置を0〜1023で読む
  int angle = map(value, 0, 1023, 0, 180);   // 0〜180度に直す
  myservo.write(angle);
  delay(15);
}
`,gate:`// ボタンを押している間だけ、ゲートを開ける
#include <Servo.h>

const int BUTTON = 2;     // ボタンをつないだピン
Servo myservo;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);  // 押すとLOW、はなすとHIGH
  myservo.attach(9);              // 橙色の線（信号）をつないだピン
}

void loop() {
  if (digitalRead(BUTTON) == LOW) {  // 押している間
    myservo.write(90);               // 開く
  } else {
    myservo.write(0);                // 閉じる
  }
  delay(20);
}
`,eblink:`// ESP32でLEDをチカチカさせる（Lチカ）
const int LED_PIN = 25;      // LEDをつないだGPIOの番号

void setup() {               // 最初に1回だけ動く
  pinMode(LED_PIN, OUTPUT);  // GPIO25を「出力」にする
}

void loop() {                // ずっとくり返す
  digitalWrite(LED_PIN, HIGH); // 3.3Vを出す（光る）
  delay(500);                  // 0.5秒待つ
  digitalWrite(LED_PIN, LOW);  // 0Vにする（消える）
  delay(500);
}
`,efade:`// ESP32で、ふわっと明るく、ふわっと暗く
const int LED_PIN = 25;
const int WAIT = 5;          // 1段ごとに待つ時間（ミリ秒）

void setup() {
  // ピン、1秒に点滅する回数、明るさの細かさ（8なら0〜255）
  ledcAttach(LED_PIN, 1000, 8);
}

void loop() {
  for (int i = 0; i <= 255; i++) {   // だんだん明るく
    ledcWrite(LED_PIN, i);
    delay(WAIT);
  }
  for (int i = 255; i >= 0; i--) {   // だんだん暗く
    ledcWrite(LED_PIN, i);
    delay(WAIT);
  }
}
`,ebtn:`// 押している間だけ、LEDが光る
const int LED_PIN = 25;
const int BUTTON_PIN = 27;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT);   // GPIO27を「入力」にする
}

void loop() {
  int state = digitalRead(BUTTON_PIN); // 押すとHIGH、離すとLOW
  digitalWrite(LED_PIN, state);
  delay(10);
}
`,eser:`// ボタンを押した回数を、パソコンに表示する
const int LED_PIN = 25;
const int BUTTON_PIN = 27;
int count = 0;                // 押した回数
int before = LOW;             // 前回のボタンの状態

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUTTON_PIN, INPUT);
  Serial.begin(115200);       // パソコンと話す速さ
  Serial.println("start");
}

void loop() {
  int state = digitalRead(BUTTON_PIN);
  digitalWrite(LED_PIN, state);
  if (before == LOW && state == HIGH) { // 押した瞬間
    count++;
    Serial.print("count = ");
    Serial.println(count);
  }
  before = state;
  delay(20);                  // 細かいふるえを数えないように待つ
}
`,enight:`// 暗くなったら自動でつくライト（ESP32）
const int LED_PIN = 25;
const int SENSOR_PIN = 34;
const int LIMIT = 1200;      // これより小さければ「暗い」

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int light = analogRead(SENSOR_PIN); // 明るさを0〜4095で読む
  Serial.println(light);
  if (light < LIMIT) {
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
  }
  delay(200);
}
`,eoled:`// 小さな画面（OLED）に、文字を出す
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// 横128・縦64の点でできた画面に、oled という名前を付ける
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  Wire.setPins(21, 22);                       // SDAはGPIO21、SCLはGPIO22
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);     // 0x3C は、画面の住所
  oled.setTextColor(SSD1306_WHITE);

  oled.clearDisplay();       // 下書きを全部消す
  oled.setTextSize(2);       // 文字の大きさ
  oled.setCursor(0, 0);      // 書き始める場所（横, 縦）
  oled.print("Hello");
  oled.setCursor(0, 24);
  oled.print("ESP32");
  oled.display();            // 下書きを、画面に出す
}

void loop() {
}
`,eface:`// 画面にロボットの顔を出して、まばたきさせる
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void openEyes() {            // 目を開けた顔
  oled.clearDisplay();
  oled.fillCircle(36, 32, 18, SSD1306_WHITE);   // 左の目（横, 縦, 半径）
  oled.fillCircle(92, 32, 18, SSD1306_WHITE);   // 右の目
  oled.fillCircle(36, 32, 10, SSD1306_BLACK);   // 中を黒くぬく
  oled.fillCircle(92, 32, 10, SSD1306_BLACK);
  oled.display();
}

void closeEyes() {           // 目を閉じた顔
  oled.clearDisplay();
  oled.fillRect(18, 30, 36, 5, SSD1306_WHITE);  // 横, 縦, 幅, 高さ
  oled.fillRect(74, 30, 36, 5, SSD1306_WHITE);
  oled.display();
}

void setup() {
  Wire.setPins(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop() {
  openEyes();
  delay(2000);
  closeEyes();
  delay(150);
}
`,etemp:`// 温度センサー（MCP9700A）で、温度を測る
const int TEMP_PIN = 34;     // センサーの真ん中の足

void setup() {
  Serial.begin(115200);
  analogSetPinAttenuation(TEMP_PIN, ADC_2_5db); // 低い電圧を細かく読む
}

void loop() {
  int mv = analogReadMilliVolts(TEMP_PIN);  // 電圧（ミリボルト）
  float temp = (mv - 500) / 10.0;           // 0度で500mV、1度で10mV増える
  Serial.print(temp, 1);                    // 小数1けたまで
  Serial.println(" C");
  delay(1000);
}
`,ethermo:`// 温度計：測った温度を、画面に大きく出す
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int TEMP_PIN = 34;
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  analogSetPinAttenuation(TEMP_PIN, ADC_2_5db);
  Wire.setPins(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
}

void loop() {
  int mv = analogReadMilliVolts(TEMP_PIN);
  float temp = (mv - 500) / 10.0;

  oled.clearDisplay();
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.print("Temperature");
  oled.setTextSize(3);
  oled.setCursor(0, 24);
  oled.print(temp, 1);
  oled.print(" C");
  oled.display();
  delay(1000);
}
`,edht:`// 温湿度センサー（DHT11）で、温度と湿度を画面に出す
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

DHT dht(27, DHT11);          // 信号の線はGPIO27
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  dht.begin();
  Wire.setPins(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(2);
}

void loop() {
  float t = dht.readTemperature();   // 温度
  float h = dht.readHumidity();      // 湿度
  oled.clearDisplay();
  oled.setCursor(0, 0);
  if (isnan(t) || isnan(h)) {        // 読めなかったとき
    oled.print("DHT error");
  } else {
    oled.print(t, 0);
    oled.print(" C");
    oled.setCursor(0, 30);
    oled.print(h, 0);
    oled.print(" %RH");
  }
  oled.display();
  delay(2000);                       // DHT11は、2秒に1回くらいまで
}
`,eclock:`// Wi-Fiで正しい時刻を調べて、画面に出す時計
#include <WiFi.h>
#include <time.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// アプリの中のWi-Fi。本物では、使うWi-Fiの名前とパスワードに書きかえる
const char* SSID = "${NET.ssid}";
const char* PASSWORD = "${NET.pass}";
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

void setup() {
  Wire.setPins(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(2);

  WiFi.begin(SSID, PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {   // つながるまで待つ
    delay(250);
  }
  configTime(9 * 3600, 0, "ntp.nict.jp");   // 日本は世界の基準より9時間進んでいる
}

void loop() {
  struct tm now;                            // 時刻を入れる箱
  oled.clearDisplay();
  oled.setCursor(16, 24);
  if (getLocalTime(&now, 50)) {
    oled.printf("%02d:%02d:%02d", now.tm_hour, now.tm_min, now.tm_sec);
  } else {
    oled.print("--:--:--");
  }
  oled.display();
  delay(200);
}
`,eweb:`// 温度と湿度を、スマホやパソコンのブラウザで見られるようにする
#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

// アプリの中のWi-Fi。本物では、使うWi-Fiの名前とパスワードに書きかえる
const char* SSID = "${NET.ssid}";
const char* PASSWORD = "${NET.pass}";
DHT dht(27, DHT11);
WebServer server(80);

void sendPage() {                    // ページを作って送る
  String page = "<!doctype html><meta charset='utf-8'>";
  page += "<meta name='viewport' content='width=device-width'>";
  page += "<h1>部屋のようす</h1><p>温度 ";
  page += String(dht.readTemperature(), 0);
  page += " ℃</p><p>湿度 ";
  page += String(dht.readHumidity(), 0);
  page += " ％</p>";
  server.send(200, "text/html; charset=utf-8", page);
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  WiFi.begin(SSID, PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
    Serial.print(".");
  }
  server.on("/", sendPage);          // 見に来たら sendPage を動かす
  server.begin();
  Serial.print("http://");
  Serial.println(WiFi.localIP());    // このページの住所
}

void loop() {
  server.handleClient();             // 見に来た人がいたら、答える
}
`,eled:`// スマホのページのボタンで、LEDをつけたり消したりする
#include <WiFi.h>
#include <WebServer.h>

const int LED_PIN = 25;
// アプリの中のWi-Fi。本物では、使うWi-Fiの名前とパスワードに書きかえる
const char* SSID = "${NET.ssid}";
const char* PASSWORD = "${NET.pass}";
WebServer server(80);

void sendPage() {
  String page = "<!doctype html><meta charset='utf-8'>";
  page += "<meta name='viewport' content='width=device-width'>";
  page += "<h1>LEDのスイッチ</h1>";
  page += "<p><a href='/on'>つける</a></p>";
  page += "<p><a href='/off'>消す</a></p>";
  server.send(200, "text/html; charset=utf-8", page);
}

void ledOn() {                 // /on を開いたとき
  digitalWrite(LED_PIN, HIGH);
  sendPage();
}

void ledOff() {                // /off を開いたとき
  digitalWrite(LED_PIN, LOW);
  sendPage();
}

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
  WiFi.begin(SSID, PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
  }
  server.on("/", sendPage);
  server.on("/on", ledOn);
  server.on("/off", ledOff);
  server.begin();
  Serial.print("http://");
  Serial.println(WiFi.localIP());
}

void loop() {
  server.handleClient();
}
`,espin:`// 回り続けるサーボで、車輪を前と後ろに回す
#include <ESP32Servo.h>

const int SERVO_PIN = 25;
const int STOP = 1500;      // 1500で止まる
Servo wheel;

void setup() {
  wheel.attach(SERVO_PIN);
}

void loop() {
  wheel.writeMicroseconds(STOP + 400);  // 1500より大きいと、左回り
  delay(2000);
  wheel.writeMicroseconds(STOP);        // 止まる
  delay(1000);
  wheel.writeMicroseconds(STOP - 400);  // 1500より小さいと、右回り
  delay(2000);
  wheel.writeMicroseconds(STOP);
  delay(1000);
}
`,eauto:`// 自分で四角く走るラジコン（スマホは使わない）
#include <ESP32Servo.h>

const int LEFT_PIN = 25;    // 左の車輪のサーボ
const int RIGHT_PIN = 26;   // 右の車輪のサーボ
const int STOP = 1500;      // 1500で止まる
int leftSpeed = 400;        // 左の車輪の速さ（0〜500）
int rightSpeed = 400;       // 右の車輪の速さ（0〜500）
int turnSpeed = 180;        // 曲がるときの速さ（0〜500）
int goTime = 2000;          // まっすぐ進む時間（ミリ秒）
int turnTime = 800;         // 曲がる時間（ミリ秒）。90度になるように合わせる

Servo leftWheel;
Servo rightWheel;

// 左右のサーボは向かい合わせなので、前へ進むときは逆向きに回す
void drive(int left, int right) {
  leftWheel.writeMicroseconds(STOP + left);
  rightWheel.writeMicroseconds(STOP - right);
}

void setup() {
  leftWheel.attach(LEFT_PIN);
  rightWheel.attach(RIGHT_PIN);
  drive(0, 0);
  delay(2000);              // 床に置くまで、2秒待つ
}

void loop() {
  drive(leftSpeed, rightSpeed);   // 前へ進む
  delay(goTime);
  drive(-turnSpeed, turnSpeed);   // その場で左へ曲がる
  delay(turnTime);
}
`,ecar:`// スマホの画面で動かすラジコン
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>

const int LEFT_PIN = 25;    // 左の車輪のサーボ
const int RIGHT_PIN = 26;   // 右の車輪のサーボ
const int STOP = 1500;      // 1500で止まる
int leftSpeed = 400;        // 左の車輪の速さ（0〜500）
int rightSpeed = 400;       // 右の車輪の速さ（0〜500）
int turnSpeed = 180;        // 曲がるときの速さ（0〜500）

// アプリの中のWi-Fi。本物では、使うWi-Fiの名前とパスワードに書きかえる
const char* SSID = "${NET.ssid}";
const char* PASSWORD = "${NET.pass}";
WebServer server(80);
Servo leftWheel;
Servo rightWheel;
unsigned long lastTime = 0; // 最後に命令が届いた時刻

// 左右のサーボは向かい合わせなので、前へ進むときは逆向きに回す
void drive(int left, int right) {
  leftWheel.writeMicroseconds(STOP + left);
  rightWheel.writeMicroseconds(STOP - right);
  lastTime = millis();
}

void answer() {
  server.send(200, "text/plain", "OK");
}

void goForward() { drive(leftSpeed, rightSpeed); answer(); }
void goBack() { drive(-leftSpeed, -rightSpeed); answer(); }
void turnLeft() { drive(-turnSpeed, turnSpeed); answer(); }
void turnRight() { drive(turnSpeed, -turnSpeed); answer(); }
void stopCar() { drive(0, 0); answer(); }

// スマホに見せるページ。ボタンを押している間、命令をくり返し送る
const char* PAGE = R"(<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<style>
body { font-family: sans-serif; text-align: center; user-select: none; }
div { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
button { height: 76px; font-size: 20px; touch-action: none; }
#f, #b { grid-column: 2; }
#l { grid-column: 1; }
</style>
<h2>ラジコン</h2>
<div>
<button id="f">前</button>
<button id="l">左</button><button id="s">停止</button><button id="r">右</button>
<button id="b">後ろ</button>
</div>
<p>押している間だけ走ります</p>
<`+`script>
let now = "s";
const send = () => fetch("/" + now);
for (const b of document.querySelectorAll("button")) {
  b.onpointerdown = () => { now = b.id; send(); };
}
onpointerup = onpointercancel = () => { now = "s"; send(); };
setInterval(() => { if (now != "s") send(); }, 200);
</`+`script>)";

void sendPage() {
  server.send(200, "text/html; charset=utf-8", PAGE);
}

void setup() {
  Serial.begin(115200);
  leftWheel.attach(LEFT_PIN);
  rightWheel.attach(RIGHT_PIN);
  drive(0, 0);
  WiFi.begin(SSID, PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
  }
  server.on("/", sendPage);
  server.on("/f", goForward);
  server.on("/b", goBack);
  server.on("/l", turnLeft);
  server.on("/r", turnRight);
  server.on("/s", stopCar);
  server.begin();
  Serial.print("http://");
  Serial.println(WiFi.localIP());
}

void loop() {
  server.handleClient();
  if (millis() - lastTime > 600) {  // 電波が切れたら、止まる
    drive(0, 0);
  }
}
`};
// kind＝'esp32'・'xiao'・'pico'なら、そのボード用として読む
function compile(s,kind){E=kind==='esp32';X=kind==='xiao';RP=kind==='pico';try{const ast=parse(s);ast.E=E;ast.X=X;ast.RP=RP;return{ok:true,ast}}catch(e){if(e instanceof Err)return{ok:false,msg:e.message,line:e.line};throw e}}
const pinName=(n,k)=>k==='esp32'?'GPIO'+n:k==='pico'?'GP'+n:n<14||k==='xiao'?'D'+n:'A'+(n-14);
return{compile,start,SRC,pinName,Err}})();
