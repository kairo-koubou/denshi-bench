// レーザー加工の課題：名札／試し切りで速さを決める／回路が入る木の箱。条件を全部満たして、加工機で切り出すと「できた」になる
window.LQ=(()=>{
const KEY='laserQuiz',$=s=>document.querySelector(s),fx=(v,n=1)=>String(Math.round(v*10**n)/10**n),hyp=Math.hypot;
let S={done:{},work:{},cur:null,keep:null};try{Object.assign(S,JSON.parse(localStorage[KEY]||'{}'));S.done??={};S.work??={}}catch(e){}
const put=()=>{try{localStorage[KEY]=JSON.stringify(S);return true}catch(e){return false}};
// 作業机の、今の基板の大きさ（パソコンを使うときに、作業机が書いておく）
const board=()=>{try{const b=JSON.parse(localStorage.benchBox||'null');if(b&&b.w>0&&b.d>0&&b.h>0)return b}catch(e){}return{w:83,d:55,h:30,n:'ブレッドボード'}};
// ---- 形を調べる ----
const loops=q=>Lz.shape(q).filter(l=>l.c).sort((a,b)=>Math.abs(Lz.area(b.p))-Math.abs(Lz.area(a.p))),poly=q=>loops(q)[0],box=q=>{const b=Lz.bounds(Lz.shape(q));return[b[2]-b[0],b[3]-b[1]]};
const inn=(q,P)=>Lz.shape(q).every(l=>l.p.every(p=>Lz.inP(P,p)));
const seg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],L=x*x+y*y,u=L?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/L)):0;return hyp(a[0]+x*u-p[0],a[1]+y*u-p[1])},gap=(A,B)=>{let d=1e9;for(const[P,Q]of[[A,B],[B,A]])for(const p of P)for(let i=0;i<Q.length;i++)d=Math.min(d,seg(p,Q[i],Q[(i+1)%Q.length]));return d};
// 角の丸み：線にそって2mm進む間に、どれだけ向きが変わるか。半径3mmなら約38度、とがった角なら1か所で大きく変わる
const round=P=>{const n=P.length,E=P.map((p,i)=>[P[(i+1)%n][0]-p[0],P[(i+1)%n][1]-p[1]]),A=E.map(e=>Math.atan2(e[1],e[0])),T=A.map((a,i)=>{const d=a-A[(i+n-1)%n];return Math.atan2(Math.sin(d),Math.cos(d))});let m=0;for(let i=0;i<n;i++)for(let j=0,s=0,l=0;j<n&&l<=2;j++){const k=(i+j)%n;s+=T[k];m=Math.max(m,Math.abs(s));l+=hyp(...E[k])}return m<.95};
const cuts=D=>D.items.filter(q=>q.op==='cut'&&poly(q)),big=D=>cuts(D).filter(q=>!q.bx&&q.txt==null).sort((a,b)=>box(b)[0]*box(b)[1]-box(a)[0]*box(a)[1])[0];
// できた箱（5枚とも板にある物）
const caseOf=D=>{for(const id in D.boxes){const g={};for(const q of D.items)if(q.bx&&String(q.bx.b)===id&&q.op==='cut')g[q.bx.r]=q;if(['front','back','left','right','bottom'].every(k=>g[k]))return{o:D.boxes[id],g}}return null};
const same=(D,t)=>{const s=Lz.setOf(D).cut;return!!t&&t.v===s.v&&t.p===s.p&&t.n===s.n&&t.on===(D.kon!==false)};
// ---- 課題。chk：[条件, できたか, 今のようす] ----
const L=[
{id:'tag',t:'名札を作る',s:'まわりを切って、名前を彫ります。',lv:1,D:()=>({mat:'ply',t:3,bw:300,bh:200,pw:60}),
 why:'かばんや鍵に付ける、木の名札です。まわりを切り、名前を彫り、ひもを通す穴を開けます。',
 chk:D=>{const o=big(D),b=o&&box(o),P=o&&poly(o).p,h=o&&[...cuts(D).filter(q=>q!==o&&q.k!=='rect'&&q.txt==null&&inn(q,P)).map(q=>poly(q).p),...loops(o).slice(1).map(l=>l.p)].map(p=>[p,Lz.bounds([{p}])]).filter(([,b])=>[b[2]-b[0],b[3]-b[1]].every(v=>v>=3.95&&v<=8.05)).map(([p])=>[p,gap(p,P)]).sort((a,b)=>b[1]-a[1])[0],g=h&&h[1];
  return[['外側の形を「切る」で作る',!!b&&b[0]>=60&&b[0]<=100&&b[1]>=25&&b[1]<=60,'横60〜100mm、縦25〜60mm'+(b?`。今は ${fx(b[0])}×${fx(b[1])}mm`:'')],
   ['角を、3mm以上の半径で丸くする',!!o&&(o.k==='ell'||(o.k==='rect'?o.r>=3:round(P))),o&&o.k==='rect'?`今は ${fx(o.r||0)}mm`:''],
   ['名前を彫る',!!o&&D.items.some(q=>q.txt!=null&&q.op!=='cut'&&inn(q,P)),'文字は、外側の形の中に置きます'],
   ['ひもを通す穴を開ける',!!h,'直径4〜8mm'],
   ['穴とふちの間を、3mm以上あける',!!h&&g>=2.995,h?`今は ${fx(g)}mm`:'板の厚みより細い所は、折れやすいです']]},
 tip:'<b>四角形</b>を描くと、上に「幅」「高さ」「角の丸み」が出ます。数字を入れて直します。名前は<b>文字</b>で置きます。穴は<b>円</b>を描き、下の<b>切る</b>を選びます。',
 end:'穴とふちの間や、文字のまわりは、板の厚みより細くしないのが目安です。細いと、引っぱったときに折れます。'},
{id:'speed',t:'試し切りで、速さを決める',s:'初めての板で、きれいに切れる速さを見つけます。',lv:2,lock:1,D:()=>({mat:'mdf',t:5.5,bw:300,bh:200,pw:40,kon:false,set:{cut:{v:12,p:90,n:1}},items:[{id:1,k:'rect',r:0,x:150,y:100,w:40,h:40,a:0,op:'cut'}],nid:2}),
 why:'初めて使う厚い板です。おすすめの速さは、分かりません。端材で試し切りをくり返して、きれいに切れる速さと、切り幅を見つけます。',
 chk:D=>{const t=(S.work.speed||{}).test,s=same(D,t),n=t?s?'':'設定を変えたので、もう一度試します':'試すと分かります';
  return[['端材で試し切りをする',!!t,t?`今まで ${t.c}回`:'右の「切る」の設定に、ボタンがあります'],
   ['下まで切れる',s&&t.ok,n||(t.ok?'':`${fx(t.d)}mmの深さで止まりました`)],
   ['切り口をこがさない',s&&t.ok&&!t.b,n||(t.ok?t.b?'こげました':'':'まだ切れていません')],
   ['20mmの四角が、20.00mmに切れる',s&&t.ok&&Math.abs(t.g-20)<.005,n||(t.ok?`ノギスでは ${t.g.toFixed(2)}mm`:'まだ切れていません')]]},
 tip:'右の<b>切る</b>を押すと、速さと、試し切りのボタンが出ます。下まで切れないときは、速さを下げます。こげるときは、上げます。20.00mmより小さいのは、レーザーが焼き切った幅のせいです。「切り幅の分だけ、外へずらす」で直せます。',
 end:'この板の速さと切り幅が分かりました。本物でも、板を変えるたびに、端材で試してから切ります。結果を書いておくと、次から早く始められます。'},
{id:'case',t:'回路が入る木の箱',s:'作業机の基板を入れて、ふたを閉められる箱です。',lv:2,D:()=>({mat:'ply',t:3,bw:450,bh:300,pw:60}),
 why:'作業机の基板を入れる箱を、木の板で作ります。でこぼこを組み合わせるので、ねじは使いません。',
 chk:D=>{const n=board(),c=caseOf(D),o=c&&c.o,H=n.h+5+(o&&o.lid?D.t:0),q=c&&poly(c.g.left).p,f=c&&poly(c.g.front).p,h=c&&cuts(D).filter(k=>!k.bx&&k.txt==null&&inn(k,q)).map(box).sort((a,b)=>b[0]*b[1]-a[0]*a[1])[0];
  return[['箱を作る',!!c,'左の「箱」で作れます'],
   [`今の${n.n}が入る`,!!c&&o.w>=n.w+1&&o.d>=n.d+1,`中の横${n.w+1}mm、奥行き${n.d+1}mm以上`+(o?`。今は ${fx(o.w)}×${fx(o.d)}mm`:'')],
   ['部品の上に、5mm以上のゆとりがある',!!c&&o.h>=H,`中の高さ${H}mm以上`+(o?`。今は ${fx(o.h)}mm`:'')],
   ['のせるふたを付ける',!!c&&!!c.g.lid,''],
   ['左の板に、線を通す穴を開ける',!!h&&h[0]>=7.995&&h[1]>=4.995,'横8mm、縦5mm以上'+(h?`。今は ${fx(h[0])}×${fx(h[1])}mm`:'')],
   ['前の板に、名前を彫る',!!c&&D.items.some(k=>k.txt!=null&&k.op!=='cut'&&inn(k,f)),'']]},
 tip:'<b>箱</b>の窓に、「今の基板が入る大きさ」のボタンがあります。「のせるふたも作る」もオンにします。穴と文字は、並んだ板の上に重ねて置きます。板の左上に、名前が書いてあります。',
 end:'作業マットに持っていくと、基板を入れて、ふたを閉められます。電池やUSBの線は、左の穴を通ります。'},
{id:'car',t:'ラジコンの土台',s:'サーボと基板と電池をのせる、板1枚の車体です。',lv:2,D:()=>({mat:'ply',t:3,bw:300,bh:200,pw:60}),
 why:'ラジコンの車体になる板です。下にサーボとキャスター、上に回路と電池が付きます。板の右が、車の前になります。',
 chk:D=>{const o=big(D),b=o&&box(o),P=o&&poly(o).p,B=o&&Lz.bounds([{p:P}]),cx=B&&(B[0]+B[2])/2,cy=B&&(B[1]+B[3])/2,H=!o?[]:[...cuts(D).filter(q=>q!==o&&q.txt==null&&inn(q,P)).map(q=>poly(q).p),...loops(o).slice(1).map(l=>l.p)].map(p=>{const h=Lz.bounds([{p}]);return{x:(h[0]+h[2])/2-cx,y:(h[1]+h[3])/2-cy,w:h[2]-h[0],h:h[3]-h[1]}}),wire=s=>H.some(h=>h.y*s>=12&&h.y*s<=44&&h.x>=-40&&h.x<=0&&Math.min(h.w,h.h)>=5.95&&Math.max(h.w,h.h)>=7.95),W=[wire(1),wire(-1)].filter(v=>v).length,s=H.filter(h=>h.w>=2.95&&h.w<=3.65&&Math.abs(h.w-h.h)<.2&&h.x<-40&&Math.abs(h.y)<=22);let g=null;for(const a of s)for(const c of s)if(a!==c){const d=hyp(a.x-c.x,a.y-c.y);if(g==null||Math.abs(d-20)<Math.abs(g-20))g=d}
  return[['外側の形を「切る」で作る',!!b&&b[0]>=160&&b[0]<=200&&b[1]>=90&&b[1]<=120,'横160〜200mm、縦90〜120mm'+(b?`。今は ${fx(b[0])}×${fx(b[1])}mm`:'')],
   ['角を、5mm以上の半径で丸くする',!!o&&(o.k==='rect'?o.r>=5:o.k==='ell'||round(P)),o&&o.k==='rect'?`今は ${fx(o.r||0)}mm`:'ぶつかったときに、壁や足を傷つけません'],
   ['サーボの線を通す穴を、上と下に1つずつ開ける',W>1,'6×8mm以上。まん中か、それより左に40mmまで。上下のまん中から12mm以上はなします'+(W===1?'。今は1つです':'')],
   ['左のはしの近くに、キャスターのねじ穴を2つ開ける',g!=null&&Math.abs(g-20)<=.3,'直径3〜3.6mm、間は20mm'+(g!=null?`。今の間は ${fx(g)}mm`:'')]]},
 tip:'<b>四角形</b>は、幅170、高さ100、角の丸み8にします。穴の場所は、上の「中心X」「中心Y」の数字で決めます。キャスターの穴は、上下に10mmずつはなすと、間が20mmになります。2つ目は、1つ目を<b>複製</b>すると早くできます。',
 end:'角を丸くすると、ぶつかったときに、当たる力が1か所に集まりません。穴の場所は、のせる部品を先に決めてから考えます。'}];
