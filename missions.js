// お題。stepsを上から組むと完成する。[部品,値,穴a,穴b…]
const Missions=(()=>{
const{node,solve,litN,tok,nm,place,pins}=Circuit,P=(k,v)=>tok(`p:${k}:${v}`,nm(k,v)),N=(...h)=>tok('n:'+h.map(node).join(','),h.length>1?h.map(x=>x.replace(/\D/g,'')).join('・')+'列目'+(h.some(x=>x[0]<='e')?'':'の奥側'):place(node(h[0])));
const RED=['lead','a','T+1'],BLK=['lead','b','T-3'],n=c=>(comps,e)=>litN(comps,solve(comps,e));
const lit=(c,e)=>litN(c,solve(c,e)),has=(c,k)=>c.some(x=>x.k===k);
const MB=[['mcu',0,'g8'],['res',330,'j11','j6'],['led','red','h6','h5'],['wire',0,'j5','T-4'],['wire',0,'j19','T-16']];
const L=[
{id:'led',lv:1,t:'LEDを光らせよう',why:'抵抗が電流を約8mAにおさえているので、LEDが壊れずに光ります。',
 steps:[['res',330,'T+5','j10'],['led','red','h10','h11'],['wire',0,'j11','T-9'],RED,BLK],ok:(c,x)=>x.lit>0},
{id:'two',lv:1,t:'LEDを2個光らせよう',why:'2つの道に分かれた「並列」回路です。それぞれに抵抗があるので、片方を抜いてももう片方は光り続けます。',
 steps:[['res',330,'T+5','j10'],['led','red','h10','h11'],['wire',0,'j11','T-9'],['res',330,'T+13','j20'],['led','green','h20','h21'],['wire',0,'j21','T-18'],RED,BLK],ok:(c,x)=>x.lit>1},
{id:'btn',lv:2,t:'ボタンで光らせよう',why:'押している間だけ、ボタンの左右の列がつながって電気が流れます。',
 steps:[['btn',0,'f14','f16','e14','e16'],['wire',0,'T+12','j14'],['res',330,'h16','h21'],['led','red','g21','g22'],['wire',0,'j22','T-19'],RED,BLK],ok:(c,x)=>has(c,'btn')&&x.seen&&!lit(c,{})&&lit(c,{press:'all'})>0},
{id:'pot',lv:2,t:'明るさを変えるライト',why:'つまみで抵抗の大きさが変わり、電流が増えたり減ったりします。330Ωは、つまみを回しきってもLEDを守る役目です。',
 steps:[['pot',0,'h10','h11','h12'],['wire',0,'T+9','j10'],['res',330,'f11','f16'],['led','green','h16','h17'],['wire',0,'j17','T-14'],RED,BLK],ok:(c,x)=>{if(!has(c,'pot')||!x.turned||!x.on)return false;const m=p=>Math.max(...Object.entries(solve(c.map(q=>q.k==='pot'?{...q,p}:q)).i).filter(([i])=>c.some(q=>q.id==i&&q.k==='led')).map(a=>a[1])),a=m(0),b=m(1);return Math.max(a,b)>3*Math.min(a,b)}},
{id:'npn',lv:3,t:'トランジスタで光らせよう',why:'ベース（B）に流した約0.4mAの小さな電流で、LEDの約8mAを動かしています。マイコンで大きな物を動かすときの基本です。',
 steps:[['npn',0,'h14','h15','h16'],['wire',0,'j14','T-12'],['led','red','f13','f15'],['res',330,'T+6','j13'],['res',10000,'g16','g21'],['btn',0,'f21','f23','e21','e23'],['wire',0,'j23','T+20'],RED,BLK],ok:(c,x)=>has(c,'npn')&&x.seen&&!lit(c,{})&&lit(c,{press:'all'})>0&&!lit(c.filter(q=>q.k!=='npn'),{press:'all'})},
{id:'fade',lv:3,t:'ゆっくり消えるライト',why:'ボタンを押すとコンデンサに電気がたまり、離した後はたまった電気でLEDが光り続けます。',
 steps:[['btn',0,'f8','f10','e8','e10'],['wire',0,'T+7','j8'],['cap',1000,'c10','c12'],['wire',0,'e12','T-10'],['res',1000,'h10','h17'],['led','blue','g17','g18'],['wire',0,'j18','T-15'],RED,BLK],ok:(c,x)=>has(c,'cap')&&x.glow&&!lit(c,{})},
{id:'night',lv:4,t:'暗くなると光るライト',why:'明るいと光センサーの抵抗が小さく、電流がそちらへ逃げます。暗いと抵抗が大きくなり、電流がトランジスタに流れてLEDが光ります。',
 steps:[['npn',0,'h14','h15','h16'],['wire',0,'j14','T-12'],['led','green','f13','f15'],['res',330,'T+6','j13'],['res',100000,'T+15','j16'],['ldr',0,'g16','g19'],['wire',0,'j19','T-16'],RED,BLK],ok:(c,x)=>has(c,'ldr')&&x.seen&&!lit(c,{lux:1})&&lit(c,{lux:0})>0},
{id:'blink',lv:5,t:'交互に点滅するライト',why:'2つのトランジスタが、コンデンサを通して交互に相手をオフにします。「マルチバイブレータ」という有名な回路です。コンデンサを替えると速さが変わります。',
 steps:[['npn',0,'h8','h9','h10'],['npn',0,'h20','h21','h22'],['wire',0,'j8','T-7'],['wire',0,'j20','T-17'],['led','red','f7','f9'],['led','green','f19','f21'],['res',330,'T+2','j7'],['res',330,'T+14','j19'],['res',10000,'T+10','j10'],['res',10000,'T+20','j22'],['cap',100,'c13','c15'],['cap',100,'c18','c20'],['wire',0,'i9','e13'],['wire',0,'e15','i22'],['wire',0,'i21','e18'],['wire',0,'e20','i10'],RED,BLK],ok:(c,x)=>x.blink>=5},
{id:'mblink',lv:2,mcu:'blink',t:'マイコンでLEDをチカチカ',why:'digitalWriteで9番ピンの電気をオン・オフしています。delayの数字を100や1000に書きかえて、速さを変えてみよう。',
 steps:[...MB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.tog>=4},
{id:'mfade',lv:3,mcu:'fade',t:'マイコンでふわっと光らせる',why:'analogWriteは、目に見えない速さで点滅させて明るさを変えます（PWM）。オンの時間が長いほど明るく見えます。',
 steps:[...MB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.lev>=6},
{id:'mbtn',lv:4,mcu:'button',t:'ボタンで切りかえるライト',why:'マイコンがボタンを毎秒約50回調べて、押した瞬間だけLEDを切りかえています。線をつなぎ替えなくても、プログラムで動きを変えられます。',
 steps:[...MB,['btn',0,'f25','f27','e25','e27'],['wire',0,'i18','j25'],['wire',0,'j27','T-23'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.tog>=1&&has(c,'btn')},
{id:'mnight',lv:5,mcu:'night',t:'明るさを測る自動ライト',why:'光センサーと10kΩで電圧を分け、A0ピンで0〜1023の数字にして読んでいます。LIMITの数字で、つく暗さを変えられます。',
 steps:[...MB,['wire',0,'b19','B+16'],['wire',0,'b21','B-18'],['ldr',0,'B+3','a4'],['wire',0,'b11','b4'],['res',10000,'c4','c1'],['wire',0,'a1','B-1'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.ar&&x.darkOn&&x.lightOff&&has(c,'ldr')},
{id:'msweep',lv:3,mcu:'sweep',t:'サーボを左右に動かそう',why:'myservo.writeに0〜180の数字を渡すと、その角度まで回って止まります。ロボットの腕や、ラジコンのハンドルに使われる部品です。',
 steps:[['mcu',0,'g8'],['servo',0,'a26','a27','a28'],['wire',0,'a19','d27'],['wire',0,'a21','d26'],['wire',0,'j11','e28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&has(c,'servo')&&x.sv>=90},
{id:'mknob',lv:4,mcu:'knob',t:'つまみで動かすサーボ',why:'つまみの位置を0〜1023の数字で読み、mapで0〜180度に直しています。ラジコンの送信機と同じ考え方です。',
 steps:[['mcu',0,'g8'],['servo',0,'d27','d28','d29'],['pot',0,'d23','d24','d25'],['wire',0,'a19','B+16'],['wire',0,'a21','B-18'],['wire',0,'B+24','a28'],['wire',0,'B-22','a27'],['wire',0,'B+20','a23'],['wire',0,'B-21','a25'],['wire',0,'b24','b11'],['wire',0,'j11','e29'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&has(c,'servo')&&has(c,'pot')&&x.turned&&x.svt>=60},
{id:'free',lv:0,t:'自由工作',why:'',steps:[],ok:()=>false}];
// チャレンジ工作の章。並べた順が、ステージの番号になる
const CH=[['はじめての電気',['led','two','btn','pot']],['部品のしくみを使う',['npn','fade','night','blink']],['マイコンで動かす',['mblink','mfade','mbtn','mnight']],['動く物を作る',['msweep','mknob']]],SOON=['ラジコンを作ろう！'],ORDER=CH.flatMap(c=>c[1]);
for(const m of L)m.steps=m.steps.map(([k,v,...h])=>({k,v,h}));
const soft=k=>k==='prog'||k==='usb';// 基板に挿す部品ではない手順
function text({k,v,h}){if(k==='usb')return`${tok('w:usb','USBケーブル')}を、マイコンボードの差し込み口につなぐ`;if(k==='prog')return`${tok('u:codeB','プログラム')}を書き込む`;const p=P(k,v);
 if(k==='mcu'){const s=+h[0].slice(1);return`${p}を、USBを左にして${tok(`n:U${s},L${s},U${s+14},L${s+14}`,`${s}〜${s+14}列目`)}に挿す`}
 if(k==='lead')return`${p}を${N(h[0])}に挿す`;if(k==='led')return`${p}の長い足（＋）を${N(h[0])}、短い足（−）を${N(h[1])}に挿す`;
 if(k==='cap')return`${p}の長い足（＋）を${N(h[0])}、帯のある側（−）を${N(h[1])}に挿す`;
 if(k==='btn')return`${p}を、中央のみぞをまたいで${N(h[0],h[1],h[2],h[3]).replace(/・\d+・\d+列目/,'列目')}に挿す`;
 if(k==='servo')return`${p}の線の先を、茶色の線（GND）が${N(h[0])}に来るように、${N(...h)}に挿す`;
 if(k==='npn')return`${p}を、文字の面を手前にして${N(...h)}に挿す`;if(k==='pot')return`${p}を${N(...h)}に挿す`;
 return`${p}を、${N(h[0])}と${N(h[1])}に挿す`}
function done({k,v,h},comps){if(k==='usb')return comps.some(c=>c.k==='mcu'&&c.usb);if(k==='prog')return comps.some(c=>c.k==='mcu'&&c.usb&&c.code);if(k==='mcu')return comps.some(c=>c.k==='mcu'&&c.a===h[0]);const t=h.map(node);if(k==='lead')return comps.some(c=>c.k==='bat'&&node(c[v])===t[0]);
 return comps.some(c=>{if(c.k!==k||((k==='res'||k==='cap'||k==='npn')&&(c.v||0)!==v))return false;const q=pins(c).map(node),same=q.every((x,i)=>x===t[i]);return same||(['res','wire','ldr'].includes(k)&&q[0]===t[1]&&q[1]===t[0])})}
return{L,CH,SOON,ORDER,text,done,soft}})();
