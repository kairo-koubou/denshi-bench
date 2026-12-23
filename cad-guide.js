// ボタンの並び・説明・目的検索・案内。並びと名前はFusionに近づけ、絵は自作。
const IC={
 sketch:'<path d="M4 22V6h16" fill="none" stroke="#6b7780" stroke-width="2"/><rect x="8" y="10" width="12" height="9" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="1.6"/><path d="M17 21l8-9 2 2-8 9-3 1z" fill="#f0a030" stroke="#7a4a00"/>',
 extrude:'<path d="M5 20l9 4 10-4-9-4z" fill="#cfe5f7" stroke="#0a6ebd"/><path d="M5 12l9 4 10-4-9-4zM5 12v8M14 16v8M24 12v8" fill="#9fcbee" stroke="#0a6ebd" stroke-width="1.4"/><path d="M14.500 9V1M11 4.500L14.500 1 18 4.500" stroke="#e07800" stroke-width="2" fill="none"/>',
 revolve:'<path d="M14 3v22" stroke="#6b7780" stroke-dasharray="3 2"/><path d="M16 7h7v12h-7z" fill="#9fcbee" stroke="#0a6ebd"/><path d="M7 21c4 4 12 4 16 0" stroke="#e07800" stroke-width="2" fill="none"/>',
 hole:'<path d="M3 11l11 5 11-5-11-5zM3 11v8l11 5 11-5v-8" fill="#9fcbee" stroke="#0a6ebd" stroke-width="1.4"/><ellipse cx="14" cy="11" rx="4.500" ry="2.200" fill="#23415a"/>',
 press:'<path d="M4 15h20v8H4z" fill="#9fcbee" stroke="#0a6ebd"/><path d="M14 13V3M10 6.500L14 3l4 3.500" stroke="#e07800" stroke-width="2" fill="none"/>',
 fillet:'<path d="M4 24V13A9 9 0 0 1 13 4h11v20z" fill="#9fcbee" stroke="#0a6ebd" stroke-width="1.4"/><path d="M4 13A9 9 0 0 1 13 4" stroke="#e07800" stroke-width="3" fill="none"/>',
 shell:'<path d="M4 6h20v18H4z" fill="#9fcbee" stroke="#0a6ebd"/><path d="M8 6h12v14H8z" fill="#fff" stroke="#0a6ebd"/>',
 plane:'<path d="M3 20l8-6h14l-8 6zM3 12l8-6h14l-8 6z" fill="#ffdca8" stroke="#b36b00"/>',
 measure:'<path d="M3 17L17 3l8 8L11 25z" fill="#ffe9a8" stroke="#8a6d00"/><path d="M7 13l3 3M10 10l2 2M13 7l3 3" stroke="#8a6d00"/>',
 line:'<path d="M5 23L23 5" stroke="#0a6ebd" stroke-width="2"/><circle cx="5" cy="23" r="2.500" fill="#e07800"/><circle cx="23" cy="5" r="2.500" fill="#e07800"/>',
 rect:'<rect x="4" y="7" width="20" height="14" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="2"/><circle cx="4" cy="21" r="2.500" fill="#e07800"/><circle cx="24" cy="7" r="2.500" fill="#e07800"/>',
 circle:'<circle cx="14" cy="14" r="10" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="2"/><circle cx="14" cy="14" r="2.500" fill="#e07800"/>',
 arc:'<path d="M4 21A12 12 0 0 1 24 21" fill="none" stroke="#0a6ebd" stroke-width="2"/>',
 dim:'<path d="M4 9v14M24 9v14M4 13h20" stroke="#23292e" stroke-width="1.600"/><text x="14" y="10" font-size="10" text-anchor="middle" fill="#0a6ebd" font-weight="700">10</text>',
 trim:'<path d="M4 14h8M17 14h7" stroke="#0a6ebd" stroke-width="2"/><path d="M12 5l5 18M17 5l-5 18" stroke="#e07800" stroke-width="1.600"/>'};
