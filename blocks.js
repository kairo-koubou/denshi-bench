// ブロックでプログラミング。ブロック1個が、本物のプログラムの何行目になるかを、いつも対応させる。
// ブロックの部品は Blockly（Apache-2.0）。文字のプログラムを作る所は、このファイルの中。
const Blk=(()=>{
const CDN='https://cdn.jsdelivr.net/npm/blockly@13.5.1/';let B=null,ws=null,box=null,esp=false,xi=false,pi=false,busy=false,cb={},wait=null;
const C={pin:'#2f6fcf',time:'#9a6700',ctl:'#c2541c',calc:'#2f8440',vars:'#a8442a',pc:'#6a55c8',srv:'#b83a72',scr:'#0f7285',sen:'#74682a',net:'#4756b0'};
const VARS=[['count（回数）','count'],['value（値）','value'],['light（明るさ）','light'],['angle（角度）','angle'],['state（今の状態）','state'],['before（前の状態）','before'],['on（つけるか）','on'],['i（くり返しの数）','i'],['temp（温度）','temp'],['hum（湿度）','hum']],FL=/^(temp|hum)$/,PG=[['最初のページ（/）','/'],['/on','/on'],['/off','/off'],['/up','/up'],['/down','/down']],INK=[['白','SSD1306_WHITE'],['黒','SSD1306_BLACK']],DG=[['なし','0'],['1けた','1'],['2けた','2']],tx=(name,text)=>({type:'field_input',name,text});
const p2=a=>a.map(n=>[String(n),String(n)]),A=n=>Array.from({length:n},(_,i)=>'A'+i);
const EO=[25,26,27,14,12,13,32,33,23,22,21,19,18,5,17,16,4,2,15],XO=[5,6,1,2,3,4,7,8,9,10,0],PO=[15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0,16,17,18,19,20,21,22,26,27,28],PL=()=>[...p2(PO),['ボードのLED','LED_BUILTIN']],PINS={out:()=>pi?PL():p2(esp?EO:xi?XO:[9,2,3,4,5,6,7,8,10,11,12,13,...A(6)]),all:()=>pi?PL():p2(esp?[27,34,35,36,39,...EO.filter(n=>n!==27)]:xi?[1,...XO.filter(n=>n!==1)]:[2,3,4,5,6,7,8,9,10,11,12,13,...A(6)]),pwm:()=>pi?PL():p2(esp?EO:xi?XO.slice(0,-1):[9,3,5,6,10,11]),srv:()=>pi?p2(PO):PINS.pwm(),adc:()=>pi?A(3).map((a,i)=>[`${a}（GP${26+i}）`,a]):p2(esp?[34,35,32,33,36,39]:xi?A(11).slice(1):A(8))};
const dd=(name,options)=>({type:'field_dropdown',name,options}),iv=name=>({type:'input_value',name}),is=name=>({type:'input_statement',name});
const st=(c,m,a,x={})=>({message0:m,args0:a,previousStatement:null,nextStatement:null,inputsInline:true,colour:C[c],...x}),va=(c,m,a)=>({message0:m,args0:a,output:null,inputsInline:true,colour:C[c]});
const HL=[['オン（HIGH）','HIGH'],['オフ（LOW）','LOW']];
// ---- ブロックの見た目 ----
const DEF={
prog:()=>({message0:'最初に1回だけ（setup） %1 %2',args0:[{type:'input_dummy'},is('S')],message1:'ずっとくり返す（loop） %1 %2',args1:[{type:'input_dummy'},is('L')],colour:'#4d5961'}),
pmode:()=>st('pin','ピン %1 を %2 にする',[dd('P',PINS.all()),dd('M',[['出力（OUTPUT）','OUTPUT'],['入力（INPUT）','INPUT'],['入力＋上げる抵抗（INPUT_PULLUP）','INPUT_PULLUP'],...(esp||xi||pi?[['入力＋下げる抵抗（INPUT_PULLDOWN）','INPUT_PULLDOWN']]:[])])]),
dw:()=>st('pin','ピン %1 を %2 にする',[dd('P',PINS.out()),iv('V')]),
pwmset:()=>st('pin','ピン %1 を、明るさを変えられるようにする',[dd('P',PINS.pwm())]),
pwm:()=>st('pin','ピン %1 の明るさを %2 にする（0〜255）',[dd('P',PINS.pwm()),iv('V')]),
hl:()=>va('pin','%1',[dd('V',HL)]),
dr:()=>va('pin','ピン %1 の オン・オフ を読む',[dd('P',PINS.all())]),
ar:()=>va('pin',`ピン %1 の電圧を読む（0〜${esp?4095:1023}）`,[dd('P',PINS.adc())]),
wait:()=>st('time','%1 ミリ秒 待つ',[iv('T')]),
rep:()=>st('ctl','%1 回くり返す %2 %3',[iv('N'),{type:'input_dummy'},is('D')]),
loop:()=>st('ctl','%1 を %2 から %3 まで %4 ずつ %5 %6 %7',[dd('N',VARS.slice(0,8).reverse()),iv('A'),iv('B'),iv('S'),dd('U',[['増やす','+'],['減らす','-']]),{type:'input_dummy'},is('D')]),
iff:()=>st('ctl','もし %1 なら %2 %3',[iv('C'),{type:'input_dummy'},is('D')]),
ife:()=>st('ctl','もし %1 なら %2 %3',[iv('C'),{type:'input_dummy'},is('D')],{message1:'ちがうなら %1 %2',args1:[{type:'input_dummy'},is('E')]}),
cmp:()=>va('calc','%1 %2 %3',[iv('A'),dd('O',[['＝ 同じ（==）','=='],['≠ ちがう（!=）','!='],['＜ 小さい（<）','<'],['＞ 大きい（>）','>'],['≦ 以下（<=）','<='],['≧ 以上（>=）','>=']]),iv('B')]),
and:()=>va('calc','%1 %2 %3',[iv('A'),dd('O',[['と、両方（&&）','&&'],['か、どちらか（||）','||']]),iv('B')]),
not:()=>va('calc','%1 の反対（!）',[iv('A')]),
num:()=>va('calc','%1',[{type:'field_number',name:'N',value:0}]),
cal:()=>va('calc','%1 %2 %3',[iv('A'),dd('O',[['＋','+'],['−','-'],['×','*'],['÷','/']]),iv('B')]),
map:()=>va('calc','%1 の 0〜 %2 を 0〜 %3 に直す',[iv('V'),iv('F'),iv('T')]),
rnd:()=>va('calc','%1 から %2 までの、でたらめな数',[iv('A'),iv('B')]),
set:()=>st('vars','%1 に %2 を入れる',[dd('N',VARS),iv('V')]),
add:()=>st('vars','%1 を %2 増やす',[dd('N',VARS),iv('V')]),
get:()=>va('vars','%1',[dd('N',VARS)]),
sbeg:()=>st('pc','パソコンと話す準備をする',[]),
say:()=>st('pc','パソコンに「 %1 」と表示 %2',[{type:'field_input',name:'T',text:'こんにちは'},dd('E',[['して改行','1'],['（改行しない）','0']])]),
sayv:()=>st('pc','パソコンに %1 の値を表示して改行',[iv('V')]),
satt:()=>st('srv','ピン %1 のサーボを使えるようにする',[dd('P',PINS.srv())]),
swr:()=>st('srv','ピン %1 のサーボを %2 度にする',[dd('P',PINS.srv()),iv('A')]),
obeg:()=>st('scr','画面を使う準備をする',[]),
oclr:()=>st('scr','画面の下書きを全部消す',[]),
osz:()=>st('scr','画面の文字の大きさを %1 にする',[dd('Z',[['1（小）','1'],['2（中）','2'],['3（大）','3'],['4（特大）','4']])]),
ocur:()=>st('scr','画面の 横 %1 縦 %2 から書き始める',[iv('X'),iv('Y')]),
otx:()=>st('scr','画面に「 %1 」と書く',[tx('T','Hello')]),
oval:()=>st('scr','画面に %1 の値を書く（小数 %2 ）',[iv('V'),dd('G',DG)]),
ocir:()=>st('scr','画面に %1 を描く 横 %2 縦 %3 半径 %4 色 %5',[dd('O',[['ぬりつぶした丸','fillCircle'],['丸','drawCircle']]),iv('X'),iv('Y'),iv('R'),dd('K',INK)]),
orec:()=>st('scr','画面に %1 を描く 横 %2 縦 %3 幅 %4 高さ %5 色 %6',[dd('O',[['ぬりつぶした四角','fillRect'],['四角','drawRect']]),iv('X'),iv('Y'),iv('W'),iv('H'),dd('K',INK)]),
olin:()=>st('scr','画面に線を引く 横 %1 縦 %2 から 横 %3 縦 %4 まで',[iv('X'),iv('Y'),iv('W'),iv('H')]),
oshow:()=>st('scr','下書きを画面に出す',[]),
tbeg:()=>st('sen','ピン %1 の温度センサーを、細かく読めるようにする',[dd('P',PINS.adc())]),
temp:()=>va('sen','ピン %1 の温度センサーの温度（℃）',[dd('P',PINS.adc())]),
ctmp:()=>va('sen','Picoの中の温度（℃）',[]),
dbeg:()=>st('sen','ピン %1 の温湿度センサー（DHT11）を使えるようにする',[dd('P',pi?p2(PO):PINS.out())]),
dval:()=>va('sen','温湿度センサーの %1',[dd('O',[['温度（℃）','readTemperature'],['湿度（％）','readHumidity']])]),
wbeg:()=>st('net','Wi-Fi「 %1 」に、パスワード「 %2 」でつなぐ',[tx('TS',Dev.NET.ssid),tx('TP',Dev.NET.pass)]),
wip:()=>st('net','パソコンに、ページの住所を表示',[]),
ntp:()=>st('net','ネットで時計を合わせる（日本の時刻）',[]),
now:()=>va('net','今の時刻が分かった',[]),
otime:()=>st('net','画面に、今の時刻を書く',[]),
won:()=>st('net','ページ %1 が開かれたら %2 %3',[dd('U',PG),{type:'input_dummy'},is('D')]),
wtx:()=>st('net','ページに「 %1 」と書く',[tx('T','こんにちは')]),
wval:()=>st('net','ページに「 %1 %2 %3 」と書く（小数 %4 ）',[tx('T1','温度'),iv('V'),tx('T2','℃'),dd('G',DG)]),
wbtn:()=>st('net','ページに「 %1 」を置く。押すと %2 を開く',[tx('T','つける'),dd('U',PG)]),
wgo:()=>st('net','最初のページにもどす',[]),
wst:()=>st('net','Webページを始める',[]),
whc:()=>st('net','ページを見に来た人に答える',[])};
const n=v=>({shadow:{type:'num',fields:{N:v}}}),b=(type,fields,inputs)=>({type,...(fields?{fields}:{}),...(inputs?{inputs}:{})}),v=(...a)=>({block:b(...a)}),hl=x=>({shadow:{type:'hl',fields:{V:x}}}),g=N=>v('get',{N});
const PAL=()=>{const o=esp?'25':xi?'5':pi?'15':'9',i=esp?'27':xi?'1':pi?'14':'2',a=esp?'34':xi?'A1':'A0',m=esp?4095:1023;return[
['ピン','pin',[b('pmode',{P:o}),b('pmode',{P:i,M:pi?'INPUT_PULLDOWN':'INPUT'}),b('dw',{P:o},{V:hl('HIGH')}),b('dw',{P:o},{V:hl('LOW')}),...(esp?[b('pwmset',{P:o})]:[]),b('pwm',{P:o},{V:n(128)}),b('dr',{P:i}),b('ar',{P:a}),b('hl')]],
['時間','time',[b('wait',null,{T:n(500)}),b('wait',null,{T:n(20)})]],
['もし・くり返し','ctl',[b('iff',null,{C:v('cmp',{O:'=='},{A:v('dr',{P:i}),B:hl('HIGH')})}),b('ife',null,{C:v('cmp',{O:'<'},{A:v('ar',{P:a}),B:n(esp?1200:300)})}),b('rep',null,{N:n(3)}),b('loop',{N:'i',U:'+'},{A:n(0),B:n(255),S:n(5)}),b('loop',{N:'i',U:'-'},{A:n(255),B:n(0),S:n(5)})]],
['数・計算','calc',[b('num',{N:10}),b('cmp',{O:'=='},{A:n(0),B:n(0)}),b('and'),b('not'),b('cal',{O:'+'},{A:n(1),B:n(1)}),b('map',null,{V:g('value'),F:n(m),T:n(180)}),b('rnd',null,{A:n(0),B:n(255)})]],
['変数','vars',[b('set',{N:'count'},{V:n(0)}),b('add',{N:'count'},{V:n(1)}),b('get',{N:'count'}),b('get',{N:'i'})]],
['パソコン','pc',[b('sbeg'),b('say',{T:'count = ',E:'0'}),b('say'),b('sayv',null,{V:g('count')})]],
['サーボ','srv',[b('satt',{P:o}),b('swr',{P:o},{A:n(90)})]],
['画面','scr',[b('obeg'),b('oclr'),b('osz',{Z:'2'}),b('ocur',null,{X:n(0),Y:n(0)}),b('otx'),b('oval',{G:'1'},{V:g('temp')}),b('ocir',{O:'fillCircle'},{X:n(64),Y:n(32),R:n(18)}),b('orec',{O:'fillRect'},{X:n(18),Y:n(30),W:n(36),H:n(5)}),b('olin',null,{X:n(0),Y:n(20),W:n(127),H:n(20)}),b('oshow')]],
['センサー','sen',[...(pi?[b('ctmp'),b('set',{N:'temp'},{V:v('ctmp')})]:[]),...(esp?[b('tbeg',{P:a})]:[]),b('temp',{P:a}),b('dbeg',{P:i}),b('dval',{O:'readTemperature'}),b('dval',{O:'readHumidity'}),b('set',{N:'temp'},{V:v('temp',{P:a})}),b('set',{N:'hum'},{V:v('dval',{O:'readHumidity'})})]],
...(esp?[['Wi-Fi','net',[b('wbeg'),b('ntp'),b('now'),b('otime'),b('won',{U:'/'}),b('wtx'),b('wval',{G:'0'},{V:v('dval',{O:'readTemperature'})}),b('wbtn',{U:'/on'}),b('wgo'),b('wst'),b('wip'),b('whc')]]]:[])]};
// ---- 見本。文字の見本と同じ動きを、ブロックで書いた物 ----
const q=(...a)=>a,eq=(A,O,B)=>v('cmp',{O},{A,B}),lp=(U,A,B,S,D,N='i')=>b('loop',{N,U},{A:n(A),B:n(B),S:n(S),D}),W=T=>b('wait',null,{T:n(T)}),dw=(P,V)=>b('dw',{P},{V:typeof V==='string'?hl(V):V}),out=P=>b('pmode',{P,M:'OUTPUT'}),pw=P=>b('pwm',{P},{V:g('i')});
const SAM={
blink:[q(out('9')),q(dw('9','HIGH'),W(500),dw('9','LOW'),W(500))],
fade:[q(out('9')),q(lp('+',0,255,5,q(pw('9'),W(20))),lp('-',255,0,5,q(pw('9'),W(20))))],
button:[q(out('9'),b('pmode',{P:'2',M:'INPUT_PULLUP'}),b('set',{N:'before'},{V:hl('HIGH')})),q(b('set',{N:'state'},{V:v('dr',{P:'2'})}),b('iff',null,{C:v('and',{O:'&&'},{A:eq(g('before'),'==',hl('HIGH')),B:eq(g('state'),'==',hl('LOW'))}),D:q(b('set',{N:'on'},{V:v('not',null,{A:g('on')})}),dw('9',g('on')))}),b('set',{N:'before'},{V:g('state')}),W(20))],
night:[q(out('9'),b('sbeg')),q(b('set',{N:'light'},{V:v('ar',{P:'A0'})}),b('sayv',null,{V:g('light')}),b('ife',null,{C:eq(g('light'),'<',n(300)),D:q(dw('9','HIGH')),E:q(dw('9','LOW'))}),W(200))],
sweep:[q(b('satt',{P:'9'})),q(lp('+',0,180,2,q(b('swr',{P:'9'},{A:g('angle')}),W(15)),'angle'),W(300),lp('-',180,0,2,q(b('swr',{P:'9'},{A:g('angle')}),W(15)),'angle'),W(300))],
knob:[q(b('satt',{P:'9'})),q(b('set',{N:'value'},{V:v('ar',{P:'A0'})}),b('set',{N:'angle'},{V:v('map',null,{V:g('value'),F:n(1023),T:n(180)})}),b('swr',{P:'9'},{A:g('angle')}),W(15))],
gate:[q(b('pmode',{P:'2',M:'INPUT_PULLUP'}),b('satt',{P:'9'})),q(b('ife',null,{C:eq(v('dr',{P:'2'}),'==',hl('LOW')),D:q(b('swr',{P:'9'},{A:n(90)})),E:q(b('swr',{P:'9'},{A:n(0)}))}),W(20))],
eblink:[q(out('25')),q(dw('25','HIGH'),W(500),dw('25','LOW'),W(500))],
efade:[q(b('pwmset',{P:'25'})),q(lp('+',0,255,1,q(pw('25'),W(5))),lp('-',255,0,1,q(pw('25'),W(5))))],
ebtn:[q(out('25'),b('pmode',{P:'27',M:'INPUT'})),q(dw('25',v('dr',{P:'27'})),W(10))],
eser:[q(out('25'),b('pmode',{P:'27',M:'INPUT'}),b('sbeg')),q(b('set',{N:'state'},{V:v('dr',{P:'27'})}),dw('25',g('state')),b('iff',null,{C:v('and',{O:'&&'},{A:eq(g('before'),'==',hl('LOW')),B:eq(g('state'),'==',hl('HIGH'))}),D:q(b('add',{N:'count'},{V:n(1)}),b('say',{T:'count = ',E:'0'}),b('sayv',null,{V:g('count')}))}),b('set',{N:'before'},{V:g('state')}),W(20))],
enight:[q(out('25'),b('sbeg')),q(b('set',{N:'light'},{V:v('ar',{P:'34'})}),b('sayv',null,{V:g('light')}),b('ife',null,{C:eq(g('light'),'<',n(1200)),D:q(dw('25','HIGH')),E:q(dw('25','LOW'))}),W(200))]};
{const cu=(X,Y)=>b('ocur',null,{X:n(X),Y:n(Y)}),T=T=>b('otx',{T}),ci=(X,Y,R,K)=>b('ocir',{O:'fillCircle',K:'SSD1306_'+K},{X:n(X),Y:n(Y),R:n(R)}),re=X=>b('orec',{O:'fillRect',K:'SSD1306_WHITE'},{X:n(X),Y:n(30),W:n(36),H:n(5)}),ov=(N,G)=>b('oval',{G},{V:g(N)}),O=b('obeg'),K=b('oclr'),D=b('oshow'),sz=Z=>b('osz',{Z}),tm=b('set',{N:'temp'},{V:v('temp',{P:'34'})}),dv=O=>v('dval',{O}),on=(U,...D)=>b('won',{U},{D}),bt=(T,U)=>b('wbtn',{T,U}),N=b('wbeg');
Object.assign(SAM,{
eoled:[q(O,K,sz('2'),cu(0,0),T('Hello'),cu(0,24),T('ESP32'),D),q()],
eface:[q(O),q(K,ci(36,32,18,'WHITE'),ci(92,32,18,'WHITE'),ci(36,32,10,'BLACK'),ci(92,32,10,'BLACK'),D,W(2000),K,re(18),re(74),D,W(150))],
etemp:[q(b('sbeg'),b('tbeg',{P:'34'})),q(tm,b('sayv',null,{V:g('temp')}),W(1000))],
ethermo:[q(b('tbeg',{P:'34'}),O,sz('3')),q(tm,K,cu(0,24),ov('temp','1'),T(' C'),D,W(1000))],
edht:[q(b('dbeg',{P:'27'}),O,sz('2')),q(b('set',{N:'temp'},{V:dv('readTemperature')}),b('set',{N:'hum'},{V:dv('readHumidity')}),K,cu(0,0),ov('temp','0'),T(' C'),cu(0,30),ov('hum','0'),T(' %RH'),D,W(2000))],
eclock:[q(O,sz('2'),N,b('ntp')),q(K,cu(16,24),b('ife',null,{C:v('now'),D:q(b('otime')),E:q(T('--:--:--'))}),D,W(200))],
eweb:[q(b('sbeg'),b('dbeg',{P:'27'}),N,on('/',b('wval',{T1:'温度',T2:'℃',G:'0'},{V:dv('readTemperature')}),b('wval',{T1:'湿度',T2:'％',G:'0'},{V:dv('readHumidity')})),b('wst'),b('wip')),q(b('whc'))],
eled:[q(out('25'),b('sbeg'),N,on('/',bt('つける','/on'),bt('消す','/off')),on('/on',dw('25','HIGH'),b('wgo')),on('/off',dw('25','LOW'),b('wgo')),b('wst'),b('wip')),q(b('whc'))]})}
// Pico
SAM.pboard=[q(out('LED_BUILTIN')),q(dw('LED_BUILTIN','HIGH'),W(500),dw('LED_BUILTIN','LOW'),W(500))];
SAM.pled=[q(out('15')),q(dw('15','HIGH'),W(500),dw('15','LOW'),W(500))];
SAM.pfade=[q(out('15')),q(lp('+',0,255,5,q(pw('15'),W(20))),lp('-',255,0,5,q(pw('15'),W(20))))];
SAM.pbtn=[q(out('15'),b('pmode',{P:'14',M:'INPUT_PULLDOWN'})),q(dw('15',v('dr',{P:'14'})),W(10))];
SAM.ptemp=[q(b('sbeg')),q(b('set',{N:'temp'},{V:v('ctmp')}),b('sayv',null,{V:g('temp')}),W(1000))];
SAM.poled=[q(b('obeg'),b('osz',{Z:'3'})),q(b('set',{N:'temp'},{V:v('ctmp')}),b('oclr'),b('ocur',null,{X:n(0),Y:n(24)}),b('oval',{G:'1'},{V:g('temp')}),b('otx',{T:' C'}),b('oshow'),W(1000))];
SAM.pservo=[q(b('satt',{P:'15'})),q(lp('+',0,180,2,q(b('swr',{P:'15'},{A:g('angle')}),W(15)),'angle'),W(300),lp('-',180,0,2,q(b('swr',{P:'15'},{A:g('angle')}),W(15)),'angle'),W(300))];
SAM.pknob=[q(b('satt',{P:'15'})),q(b('set',{N:'value'},{V:v('ar',{P:'A0'})}),b('set',{N:'angle'},{V:v('map',null,{V:g('value'),F:n(1023),T:n(180)})}),b('swr',{P:'15'},{A:g('angle')}),W(15))];
SAM.xblink=[q(out('5')),q(dw('5','HIGH'),W(500),dw('5','LOW'),W(500))];
SAM.xeye=[q(out('5'),b('satt',{P:'6'}),b('swr',{P:'6'},{A:n(90)})),q(dw('5','HIGH'),W(600),b('rep',null,{N:n(3),D:q(b('swr',{P:'6'},{A:v('rnd',null,{A:n(50),B:n(130)})}),W(700))}),b('swr',{P:'6'},{A:n(90)}),W(500),dw('5','LOW'),W(3000))];
const chain=L=>L.reduceRight((nx,x)=>{const o=full(x);if(nx)o.next={block:nx};return o},null);
const full=x=>{const o={...x};if(x.inputs){o.inputs={};for(const k in x.inputs){const y=x.inputs[k];if(Array.isArray(y)){if(y.length)o.inputs[k]={block:chain(y)}}else o.inputs[k]=y.block?{block:full(y.block)}:y}}return o};
const bare=x=>{const o={...x};if(x.inputs){o.inputs={};for(const k in x.inputs)if(!Array.isArray(x.inputs[k]))o.inputs[k]=x.inputs[k]}return full(o)};
const pack=(s,l)=>{const p={type:'prog',x:24,y:20,deletable:false,inputs:{}};if(s.length)p.inputs.S={block:chain(s)};if(l.length)p.inputs.L={block:chain(l)};return{blocks:{languageVersion:0,blocks:[p]}}};
// ---- 本物のプログラムにする。1行ごとに、どのブロックから出た行かを持つ ----
const F=(x,k)=>x.getFieldValue(k),at=(x,k)=>x.getInputTargetBlock(k),sv=p=>'servo'+p,esc=t=>t.replace(/[\\"]/g,'\\$&');
// 小数になる値か
const isF=c=>!!c&&(c.type==='temp'||c.type==='ctmp'||c.type==='dval'||c.type==='get'&&FL.test(F(c,'N'))||c.type==='num'&&/\./.test(F(c,'N'))||c.type==='cal'&&(isF(at(c,'A'))||isF(at(c,'B'))));
// ライブラリの読み込みと、名前を付ける行。ブロックの種類から決める
const LIB=[['net','#include <WiFi.h>',/^(wbeg|wip|ntp|now|otime|won|wtx|wval|wbtn|wgo|wst|whc)$/],['web','#include <WebServer.h>',/^(won|wst|whc|wtx|wval|wbtn|wgo)$/],['dht','#include <DHT.h>',/^(dbeg|dval)$/],['oled','#include <Wire.h>',/^o/],['oled','#include <Adafruit_GFX.h>',/^o/],['oled','#include <Adafruit_SSD1306.h>',/^o/]];
const LN={net:'Wi-Fi',web:'Webページ',dht:'温湿度センサー',oled:'画面',srv:'サーボ',tm:'時計'},libOf=t=>/^(satt|swr)$/.test(t)?'srv':/^(dbeg|dval)$/.test(t)?'dht':/^(now|otime)$/.test(t)?'tm':/^o/.test(t)?'oled':/^(won|wst|whc|wtx|wval|wbtn|wgo)$/.test(t)?'web':'net';
function ex(x,k,d,ids){const c=at(x,k);if(!c)return[d,9];ids.push(c.id);const e=(k,d='0')=>ex(c,k,d,ids),w=([t,p],m)=>p<m?`(${t})`:t;switch(c.type){
 case'num':{const t=String(F(c,'N'));return[t,t[0]==='-'?7:9]}case'hl':return[F(c,'V'),9];case'temp':return[esp?`(analogReadMilliVolts(${F(c,'P')}) - 500) / 10.0`:`(analogRead(${F(c,'P')}) * ${xi||pi?3300:5000}.0 / 1023 - 500) / 10.0`,6];case'ctmp':return['analogReadTemp()',9];case'dval':return[`dht.${F(c,'O')}()`,9];case'now':return['getLocalTime(&now, 50)',9];case'dr':return[`digitalRead(${F(c,'P')})`,9];case'ar':return[`analogRead(${F(c,'P')})`,9];case'get':return[F(c,'N'),9];
 case'cmp':return[`${w(e('A'),4)} ${F(c,'O')} ${w(e('B'),4)}`,3];case'and':{const p=F(c,'O')==='&&'?2:1;return[`${w(e('A','false'),p===2?3:2)} ${F(c,'O')} ${w(e('B','false'),p===2?3:2)}`,p]}case'not':return['!'+w(e('A','false'),8),7];
 case'cal':{const o=F(c,'O'),p=/[*/]/.test(o)?6:5;return[`${w(e('A'),p)} ${o} ${w(e('B','1'),p+1)}`,p]}case'map':return[`map(${e('V')[0]}, 0, ${e('F')[0]}, 0, ${e('T')[0]})`,9];
 case'rnd':{const z=e('B')[0];return[`random(${e('A')[0]}, ${/^-?\d+$/.test(z)?+z+1:z+' + 1'})`,9]}}return[d,9]}
function gen(){const pr=ws&&ws.getBlocksByType('prog')[0];if(!pr)return[];const vs=new Map(),se=new Map(),us=new Map(),note=(m,k,id)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(id)};
 const scan=(x,loc)=>{for(;x;x=x.getNextBlock()){const t=x.type;let l=loc;note(us,t,x.id);if(t==='loop')l=new Set([...loc,F(x,'N')]);if(/^(set|add|get)$/.test(t)&&!loc.has(F(x,'N')))note(vs,F(x,'N'),x.id);if(t==='satt'||t==='swr')note(se,F(x,'P'),x.id);for(const i of x.inputList){const c=i.connection&&i.connection.targetBlock();if(c)scan(c,i.name==='D'?l:loc)}}};scan(at(pr,'S'),new Set());scan(at(pr,'L'),new Set());
 const L=[],put=(t,ids,k)=>L.push({t,ids,k}),all=re=>[...us].filter(([t])=>re.test(t)).flatMap(([,i])=>i);
 for(const[,t,re]of LIB){const i=all(re);if(i.length)put(t,i,'inc')}
 if(se.size)put(esp?'#include <ESP32Servo.h>':'#include <Servo.h>',[...se.values()].flat(),'inc');for(const[p,i]of se)put(`Servo ${sv(p)};`,i,'dec');
 {const o=all(/^o/),d=all(/^(dbeg|dval)$/),w=all(LIB[1][2]),t=all(/^(now|otime)$/);if(d.length){const u=ws.getBlocksByType('dbeg').find(x=>us.get('dbeg')&&us.get('dbeg').includes(x.id));put(`DHT dht(${u?F(u,'P'):esp?27:xi?1:pi?14:2}, DHT11);`,d,'dec')}if(o.length)put('Adafruit_SSD1306 oled(128, 64, &Wire, -1);',o,'dec');if(w.length)put('WebServer server(80);',w,'dec');if(t.length)put('struct tm now;',t,'dec')}
 for(const[k,i]of vs)put(FL.test(k)?`float ${k} = 0;`:`int ${k} = 0;`,i,'var');if(L.length)put('',[]);
 const body=(x,d,r)=>{for(;x;x=x.getNextBlock()){const ids=[x.id],e=(k,z='0')=>ex(x,k,z,ids)[0],s='  '.repeat(d),o=t=>put(s+t,ids),P=F(x,'P'),blk=(k,r2=r)=>body(at(x,k),d+1,r2);switch(x.type){
  case'pmode':o(`pinMode(${P}, ${F(x,'M')});`);break;case'dw':o(`digitalWrite(${P}, ${e('V','LOW')});`);break;case'pwmset':o(`ledcAttach(${P}, 1000, 8);`);break;case'pwm':o(`${esp?'ledcWrite':'analogWrite'}(${P}, ${e('V')});`);break;
  case'wait':o(`delay(${e('T')});`);break;case'rep':{const i='n'+(r||'');o(`for (int ${i} = 0; ${i} < ${e('N')}; ${i}++) {`);blk('D',r+1);put(s+'}',[x.id],'end');break}
  case'loop':{const i=F(x,'N'),u=F(x,'U'),a=e('A'),z=e('B'),q=e('S','1');o(`for (int ${i} = ${a}; ${i} ${u==='+'?'<=':'>='} ${z}; ${q==='1'?i+u+u:`${i} ${u}= ${q}`}) {`);blk('D');put(s+'}',[x.id],'end');break}
  case'iff':case'ife':o(`if (${e('C','false')}) {`);blk('D');if(x.type==='ife'){put(s+'} else {',[x.id],'else');blk('E')}put(s+'}',[x.id],'end');break;
  case'set':o(`${F(x,'N')} = ${e('V')};`);break;case'add':{const q=e('V','1');o(q==='1'?`${F(x,'N')}++;`:`${F(x,'N')} += ${q};`);break}
  case'sbeg':o(`Serial.begin(${esp||pi?115200:9600});`);break;case'say':o(`Serial.print${F(x,'E')==='1'?'ln':''}("${F(x,'T').replace(/[\\"]/g,'\\$&')}");`);break;case'sayv':o(`Serial.println(${e('V')});`);break;
  case'satt':o(`${sv(P)}.attach(${P}${pi?', 544, 2400':''});`);break;case'swr':o(`${sv(P)}.write(${e('A','90')});`);break;
  case'obeg':if(esp)put(s+'Wire.setPins(21, 22);',ids,'o1');if(pi){put(s+'Wire.setSDA(16);',ids,'o4');put(s+'Wire.setSCL(17);',ids,'o5')}put(s+'oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);',ids);put(s+'oled.setTextColor(SSD1306_WHITE);',ids,'o3');break;case'oclr':o('oled.clearDisplay();');break;case'osz':o(`oled.setTextSize(${F(x,'Z')});`);break;case'ocur':o(`oled.setCursor(${e('X')}, ${e('Y')});`);break;case'otx':o(`oled.print("${esc(F(x,'T'))}");`);break;
  case'oval':o(`oled.print(${e('V')}${isF(at(x,'V'))?', '+F(x,'G'):''});`);break;case'ocir':o(`oled.${F(x,'O')}(${e('X')}, ${e('Y')}, ${e('R')}, ${F(x,'K')});`);break;case'orec':o(`oled.${F(x,'O')}(${e('X')}, ${e('Y')}, ${e('W')}, ${e('H')}, ${F(x,'K')});`);break;case'olin':o(`oled.drawLine(${e('X')}, ${e('Y')}, ${e('W')}, ${e('H')}, SSD1306_WHITE);`);break;case'oshow':o('oled.display();');break;
  case'tbeg':if(esp)o(`analogSetPinAttenuation(${P}, ADC_2_5db);`);break;case'dbeg':o('dht.begin();');break;
  case'wbeg':o(`WiFi.begin("${esc(F(x,'TS'))}", "${esc(F(x,'TP'))}");`);put(s+'while (WiFi.status() != WL_CONNECTED) {',ids,'w1');put(s+'  delay(250);',ids,'w2');put(s+'}',ids,'end');break;case'wip':o('Serial.print("http://");');put(s+'Serial.println(WiFi.localIP());',ids,'w3');break;case'ntp':o('configTime(9 * 3600, 0, "ntp.nict.jp");');break;case'otime':o('oled.printf("%02d:%02d:%02d", now.tm_hour, now.tm_min, now.tm_sec);');break;
  case'won':{let g=false;for(let y=at(x,'D');y;y=y.getNextBlock())if(y.type==='wgo')g=true;o(`server.on("${F(x,'U')}", []() {`);if(!g)put(s+`  String page = "<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width'>";`,[x.id],'p1');blk('D');if(!g)put(s+'  server.send(200, "text/html; charset=utf-8", page);',[x.id],'p2');put(s+'});',[x.id],'end');break}
  case'wtx':o(`page += "<p>${esc(F(x,'T'))}</p>";`);break;case'wval':{const z=e('V');o(`page += "<p>${esc(F(x,'T1'))} " + String(${z}${isF(at(x,'V'))?', '+F(x,'G'):''}) + " ${esc(F(x,'T2'))}</p>";`);break}case'wbtn':o(`page += "<p><a href='${F(x,'U')}'>${esc(F(x,'T'))}</a></p>";`);break;
  case'wgo':o('server.sendHeader("Location", "/");');put(s+'server.send(303);',ids,'g2');break;case'wst':o('server.begin();');break;case'whc':o('server.handleClient();')}}};
 put('void setup() {',[pr.id],'setup');body(at(pr,'S'),1,0);put('}',[pr.id],'end');put('',[]);put('void loop() {',[pr.id],'loop');body(at(pr,'L'),1,0);put('}',[pr.id],'end');return L}
// ---- 行の説明 ----
function why(id,k){const x=ws&&ws.getBlockById(id);if(!x)return'';if(k==='setup')return'{ から } までが、電気が入ったとき、最初に1回だけ動きます。';if(k==='loop')return'{ から } までが、上から順に動き、終わるとまた先頭へ戻ります。';if(k==='inc'||k==='dec'){const u=libOf(x.type),z=LN[u];return k==='inc'?`${u==='tm'?'Wi-Fi':z}の命令を、使えるようにする行です。${z}のブロックを置くと、自動で入ります。`:u==='tm'?'調べた時刻を入れておく箱を作る行です。時刻のブロックを置くと、自動で入ります。':u==='web'?'server という名前の、Webページを配る係を作る行です。80は、Webページでいつも使う番号です。':`${z}に名前を付ける行です。${z}のブロックを置くと、自動で入ります。`+(u==='oled'?'128と64は、画面の横と縦の点の数です。':u==='dht'?'最初の数字は、信号の線をつないだピンです。':'')}if(k==='var')return FL.test(F(x,'N'))?'数を入れておく箱（変数）を作る行です。最初は0が入ります。float は「小数も入る数」の意味です。':'数を入れておく箱（変数）を作る行です。最初は0が入ります。int は「整数」の意味です。';
 const KW={o1:'画面の線が、どのピンにあるかを教えます。21がSDA、22がSCLです。',o4:'画面のSDAの線が、GP16にあると教えます。画面の準備より前に書きます。',o5:'画面のSCLの線が、GP17にあると教えます。',o3:'文字の色を決めます。この画面は1色なので、WHITE が「光る」、BLACK が「消える」です。',w1:'while は「〜の間、くり返す」の意味です。!= は「ちがう」なので、つながるまで待ちます。',w2:'0.25秒待ってから、もう一度調べます。',w3:'WiFi.localIP( ) は、Wi-FiがこのESP32に付けた住所です。',p1:'ページの中身を入れる、文字の箱を作ります。最初の決まり文句は「これはWebページで、日本語を使います。大きさはスマホに合わせます」の意味です。',p2:'できたページを、見に来た人に送ります。200は「うまくいきました」という合図です。',g2:'303は「ほかのページを見てください」という合図です。'};if(KW[k])return KW[k];if(k==='end')return'ここまでが { で始まったまとまりです。';if(k==='else')return'else は「ちがうなら」の意味です。';
 const P=F(x,'P')==='LED_BUILTIN'?'LED_BUILTIN（ボードのLED）':F(x,'P'),N=F(x,'N');switch(x.type){case'ctmp':return'analogReadTemp は、Picoのチップの中にある温度センサーの値（℃）です。部屋の温度より、少し高く出ます。';case'prog':return'setup は最初に1回だけ、loop はずっとくり返します。どのプログラムにも、この2つがあります。';
 case'pmode':return F(x,'M')==='OUTPUT'?`pinMode は、ピンの役目を決める命令です。OUTPUT（出力）は、ピン${P}から電気を出す側にします。`:`pinMode は、ピンの役目を決める命令です。INPUT（入力）は、ピン${P}に届く電気を調べる側にします。`+(F(x,'M')==='INPUT_PULLUP'?'PULLUPを付けると、何もつながっていないときHIGHになります。':F(x,'M')==='INPUT_PULLDOWN'?'PULLDOWNを付けると、何もつながっていないときLOWになります。':'');
 case'dw':return`digitalWrite は、ピン${P}の電気を切りかえる命令です。HIGHで${esp||xi||pi?'3.3V':'5V'}が出て、LOWで0Vになります。`;case'pwmset':return`ledcAttach は、ピン${P}を明るさ用に準備します。1000は1秒に点滅する回数、8は細かさ（0〜255）です。`;case'pwm':return`${esp?'ledcWrite':'analogWrite'} は、速い点滅で明るさを変える命令です。0で消え、255でいちばん明るくなります。`;
 case'hl':return'HIGHは電気がある状態、LOWは0Vの状態です。';case'dr':return`digitalRead は、ピン${P}に電気が来ているかを調べます。答えは HIGH か LOW です。`;case'ar':return`analogRead は、ピン${P}の電圧を 0〜${esp?4095:1023} の数で読みます。`;
 case'wait':return'delay は、その時間だけ待つ命令です。1000で1秒です。';case'rep':return'for は、{ } の中を決めた回数だけくり返します。n++ は「1増やす」の意味です。';case'loop':return`for は、${N} の数を少しずつ変えながら { } の中をくり返します。`;case'iff':case'ife':return'if は「もし」です。( ) の中が正しいときだけ、{ } の中が動きます。';
 case'cmp':return'2つをくらべます。「同じか」は = を2つ書きます。= が1つだと「入れる」の意味になります。';case'and':return'&& は「両方とも」、|| は「どちらか」の意味です。';case'not':return'! は反対にする記号です。オンならオフ、オフならオンになります。';case'num':return'数字です。クリックすると書きかえられます。';case'cal':return'計算します。かけ算は *、割り算は / と書きます。';case'map':return'map は、数の範囲を合わせる命令です。真ん中の数は、真ん中の数に直ります。';case'rnd':return'random は、でたらめな数を作ります。2つ目の数はふくまれないので、1大きく書きます。';
 case'set':return`= は「右の値を、左の ${N} に入れる」という意味です。`;case'add':return`${N} に入っている数を増やします。`;case'get':return`${N} に、いま入っている値を使います。`;case'sbeg':return`Serial.begin は、パソコンと話す準備です。${esp||pi?115200:9600} は話す速さで、シリアルモニタの数字と合わせます。`;case'say':return'Serial.print は、" " の中の文字をパソコンに送ります。ln が付くと、最後に改行します。';case'sayv':return'Serial.println は、値をパソコンに送って改行します。';case'satt':return`attach は、サーボの信号の線がピン${P}にある、と教える命令です。`+(pi?'544と2400は、0度と180度の信号の長さ（マイクロ秒）です。Picoでは、書かないと半分くらいしか動きません。':'');case'swr':return'write は、サーボをその角度（0〜180度）まで動かします。';
 case'obeg':return'oled.begin は、画面を使えるようにする命令です。0x3C は、この画面の住所（アドレス）です。';case'oclr':return'clearDisplay は、見えない下書きを全部消します。前の絵が残らないように、描く前に使います。';case'osz':return'setTextSize は文字の大きさです。1文字は、大きさ1で横6×縦8の点を使います。';case'ocur':return'setCursor は書き始める場所です。左上が 0, 0 で、右へ行くほど横が、下へ行くほど縦が大きくなります。';case'otx':return'oled.print は、下書きに文字を書きます。出せるのは、英語・数字・記号だけです。';case'oval':return'oled.print は、下書きに値を書きます。最後の数字は、小数を何けたまで出すかです。';
 case'ocir':case'orec':case'olin':return'下書きに形を描きます。( ) の中は、場所・大きさ・色の順です。画面の広さは、横128、縦64です。';case'oshow':return'display は、下書きをまとめて画面に出します。これを忘れると、何も出ません。';case'otime':return'%02d は「2けたの数字で書く」の意味です。時・分・秒が、順番に入ります。';
 case'tbeg':return'低い電圧を、細かく読めるようにする設定です。このセンサーの電圧は、部屋の温度で0.7V前後です。';case'temp':return`センサーの電圧から温度を計算します。0度で500mV、1度で10mV増えるので、500を引いて10で割ります。`;case'dbeg':return'dht.begin は、温湿度センサーを使う準備です。';case'dval':return'温湿度センサーに聞いた値です。新しい値になるのは、2秒に1回くらいです。';
 case'wbeg':return'WiFi.begin は、Wi-Fiにつなぐ命令です。アプリの中のWi-Fiなので、本物では、使うWi-Fiの名前とパスワードに書きかえます。';case'wip':return'ページの住所を、パソコンに送ります。スマホで開くときに使います。';case'ntp':return'configTime は、時刻を配っている所に聞いて時計を合わせます。9 * 3600 は、日本が世界の基準より9時間進んでいるという意味です。';case'now':return'getLocalTime は、今の時刻を now という箱に入れます。まだ分からないときは「ちがう」になります。';
 case'won':return`server.on は、だれかが ${F(x,'U')} というページを開いたとき、{ } の中を動かす、という約束です。`;case'wtx':case'wval':return'+= は「後ろに付け足す」の意味です。<p> と </p> は、1つの段落を表す印です。';case'wbtn':return`<a href='${F(x,'U')}'> は、押すと ${F(x,'U')} を開く、という印です。`;case'wgo':return'Location は「次に見る場所」です。最初のページへ戻します。';case'wst':return'server.begin で、ページを配り始めます。';case'whc':return'handleClient は、見に来た人がいるかを調べて、答えます。loop の中で、何度も動かします。'}return''}
// ---- 見本とくらべて、次に置くブロックを決める ----
const seq=x=>{const a=[];for(;x;x=x.getNextBlock())a.push(x);return a};
function diff(sam,pa,slot,name){const L=seq(at(pa,slot));let pv=null;for(let i=0;i<sam.length;i++){const s=sam[i],u=L[i],w={pa,slot,pv,name};if(!u||u.type!==s.type)return{...w,s};for(const k in s.fields||{})if(k[0]!=='T'&&F(u,k)!==s.fields[k])return{...w,s,u,k,v:s.fields[k]};
  for(const k in s.inputs||{}){const y=s.inputs[k];if(Array.isArray(y)){const r=diff(y,u,k,k==='E'?'「ちがうなら」の中':u.type==='rep'||u.type==='loop'?'くり返しの中':u.type==='won'?`「ページ ${F(u,'U')} が開かれたら」の中`:'「もし」の中');if(r)return r}else{const r=vdiff(y,u,k);if(r)return{...w,s,...r}}}pv=u}return null}
function vdiff(y,u,k){const s=y.block||y.shadow,c=at(u,k);if(s.type==='num')return c?null:{vu:u,vk:k,y};if(!c||c.type!==s.type)return{vu:u,vk:k,y};for(const f in s.fields||{})if(F(c,f)!==s.fields[f])return{u:c,k:f,v:s.fields[f]};for(const f in s.inputs||{}){const r=vdiff(s.inputs[f],c,f);if(r)return r}return null}
const next=id=>{const s=SAM[id],p=ws&&ws.getBlocksByType('prog')[0];return s&&p?diff(s[0],p,'S','「最初に1回だけ」の中')||diff(s[1],p,'L','「ずっとくり返す」の中'):null};
const label=s=>{const t=ws.newBlock?null:null;const x=B.serialization.blocks.append(bare(s),hid());const r=x.toString().replace(/\s+/g,' ');x.dispose();return r};let hw=null;const hid=()=>hw||(hw=new B.Workspace());
const cat=t=>{const p=PAL().find(c=>c[2].some(x=>x.type===t));return p?{n:p[0],c:C[p[1]]}:{n:'',c:'#666'}};
function hint(id){const d=next(id);if(!d)return null;if(d.vu){const s=d.y.block||d.y.shadow;return{...cat(s.type),t:label(s),to:`「${label(d.s).slice(0,24)}」の空いている所`}}if(d.u)return{fix:1,t:d.u.toString().replace(/\s+/g,' '),to:String((d.u.getField(d.k).getOptions?d.u.getField(d.k).getOptions().find(o=>o[1]===d.v)||[d.v]:[d.v])[0])};return{...cat(d.s.type),t:label(d.s),to:d.name}}
// 次のブロックを1個、代わりに置く（お手本もこれを使う）
function step(id){const d=next(id);if(!d)return false;B.Events.setGroup(true);try{if(d.vu){const s=d.y.block;const c=at(d.vu,d.vk);if(!s){if(c)c.dispose(false);const con=d.vu.getInput(d.vk).connection;con.setShadowState(d.y.shadow)}else{const x=B.serialization.blocks.append(full(s),ws,{recordUndo:true});d.vu.getInput(d.vk).connection.connect(x.outputConnection);if(c&&!c.isDisposed()&&!c.isShadow())c.dispose(false)}}else if(d.u)d.u.setFieldValue(d.v,d.k);else{const x=B.serialization.blocks.append(bare(d.s),ws,{recordUndo:true});(d.pv?d.pv.nextConnection:d.pa.getInput(d.slot).connection).connect(x.previousConnection)}}finally{B.Events.setGroup(false)}return true}
// ---- 読み込みと画面 ----
const js=u=>new Promise((r,j)=>{const s=document.createElement('script');s.src=CDN+u;s.onload=r;s.onerror=()=>{s.remove();j(new Error(u))};document.head.append(s)});
function lib(){return wait||(wait=(async()=>{for(const u of['blockly_compressed.js','blocks_compressed.js','msg/ja.js'])await js(u);B=window.Blockly;for(const k in DEF)B.Blocks[k]={init(){this.jsonInit(DEF[k]())}}})().catch(e=>{wait=null;throw e}))}
const tbox=()=>({kind:'categoryToolbox',contents:PAL().map(([name,c,l])=>({kind:'category',name,colour:C[c],contents:l.map(x=>({kind:'block',...full(x)}))}))});
async function init(el,o){box=el;cb=o;await lib();if(ws)return;B.setParentContainer(el.parentNode);ws=B.inject(el,{renderer:'zelos',toolbox:tbox(),media:CDN+'media/',sounds:false,trashcan:true,zoom:{controls:true,wheel:false,startScale:.72,minScale:.4,maxScale:1.4,scaleSpeed:1.15},move:{scrollbars:true,drag:true,wheel:true}});
 ws.addChangeListener(e=>{if(busy)return;if(e.type===B.Events.SELECTED){cb.sel(e.newElementId||null);return}if(e.isUiEvent||ws.isDragging())return;cb.change()});new ResizeObserver(()=>{if(el.offsetWidth)B.svgResize(ws)}).observe(el)}
const EMPT=()=>pack([],[]);
// e＝0 Nano、1 ESP32、2 XIAO、3 Pico
const setK=e=>{const a=e===2,b=e===1,d=e===3,c=a!==xi||b!==esp||d!==pi;xi=a;esp=b;pi=d;return c};
function load(j,e){busy=true;const c=setK(e);if(c)ws.updateToolbox(tbox());B.Events.disable();try{try{B.serialization.workspaces.load(j||EMPT(),ws);if(ws.getBlocksByType('prog').length!==1)throw 0}catch(x){ws.clear();B.serialization.workspaces.load(EMPT(),ws)}}finally{B.Events.enable();busy=false}ws.clearUndo();B.svgResize(ws);ws.scroll(0,0)}
const lay=e=>{if(ws&&setK(e))ws.updateToolbox(tbox())};
return{init,load,gen,why,hint,step,SAM,EMPT,lay,sample:id=>pack(...SAM[id]),save:()=>B.serialization.workspaces.save(ws),pick:id=>{const x=ws.getBlockById(id);if(x){B.common.setSelected(x);ws.centerOnBlock(id,true)}},hide:()=>{if(B)B.hideChaff()},get ws(){return ws},get on(){return!!ws},loose:()=>ws?ws.getTopBlocks(false).filter(x=>x.type!=='prog').length:0}})();
