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
// Raspberry Pi Pico：1〜20列目に挿す。LEDはGP15（手前の右はし）、GNDは18列目
const RA=['mcu','pico','h1'],RL=[['res',330,'b20','b24'],['led','red','d24','d25'],['wire',0,'a25','a18']];
// ラジコン：回り続けるサーボ（v=1）を2個。電気はESP32の5Vから、奥の赤と青の列へ
const EV=['wire',0,'E19','T+21'],SL=[['servo',1,'a7','a8','a9'],['wire',0,'T-6','e7'],['wire',0,'T+7','e8'],['wire',0,'E9','d9']],SR=[['servo',1,'a22','a23','a24'],['wire',0,'T-18','e22'],['wire',0,'T+20','e23'],['wire',0,'E10','d24']],cr=c=>c.filter(q=>q.k==='servo'&&q.v===1).length;
const L=[
{id:'led',lv:1,t:'LEDを光らせる',why:'抵抗が電流を約8mAにおさえているので、LEDが壊れずに光ります。',
 steps:[['res',330,'T+5','j10'],['led','red','h10','h11'],['wire',0,'j11','T-9'],RED,BLK],ok:(c,x)=>x.lit>0},
{id:'two',lv:1,t:'LEDを2個光らせる',why:'2つの道に分かれた「並列」回路です。それぞれに抵抗があるので、片方を抜いてももう片方は光り続けます。',
 steps:[['res',330,'T+5','j10'],['led','red','h10','h11'],['wire',0,'j11','T-9'],['res',330,'T+13','j20'],['led','green','h20','h21'],['wire',0,'j21','T-18'],RED,BLK],ok:(c,x)=>x.lit>1},
{id:'btn',lv:2,t:'ボタンで光らせる',why:'押している間だけ、ボタンの左右の列がつながって電気が流れます。',
 steps:[['btn',0,'f14','f16','e14','e16'],['wire',0,'T+12','j14'],['res',330,'h16','h21'],['led','red','g21','g22'],['wire',0,'j22','T-19'],RED,BLK],ok:(c,x)=>has(c,'btn')&&x.seen&&!lit(c,{})&&lit(c,{press:'all'})>0},
{id:'pot',lv:2,t:'明るさを変えるライト',why:'つまみで抵抗の大きさが変わり、電流が増えたり減ったりします。330Ωは、つまみを回しきってもLEDを守る役目です。',
 steps:[['pot',0,'h10','h11','h12'],['wire',0,'T+9','j10'],['res',330,'f11','f16'],['led','green','h16','h17'],['wire',0,'j17','T-14'],RED,BLK],ok:(c,x)=>{if(!has(c,'pot')||!x.turned||!x.on)return false;const m=p=>Math.max(...Object.entries(solve(c.map(q=>q.k==='pot'?{...q,p}:q)).i).filter(([i])=>c.some(q=>q.id==i&&q.k==='led')).map(a=>a[1])),a=m(0),b=m(1);return Math.max(a,b)>3*Math.min(a,b)}},
{id:'npn',lv:3,t:'トランジスタで光らせる',why:'ベース（B）に流した約0.4mAの小さな電流で、LEDの約8mAを動かしています。マイコンで大きな物を動かすときの基本です。',
 steps:[['npn',0,'h14','h15','h16'],['wire',0,'j14','T-12'],['led','red','f13','f15'],['res',330,'T+6','j13'],['res',10000,'g16','g21'],['btn',0,'f21','f23','e21','e23'],['wire',0,'j23','T+20'],RED,BLK],ok:(c,x)=>has(c,'npn')&&x.seen&&!lit(c,{})&&lit(c,{press:'all'})>0&&!lit(c.filter(q=>q.k!=='npn'),{press:'all'})},
{id:'fade',lv:3,t:'ゆっくり消えるライト',why:'ボタンを押すとコンデンサに電気がたまり、離した後はたまった電気でLEDが光り続けます。',
 steps:[['btn',0,'f8','f10','e8','e10'],['wire',0,'T+7','j8'],['cap',1000,'c10','c12'],['wire',0,'e12','T-10'],['res',1000,'h10','h17'],['led','blue','g17','g18'],['wire',0,'j18','T-15'],RED,BLK],ok:(c,x)=>has(c,'cap')&&x.glow&&!lit(c,{})},
{id:'night',lv:4,t:'暗くなると光るライト',why:'明るいと光センサーの抵抗が小さく、電流がそちらへ逃げます。暗いと抵抗が大きくなり、電流がトランジスタに流れてLEDが光ります。',
 steps:[['npn',0,'h14','h15','h16'],['wire',0,'j14','T-12'],['led','green','f13','f15'],['res',330,'T+6','j13'],['res',100000,'T+15','j16'],['ldr',0,'g16','g19'],['wire',0,'j19','T-16'],RED,BLK],ok:(c,x)=>has(c,'ldr')&&x.seen&&!lit(c,{lux:1})&&lit(c,{lux:0})>0},
{id:'blink',lv:5,t:'交互に点滅するライト',why:'2つのトランジスタが、コンデンサを通して交互に相手をオフにします。「マルチバイブレータ」という有名な回路です。コンデンサを替えると速さが変わります。',
 steps:[['npn',0,'h8','h9','h10'],['npn',0,'h20','h21','h22'],['wire',0,'j8','T-7'],['wire',0,'j20','T-17'],['led','red','f7','f9'],['led','green','f19','f21'],['res',330,'T+2','j7'],['res',330,'T+14','j19'],['res',10000,'T+10','j10'],['res',10000,'T+20','j22'],['cap',100,'c13','c15'],['cap',100,'c18','c20'],['wire',0,'i9','e13'],['wire',0,'e15','i22'],['wire',0,'i21','e18'],['wire',0,'e20','i10'],RED,BLK],ok:(c,x)=>x.blink>=5},
{id:'mblink',lv:2,mcu:'blink',t:'マイコンでLEDをチカチカ',why:'digitalWriteで9番ピンの電気をオン・オフしています。delayの数字を100や1000に書きかえて、速さを変えてください。',
 steps:[...MB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.tog>=4},
{id:'mfade',lv:3,mcu:'fade',t:'マイコンでふわっと光らせる',why:'analogWriteは、目に見えない速さで点滅させて明るさを変えます（PWM）。オンの時間が長いほど明るく見えます。',
 steps:[...MB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.lev>=6},
{id:'mbtn',lv:4,mcu:'button',t:'ボタンで切りかえるライト',why:'マイコンがボタンを毎秒約50回調べて、押した瞬間だけLEDを切りかえています。線をつなぎ替えなくても、プログラムで動きを変えられます。',
 steps:[...MB,['btn',0,'f25','f27','e25','e27'],['wire',0,'i18','j25'],['wire',0,'j27','T-23'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.tog>=1&&has(c,'btn')},
{id:'mnight',lv:5,mcu:'night',t:'明るさを測る自動ライト',why:'光センサーと10kΩで電圧を分け、A0ピンで0〜1023の数字にして読んでいます。LIMITの数字で、つく暗さを変えられます。',
 steps:[...MB,['wire',0,'b19','B+16'],['wire',0,'b21','B-18'],['ldr',0,'B+3','a4'],['wire',0,'b11','b4'],['res',10000,'c4','c1'],['wire',0,'a1','B-1'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.ar&&x.darkOn&&x.lightOff&&has(c,'ldr')},
{id:'msweep',lv:3,mcu:'sweep',t:'サーボを左右に動かす',why:'myservo.writeに0〜180の数字を渡すと、その角度まで回って止まります。ロボットの腕や、ラジコンのハンドルに使われる部品です。',
 steps:[['mcu',0,'g8'],['servo',0,'a26','a27','a28'],['wire',0,'a19','d27'],['wire',0,'a21','d26'],['wire',0,'j11','e28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&has(c,'servo')&&x.sv>=90},
{id:'mknob',lv:4,mcu:'knob',t:'つまみで動かすサーボ',why:'つまみの位置を0〜1023の数字で読み、mapで0〜180度に直しています。ラジコンの送信機と同じ考え方です。',
 steps:[['mcu',0,'g8'],['servo',0,'d27','d28','d29'],['pot',0,'d23','d24','d25'],['wire',0,'a19','B+16'],['wire',0,'a21','B-18'],['wire',0,'B+24','a28'],['wire',0,'B-22','a27'],['wire',0,'B+20','a23'],['wire',0,'B-21','a25'],['wire',0,'b24','b11'],['wire',0,'j11','e29'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&has(c,'servo')&&has(c,'pot')&&x.turned&&x.svt>=60},
{id:'eon',lv:1,t:'ESP32の電気でLEDを光らせる',why:'ESP32の3V3は、いつも3.3Vが出ているピンです。まだプログラムはいりません。ここまで光れば、線のつなぎ方は合っています。',
 steps:[ES,E3,EG,['res',330,'T+9','j13'],['led','red','h13','h14'],['wire',0,'j14','T-12'],['usb',0]],ok:(c,x)=>x.lit>0&&c.some(Circuit.isE)},
{id:'eblink',lv:2,mcu:'eblink',t:'ESP32でLEDをチカチカ',why:'digitalWriteで、GPIO25を3.3Vと0Vに切りかえています。このプログラムは、本物のESP32でも、そのまま動く書き方です。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.tog>=4&&c.some(Circuit.isE)},
{id:'efade',lv:3,mcu:'efade',t:'ESP32でふわっと光らせる',why:'ledcAttachで準備したピンを、1秒に1000回点滅させています（PWM）。ledcWriteの0〜255で、オンの時間の長さが変わり、明るさが変わって見えます。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.lev>=6&&c.some(Circuit.isE)},
{id:'ebtn',lv:3,mcu:'ebtn',t:'ESP32でボタンを読む',why:'ボタンを押すと、GPIO27に3.3Vが届いてHIGHになります。10kΩは、離したときに0Vへ引っぱる役目（プルダウン）です。無いと、値がふらつきます。',
 steps:[ES,E3,EG,...EL,...EB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.tog>=1&&has(c,'btn')&&c.some(Circuit.isE)},
{id:'eser',lv:4,mcu:'eser',t:'押した回数をパソコンに表示',why:'Serial.printlnで送った文字が、USBケーブルを通ってパソコンに届きます（シリアルモニタ）。マイコンの中の数字を見られるので、うまく動かないときの手がかりになります。',
 steps:[ES,E3,EG,...EL,...EB,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.ser>=3&&has(c,'btn')&&c.some(Circuit.isE)},
{id:'eoled',lv:3,mcu:'eoled',t:'小さな画面に文字を出す',why:'文字は、まず見えない「下書き」に書かれ、oled.display()で、まとめて画面に出ます。SDAとSCLの2本の線だけで、たくさんの点を光らせています（I2C）。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&has(c,'oled')},
{id:'eface',lv:3,mcu:'eface',t:'ロボットの顔',why:'目を開けた絵と、閉じた絵を、順番に出しています。fillCircleの数字（横・縦・半径）を変えると、表情が変わります。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.frm>=4&&has(c,'oled')},
{id:'etemp',lv:3,mcu:'etemp',t:'温度を測る',why:'このセンサーは、0度で500mV、1度上がるごとに10mV高い電圧を出します。だから、電圧から500を引いて10で割ると、温度になります。',
 steps:[ES,E3,EG,...EM,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.ar&&x.ser>=3&&x.warm&&has(c,'tmp')},
{id:'ethermo',lv:4,mcu:'ethermo',t:'温度計',why:'測る（センサー）、計算する（ESP32）、見せる（画面）の3つがそろいました。エアコンや冷蔵庫の中でも、同じことをしています。',
 steps:[ES,E3,EG,...EO,...EM,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.ar&&x.warm&&has(c,'tmp')},
{id:'edht',lv:4,mcu:'edht',t:'温度と湿度を画面に出す',why:'DHT11は、中で測った温度と湿度を、1本の線で数字にして送ってきます。測るのに時間がかかるので、2秒に1回くらいで読みます。',
 steps:[ES,E3,EG,...EO,...EH,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.dht&&has(c,'dht')},
{id:'eclock',lv:5,mcu:'eclock',t:'ネットで合わせる時計',why:'Wi-Fiで、日本の標準時を配っている所に時刻を聞いています（NTP）。だから、電源を入れるだけで正しい時刻になります。',
 steps:[ES,E3,EG,...EO,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.clk&&x.frm>=5},
{id:'eweb',lv:5,mcu:'eweb',t:'スマホで見る温湿度計',why:'ESP32が、小さなWebサーバーになりました。同じWi-Fiにつないだスマホやパソコンから、このページを見られます。',
 steps:[ES,E3,EG,...EH,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.web&&x.dht&&has(c,'dht')},
{id:'eled',lv:5,mcu:'eled',t:'スマホでLEDをつける',why:'「つける」を押すと、スマホが /on というページを見に行き、ESP32がそれに気づいてLEDをつけます。家電をスマホで動かす仕組みの、いちばん小さい形です。',
 steps:[ES,EG,...EL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.web&&x.webL&&has(c,'led')},
{id:'xeye',lv:4,mcu:'xeye',head:1,t:'ひとつ目ロボットの目を動かす',why:'目のLEDは、サーボの羽根の先に付いています。サーボが回ると、目もいっしょに動きます。randomで毎回ちがう角度を選ぶので、生きているように見えます。',
 steps:[['mcu','xiao','g8'],['wire',0,'j8','T+7'],['wire',0,'j9','T-8'],['res',330,'b13','b18'],['led','red','d18','d19'],['wire',0,'e19','T-16'],['servo',0,'a26','a27','a28'],['wire',0,'T-22','e26'],['wire',0,'T+23','e27'],['wire',0,'a14','d28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.seen&&x.sv>=30&&has(c,'servo')&&c.some(Circuit.isX)},
{id:'pboard',lv:1,mcu:'pboard',t:'PicoのLEDをチカチカ',why:'LED_BUILTINは、ボードに付いているLED（GP25）の名前です。部品をつながなくても、書き込みがうまくいったかを、このLEDで確かめられます。',
 steps:[RA,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.bl>=4&&c.some(Circuit.isR)},
{id:'ptemp',lv:2,mcu:'ptemp',t:'Picoの中の温度を測る',why:'Picoのチップの中には、温度センサーが入っています。測っているのはチップの温度なので、部屋より少し高く出ます。',
 steps:[RA,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.ser>=3&&x.tc&&x.warm&&c.some(Circuit.isR)},
{id:'pled',lv:2,mcu:'pled',t:'Picoで外のLEDをチカチカ',why:'GP15から出た3.3Vが、抵抗とLEDを通って、GNDへ戻っています。PicoにはGNDのピンが8本あるので、近い所を使えます。',
 steps:[RA,...RL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.tog>=4&&c.some(Circuit.isR)},
{id:'pbtn',lv:3,mcu:'pbtn',t:'Picoでボタンを読む',why:'INPUT_PULLDOWNは、Picoの中の抵抗で、離している間を0Vにする設定です。だから、ボタンの横に抵抗を付けなくても、値がふらつきません。',
 steps:[RA,...RL,['btn',0,'f27','f29','e27','e29'],['wire',0,'j5','T+5'],['wire',0,'T+24','j29'],['wire',0,'a19','c27'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.pressed&&x.tog>=1&&has(c,'btn')&&c.some(Circuit.isR)},
{id:'poled',lv:3,mcu:'poled',t:'Picoで作る温度計',why:'測る・計算する・見せるを、Picoと画面だけでしています。Wire.setSDAとWire.setSCLで、画面の線をどのピンにつなぐかを決めています。',
 steps:[RA,['oled',0,'h25','h26','h27','h28'],['wire',0,'j18','T-15'],['wire',0,'T-21','j25'],['wire',0,'j5','T+5'],['wire',0,'T+22','j26'],['wire',0,'j19','j27'],['wire',0,'i20','i28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.scr&&x.tc&&x.warm&&has(c,'oled')&&c.some(Circuit.isR)},
{id:'pservo',lv:3,mcu:'pservo',t:'Picoでサーボを動かす',why:'サーボの電気は5Vなので、USBの5Vがそのまま出ているVBUSからとります。3V3では電気が足りません。信号は3.3Vのままで動きます。',
 steps:[RA,['servo',0,'a26','a27','a28'],['wire',0,'a18','b26'],['wire',0,'j1','T+1'],['wire',0,'T+23','e27'],['wire',0,'b20','d28'],['usb',0],['prog',0]],ok:(c,x)=>x.run&&has(c,'servo')&&x.sv>=90&&c.some(Circuit.isR)},
{id:'espin',lv:3,mcu:'espin',txt:1,t:'車輪を回すサーボ',why:'このサーボは、角度の代わりに、速さを受け取ります。1500で止まり、大きい数字で左回り、小さい数字で右回りです。車輪を付けると、そのまま車が動きます。',
 steps:[ES,EV,EG,...SL,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.spA&&x.spB&&cr(c)>0&&c.some(Circuit.isE)},
{id:'ecar',lv:5,mcu:'ecar',txt:1,t:'スマホで動かすラジコン',why:'スマホがボタンの名前（/f など）を送り、ESP32が左右の車輪の速さを決めています。左右のサーボは向かい合わせに付くので、前へ進むときは、逆向きに回します。',
 steps:[ES,EV,EG,...SL,...SR,['usb',0],['prog',0]],ok:(c,x)=>x.run&&x.web&&x.sp2&&cr(c)>1&&c.some(Circuit.isE)},
// 回路と3D設計を合わせる。job＝印刷した部品の付け方（led＝かぶせる、pot＝軸に差す、horn＝羽根にのせる）。own＝挿す場所は自分で決め、goalsの条件だけを満たす
{id:'lamp',lv:1,job:'led',t:'LEDランプのかさ',why:'白くてうすい樹脂は、光を通しながら、まわりへ散らします。まぶしい点だったLEDの光が、かさ全体のやわらかい光に変わりました。',
 steps:[['res',330,'T+10','j15'],['led','white','h15','h16'],['wire',0,'j16','T-15'],RED,BLK,['cad','led'],['prt','led'],['put','led','h15','h16']],ok:(c,x)=>x.shine},
{id:'dial',lv:2,job:'pot',t:'つまみで明るさを変える',why:'太いつまみは、中心から遠い所を持てるので、細い軸をつまむより、小さな力で細かく回せます。ラジオやコンロのつまみも、同じ考え方です。',
 steps:[['pot',1,'f10','f11','f12'],['wire',0,'T+9','j10'],['res',330,'h11','h16'],['led','green','i16','i17'],['wire',0,'j17','T-14'],RED,BLK,['cad','pot'],['prt','pot'],['put','pot','f10','f11','f12']],ok:(c,x)=>{if(!x.knob||!x.knobT||!x.on)return false;const m=p=>Math.max(0,...Object.entries(solve(c.map(q=>q.k==='pot'?{...q,p}:q)).i).filter(([i])=>c.some(q=>q.id==i&&q.k==='led')).map(a=>a[1])),a=m(0),b=m(1);return Math.max(a,b)>3*Math.min(a,b)}},
{id:'gate',lv:3,job:'horn',mcu:'gate',t:'ボタンで開くゲート',why:'ボタンを押すと、マイコンがサーボへ「90度」と伝え、はなすと「0度」と伝えます。印刷した棒が付いたので、小さな羽根の動きが、大きな動きになりました。',
 steps:[['mcu',0,'g8'],['servo',0,'a26','a27','a28'],['wire',0,'a19','d27'],['wire',0,'a21','d26'],['wire',0,'j11','e28'],['btn',0,'f23','f25','e23','e25'],['wire',0,'j18','j23'],['wire',0,'j25','T-21'],['wire',0,'j19','T-16'],['usb',0],['prog',0],['cad','horn'],['prt','horn'],['put','horn']],ok:(c,x)=>x.run&&x.arm&&x.pressed&&x.armV>=60&&has(c,'btn')},
{id:'nlamp',lv:5,job:'led',own:1,t:'暗くなると光るランプ',why:'光センサーを外に出すことと、線を通すすき間を作ること。どちらも、回路と形をいっしょに考えて決めました。お店で売っている物も、こうして中身に合わせて形が決まっています。',
 steps:[['npn',0,'h14','h15','h16'],['wire',0,'j14','T-12'],['led','white','i13','i15'],['res',330,'T+6','j13'],['res',100000,'T+15','j16'],['wire',0,'i16','i25'],['ldr',0,'h25','h28'],['wire',0,'j28','T-24'],RED,BLK,['cad','led'],['prt','led'],['put','led','i13','i15']],
 goals:[['部屋の照明を消すと、LEDが光る',(c,x)=>has(c,'ldr')&&!!x.darkOn&&lit(c,{lux:0})>0],['照明をつけると、LEDが消える',(c,x)=>has(c,'ldr')&&!!x.offL&&!lit(c,{lux:1})],['印刷したかさが、LEDにかぶさっている',(c,x)=>!!x.cover],['光センサーは、かさの外にある',(c,x)=>has(c,'ldr')&&!x.ldrIn],['暗い部屋で、かさが光る',(c,x)=>!!x.shine]],ok(c,x){return this.goals.every(g=>g[1](c,x))}},
{id:'free',lv:0,t:'自由工作',why:'',steps:[],ok:()=>false}];
// チャレンジ工作の章。並べた順が、ステージの番号になる
const CH=[['はじめての電気',['led','two','btn','pot']],['部品のしくみを使う',['npn','fade','night','blink']],['マイコンで動かす',['mblink','mfade','mbtn','mnight']],['動く物を作る',['msweep','mknob']],['ESP32で動かす',['eon','eblink','efade','ebtn','eser']],['画面とセンサーを使う',['eoled','eface','etemp','ethermo','edht']],['Wi-Fiにつなぐ',['eclock','eweb','eled']],['小さなマイコンで作る',['xeye']],['Raspberry Pi Picoで動かす',['pboard','ptemp','pled','pbtn','poled','pservo']],['ラジコンの回路を作る',['espin','ecar']],['印刷した部品を取り付ける',['lamp','dial','gate']],['回路も形も、自分で決める',['nlamp']]],BIG=[['car','ラジコンを作って、走らせる']],ORDER=CH.flatMap(c=>c[1]);
// 3D設計の課題（3D設計のアプリで開く。中身は cad-quiz.js）
const CADQ=[['まず作ってみる',[['spacer','スペーサー'],['plate','ねじ穴の板'],['bracket','L字の金具'],['tray','小物入れ'],['keytag','名前のキーホルダー']]],['道具を組み合わせる',[['top','コマ'],['nut','ナットが入る台'],['grill','通気口のふた'],['knob','つまみ'],['arm','ゲートの棒'],['clip','ケーブルクリップ']]],['手順を考える',[['wheel','車輪'],['shade','ランプのかさ'],['stand','スマホスタンド'],['cwheel','ラジコンの車輪']]]];
// レーザー加工の課題（レーザー加工のソフトで開く。中身は laser-quiz.js）
const LASQ=[['切って、彫る',[['tag','名札を作る'],['speed','試し切りで、速さを決める']]],['板を組み合わせる',[['case','回路が入る木の箱'],['car','ラジコンの土台']]]];
for(const m of L)m.steps=m.steps.map(([k,v,...h])=>({k,v,h}));
const make=k=>k==='cad'||k==='prt'||k==='put',soft=k=>k==='prog'||k==='usb'||make(k);// 基板に挿す部品ではない手順
const JOB={led:{n:'かさ',to:'LED',put:'LEDにかぶせる'},pot:{n:'つまみ',to:'可変抵抗',put:'可変抵抗の軸に差す'},horn:{n:'棒',to:'サーボ',put:'サーボの羽根にのせる'}};
const num=id=>{const J=ORDER.filter(i=>L.find(m=>m.id===i).job),i=J.indexOf(id);return i<0?'チャレンジ'+(ORDER.indexOf(id)+1):'回路と3D設計 '+(i+1)};
function text({k,v,h}){if(k==='usb')return`${tok('w:usb','USBケーブル')}を、マイコンボードの差し込み口につなぐ`;if(make(k)){const j=JOB[v];return k==='cad'?`${tok('u:cad','パソコンの3D設計')}で、${j.n}を作る`:k==='prt'?`3Dプリンタで、${j.n}を印刷する`:`印刷した${j.n}を、${tok('j:'+v,j.to)}${j.put.slice(j.to.length)}`}if(k==='prog')return`${tok('u:codeB','プログラム')}を書き込む`;const p=P(k,v);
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
const M={L,CH,CADQ,LASQ,BIG,ORDER,JOB,num,text,done,soft,make,ext:()=>false};// ext：印刷した部品の手順ができたか（作業机が決める）
function done({k,v,h},comps){if(make(k))return M.ext(k,v);if(k==='usb')return comps.some(c=>c.k==='mcu'&&c.usb);if(k==='prog')return comps.some(c=>c.k==='mcu'&&c.usb&&c.code);if(k==='mcu')return comps.some(c=>c.k==='mcu'&&c.a===h[0]);const t=h.map(node);if(k==='lead')return comps.some(c=>c.k==='bat'&&node(c[v])===t[0]);
 return comps.some(c=>{if(c.k!==k||((k==='res'||k==='cap'||k==='npn'||k==='servo')&&(c.v||0)!==v))return false;const q=pins(c).map(node),same=q.every((x,i)=>x===t[i]);return same||(['res','wire','ldr'].includes(k)&&q[0]===t[1]&&q[1]===t[0])})}
return M})();