const svg=k=>`<svg viewBox="0 0 28 28" aria-hidden="true">${IC[k]}</svg>`;
// k:操作, n:名前, i:絵, s:ショートカット, d:説明。kが無い物は、場所だけ覚えるための薄いボタン
const BAR={solid:[['作成',[
  {k:'sketch',n:'スケッチを作成',i:'sketch',d:'立体の元になる平らな絵を描きます。最初に、描く面を選びます。'},
  {k:'extrude',n:'押し出し',i:'extrude',s:'E',d:'スケッチの形を、まっすぐ伸ばして立体にします。立体をけずることもできます。'},
  {n:'回転',i:'revolve',d:'形をぐるっと回して、コップのような立体にします。'},
  {k:'hole',n:'穴',i:'hole',s:'H',d:'立体の面に、丸い穴をあけます。ねじの穴などに使います。'}]],
 ['修正',[{n:'プレス/プル',i:'press',s:'Q',d:'面を引っぱったり押したりして、大きさを変えます。'},
  {k:'fillet',n:'フィレット',i:'fillet',s:'F',d:'とがった角を丸くします。手ざわりがよくなり、割れにくくもなります。'},
  {n:'シェル',i:'shell',d:'中をくり抜いて、同じ厚みの箱にします。'}]],
 ['構築',[{n:'オフセット平面',i:'plane',d:'絵を描くための面を、はなれた所に作ります。'}]],
 ['検査',[{n:'計測',i:'measure',s:'I',d:'長さや角度を測ります。'}]]],
sketch:[['作成',[
  {n:'線分',i:'line',s:'L',d:'まっすぐな線を引きます。'},
  {k:'rect',n:'長方形',i:'rect',s:'R',d:'向かい合う2つの角をクリックして、四角を描きます。'},
  {k:'circle',n:'円',i:'circle',s:'C',d:'中心をクリックしてから広げて、円を描きます。'},
  {n:'円弧',i:'arc',d:'円の一部を描きます。'},
  {k:'dim',n:'スケッチ寸法',i:'dim',s:'D',d:'描いた線をクリックして、長さを数字で決めます。'}]],
 ['修正',[{n:'トリム',i:'trim',s:'T',d:'いらない線を切り取ります。'}]]]};
const box=(h,t='')=>`<path d="M60 ${62-h}l70-20 70 20-70 20z" fill="#b9dbf5" stroke="#0a6ebd"/><path d="M60 ${62-h}v${h}l70 20 70-20v-${h}l-70 20z" fill="#86bbe5" stroke="#0a6ebd"/>${t}`;
const flat='<path d="M60 62l70-20 70 20-70 20z" fill="#cfe5f7" stroke="#0a6ebd"/>';
const BA={sketch:[flat.replace('#cfe5f7','#ffe6c2').replace('#0a6ebd','#b36b00'),flat.replace('#cfe5f7','#ffe6c2').replace('#0a6ebd','#b36b00')+'<path d="M95 62l35-10 35 10-35 10z" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="2"/>'],
 extrude:[flat,box(28)],hole:[box(22),box(22,'<ellipse cx="130" cy="40" rx="18" ry="6" fill="#23415a"/>')],
 fillet:['<path d="M70 82V12h120v70z" fill="#b9dbf5" stroke="#0a6ebd" stroke-width="2"/>','<path d="M70 82V42a30 30 0 0 1 30-30h60a30 30 0 0 1 30 30v40z" fill="#b9dbf5" stroke="#0a6ebd" stroke-width="2"/>'],
 rect:['<circle cx="80" cy="74" r="5" fill="#e07800"/>','<path d="M80 18h100v56H80z" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="2"/><circle cx="80" cy="74" r="5" fill="#e07800"/><circle cx="180" cy="18" r="5" fill="#e07800"/>'],
 circle:['<circle cx="130" cy="46" r="5" fill="#e07800"/>','<circle cx="130" cy="46" r="36" fill="#cfe5f7" stroke="#0a6ebd" stroke-width="2"/><circle cx="130" cy="46" r="5" fill="#e07800"/>'],
 dim:['<path d="M70 60h120" stroke="#0a6ebd" stroke-width="3"/><text x="130" y="40" text-anchor="middle" font-size="18">?</text>','<path d="M70 60h120" stroke="#0a6ebd" stroke-width="3"/><path d="M70 34v20M190 34v20M70 42h120" stroke="#23292e"/><text x="130" y="36" text-anchor="middle" font-size="18" fill="#0a6ebd">60</text>']};
