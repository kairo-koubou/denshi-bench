// 「現実で作る」：部品リスト・費用・時間・購入リンク
const Shop=(()=>{
// 広告（アフィリエイト）IDを取得したら入れる。空の間は、ただの検索リンクになる
const AFF={amazon:''},ASOF='2026年12月';
const OHM=Circuit.OHM,AK=q=>'https://akizukidenshi.com/catalog/goods/search.aspx?search=x&keyword='+encodeURIComponent(q)+'&image='+encodeURIComponent('検索'),AM=q=>'https://www.amazon.co.jp/s?k='+encodeURIComponent(q)+(AFF.amazon?'&tag='+encodeURIComponent(AFF.amazon):'');
// n:名前 s:選び方 u:売っている単位 q:1単位の個数 y:[安い例,高い例]円 k:検索語
const COL={red:['赤',[10,20],'赤色LED 5mm'],green:['緑',[10,20],'緑色LED 5mm'],blue:['青',[40,50],'青色LED 5mm OSUB']};
function item(k,v){switch(k){
 case'res':return{n:`抵抗 ${OHM(v)}`,s:'カーボン抵抗、1/4W。100本入りの袋で買うのがふつう'+(Circuit.isE24(v)?'':`。この値は、見つけにくいことがあります。いちばん近い、よくある値は ${OHM(Circuit.nearE24(v))}`),u:'袋',q:100,y:[100,200],k:`カーボン抵抗 1/4W ${OHM(v)}`,a:`抵抗 ${OHM(v)} 1/4W`};
 case'led':return{n:`LED ${COL[v][0]}（5mm）`,s:'「5mm砲弾型」を選ぶ。抵抗入りでないもの',u:'個',q:1,y:COL[v][1],k:COL[v][2],a:`LED 5mm 砲弾型 ${COL[v][0]}`};
 case'npn':{const t=Circuit.TR[v]||Circuit.TR[0];return{n:'トランジスタ '+t.n,s:`${t.d}。足の並びは、文字の面から見て左から E・C・B${v?'。値段は、おおよその見当':''}`,u:'袋',q:10,y:v?[100,200]:[100,100],k:t.n,a:t.n+' トランジスタ'}}
 case'servo':return{n:'サーボモータ SG90',s:'小さい青いサーボ。羽根とねじは付属している。店によって値段の差が大きい',u:'個',q:1,y:[250,1060],k:'SG90 サーボ',a:'SG90 サーボモータ'};
 case'cap':return{n:`電解コンデンサ ${v}µF`,s:'耐圧10V以上（16Vや25Vなど）。電池4.5Vに対して余裕があるもの',u:'個',q:1,y:v>=1000?[20,60]:[10,20],k:`電解コンデンサー ${v}μF`,a:`電解コンデンサ ${v}μF 16V`};
 case'btn':return{n:'タクトスイッチ（4本足）',s:'6mm角でも、アプリより小さいだけで使い方は同じ',u:'個',q:1,y:[10,15],k:'タクトスイッチ',a:'タクトスイッチ 6mm'};
 case'pot':return{n:'半固定抵抗 10kΩ',s:'足が3本一列で、ブレッドボードに挿せるもの',u:'個',q:1,y:[30,120],k:'半固定ボリューム 10kΩ',a:'半固定抵抗 10kΩ ブレッドボード'};
 case'ldr':return{n:'光センサー（CdSセル）',s:'5mmタイプ。明るいと数kΩ、暗いと数百kΩ以上になるもの',u:'個',q:1,y:[30,40],k:'CDSセル',a:'CdSセル 5mm'};
 case'mcu':return{n:'マイコンボード（Arduino Nano互換）',s:'「ATmega328P・5V・ピンヘッダーはんだ付け済み」を選ぶ。ピン配置が違うNanoの派生品に注意',u:'枚',q:1,y:[1400,4200],k:'Arduino Nano',a:'Arduino Nano 互換 ATmega328P ピンヘッダー 済み'}}}
const BASE={pcb:{n:'ユニバーサル基板（ブレッドボードと同じ配線のもの）',s:'列の数や、端の＋−ラインの並びがこのアプリの図と同じか、買う前に写真で確かめる',u:'枚',q:1,y:[170,170],k:'AZ0526',a:'ブレッドボード 配線パターン ユニバーサル基板'},board:{n:'ブレッドボード（30列・400穴）',s:'このアプリと同じ大きさ',u:'枚',q:1,y:[450,450],k:'ブレッドボード EIC-801',a:'ブレッドボード 400穴'},
 wire:{n:'ジャンパー線（オス–オス）のセット',s:'長さがいろいろ入ったセットが便利',u:'セット',q:60,y:[300,930],k:'ブレッドボード ジャンパーワイヤ',a:'ジャンパーワイヤ オス オス セット'},
 box:{n:'電池ボックス（単3×3本・リード線つき）',s:'スイッチつきだと、すぐ切れて安全。線の先が柔らかいと挿しにくいので、ジャンパー線をつなぐか先をはんだで固める',u:'個',q:1,y:[80,160],k:'電池ボックス 単3 3本',a:'電池ボックス 単3 3本 スイッチ付き'},
 cell:{n:'単3アルカリ乾電池',s:'3本。家にあるものでOK',u:'パック(4本)',q:4,y:[160,160],k:'アルカリ乾電池 単3',a:'単3 アルカリ乾電池'},
 hdr:{n:'ピンヘッダー（オス・両側が長いもの）',s:'サーボの線の先（メス）を、ブレッドボードに挿すために使う。3本に折って使う。オス–オスのジャンパー線3本でも代わりになる。値段は、おおよその見当',u:'本',q:13,y:[20,60],k:'ピンヘッダー 両端長',a:'ピンヘッダ 両端ロング 2.54mm'},
 usb:{n:'USBケーブル（データ通信用）',s:'ボードの差し込み口の形（Mini-B・Micro・Type-C）に合わせる。充電専用ケーブルでは書き込めない',u:'本',q:1,y:[110,170],k:'USBケーブル miniB',a:'USBケーブル mini-B データ通信'}};
function list(parts,pcb){const M=new Map(),add=(id,o,c=1)=>{const x=M.get(id);x?x.c+=c:M.set(id,{id,...o,c})};let lead=0,wire=0,mcu=0;
 for(const{k,v}of parts){if(k==='lead')lead=1;else if(k==='wire')wire++;else if(!Missions.soft(k)){if(k==='mcu')mcu=1;if(k==='servo')add('hdr',BASE.hdr,3);add(k+':'+v,item(k,v))}}
 pcb?add('pcb',BASE.pcb):add('board',BASE.board);if(wire)add('wire',BASE.wire,wire);if(lead){add('box',BASE.box);add('cell',BASE.cell,3)}if(mcu)add('usb',BASE.usb);
 return[...M.values()].map(x=>({...x,buy:Math.ceil(x.c/x.q),ak:AK(x.k),am:AM(x.a)}))}
function plan(parts,own=[],pcb){const L=list(parts,pcb),mcu=parts.some(p=>p.k==='mcu'),n=parts.filter(p=>!Missions.soft(p.k)).length,need=L.filter(x=>!own.includes(x.id)),sum=i=>need.reduce((s,x)=>s+x.y[i]*x.buy,0),t=Math.round((10+n*(pcb?6:2.5))/5)*5;
 const has=k=>parts.some(p=>p.k===k),tips=['電源（電池やUSB）は、最後につなぐ。つなぐ前に、＋と−が直接つながっていないか、配線図と見比べる。','つないだ直後に、熱い・焦げくさいと感じたら、すぐに電源をはずす。','抵抗は、色の帯かテスターで値を確かめてから挿す。'];
 if(has('led'))tips.push('LEDは足の長い方が＋。必ず抵抗といっしょに使う。');if(has('cap'))tips.push('電解コンデンサは、白い帯の側が−。逆につなぐと、ふくらんだり破裂したりすることがある。');if(has('npn'))tips.push('トランジスタは型番で足の並びが違う。買ったもののデータシートで E・C・B を確かめる。');
 if(has('servo'))tips.push('サーボの線は、茶＝GND、赤＝＋、橙＝信号。黄色が信号の物もあるので、説明書で確かめる。','サーボは動き出すときに大きな電流を使う。USBの5Vで動かすのは、小さいサーボ1個までが目安。マイコンが止まったり再起動したりするときは、サーボ用の電池（4.8〜6V）を別に用意し、GNDどうしをつなぐ。','サーボの軸を、手で無理に回さない。中の歯車が欠けることがある。','Arduinoでサーボを使っている間は、9番と10番のピンのanalogWriteが使えない。');
 if(has('ldr'))tips.push('光センサーは個体差が大きい。反応が合わないときは、組み合わせる抵抗やプログラムの数字を変える。');if(mcu)tips.push('Arduino IDE（無料）をパソコンに入れ、ボードは「Arduino Nano」を選ぶ。書き込めないときは、プロセッサを「ATmega328P (Old Bootloader)」に変える。','互換ボードは、USB用のドライバー（CH340など）を入れる必要があることが多い。');
 const SX=[['はんだごて（温度調節つきがおすすめ）',920,6500,'はんだこて','はんだごて 温度調節','安い物は約900円から。温度調節つきは4,000円台から'],['こて台',940,940,'こて台','はんだごて台 スポンジ','やけど防止に必ず使う'],['はんだ（電子工作用・フラックス入り）',490,520,'鉛フリーはんだ','電子工作用 はんだ 0.8mm','太さ0.6〜0.8mm。配管用や板金用は使わない'],['はんだ吸取線',210,210,'はんだ吸取線','はんだ吸取線','失敗を直すときに使う']].map(([n,a,b,k,q,s])=>({n,y:[a,b],s,ak:AK(k),am:AM(q)}));
 return{solder:pcb?SX:null,L,lo:sum(0),hi:sum(1),build:[t,t*2],setup:mcu?[30,60]:null,tips,tools:[pcb?'ニッパー（はんだ付けのあと、余った足を切る）':'ニッパー（足を切る。なくても作れる）','テスター（電圧を測る。うまく動かないときに便利）'],ad:!!AFF.amazon,asof:ASOF}}
return{plan}})();
