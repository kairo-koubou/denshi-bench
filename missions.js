// お題。stepsを上から組むと完成する。[部品,値,穴a,穴b…]
const Missions=(()=>{
const{node,solve,litN,tok,nm,place,pins}=Circuit,P=(k,v)=>tok(`p:${k}:${v}`,nm(k,v)),N=(...h)=>tok('n:'+h.map(node).join(','),h.length>1?h.map(x=>x.replace(/\D/g,'')).join('・')+'列目'+(h.some(x=>x[0]<='e')?'':'の奥側'):place(node(h[0])));
const RED=['lead','a','T+1'],BLK=['lead','b','T-3'],n=c=>(comps,e)=>litN(comps,solve(comps,e));
const lit=(c,e)=>litN(c,solve(c,e)),has=(c,k)=>c.some(x=>x.k===k);
const MB=[['mcu',0,'g8'],['res',330,'j11','j6'],['led','red','h6','h5'],['wire',0,'j5','T-4'],['wire',0,'j19','T-16']];
// ESP32：奥の台に置き、3V3とGNDから線を引く。LEDはGPIO25、ボタンはGPIO27
const ES=['mcu','esp32','E1'],EG=['wire',0,'E14','T-17'],E3=['wire',0,'E1','T+6'],EL=[['wire',0,'E9','j15'],['res',330,'h15','h20'],['led','red','g20','g21'],['wire',0,'j21','T-18']],EB=[['btn',0,'f24','f26','e24','e26'],['wire',0,'T+20','j24'],['res',10000,'h26','h30'],['wire',0,'j30','T-25'],['wire',0,'E11','j26']];
// 画面：SDAはGPIO21、SCLはGPIO22。温度センサーはGPIO34、温湿度センサーはGPIO27
const EO=[['oled',0,'h9','h10','h11','h12'],['wire',0,'T-8','j9'],['wire',0,'T+9','j10'],['wire',0,'E22','j11'],['wire',0,'E25','j12']],EM=[['tmp',0,'g22','g23','g24'],['wire',0,'T+19','j22'],['wire',0,'T-20','j24'],['wire',0,'E5','j23']],EH=[['dht',0,'g22','g23','g24'],['wire',0,'T+20','j23'],['wire',0,'T-20','j24'],['wire',0,'E11','j22']];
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
{id:'eon',lv:1,t:'ESP32の電気でLEDを光らせよう',why:'ESP32の3V3は、いつも3.3Vが出ているピンです。まだプログラムはいりません。ここまで光れば、線のつなぎ方は合っています。',
 steps:[ES,E3,EG,['res',330,'T+9','j13'],['led','red','h13','h14'],['wire',0,'j14','T-12'],['usb',0]],ok:(c,x)=>x.lit>0&&c.some(Circuit.isE)},
{id:'eblink',lv:2,mcu:'eblink',t:'ESP32でLEDをチカチカ',why:'digitalWriteで、GPIO25を3.3Vと0Vに切りかえています。このプログラムは、本物のESP32でも、そのまま動く書き方です。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.tog>=4&&c.some(Circuit.isE)},
{id:'efade',lv:3,mcu:'efade',t:'ESP32でふわっと光らせる',why:'ledcAttachで準備したピンを、1秒に1000回点滅させています（PWM）。ledcWriteの0〜255で、オンの時間の長さが変わり、明るさが変わって見えます。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.lev>=6&&c.some(Circuit.isE)},
{id:'ebtn',lv:3,mcu:'ebtn',t:'ESP32でボタンを読もう',why:'ボタンを押すと、GPIO27に3.3Vが届いてHIGHになります。10kΩは、離したときに0Vへ引っぱる役目（プルダウン）です。無いと、値がふらつきます。',
 steps:[ES,E3,EG,...EL,...EB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.tog>=1&&has(c,'btn')&&c.some(Circuit.isE)},
{id:'eser',lv:4,mcu:'eser',t:'押した回数をパソコンに表示',why:'Serial.printlnで送った文字が、USBケーブルを通ってパソコンに届きます（シリアルモニタ）。マイコンの中の数字を見られるので、うまく動かないときの手がかりになります。',
 steps:[ES,E3,EG,...EL,...EB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.ser>=3&&has(c,'btn')&&c.some(Circuit.isE)},
{id:'eoled',lv:3,mcu:'eoled',t:'小さな画面に文字を出そう',why:'文字は、まず見えない「下書き」に書かれ、oled.display()で、まとめて画面に出ます。SDAとSCLの2本の線だけで、たくさんの点を光らせています（I2C）。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&has(c,'oled')},
{id:'eface',lv:3,mcu:'eface',t:'ロボットの顔を作ろう',why:'目を開けた絵と、閉じた絵を、順番に出しています。fillCircleの数字（横・縦・半径）を変えると、表情が変わります。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.frm>=4&&has(c,'oled')},
{id:'etemp',lv:3,mcu:'etemp',t:'温度を測ろう',why:'このセンサーは、0度で500mV、1度上がるごとに10mV高い電圧を出します。だから、電圧から500を引いて10で割ると、温度になります。',
 steps:[ES,E3,EG,...EM,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.ar&&x.ser>=3&&x.warm&&has(c,'tmp')},
{id:'ethermo',lv:4,mcu:'ethermo',t:'温度計を作ろう',why:'測る（センサー）、計算する（ESP32）、見せる（画面）の3つがそろいました。エアコンや冷蔵庫の中でも、同じことをしています。',
 steps:[ES,E3,EG,...EO,...EM,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.ar&&x.warm&&has(c,'tmp')},
{id:'edht',lv:4,mcu:'edht',t:'温度と湿度を画面に出そう',why:'DHT11は、中で測った温度と湿度を、1本の線で数字にして送ってきます。測るのに時間がかかるので、2秒に1回くらいで読みます。',
 steps:[ES,E3,EG,...EO,...EH,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.dht&&has(c,'dht')},
{id:'eclock',lv:5,mcu:'eclock',t:'ネットで合わせる時計',why:'Wi-Fiで、日本の標準時を配っている所に時刻を聞いています（NTP）。だから、電源を入れるだけで正しい時刻になります。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.clk&&x.frm>=5},
{id:'eweb',lv:5,mcu:'eweb',t:'スマホで見る温湿度計',why:'ESP32が、小さなWebサーバーになりました。同じWi-Fiにつないだスマホやパソコンから、このページを見られます。',
 steps:[ES,E3,EG,...EH,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.web&&x.dht&&has(c,'dht')},
{id:'eled',lv:5,mcu:'eled',t:'スマホでLEDをつけよう',why:'「つける」を押すと、スマホが /on というページを見に行き、ESP32がそれに気づいてLEDをつけます。家電をスマホで動かす仕組みの、いちばん小さい形です。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.web&&x.webL&&has(c,'led')},
{id:'xeye',lv:4,mcu:'xeye',head:1,t:'ひとつ目ロボットの目を動かそう',why:'目のLEDは、サーボの羽根の先に付いています。サーボが回ると、目もいっしょに動きます。randomで毎回ちがう角度を選ぶので、生きているように見えます。',
 steps:[['mcu','xiao','g8'],['wire',0,'j8','T+7'],['wire',0,'j9','T-8'],['res',330,'b13','b18'],['led','red','d18','d19'],['wire',0,'e19','T-16'],['servo',0,'a26','a27','a28'],['wire',0,'T-22','e26'],['wire',0,'T+23','e27'],['wire',0,'a14','d28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.seen&&x.sv>=30&&has(c,'servo')&&c.some(Circuit.isX)},
{id:'free',lv:0,t:'自由工作',why:'',steps:[],ok:()=>false}];
// チャレンジ工作の章。並べた順が、ステージの番号になる
const CH=[['はじめての電気',['led','two','btn','pot']],['部品のしくみを使う',['npn','fade','night','blink']],['マイコンで動かす',['mblink','mfade','mbtn','mnight']],['動く物を作る',['msweep','mknob']],['ESP32で動かす',['eon','eblink','efade','ebtn','eser']],['画面とセンサーを使う',['eoled','eface','etemp','ethermo','edht']],['Wi-Fiにつなぐ',['eclock','eweb','eled']],['小さなマイコンで作る',['xeye']]],SOON=['ラジコンを作ろう！'],ORDER=CH.flatMap(c=>c[1]);
for(const m of L)m.steps=m.steps.map(([k,v,...h])=>({k,v,h}));
const soft=k=>k==='prog'||k==='usb';// 基板に挿す部品ではない手順
function text({k,v,h}){if(k==='usb')return`${tok('w:usb','USBケーブル')}を、マイコンボードの差し込み口につなぐ`;if(k==='prog')return`${tok('u:codeB','プログラム')}を書き込む`;const p=P(k,v);
 if(v==='esp32')return`${p}を、ブレッドボードの奥の白い台に置く`;
 if(k==='wire'&&h[0][0]==='E')return`${p}で、${N(h[0])}と${N(h[1])}をつなぐ`;
 if(k==='mcu'){const s=+h[0].slice(1),e=s+Circuit.mcuW({k,v})-1;return`${p}を、USBを左にして${tok(`n:U${s},L${s},U${e},L${e}`,`${s}〜${e}列目`)}に挿す`}
 if(k==='lead')return`${p}を${N(h[0])}に挿す`;if(k==='led')return`${p}の長い足（＋）を${N(h[0])}、短い足（−）を${N(h[1])}に挿す`;
 if(k==='cap')return`${p}の長い足（＋）を${N(h[0])}、帯のある側（−）を${N(h[1])}に挿す`;
 if(k==='btn')return`${p}を、中央のみぞをまたいで${N(h[0],h[1],h[2],h[3]).replace(/・\d+・\d+列目/,'列目')}に挿す`;
 if(k==='servo')return`${p}の線の先を、茶色の線（GND）が${N(h[0])}に来るように、${N(...h)}に挿す`;
 if(k==='oled')return`${p}の4本足を、GNDが${N(h[0])}に来るように、${N(...h)}に挿す`;
 if(k==='dht')return`${p}を、印刷の「S」が${N(h[0])}に来るように、${N(...h)}に挿す`;
 if(k==='npn'||k==='tmp')return`${p}を、文字の面を手前にして${N(...h)}に挿す`;if(k==='pot')return`${p}を${N(...h)}に挿す`;
 return`${p}を、${N(h[0])}と${N(h[1])}に挿す`}
function done({k,v,h},comps){if(k==='usb')return comps.some(c=>c.k==='mcu'&&c.usb);if(k==='prog')return comps.some(c=>c.k==='mcu'&&c.usb&&c.code);if(k==='mcu')return comps.some(c=>c.k==='mcu'&&c.a===h[0]);const t=h.map(node);if(k==='lead')return comps.some(c=>c.k==='bat'&&node(c[v])===t[0]);
 return comps.some(c=>{if(c.k!==k||((k==='res'||k==='cap'||k==='npn')&&(c.v||0)!==v))return false;const q=pins(c).map(node),same=q.every((x,i)=>x===t[i]);return same||(['res','wire','ldr'].includes(k)&&q[0]===t[1]&&q[1]===t[0])})}
return{L,CH,SOON,ORDER,text,done,soft}})();