const star=n=>'★★★☆☆☆'.slice(3-n,6-n),of=id=>L.find(q=>q.id===id);
let on=of(S.cur)||null,late=0;
// ---- レーザー加工のソフトの中で使う ----
const now=()=>on?on.chk(lz.D):[],all=()=>on&&now().every(c=>c[1]);
function open(id){const q=of(id);if(!q)return list();if(on&&on.id===id)return lz.ui();stash();
 // 自分の作りかけを先に書いておく。書けないときは、消えないように、課題を始めない
 if(!on){S.keep=lz.state();if(!put()){S.keep=null;return lz.say('保存できる場所が足りないので、課題を始められません。絵や写真を減らすか、使わない部品を消します。',7000)}}
 on=q;late=0;S.cur=id;const w=S.work[id];if(w&&w.D)lz.swap(w);else{const{nid,...d}=q.D();S.work[id]={...w};lz.swap({D:d,nid:nid||1})}put();lz.fit()}
function stash(){if(!on)return;S.work[on.id]={...S.work[on.id],...lz.state()};put()}
function quit(){if(!on)return;stash();const k=S.keep;on=null;S.cur=null;S.keep=null;put();lz.swap(k||{});lz.fit()}
function redo(){const id=on.id;delete S.work[id];const{nid,...d}=on.D();S.work[id]={};late=0;lz.swap({D:d,nid:nid||1});put();lz.fit()}
// 試し切りの結果を覚える
function tested(D,j,g){if(!on)return;const s=Lz.setOf(D).cut,w=S.work[on.id]||(S.work[on.id]={});w.test={v:s.v,p:s.p,n:s.n,on:D.kon!==false,ok:j.ok,b:j.burn,d:j.depth,g,c:((w.test||{}).c||0)+1};put()}
function panel(C,small,flip){const q=on,c=now(),ok=c.every(x=>x[1]);C.classList.add('qz');C.innerHTML=`<h2><span>課題　<i>${star(q.lv)}</i>${S.done[q.id]?'　できました':''}</span><button data-s>${small?'ひらく':'小さくする'}</button></h2><strong>${q.t}${small?`　${c.filter(x=>x[1]).length} / ${c.length}`:''}</strong>`+(small?'':`<p>${q.why}</p><ul>${c.map(x=>`<li class="${x[1]?'y':''}">${x[0]}${x[2]?`<small>${x[2]}</small>`:''}</li>`).join('')}</ul>${late?`<p class="tp">${q.tip}</p>`:''}${ok?'<p class="good">条件を、全部満たしました。右下の「加工機に送る」で切り出します。</p>':''}<div class="r">${late||ok?'':'<button data-q="tip">ヒント</button>'}<button data-q="redo">始めから</button><button data-q="quit">課題をやめる</button></div>`);C.querySelector('[data-s]').onclick=flip;C.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const k=b.dataset.q;if(k==='tip'){late=1;lz.ui()}else if(k==='quit')quit();else lz.dlg('始めからやり直す','<p>この課題で作った形を消して、始めの板に戻しますか？</p>',[['やめる'],['始めに戻す',redo,'p']])});return ok}
const card=q=>`<button data-l="${q.id}"><b>${q.t}</b><i>${star(q.lv)}</i><small>${S.done[q.id]?'できました':S.work[q.id]&&S.work[q.id].D&&S.work[q.id].D.items.length?'作りかけ':q.s}</small></button>`;
function list(){stash();const B=lz.dlg('課題',`<p style="margin-top:0">条件に合う形を作って、加工機で切り出します。今の作りかけは、別に残ります。</p><div class="ql">${L.map(card).join('')}</div>`,[['閉じる']]);B.onclick=e=>{const b=e.target.closest('[data-l]');if(b){$('#dg').close();open(b.dataset.l)}}}
// 加工機に送るときに、いっしょに渡す。加工機の画面では win で「できた」にする
const job=()=>on?{id:on.id,ok:all()}:null;
function win(j){const q=j&&of(j.id);if(!q||!j.ok)return null;S.done[q.id]=1;put();return q}
const start=h=>{const m=/^quiz(?:=(\w+))?$/.exec(h||'');if(!m)return false;m[1]&&of(m[1])?open(m[1]):list();return true};
const fresh=D=>same(D,(S.work.speed||{}).test);// 今の設定で、もう試したか
return{L,get S(){return S},get on(){return on},fresh,board,open,quit,list,tested,panel,job,win,start,now,all}})();
