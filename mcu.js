// Arduino言語の小さな実行エンジン。ここで動いたプログラムは、本物のArduino IDEにも貼り付けられる。
const Sketch=(()=>{
const TYPES=new Set('void int long float double bool boolean byte char unsigned signed short const static volatile uint8_t uint16_t uint32_t int8_t int16_t int32_t word String Servo'.split(' '));
const CONST={HIGH:1,LOW:0,OUTPUT:1,INPUT:0,INPUT_PULLUP:2,LED_BUILTIN:13,true:1,false:0,PI:Math.PI,A0:14,A1:15,A2:16,A3:17,A4:18,A5:19,A6:20,A7:21};
const FN={pinMode:2,digitalWrite:2,digitalRead:1,analogWrite:2,analogRead:1,delay:1,delayMicroseconds:1,millis:0,micros:0,map:5,constrain:3,random:-1,randomSeed:1,abs:1,min:2,max:2,sqrt:1,pow:2,sin:1,cos:1,int:1,float:1,long:1};
const SM={attach:[1,3],write:[1],writeMicroseconds:[1],read:[0],readMicroseconds:[0],attached:[0],detach:[0]};// サーボに出せる命令と、( )の中の数
class Err extends Error{constructor(m,l){super(m);this.line=l}}
function lex(src){const T=[],def={};let i=0,l=1,inc=false;const s=src.replace(/\r/g,'');
 while(i<s.length){const r=s.slice(i);let m;
  if(s[i]==='\n'){l++;i++;continue}if(m=/^[ \t]+/.exec(r)){i+=m[0].length;continue}
  if(m=/^\/\/[^\n]*/.exec(r)){i+=m[0].length;continue}if(m=/^\/\*[\s\S]*?\*\//.exec(r)){l+=m[0].split('\n').length-1;i+=m[0].length;continue}
  if(m=/^#([^\n]*)/.exec(r)){const d=/^#define\s+(\w+)\s+([^\n]+?)\s*(\/\/.*)?$/.exec(m[0]);if(d)def[d[1]]=lex(d[2]).slice(0,-1);if(/^#include\s*[<"]Servo\.h[>"]/.test(m[0]))inc=true;i+=m[0].length;continue}
  if(m=/^(0[xX][\da-fA-F]+|0b[01]+|\d+\.\d*|\.\d+|\d+)([uUlLfF]*)/.exec(r)){T.push({t:'n',v:Number(m[1]),f:m[1].includes('.'),l});i+=m[0].length;continue}
  if(m=/^[A-Za-z_]\w*/.exec(r)){if(def[m[0]])T.push(...def[m[0]].map(x=>({...x,l})));else T.push({t:'i',v:m[0],l});i+=m[0].length;continue}
  if(m=/^"((?:[^"\\\n]|\\.)*)"/.exec(r)){T.push({t:'s',v:m[1].replace(/\\n/g,'\n').replace(/\\t/g,'\t').replace(/\\(.)/g,'$1'),l});i+=m[0].length;continue}
  if(m=/^'(\\?.)'/.exec(r)){T.push({t:'n',v:m[1].charCodeAt(m[1].length-1),l});i+=m[0].length;continue}
  if(m=/^(<<=|>>=|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|==|!=|<=|>=|&&|\|\||<<|>>|[-+*\/%=<>!&|^~?:;,.(){}\[\]])/.exec(r)){T.push({t:'p',v:m[0],l});i+=m[0].length;continue}
  if(/[^\x00-\x7f]/.test(s[i]))throw new Err(`全角の文字「${s[i]}」があります。半角に直そう（説明は // の後なら全角でOK）`,l);
  throw new Err(s[i]==='"'?'文字を囲む " が閉じていません':`「${s[i]}」が読み取れません`,l)}
 T.push({t:'e',v:'',l});T.inc=inc;return T}
const PREC=[['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>='],['<<','>>'],['+','-'],['*','/','%']];
function parse(src){const T=lex(src);let p=0;const pk=(o=0)=>T[Math.min(p+o,T.length-1)],is=v=>pk().t==='p'&&pk().v===v,isT=(o=0)=>pk(o).t==='i'&&TYPES.has(pk(o).v),nx=()=>T[p++];
 const need=v=>{if(is(v))return nx();const a=T[p-1]||pk();if(v===';')throw new Err('行の終わりに ;（セミコロン）がありません',a.l);if(v==='}')throw new Err('} が足りません。{ と } の数を確かめよう',a.l);throw new Err(`「${v}」がありません`,pk().t==='e'?a.l:pk().l)};
 const type=()=>{let t='int',u=false;while(isT()){const v=nx().v;if(v==='unsigned')u=true;else if(!['const','static','volatile','signed'].includes(v))t=v}if(t==='boolean')t='bool';if(t==='double')t='float';if(t==='uint8_t')t='byte';if(t==='word'||t==='uint16_t')t='uint';if(t==='uint32_t')t='ulong';if(t==='int32_t')t='long';if(/int16_t|short|int8_t/.test(t))t='int';return u?(t==='long'?'ulong':t==='char'?'byte':'uint'):t};
 const id=()=>{if(pk().t!=='i')throw new Err('名前がありません',pk().l);return nx().v};
 const prim=()=>{const t=nx();if(t.t==='n')return{k:'num',v:t.v,f:t.f,l:t.l};if(t.t==='s')return{k:'str',v:t.v,l:t.l};
  if(t.v==='('&&t.t==='p'){if(isT()&&!(pk(1).v==='(')){const ty=type();need(')');return{k:'cast',ty,a:un(),l:t.l}}const e=ex();need(')');return e}
  if(t.t==='i'){let n={k:'id',v:t.v,l:t.l};if(t.v.toLowerCase()==='serial'&&is('.')){nx();n.v+='.'+id()}if(is('(')){nx();const a=[];if(!is(')'))do a.push(ex());while(is(',')&&nx());need(')');return{k:'call',v:n.v,a,l:t.l}}if(is('[')){nx();const i=ex();need(']');n={k:'idx',v:t.v,i,l:t.l}}if(is('.')){nx();const m=id(),a=[];need('(');if(!is(')'))do a.push(ex());while(is(',')&&nx());need(')');return{k:'meth',e:n,m,a,l:t.l}}return n}
  throw new Err(t.t==='e'?'プログラムが途中で終わっています。} が足りないかも':`「${t.v}」の前後の書き方がおかしいようです`,t.l)};
 const post=()=>{const e=prim();if(is('++')||is('--')){const o=nx();return{k:'inc',e,d:o.v==='++'?1:-1,post:1,l:o.l}}return e};
 const un=()=>{const t=pk();if(t.t==='p'){if(['!','-','~','+'].includes(t.v)){nx();return{k:'un',o:t.v,a:un(),l:t.l}}if(t.v==='++'||t.v==='--'){nx();return{k:'inc',e:un(),d:t.v==='++'?1:-1,l:t.l}}}return post()};
 const bin=n=>{if(n===PREC.length)return un();let a=bin(n+1);while(pk().t==='p'&&PREC[n].includes(pk().v)){const o=nx();a={k:'bin',o:o.v,a,b:bin(n+1),l:o.l}}return a};
 const ex=()=>{const a=bin(0);if(is('?')){const l=nx().l,b=ex();need(':');return{k:'tern',a,b,c:ex(),l}}if(pk().t==='p'&&/^(=|\+=|-=|\*=|\/=|%=|&=|\|=)$/.test(pk().v)){const o=nx();if(a.k!=='id'&&a.k!=='idx')throw new Err('= の左側には変数を書きます',o.l);return{k:'set',o:o.v,e:a,b:ex(),l:o.l}}return a};
 const decl=()=>{const l=pk().l,ty=type(),L=[];if(ty==='Servo'&&!T.inc)throw new Err('サーボを使うときは、いちばん上に #include <Servo.h> と書きます',l);do{const n=id();let len=null,init=null;if(is('[')){nx();len=is(']')?-1:ex();need(']')}if(is('=')){nx();if(is('{')){nx();init=[];while(!is('}')){init.push(ex());if(is(','))nx();else break}need('}')}else init=ex()}L.push({n,len,init})}while(is(',')&&nx());need(';');return{k:'decl',ty,L,l}};
 const st=()=>{const t=pk();if(is('{'))return block();if(is(';')){nx();return{k:'blk',b:[],l:t.l}}if(isT()&&pk(1).v!=='(')return decl();
  if(t.t==='i')switch(t.v){
   case'if':{nx();need('(');const c=ex();need(')');if(is(';'))throw new Err('if (…) のすぐ後ろに ; は付けません',t.l);const a=st();let b=null;if(pk().t==='i'&&pk().v==='else'){nx();b=st()}return{k:'if',c,a,b,l:t.l}}
   case'while':{nx();need('(');const c=ex();need(')');return{k:'for',c,b:st(),l:t.l}}
   case'for':{nx();need('(');let i=null;if(is(';'))nx();else if(isT())i=decl();else{i={k:'ex',e:ex()};need(';')}const c=is(';')?null:ex();need(';');const s=is(')')?null:ex();need(')');return{k:'for',i,c,s,b:st(),l:t.l}}
   case'return':{nx();const e=is(';')?null:ex();need(';');return{k:'ret',e,l:t.l}}case'break':case'continue':nx();need(';');return{k:t.v,l:t.l}}
  const e=ex();need(';');return{k:'ex',e,l:t.l}};
 const block=()=>{const l=need('{').l,b=[];while(!is('}')){if(pk().t==='e')need('}');b.push(st())}nx();return{k:'blk',b,l}};
 const G=[],F={};while(pk().t!=='e'){if(is(';')){nx();continue}if(!isT()&&String(pk().v).toLowerCase()==='servo')throw new Err('Servo は、はじめのSを大文字にしよう',pk().l);if(!isT())throw new Err(`「${pk().v}」は関数の外には書けません。{ } の数も確かめよう`,pk().l);const s=p;const ty=type(),n=id();if(is('(')){nx();const P=[];while(!is(')')){if(!isT())throw new Err('( ) の中の書き方がおかしいようです',pk().l);const t=type();if(t==='void')break;P.push({t,n:id()});if(is(','))nx();else break}need(')');F[n]={ty,P,b:block()}}else{p=s;G.push(decl())}}
 for(const n of['setup','loop'])if(!F[n])throw new Err(`void ${n}() { } がありません`,1);
 check(G,F);return{G,F}}
// 知らない名前（つづり間違い）を、実行前に見つける
function check(G,F){const all=()=>[...Object.keys(FN),...Object.keys(CONST),...Object.keys(F),'Serial.begin','Serial.print','Serial.println'];
 const bad=(n,l,sc)=>{const s=[...all(),...sc].find(x=>x.toLowerCase()===n.toLowerCase());throw new Err(`「${n}」は知らない名前です。`+(s?`大文字・小文字を直して ${s} にしよう`:'つづりを確かめよう'),l)};
 const w=(n,sc)=>{if(!n||typeof n!=='object')return;if(Array.isArray(n))return n.forEach(x=>w(x,sc));
  switch(n.k){case'blk':{const s=new Set(sc);n.b.forEach(x=>w(x,s));return}case'decl':n.L.forEach(d=>{w(d.len===-1?null:d.len,sc);w(d.init,sc);sc.add(d.n)});return;case'for':{const s=new Set(sc);w(n.i,s);w(n.c,s);w(n.s,s);w(n.b,s);return}
   case'id':if(!sc.has(n.v)&&!(n.v in CONST))bad(n.v,n.l,sc);return;case'idx':if(!sc.has(n.v))bad(n.v,n.l,sc);w(n.i,sc);return;
   case'meth':{if(!SM[n.m]){const s=Object.keys(SM).find(x=>x.toLowerCase()===n.m.toLowerCase());throw new Err(`「.${n.m}」は知らない命令です。`+(s?`大文字・小文字を直して .${s} にしよう`:'サーボには attach・write・read などが使えます'),n.l)}if(!SM[n.m].includes(n.a.length))throw new Err(`.${n.m}( ) の中は、${SM[n.m][0]}個の値が必要です（いま${n.a.length}個）`,n.l);break}
   case'call':{const f=F[n.v];if(!f&&!(n.v in FN)&&!/^Serial\.(begin|print|println)$/.test(n.v))bad(n.v,n.l,sc);const c=f?f.P.length:FN[n.v];if(c>=0&&n.a.length!==c)throw new Err(`${n.v}( ) の中は、${c}個の値が必要です（いま${n.a.length}個）`,n.l);return w(n.a,sc)}}
  for(const k of['a','b','c','e','s','i'])w(n[k],sc)};
 const g=new Set();G.forEach(d=>w(d,g));for(const f of Object.values(F)){const s=new Set(g);f.P.forEach(p=>s.add(p.n));w(f.b,s)}}
const cast=(t,v)=>{if(typeof v==='string')return v;switch(t){case'float':case'String':case'Servo':return v;case'bool':return v?1:0;case'byte':return v&255;case'uint':return Math.trunc(v)&65535;case'ulong':return Math.trunc(v)>>>0;case'long':return Math.trunc(v)|0;case'char':return(Math.trunc(v)<<24)>>24;default:return(Math.trunc(v)<<16)>>16}};
const BRK={},CNT={};
function start(ast,host){// host:{mode,dw,dr,aw,ar,print}
 let now=0,wake=0,n=0;const F=ast.F,g=Object.create(null);
 const isF=(e,s)=>{switch(e.k){case'num':return e.f;case'id':return s[e.v]?s[e.v].t==='float':e.v==='PI';case'idx':return s[e.v].t==='float';case'cast':return e.ty==='float';case'bin':return/^[-+*\/]$/.test(e.o)&&(isF(e.a,s)||isF(e.b,s));case'un':return e.o==='-'&&isF(e.a,s);case'tern':return isF(e.b,s)||isF(e.c,s);case'set':case'inc':return isF(e.e,s);case'call':return F[e.v]?F[e.v].ty==='float':['sqrt','pow','sin','cos','float'].includes(e.v)||(/^(abs|min|max|constrain)$/.test(e.v)&&e.a.some(x=>isF(x,s)))}return false};
 const op=(o,a,b,f,l)=>{switch(o){case'+':return a+b;case'-':return a-b;case'*':return a*b;case'/':if(!b&&!f)throw new Err('0で割り算しています',l);return f?a/b:Math.trunc(a/b);case'%':if(!b)throw new Err('0で割り算しています',l);return a%b;case'==':return+(a===b);case'!=':return+(a!==b);case'<':return+(a<b);case'>':return+(a>b);case'<=':return+(a<=b);case'>=':return+(a>=b);case'&':return a&b;case'|':return a|b;case'^':return a^b;case'<<':return a<<b;case'>>':return a>>b}};
 const cell=(e,s,i)=>{const c=s[e.v];if(!c)throw new Err(`「${e.v}」には代入できません`,e.l);if(e.k==='idx'&&(i<0||i>=c.v.length))throw new Err(`配列 ${e.v} の範囲（0〜${c.v.length-1}）を超えています`,e.l);return c};
 function*put(e,s,f){const i=e.k==='idx'?yield*ev(e.i,s):0,c=cell(e,s,i),o=e.k==='idx'?c.v[i]:c.v,v=cast(c.t,yield*f(o));if(e.k==='idx')c.v[i]=v;else c.v=v;return[o,v]}
 function*ev(e,s){if(++n%600===0)yield 0;switch(e.k){case'num':case'str':return e.v;case'id':return s[e.v]?s[e.v].v:CONST[e.v];case'idx':{const i=yield*ev(e.i,s);return cell(e,s,i).v[i]}
  case'cast':return cast(e.ty,yield*ev(e.a,s));case'un':{const a=yield*ev(e.a,s);return e.o==='!'?+!a:e.o==='-'?-a:e.o==='~'?~a:a}
  case'bin':{const a=yield*ev(e.a,s);if(e.o==='&&')return a?+!!(yield*ev(e.b,s)):0;if(e.o==='||')return a?1:+!!(yield*ev(e.b,s));return op(e.o,a,yield*ev(e.b,s),e.o==='/'&&isF(e,s),e.l)}
  case'tern':return(yield*ev(e.a,s))?yield*ev(e.b,s):yield*ev(e.c,s);
  case'inc':{const r=yield*put(e.e,s,function*(o){return o+e.d});return e.post?r[0]:r[1]}
  case'set':return(yield*put(e.e,s,function*(o){const b=yield*ev(e.b,s);return e.o==='='?b:op(e.o[0],o,b,isF(e.e,s)||isF(e.b,s),e.l)}))[1];
  case'meth':{const o=yield*ev(e.e,s),a=[];if(!o||typeof o!=='object'||!('us'in o))throw new Err(`「${e.e.v}」はサーボではありません`,e.l);for(const x of e.a)a.push(yield*ev(x,s));return meth(e,o,a)}
  case'call':{const a=[];for(const x of e.a)a.push(yield*ev(x,s));return yield*call(e,a,s)}}}
 // サーボ：つないだピンへ、20ミリ秒ごとに決まった幅の信号を出し続ける
 const send=o=>{if(o.pin>=0)host.servo(o.pin,o.us)};
 function meth(e,o,a){switch(e.m){case'attach':if(a[0]<0||a[0]>19)throw new Err(`${a[0]}番ピンでは、サーボを使えません`,e.l);if(o.pin>=0&&o.pin!==a[0])host.servo(o.pin,null);o.pin=a[0];send(o);return 1;
   case'write':o.us=a[0]<544?544+Math.max(0,Math.min(180,Math.trunc(a[0])))*1856/180:Math.min(2400,a[0]);send(o);return 0;case'writeMicroseconds':o.us=Math.max(544,Math.min(2400,a[0]));send(o);return 0;
   case'read':return Math.round((o.us-544)*180/1856);case'readMicroseconds':return Math.round(o.us);case'attached':return+(o.pin>=0);case'detach':if(o.pin>=0)host.servo(o.pin,null);o.pin=-1;return 0}}
 function*call(e,a,s){const f=F[e.v];if(f){const c=Object.create(g);f.P.forEach((p,i)=>c[p.n]={t:p.t,v:cast(p.t,a[i])});const r=yield*run(f.b,c);return r&&r.r!==undefined?cast(f.ty,r.r):0}
  const pin=()=>{if(a[0]<0||a[0]>21)throw new Err(`${a[0]}番ピンはありません`,e.l);return a[0]};
  switch(e.v){case'pinMode':host.mode(pin(),a[1]);return 0;case'digitalWrite':host.dw(pin(),a[1]);return 0;case'digitalRead':return host.dr(pin());case'analogWrite':host.aw(pin(),Math.max(0,Math.min(255,a[1])));return 0;case'analogRead':return host.ar(a[0]<8?a[0]+14:a[0]);
   case'delay':wake=(now-wake>50?now:wake)+Math.max(0,a[0]);yield 1;return 0;case'delayMicroseconds':wake=Math.max(now,wake)+a[0]/1000;yield 1;return 0;case'millis':return Math.floor(wake>now-300?Math.max(wake,0):now);case'micros':return Math.floor(now*1000);
   case'map':return a[2]===a[1]?a[3]:Math.trunc((a[0]-a[1])*(a[4]-a[3])/(a[2]-a[1]))+a[3];case'constrain':return Math.min(Math.max(a[0],a[1]),a[2]);case'random':{const lo=a.length>1?a[0]:0,hi=a.length>1?a[1]:a[0];return lo+Math.floor(Math.random()*(hi-lo))}
   case'abs':return Math.abs(a[0]);case'min':return Math.min(...a);case'max':return Math.max(...a);case'sqrt':case'pow':case'sin':case'cos':return Math[e.v](...a);case'int':case'long':case'float':return cast(e.v,a[0]);
   case'Serial.print':case'Serial.println':{let v=a[0]??'';if(typeof v==='number'&&e.a[0]&&isF(e.a[0],s))v=v.toFixed(2);host.print(String(v)+(e.v==='Serial.println'?'\n':''));return 0}}return 0}
 function*run(x,s){switch(x.k){case'blk':{const c=Object.create(s);for(const y of x.b){const r=yield*run(y,c);if(r)return r}return}
  case'ex':yield*ev(x.e,s);return;case'decl':if(x.ty==='Servo'){const N=()=>({pin:-1,us:1500});for(const d of x.L){if(d.len!==null&&d.len===-1)throw new Err('[ ] の中に、サーボの数を書こう',x.l);s[d.n]={t:'Servo',v:d.len!==null?Array.from({length:Math.max(0,Math.min(20,yield*ev(d.len,s)))},N):N()}}return}for(const d of x.L){if(d.len!==null){const L=[];for(const y of d.init||[])L.push(cast(x.ty,yield*ev(y,s)));const N=d.len===-1?L.length:yield*ev(d.len,s);while(L.length<N)L.push(0);s[d.n]={t:x.ty,v:L}}else s[d.n]={t:x.ty,v:d.init?cast(x.ty,yield*ev(d.init,s)):0}}return;
  case'if':if(yield*ev(x.c,s))return yield*run(x.a,Object.create(s));if(x.b)return yield*run(x.b,Object.create(s));return;
  case'for':{const c=Object.create(s);if(x.i)yield*run(x.i,c);while(x.c?yield*ev(x.c,c):true){const r=yield*run(x.b,Object.create(c));if(r===BRK)break;if(r&&r!==CNT)return r;if(x.s)yield*ev(x.s,c);if(++n%200===0)yield 0}return}
  case'ret':return{r:x.e?yield*ev(x.e,s):undefined};case'break':return BRK;case'continue':return CNT}}
 function*main(){for(const d of ast.G)yield*run(d,g);yield*run(F.setup.b,Object.create(g));for(;;){yield*run(F.loop.b,Object.create(g));yield 2}}
 const it=main();return{advance(dt){now+=dt*1000;const t=performance.now();let k=0;if(wake<now-400)wake=now-400;while(wake<=now){const r=it.next();if(r.value===2&&++k>400){break}if(performance.now()-t>4)break}}}}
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
`};
function compile(s){try{return{ok:true,ast:parse(s)}}catch(e){if(e instanceof Err)return{ok:false,msg:e.message,line:e.line};throw e}}
const pinName=n=>n<14?'D'+n:'A'+(n-14);
return{compile,start,SRC,pinName,Err}})();
