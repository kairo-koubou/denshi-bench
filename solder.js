// はんだ付けの計算。温度・はんだの量・なじみ具合から出来ばえを決め、不良は回路の断線やショートとして扱う
const Solder=(()=>{
const{node,pins,nm}=Circuit,TIP=350,MELT=215,GOOD=[.45,1.6],MAX=2.6;
const LEGN={led:['＋の足','−の足'],cap:['＋の足','−の足'],npn:['E','B','C'],bat:['赤い線','黒い線'],servo:['GND（茶）','＋（赤）','信号（橙）'],oled:['GND','VCC','SCL','SDA'],tmp:['＋','出力','GND'],dht:['信号（S）','＋','GND']};
// 基板に出ている足の一覧
const joints=comps=>comps.flatMap(c=>Circuit.isE(c)?[]:c.k==='mcu'?pins(c).map(h=>({h,id:c.id,k:'mcu',n:'マイコンの足',net:node(h)})):['a','b','c','d'].filter(p=>c[p]&&c[p][0]!=='E').map((p,i)=>({h:c[p],id:c.id,k:c.k,n:c.k==='bat'?'電池の'+(p==='a'?LEGN.bat[0]:LEGN.bat[1]):nm(c.k,c.v)+(LEGN[c.k]?'の'+LEGN[c.k][i]:'の足'),net:node(c[p])})));
const fresh=()=>({a:0,w:0,burn:0});
// j={a:量, w:なじみ0〜1, burn:熱しすぎの秒数, T:温度}。touch＝こてが当たっている、feed＝はんだを当てている
function step(j,dt,touch,feed){j.T=j.T||25;
 if(touch){j.T+=(TIP-j.T)*(1-Math.exp(-dt/.85));if(feed)j.a=Math.min(MAX,j.a+dt*(j.T>=MELT?.8:.35));if(j.T>MELT&&j.a>.05)j.w=Math.min(1,j.w+dt/.75);if(j.T>300)j.burn+=dt}
 else j.T+=(25-j.T)*(1-Math.exp(-dt/.7))}
const R={none:['まだ','はんだが付いていません'],cold:['イモはんだ','足や基板が温まる前にはんだを流したか、こてを離すのが早すぎました。丸くくすんで、電気が通りません。もう一度こてを当てて、しっかり溶かします'],few:['少なめ','電気は通りますが、はずれやすい量です。こてを当てて、少し足します'],much:['多すぎ','丸くふくらんでいます。電気は通りますが、中の様子が見えません。吸取線で取って、やり直すのが安全です'],bridge:['となりとくっついた','はんだが多すぎて、となりの足とつながりました（ブリッジ）。吸取線で取ります'],burnt:['熱しすぎ','長く当てすぎて、基板がこげました。本物では銅の部分がはがれたり、部品がこわれたりします'],good:['いい形','富士山のように、すそがなだらかで、つやがあります']};
const near=(j,all,H)=>{let b=null,d=.3;for(const q of all){if(q.net===j.net)continue;const e=Math.hypot(H[q.h].x-H[j.h].x,H[q.h].z-H[j.h].z);if(e<d){d=e;b=q}}return b};
function rate(j,s,all,H){if(!s||s.a<.05)return'none';if(s.w<.7)return'cold';if(s.a>2.1&&near(j,all,H))return'bridge';if(s.a>GOOD[1])return'much';if(s.burn>7)return'burnt';if(s.a<GOOD[0])return'few';return'good'}
// 不良を反映した回路。付いていない足は、どこにもつながらない場所へ移す
function real(comps,st,H){const all=joints(comps);let out=comps.map(c=>({...c})),n=900;
 for(const j of all){const r=rate(j,st[j.h],all,H),c=out.find(c=>c.id===j.id)||{};if(r==='none'||r==='cold')if(j.k==='mcu')out=out.filter(q=>q!==c);else for(const p of['a','b','c','d'])if(c[p]===j.h)c[p]='j'+n++;if(r==='bridge'){const q=near(j,all,H);out.push({id:-n++,k:'wire',v:0,a:j.h,b:q.h})}}
 return out}
return{joints,fresh,step,rate,real,near,R,MELT,TIP,GOOD,MAX}})();