// 目的 → ボタンの場所
const WANT=[['絵 描く 始める 最初 形 面 スケッチ','sketch','形を描き始めたい'],['四角 長方形 板 箱','rect','四角を描きたい'],['丸 円 まる','circle','丸を描きたい'],['大きさ 寸法 長さ 数字 サイズ 変える','dim','長さを数字で決めたい'],['厚み 立体 高さ 伸ばす 押し出し 箱 板','extrude','厚みをつけて立体にしたい'],['けずる くり抜く へこ 溝 切り取る 窓','extrude','立体をけずりたい、へこませたい（操作で「切り取り」を選ぶ）'],['穴 ねじ ネジ 貫通 あける','hole','穴をあけたい'],['角 丸める 丸く 安全 フィレット とがった','fillet','角を丸くしたい'],['印刷 3dプリンタ プリンタ 保存 stl','file:out','3Dプリンタで印刷したい'],['fusion 保存 step cad 続き','file:out','Fusionで続きを作りたい'],['戻す 間違えた やめる 消す','undo','1つ前に戻したい']];
// はじめての部品：ok=できたか、glow=光らせる所、say=説明
const NAVP={rot:'<path d="M8 20a11 6 0 1 0 6-9" fill="none" stroke="#e07800" stroke-width="2.500"/><path d="M10 8l4 3-4 4" fill="none" stroke="#e07800" stroke-width="2.500"/>',zoom:'<circle cx="12" cy="12" r="7" fill="none" stroke="#0a6ebd" stroke-width="2.500"/><path d="M17 17l7 7M9 12h6M12 9v6" stroke="#0a6ebd" stroke-width="2.500"/>',pan:'<path d="M14 3v22M3 14h22M11 6l3-3 3 3M11 22l3 3 3-3M6 11l-3 3 3 3M22 11l3 3-3 3" fill="none" stroke="#1c7c3c" stroke-width="2"/>'};
const navRow=(c,k,n,m,p)=>`<span class="nv${c.nav[k]?' ok':''}"><svg viewBox="0 0 28 28" aria-hidden="true">${NAVP[k]}</svg><span><b>${n}</b>${c.nav[k]?' できました ✓':'<br>'+(c.pad?p:m)}</span></span>`;
const LESSON=[
 {nav:1,t:'画面を動かしてみる',say:c=>navRow(c,'rot','回す','何もない所を左ボタンで押したまま動かす','何もない所を押したまま、指を動かす')+navRow(c,'zoom','大きく・小さくする','ホイールを回す','2本指を上下に動かす')+navRow(c,'pan','ずらす','ホイールを押したまま動かす','Ctrlキーを押しながら、押したまま動かす'),glow:()=>null,ok:c=>(c.nav.rot&&c.nav.zoom&&c.nav.pan)||c.has('sketch')||c.mode==='sketch'},
 {t:'描く面を決める',say:c=>c.mode==='plane'?'下に寝ている<mark>オレンジの面</mark>をクリックします。床に紙を置いて、上から見て描くイメージです。':'立体は、まず平らな絵から作ります。光っている<mark>スケッチを作成</mark>を押します。',glow:c=>c.mode==='plane'?'plane':'sketch',ok:c=>c.mode==='sketch'||c.has('sketch')},
 {t:'60×40の四角を描く',say:c=>c.tool==='rect'?(c.drawing?'そのままキーボードで <mark>60</mark> → Tabキー → <mark>40</mark> → Enterキー と押します。':'真ん中の<mark>赤と緑の線が交わる所</mark>をクリックし、右上へ動かします。'):c.sk&&c.sk.ents.length?'大きさが違うようです。図の<mark>青い数字</mark>をクリックして、横60、縦40に直しましょう。':'光っている<mark>長方形</mark>を押します。キーボードのRでも同じです。',glow:c=>c.tool==='rect'?null:c.sk&&c.sk.ents.length?null:c.mode==='sketch'?'rect':'edit',ok:c=>c.anySk(e=>e.t==='rect'&&Math.abs(e.w-60)<.01&&Math.abs(e.h-40)<.01)},
 {t:'スケッチを終わる',say:()=>'絵が描けました。右の緑の<mark>スケッチを終了</mark>を押すと、立体を作る道具に戻ります。',glow:()=>'done',ok:c=>c.mode!=='sketch'},
 {t:'10mmの厚みをつける',say:c=>c.cmd==='extrude'?'右の<mark>距離</mark>を10にして、OKを押します。オレンジの矢印を引っぱってもかまいません。':'<mark>押し出し</mark>を押します。キーボードのEでも同じです。',glow:c=>c.cmd==='extrude'?'ok':'extrude',ok:c=>c.cmd!=='extrude'&&c.has('extrude')},
 {t:'ねじの穴をあける',say:c=>c.cmd==='hole'?(c.f.p?'右の<mark>直径</mark>を5にして、OKを押します。':'板の<mark>上の面</mark>の、穴をあけたい所をクリックします。'):'<mark>穴</mark>を押します。キーボードのHでも同じです。',glow:c=>c.cmd==='hole'?(c.f.p?'ok':null):'hole',ok:c=>c.cmd!=='hole'&&c.has('hole')},
 {t:'角を丸くする',say:c=>c.cmd==='fillet'?(c.f.edges.length?'奥の角は、<mark>何もない所をドラッグ</mark>して裏へ回すと見えます。<mark>半径</mark>を決めたら、OKを押します。':'板の<mark>四すみの短い縦の線</mark>をクリックします。'):'とがった角を丸めます。<mark>フィレット</mark>を押します。キーボードのFでも同じです。',glow:c=>c.cmd==='fillet'?(c.f.edges.length?'ok':null):'fillet',ok:c=>c.cmd!=='fillet'&&c.has('fillet')},
 {t:'ファイルに保存する',say:()=>'部品ができました！左上の<mark>ファイル</mark>から<mark>エクスポート</mark>を選びます。<mark>ゲームの中のパソコン</mark>を選び、名前を決めて保存します。',glow:()=>document.querySelector('#outD').open?'oGame':'fileB',ok:c=>c.saved}];
