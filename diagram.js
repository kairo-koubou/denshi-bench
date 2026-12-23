// 図面。wiring＝上から見た実体配線図（お題データから自動で描く） schematic＝記号の回路図
const Diagram=(()=>{
const P=26,col=c=>c*P+48,Y={'T+':40,'T-':66,'B+':456,'B-':482};'jihgf'.split('').forEach((r,i)=>Y[r]=118+i*P);'edcba'.split('').forEach((r,i)=>Y[r]=300+i*P);
const xy=h=>/^[TB]/.test(h)?[col(Math.floor((h.slice(2)-1)/5)*6+(h.slice(2)-1)%5+1.5),Y[h.slice(0,2)]]:[col(+h.slice(1)),Y[h[0]]];
const BAND={330:['#e8751a','#e8751a','#6b3a1c'],100:['#6b3a1c','#111','#6b3a1c'],1000:['#6b3a1c','#111','#c62820'],10000:['#6b3a1c','#111','#e8751a'],100000:['#6b3a1c','#111','#e8c51a']},WC=['#1f9a3c','#d99a00','#2558b8','#e0601a','#7b3fb5'];
const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="'Zen Maru Gothic','Segoe UI','Yu Gothic UI','Hiragino Sans',sans-serif">${s}</svg>`;
const tx=(x,y,s,z=14,o='')=>`<text x="${x}" y="${y}" font-size="${z}" text-anchor="middle" fill="#222" ${o}>${s}</text>`,ln=(a,b,c,d,s='#222',w=2.4,o='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" ${o}/>`;
const halo='stroke="#fff" stroke-width="4" paint-order="stroke" font-weight="700"';
// o.done:挿し終わった部品の番号（うすく描く） o.crop:使う範囲だけを切り出す
function wiring(parts,o={}){let s=`<rect x="2" y="8" width="876" height="506" rx="10" fill="#fbf9f0" stroke="#bdb9aa" stroke-width="2"/><rect x="4" y="246" width="872" height="30" fill="#dedacd"/>`;
 for(const[r,d]of[['T+',-15],['T-',15],['B+',-15],['B-',15]]){const c=r[1]==='+'?'#d8342b':'#2558b8';s+=ln(60,Y[r]+d,840,Y[r]+d,c,2);for(const x of[26,856])s+=`<text x="${x}" y="${Y[r]+7}" font-size="22" font-weight="700" text-anchor="middle" fill="${c}">${r[1]==='+'?'＋':'−'}</text>`;for(let n=1;n<=25;n++){const[x,y]=xy(r+n);s+=`<rect x="${x-4}" y="${y-4}" width="8" height="8" fill="#8d897c"/>`}}
 for(let c=1;c<=30;c++){for(const r of'jihgfedcba')s+=`<rect x="${col(c)-4}" y="${Y[r]-4}" width="8" height="8" fill="#8d897c"/>`;s+=tx(col(c),98,c,12)+tx(col(c),433,c,12)}for(const r of'jihgfedcba')s+=tx(46,Y[r]+5,r,14)+tx(856,Y[r]+5,r,14);
 let w=0,top='',lab='';const dot=(x,y,c='#444')=>`<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`;
 const fade=[],D=o.done||[];let idx=-1,x1=300,top0=1e3,bot0=0;
 for(const{k,v,h}of parts){idx++;if(!h||!h.length)continue;for(const p of h){const[a,b]=xy(p);x1=Math.max(x1,a+(k==='mcu'?14*P:0));top0=Math.min(top0,b);bot0=Math.max(bot0,k==='mcu'?Y.c:b)}fade.push([idx,s.length,top.length,lab.length]);const q=h.map(xy),[a,b]=q,mx=b?(a[0]+b[0])/2:a[0],my=b?(a[1]+b[1])/2:a[1],an=b?Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI:0,g=(i,r=an)=>`<g transform="translate(${mx} ${my}) rotate(${r})">${i}</g>`;
  if(k==='wire'){const c=WC[w++%5];s+=ln(...a,...b,c,7,'opacity=".9"')+dot(...a,c)+dot(...b,c)}
  else if(k==='lead'){const c=v==='a'?'#d8342b':'#222';top+=`<path d="M0 ${v==='a'?24:92} Q ${a[0]-20} ${v==='a'?10:92} ${a[0]} ${a[1]}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`+dot(...a,c)+tx(v==='a'?28:28,v==='a'?22:112,v==='a'?'電池＋':'電池−',13,halo)}
  else if(k==='res'){top+=ln(...a,...b,'#777',4)+dot(...a)+dot(...b)+g(`<rect x="-19" y="-8" width="38" height="16" rx="6" fill="#e0c594" stroke="#8b754b"/>`+(BAND[v]||[]).map((c,i)=>`<rect x="${-12+i*8}" y="-8" width="4" height="16" fill="${c}"/>`).join('')+'<rect x="13" y="-8" width="3" height="16" fill="#c9a13a"/>');lab+=tx(mx,my-13,Circuit.OHM(v),15,halo)}
  else if(k==='led'){const c=Circuit.LEDS[v].hex;top+=ln(...a,...b,'#777',4)+dot(...a)+dot(...b)+`<circle cx="${mx}" cy="${my}" r="14" fill="${c}" fill-opacity=".8" stroke="#333" stroke-width="1.5"/>`;lab+=`<text x="${a[0]+(a[0]>b[0]?16:-16)}" y="${a[1]-6}" font-size="17" fill="#d8342b" text-anchor="middle" ${halo}>＋</text>`+tx(mx+4,my+30,Circuit.LEDS[v].n+'LED',14,halo)}
  else if(k==='cap'){const r=v>=1000?25:18;top+=dot(...a)+dot(...b)+g(`<circle r="${r}" fill="#23366e" stroke="#111"/><path d="M${r*.55} ${-r*.83} A${r} ${r} 0 0 1 ${r*.55} ${r*.83} Z" fill="#cfd8ea"/><text x="${r*.72}" y="5" font-size="14" text-anchor="middle" fill="#111">−</text>`);lab+=tx(mx,my+r+16,v+'µF',14,halo)+`<text x="${a[0]-r+2}" y="${a[1]-12}" font-size="17" fill="#d8342b" text-anchor="middle" ${halo}>＋</text>`}
  else if(k==='ldr'){top+=ln(...a,...b,'#777',4)+dot(...a)+dot(...b)+g('<circle r="14" fill="#ead9ae" stroke="#7a5b2c" stroke-width="1.5"/><path d="M-8 -7H7V-2H-7V3H7V8H-8" fill="none" stroke="#a03b22" stroke-width="2"/>',0);lab+=tx(mx+(Math.abs(an)>45?46:0),my+(Math.abs(an)>45?6:30),'光センサー',14,halo)}
  else if(k==='btn'){const x=(a[0]+b[0])/2,y=(a[1]+q[2][1])/2;top+=q.map(p=>dot(...p)).join('')+`<rect x="${x-29}" y="${y-29}" width="58" height="58" rx="5" fill="#3a3d40"/><circle cx="${x}" cy="${y}" r="16" fill="#e23b2e"/>`;lab+=tx(x+58,y+5,'ボタン',14,halo)}
  else if(k==='npn'){const x=b[0],y=b[1];top+=`<path d="M${x-31} ${y+11}H${x+31}A34 34 0 0 0 ${x-31} ${y+11}Z" fill="#26272a"/>`+q.map((p,i)=>`<text x="${p[0]}" y="${p[1]+5}" font-size="14" font-weight="700" text-anchor="middle" fill="#fff">${'ECB'[i]}</text>`).join('');lab+=tx(x+64,y-14,'2SC1815',13,halo)}
  else if(k==='pot'){const x=b[0],y=b[1];top+=q.map(p=>dot(...p)).join('')+`<rect x="${x-38}" y="${y-14}" width="76" height="28" rx="3" fill="#2458c0"/><circle cx="${x}" cy="${y}" r="10" fill="#f1efe6"/>`+ln(x,y-8,x,y+2,'#d8342b',3);lab+=tx(x+62,y+5,'10kΩ',14,halo)}
  else if(k==='mcu'){const c=+h[0].slice(1),x0=col(c)-30,x1=col(c+14)+30;top+=`<rect x="${x0}" y="${Y.g-15}" width="${x1-x0}" height="${Y.c-Y.g+30}" rx="5" fill="#1b5e9b" stroke="#0c3357" stroke-width="2"/><rect x="${x0-22}" y="${(Y.g+Y.c)/2-19}" width="50" height="38" rx="3" fill="#c5cbd0" stroke="#666"/>`+tx(x0+3,(Y.g+Y.c)/2+5,'USB',13)+`<rect x="${(x0+x1)/2-30}" y="${(Y.g+Y.c)/2-24}" width="60" height="48" fill="#222"/>`;for(let i=0;i<15;i++)for(const[r,L,d]of[['g',Circuit.NT,30],['c',Circuit.NB,-30]])top+=`<circle cx="${col(c+i)}" cy="${Y[r]}" r="7" fill="#e9c659"/><text transform="translate(${col(c+i)+4.5} ${Y[r]+d}) rotate(-90)" font-size="12.5" font-weight="700" fill="#fff" text-anchor="middle">${L[i]}</text>`}}
 fade.push([-1,s.length,top.length,lab.length]);const wrap=(t,n)=>{let r=t.slice(0,fade[0][n]);for(let i=0;i<fade.length-1;i++){const u=t.slice(fade[i][n],fade[i+1][n]);r+=u&&D.includes(fade[i][0])?`<g opacity=".22">${u}</g>`:u}return r};if(D.length){s=wrap(s,1);top=wrap(top,2);lab=wrap(lab,3)}
 const all=s+top+lab;if(!o.crop)return svg(880,522,all);
 const y0=top0<270?0:278,y1=bot0>440?522:bot0>300||y0?444:276,W=Math.min(880,x1+90);return svg(W,y1-y0,all).replace(/viewBox="[^"]*"/,`viewBox="0 ${y0} ${W} ${y1-y0}"`)}

// ---- 回路図 ----
const K='#1a1a1a',W=(...p)=>`<polyline points="${p.join(' ')}" fill="none" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/>`,D=(x,y)=>`<circle cx="${x}" cy="${y}" r="5.5" fill="${K}"/>`,L=(x,y,s,a='start')=>`<text x="${x}" y="${y}" font-size="19" font-weight="700" fill="${K}" text-anchor="${a}">${s}</text>`;
const at=(x,y,r,s)=>`<g transform="translate(${x} ${y}) rotate(${r})" stroke="${K}" stroke-width="2.6" fill="none" stroke-linejoin="round">${s}</g>`;
// すべて下向き80pxの記号
const ZIG='<path d="M0 0V14L10 18L-10 27L10 36L-10 45L10 54L-10 63L0 67V80"/>',SY={R:ZIG,LED:`<path d="M0 0V24M0 54V80M-16 24H16L0 52ZM-16 54H16" /><path d="M24 34L38 44M38 44l-3 -8M38 44l-8 -1M24 48L38 58M38 58l-3 -8M38 58l-8 -1"/>`,
 CAP:'<path d="M0 0V34M0 46V80M-19 34H19"/><path d="M-19 51Q0 40 19 51"/><path d="M-26 22H-14M-20 16V28" stroke-width="2.4"/>',SW:'<path d="M0 0V22M0 58V80M14 26V54M14 40H24M24 32V48"/><circle cy="25" r="4"/><circle cy="55" r="4"/>',
 LDR:`<circle cy="40" r="32"/>${ZIG}<path d="M-52 8L-34 22M-34 22l-3 -8M-34 22l-8 -1M-56 24L-38 38M-38 38l-3 -8M-38 38l-8 -1"/>`,POT:`${ZIG}<path d="M-24 62L24 18M24 18l-3 9M24 18l-10 1"/>`,BAT:'<path d="M0 0V28M-22 28H22M-11 38H11M-22 48H22M-11 58H11M0 58V80"/><path d="M-32 16H-20M-26 10V22"/>'};
const sym=(k,x,y,t,o={})=>at(x,y,o.r||0,SY[k])+(o.r?L(x-40,y-22,t,'middle'):o.left?L(x-(k==='LDR'?60:28),y+46,t,'end'):L(x+(k==='LED'?46:k==='LDR'?40:32),y+46,t));
const stack=(x,y0,y1,its)=>{const n=its.length,gap=(y1-y0-80*n)/(n+1);let y=y0,s='';for(const[k,t,o]of its){s+=W(`${x},${y}`,`${x},${y+gap}`)+sym(k,x,y+gap,t,o);y+=gap+80}return s+W(`${x},${y}`,`${x},${y1}`)};
const npn=(x,y,f=1)=>`<circle cx="${x+f*18}" cy="${y}" r="34" fill="none" stroke="${K}" stroke-width="2.2"/>`+W(`${x-f*30},${y}`,`${x},${y}`)+`<path d="M${x} ${y-22}V${y+22}" stroke="${K}" stroke-width="5"/>`+W(`${x},${y-9}`,`${x+f*30},${y-26}`,`${x+f*30},${y-60}`)+W(`${x},${y+9}`,`${x+f*30},${y+26}`,`${x+f*30},${y+60}`)+`<path d="M${x+f*28} ${y+25}l${-f*13} -1l${f*6} -11z" fill="${K}"/>`+L(x+f*60,y+7,'2SC1815',f>0?'start':'end');
const T=60,B=500,rail=(x,y=T)=>W(`110,${y}`,`${x},${y}`),bat=x=>stack(110,T,B,[['BAT','4.5V',{left:0}]])+rail(x)+rail(x,B)+L(120,T-14,'電池の＋')+L(120,B+28,'電池の−');
const led=['LED','LED 赤'],r3=['R','330Ω'],gled=['LED','LED 緑'];
const ic=(L1,R1)=>{let s=`<rect x="360" y="110" width="230" height="320" rx="6" fill="#f4f8fc" stroke="${K}" stroke-width="3"/>`+L(475,150,'マイコンボード','middle')+L(475,176,'（Nano互換）','middle')+L(475,404,'GND','middle')+W('475,430',`475,${B}`)+L(475,96,'USBで電源をとる','middle');for(const[n,y]of L1)s+=L(372,y+7,n);for(const[n,y]of R1)s+=L(578,y+7,n,'end');return s};
const mled=(()=>W('590,220','620,220')+at(620,220,-90,ZIG)+L(660,196,'330Ω','middle')+W('700,220','760,220')+stack(760,220,B,[led])+W(`475,${B}`,`760,${B}`)+D(475,B))();
const S={
led:()=>bat(480)+stack(480,T,B,[r3,led]),
two:()=>bat(650)+stack(400,T,B,[r3,led])+stack(650,T,B,[r3,gled])+D(400,T)+D(400,B),
btn:()=>bat(480)+stack(480,T,B,[['SW','押しボタン'],r3,led]),
pot:()=>bat(480)+stack(480,T,B,[['POT','可変抵抗 10kΩ'],r3,gled]),
npn:()=>bat(640)+stack(640,T,260,[r3,led].slice(0,2))+npn(610,320)+W('640,380',`640,${B}`)+stack(400,T,320,[['SW','押しボタン'],['R','10kΩ']])+W('400,320','580,320')+D(400,T)+D(0,-20),
fade:()=>bat(620)+stack(340,T,210,[['SW','押しボタン']])+stack(340,210,B,[['CAP','1000µF']])+W('340,210','620,210')+stack(620,210,B,[['R','1kΩ'],['LED','LED 青']])+D(340,210)+D(340,B)+W(`340,${T}`,`340,${T}`)+`<rect x="342" y="${T-4}" width="282" height="8" fill="#fff"/>`,
night:()=>bat(640)+stack(640,T,260,[r3,gled])+npn(610,320)+W('640,380',`640,${B}`)+stack(400,T,320,[['R','100kΩ']])+stack(400,320,B,[['LDR','光センサー']])+W('400,320','580,320')+D(400,320)+D(400,T)+D(400,B),
blink:()=>bat(760)+stack(260,T,270,[r3,led])+stack(760,T,270,[r3,gled])+npn(290,390,-1)+npn(730,390,1)+W('260,330','260,270')+W('760,330','760,270')+W('260,450',`260,${B}`)+W('760,450',`760,${B}`)+stack(430,T,270,[['R','10kΩ',{left:1}]])+stack(590,T,270,[['R','10kΩ']])+
 W('260,270','290,270')+at(290,270,-90,SY.CAP)+W('370,270','430,270')+W('760,270','730,270')+at(730,270,90,SY.CAP)+W('650,270','590,270')+L(330,312,'100µF','middle')+L(690,312,'100µF','middle')+W('430,270','430,300','590,390','700,390')+W('590,270','590,300','430,390','320,390')+[[260,T],[430,T],[590,T],[260,270],[760,270],[430,270],[590,270],[260,B]].map(p=>D(...p)).join(''),
mblink:()=>ic([],[['D9',220]])+mled,mfade:()=>S.mblink(),
mbtn:()=>ic([['D2',300]],[['D9',220]])+mled+W('360,300','190,300')+stack(190,300,B,[['SW','押しボタン']])+W(`190,${B}`,`475,${B}`),
mnight:()=>ic([['5V',220],['A0',340]],[['D9',220]])+mled+W('360,220','200,220','200,240')+at(200,240,0,SY.LDR)+L(130,272,'光センサー','end').replace('x="130"','x="128"')+W('200,320','200,340','360,340')+D(200,340)+stack(200,340,B,[['R','10kΩ',{left:1}]])+W(`200,${B}`,`475,${B}`)};
const schematic=id=>S[id]?svg(960,560,S[id]()):null;
return{wiring,schematic}})();
