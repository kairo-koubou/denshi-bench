// リアル版の部屋。形と、先に計算しておいた光（昼の外の光＝A、照明＝B）を読み込んで映す。単位は1=1cm
const RealRoom=window.RealRoom=(()=>{
const T=THREE,D='room/',VER='?v=1',MX=6,/* roomの中を作り直したら、VERの数字を上げる */V=(x,y,z)=>new T.Vector3(x,y,z);
// 全部の材料で共通の値：uA=外の光の強さ、uB=照明の強さ、uSh=動く物の影のこさ
const U={uA:{value:new T.Color(1,1,1)},uB:{value:new T.Color(1,1,1)},uSh:{value:.62},uEnv:{value:1},uDir:{value:V(-.75,.45,-.48).normalize()},b0:{value:V(0,0,0)},b1:{value:V(1,1,1)},bc:{value:V(0,22,6)}};
const mats=[];let got=0,all=0,say=()=>{};const one=p=>{all++;return p.then(v=>{say(++got/Math.max(all,36));return v})};// 読み込んだ割合を知らせる
// 焼き付けた光で照らす材料にする。mode：map=光の絵、vert=頂点の光
function bake(m,mode){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(mode==='map'){s.uniforms.lA=TX.lA;s.uniforms.lB=TX.lB}
 s.vertexShader=(mode==='map'?'attribute vec2 lmuv;varying vec2 vLm;':'attribute vec3 va;attribute vec3 vb;varying vec3 vA;varying vec3 vB;')+(m.defines&&m.defines.RM?'attribute vec2 rm;varying vec2 vRm;':'')+'varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;'+(mode==='map'?'vLm=lmuv;':'vA=va;vB=vb;')+(m.defines&&m.defines.RM?'vRm=rm;':''));
 let f=s.fragmentShader;
 const L=T.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/,`
 #if NUM_DIR_LIGHTS > 0 && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  { DirectionalLightShadow ds=directionalLightShadows[0]; dSh=receiveShadow?getShadow(directionalShadowMap[0],ds.shadowMapSize,ds.shadowBias,ds.shadowRadius,vDirectionalShadowCoord[0]):1.; dSh=mix(1.,dSh,uSh); }
 #endif`).replace(/#if \( NUM_HEMI_LIGHTS > 0 \)[\s\S]*?#pragma unroll_loop_end\s*#endif/,'');
 const M=T.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= [^;]*;/,'').replace(/radiance \+= getLightProbeIndirectRadiance\([^;]*;/,'radiance += getLightProbeIndirectRadiance( geometry.viewDir, geometry.normal, material.specularRoughness, maxMipLevel )*uEnv*clamp(dot(bk,vec3(.3,.6,.1))*1.5+.06,0.,1.15);');
 f='uniform vec3 uA,uB,uDir,b0,b1,bc;uniform float uSh,uEnv;varying vec3 vW;'+(mode==='map'?'varying vec2 vLm;uniform sampler2D lA,lB;':'varying vec3 vA;varying vec3 vB;')+(m.defines&&m.defines.RM?'varying vec2 vRm;':'')+'\n'+f;
 f=f.replace('#include <envmap_physical_pars_fragment>',T.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = inverseTransformDirection( reflectVec, viewMatrix );{vec3 rv=reflectVec+vec3(1e-4,1.3e-4,1.1e-4),a=(b1-vW)/rv,b=(b0-vW)/rv,c=max(a,b);float t=max(0.,min(min(c.x,c.y),c.z));reflectVec=normalize(vW+reflectVec*t-bc);}'));
 if(m.defines&&m.defines.RM)f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=vRm.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRm.y;');
 f=f.replace('#include <lights_fragment_begin>',(mode==='map'?'vec3 qA=texture2D(lA,vLm).rgb,qB=texture2D(lB,vLm).rgb;':'vec3 qA=vA,qB=vB;')+`float dSh=1.;
 vec3 gN=normalize(vNormal);
 #ifdef DOUBLE_SIDED
  gN*=(gl_FrontFacing?1.:-1.);
 #endif
 vec3 wd=normalize((viewMatrix*vec4(uDir,0.)).xyz),wu=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
 vec3 bA=qA*qA*${MX}.*uA*clamp(1.+(dot(normal,wd)-dot(gN,wd))*${mode==='map'?'1.1':'.55'},.3,1.9),bB=qB*qB*${MX}.*uB*clamp(1.+(dot(normal,wu)-dot(gN,wu))*.8,.4,1.7),bk=bA+bB;\n`+L)
 .replace('#include <lights_fragment_maps>','bk*=dSh;\n'+M+'\n irradiance=bk*PI;')
 .replace('#include <aomap_fragment>',mode==='vert'&&m.metalnessMap?'':'');
 f=f.replace('#include <dithering_fragment>','#include <dithering_fragment>\n if(!(gl_FragColor.r>=0.&&gl_FragColor.r<64.&&gl_FragColor.g>=0.&&gl_FragColor.g<64.&&gl_FragColor.b>=0.&&gl_FragColor.b<64.))gl_FragColor=vec4(0.,0.,0.,1.);');
 s.fragmentShader=f};m.customProgramCacheKey=()=>mode+(m.defines&&m.defines.RM?'r':'')+(m.map?'m':'')+(m.normalMap?'n':'')+(m.roughnessMap?'a':'')+(m.alphaTest?'c':'');mats.push(m);return m}
const TX={lA:{value:null},lB:{value:null}};
const TL=new T.TextureLoader();
const tx=(n,srgb,rep=true)=>one(new Promise((r,no)=>TL.load(D+n+'.webp'+VER,t=>{if(srgb)t.encoding=T.sRGBEncoding;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;r(t)},undefined,()=>no(Error(n)))));
// 部屋の組み立てを待つ間に、先に読み込みを始めておく
let pre=null;const start=()=>{if(!pre){pre=data();pre.catch(()=>{pre=null})}return pre};
async function data(){got=all=0;const j=u=>one(fetch(D+u+VER).then(r=>{if(!r.ok)throw Error(u);return u.endsWith('json')?r.json():r.arrayBuffer()}));
 const vw=tx('view',1,0),ev=envs();vw.catch(()=>{});ev.catch(()=>{});
 const[H,Bz,v0,v1,lA,lB]=await Promise.all([j('geo.json'),j('geo.bin'),j('v0.bin'),j('v1.bin'),tx('lm0',0,0),tx('lm1',0,0)]);
 const zip=new Response(new Blob([Bz]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();zip.catch(()=>{});
 for(const t of[lA,lB]){t.anisotropy=4;t.generateMipmaps=true}TX.lA.value=lA;TX.lB.value=lB;U.b0.value.set(...H.box.slice(0,3));U.b1.value.set(...H.box.slice(3));
 const need=new Set;for(const p of H.parts){if(p.tx)for(const k of['map','nm','arm'])p.tx[k]&&need.add(p.tx[k])}
 const T1={};await Promise.all([...[...need].map(async n=>{T1[n]=await tx(n,/_d$/.test(n));if(T1[n])T1[n].flipY=false}),...['oak_d','oak_n','oak_r','floor_d','floor_n','floor_r','wall_n','wall_r','mat'].map(async n=>{T1[n]=await tx(n,/_d$|^mat$/.test(n))})]);
 return{H,B:await zip,T1,v0,v1,vw:await vw,ev:await ev}}
async function load(g,f){say=f||say;const{H,B,T1,v0,v1,vw,ev}=await start();
 const V0=new Uint8Array(v0),V1=new Uint8Array(v1);
 for(const p of H.parts){let o=p.o;const f=n=>{const a=new Float32Array(B,o,n);o+=n*4;return a},u=n=>{const a=new Uint32Array(B,o,n);o+=n*4;return a},q=new T.BufferGeometry(),A=(n,a,s,z)=>q.setAttribute(n,new T.BufferAttribute(a,s,z));let m;
  if(p.k==='map'){A('position',f(p.n*3),3);A('normal',f(p.n*3),3);A('uv',f(p.n*2),2);const l=f(p.n*2);A('lmuv',l.map(v=>v/H.size),2);m=bake(new T.MeshStandardMaterial(skin(p,T1)),'map')}
  else{A('position',f(p.n*3),3);A('normal',f(p.n*3),3);let c,r;if(p.tx)A('uv',f(p.n*2),2);else{A('color',f(p.n*3),3);r=f(p.n*2);A('rm',r,2)}const s=u(p.n);q.setIndex(new T.BufferAttribute(u(p.ni),1));const a=new Uint8Array(p.n*3),b=new Uint8Array(p.n*3);for(let i=0;i<p.n;i++){const k=s[i]*3;for(let e=0;e<3;e++){a[i*3+e]=V0[k+e];b[i*3+e]=V1[k+e]}}A('va',a,3,true);A('vb',b,3,true);
   if(p.tx){const t=p.tx,z={map:t.art?art():T1[t.map]||null,normalMap:t.nm&&T1[t.nm]||null,roughnessMap:T1[t.arm]||null,roughness:t.art?.75:1,metalness:0};if(t.arm&&!/_leaves|_pot|artwork/.test(t.arm)){z.metalnessMap=T1[t.arm];z.metalness=1}if(t.cut){z.alphaTest=.5;z.side=T.DoubleSide}m=bake(new T.MeshStandardMaterial(z),'vert')}
   else{m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});m.defines.RM=1;bake(m,'vert')}}
  const e=new T.Mesh(q,m);e.receiveShadow=true;e.castShadow=false;e.matrixAutoUpdate=false;g.add(e)}
 await extras(g,H,vw);return ev}
function skin(p,X){const c=new T.Color().fromArray(p.c),tint=(d)=>new T.Color(1,1,1).multiplyScalar(d);switch(p.tex){
 case'oak':return{map:X.oak_d,normalMap:X.oak_n,normalScale:new T.Vector2(.5,.5),roughnessMap:X.oak_r,roughness:.95,color:new T.Color(1.18,1.1,1)};
 case'floor':return{map:X.floor_d,normalMap:X.floor_n,roughnessMap:X.floor_r,roughness:.9};
 case'wall':return{color:c,normalMap:X.wall_n,normalScale:new T.Vector2(.8,.8),roughness:.92};
 case'mat':return{map:X.mat,roughness:.8};case'peg':return{map:peg(),roughness:.8};case'rug':return{map:rug(),roughness:1};
 default:return{color:c,roughness:p.r,metalness:p.m}}}
const cvt=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
const peg=()=>cvt(1552,960,(x,w,h)=>{x.fillStyle='#dccbaa';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=i%2?'#c9b58f22':'#efe2c622';x.fillRect(i*7919%w,i*6101%h,3+i%7,2)}for(let i=0;i<38;i++)for(let j=0;j<23;j++){const a=28+i*40.4,b=26+j*41.2;x.fillStyle='#f3e8d0';x.beginPath();x.arc(a+.8,b+1.4,6.4,0,7);x.fill();const g=x.createRadialGradient(a,b+2,1,a,b,5.8);g.addColorStop(0,'#5a4a34');g.addColorStop(1,'#2e2417');x.fillStyle=g;x.beginPath();x.arc(a,b,5.4,0,7);x.fill()}});
const rug=()=>cvt(512,512,(x,w,h)=>{x.fillStyle='#d8cfbd';x.fillRect(0,0,w,h);for(let j=0;j<64;j++)for(let i=0;i<64;i++){const d=(i*37+j*61)%23,k=(i+j)%2;x.fillStyle=`rgba(${k?90:255},${k?78:250},${k?60:238},${.07+d/190})`;x.fillRect(i*8,j*8,8,7);x.fillStyle='rgba(70,60,45,.16)';x.fillRect(i*8,j*8+7,8,1)}x.strokeStyle='#7e9189';x.lineWidth=5;x.beginPath();for(let i=0;i<=8;i++)x.lineTo(i*64,i%2?200:312);x.stroke()});
// 額の絵（自作）：LEDの図記号と、夕日の形
const art=()=>{const t=cvt(768,1138,(x,w,h)=>{x.fillStyle='#efe6d4';x.fillRect(0,0,w,h);x.fillStyle='#c8784f';x.beginPath();x.arc(455,430,215,0,7);x.fill();x.fillStyle='#4f7168';x.beginPath();x.moveTo(150,860);x.arc(384,860,234,Math.PI,0);x.fill();x.strokeStyle='#26312f';x.lineWidth=15;x.lineJoin='round';x.beginPath();x.moveTo(384,150);x.lineTo(384,420);x.moveTo(384,600);x.lineTo(384,980);x.moveTo(264,420);x.lineTo(504,420);x.lineTo(384,600);x.closePath();x.moveTo(264,600);x.lineTo(504,600);x.stroke();for(const o of[0,70]){x.beginPath();x.moveTo(545+o,500-o*.3);x.lineTo(625+o,420-o*.3);x.moveTo(625+o,420-o*.3);x.lineTo(618+o,458-o*.3);x.moveTo(625+o,420-o*.3);x.lineTo(588+o,428-o*.3);x.stroke()}});return t};
// 外の景色、光るちょうちん、小さな電球、窓ガラス
let bg,globeM,bulbM;
async function extras(g,H,t){const W=H.win,cx=(W.x0+W.x1)/2;const gg=new T.CylinderGeometry(258,258,284.5,48,1,true,Math.PI-.95,1.9);/* 下の100cm分は、雪の地面の色をのばす */{const u=gg.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,(u.getY(i)*284.5-100)/184.5)}t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;bg=new T.MeshBasicMaterial({map:t,side:T.BackSide});const b=new T.Mesh(gg,bg);b.position.set(cx,24,60);b.userData.sky=1;g.add(b);
 const gl=new T.Mesh(new T.PlaneGeometry(W.x1-W.x0,W.y1-W.y0),new T.MeshStandardMaterial({color:0x000000,roughness:.03,metalness:0,transparent:true,opacity:.12,envMapIntensity:.8,depthWrite:false}));gl.position.set(cx,(W.y0+W.y1)/2,H.box[2]-13);g.add(gl);
 for(const d of H.dyn){if(d.k==='globe'){const q=new T.SphereGeometry(d.r,72,40),p=q.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i)/d.r,k=1+.03*Math.cos(a*18)*(1-y*y);p.setXYZ(i,p.getX(i)*k,p.getY(i)*.94,p.getZ(i)*k)}q.computeVertexNormals();
   globeM=new T.MeshBasicMaterial({color:0xffffff});globeM.onBeforeCompile=s=>{s.uniforms.uB=U.uB;s.uniforms.uA=U.uA;s.vertexShader='varying vec3 vN,vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvN=normalize(normalMatrix*normal);vP=position;');s.fragmentShader='uniform vec3 uA,uB;varying vec3 vN,vP;\n'+s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );','float a=atan(vP.z,vP.x),r=.5+.5*cos(a*18.);float f=pow(max(0.,normalize(vN).z),.7);vec4 diffuseColor=vec4(uB*mix(vec3(.95,.42,.14),vec3(1.9,1.25,.68),f)*(.74+.26*r)+uA*.12,1.);')};
   const m=new T.Mesh(q,globeM);m.position.set(...d.p);g.add(m)}
  if(d.k==='bulbs'){bulbM=new T.MeshBasicMaterial({color:0xffffff});const m=new T.InstancedMesh(new T.SphereGeometry(.75,12,10),bulbM,d.b.length),x=new T.Matrix4();d.b.forEach((p,i)=>m.setMatrixAt(i,x.makeTranslation(...p)));g.add(m);
   const c=document.createElement('canvas');c.width=c.height=64;const k=c.getContext('2d'),r=k.createRadialGradient(32,32,1,32,32,32);r.addColorStop(0,'rgba(255,205,130,.85)');r.addColorStop(.25,'rgba(255,170,80,.28)');r.addColorStop(1,'rgba(255,150,60,0)');k.fillStyle=r;k.fillRect(0,0,64,64);const pg=new T.BufferGeometry().setFromPoints(d.b.map(p=>V(...p)));haloM=new T.PointsMaterial({map:new T.CanvasTexture(c),size:11,transparent:true,depthWrite:false,blending:T.AdditiveBlending});g.add(new T.Points(pg,haloM))}}
 set(st.a,st.b)}
let haloM;const st={a:1,b:1};
// a=外の明るさ（1=昼、0=夜）、b=照明（1=つく、0=消える）
function set(a,b){st.a=a;st.b=b;U.uA.value.setRGB(.09+a*.91,.125+a*.875,.21+a*.79);U.uB.value.setScalar(.075+.925*b);if(bg)bg.color.setRGB(.02+2.3*a,.032+2.25*a,.07+2.2*a);if(bulbM)bulbM.color.setRGB(.25+3*b,.2+1.9*b,.12+.75*b);if(haloM)haloM.opacity=b*.8}
// まわりの映りこみ。部屋をぐるっと写しておいた絵（env1=昼、env0=夜。明るさは、平方根で入れてあり最大8）から作る
const envs=()=>Promise.all(['env1','env0'].map(n=>one(new Promise((r,no)=>{const i=new Image;i.onload=()=>r(i);i.onerror=()=>no(Error(n));i.src=D+n+'.webp'+VER}))));
function env(R,i){const w=i.width,h=i.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(i,0,0);const s=x.getImageData(0,0,w,h).data,b=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let k=0;k<w;k++){const o=(j*w+k)*4,q=((h-1-j)*w+k)*4,l=[0,1,2].map(e=>(s[o+e]/255)**2*8),e=Math.max(-20,Math.ceil(Math.log2(Math.max(...l,1e-6)))),z=2**-e*255;for(let a=0;a<3;a++)b[q+a]=Math.min(255,Math.round(l[a]*z));b[q+3]=e+128}
 const t=new T.DataTexture(b,w,h,T.RGBAFormat,T.UnsignedByteType);t.encoding=T.RGBEEncoding;t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;const p=new T.PMREMGenerator(R),r=p.fromEquirectangular(t).texture;p.dispose();t.dispose();return r}
// ---- 3Dプリンタ・レーザー加工機・ラジコンの画面で使う ----
// 作業机の設定「部屋をリアルにする」に合わせる
const want=()=>{try{const v=JSON.parse(localStorage['bench-set']||'{}').real;if(v!=null)return!!v}catch(e){}return!(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<700)};
// 読み込み中の表示を出して、jobを待つ。読み込めないときや、待たないときは false
function wait(job){return new Promise(r=>{const L=document.createElement('div');L.id='roomLoad';L.innerHTML='<div><p>部屋を読み込んでいます</p><progress max="1" value="0"></progress><button hidden>軽い部屋で始める</button></div>';document.querySelector('#c').after(L);const b=L.querySelector('button'),t=setTimeout(()=>b.hidden=false,4000);let end=false;const fin=v=>{if(end)return;end=true;clearTimeout(t);r(v);requestAnimationFrame(()=>requestAnimationFrame(()=>L.remove()))};b.onclick=()=>fin(false);job(v=>L.querySelector('progress').value=v).then(fin,e=>{console.warn('部屋を読み込めません',e);fin(false)})})}
// 作業机と同じ部屋を、右へxずらしたグループ g に入れる。old＝軽い部屋にするとき
async function page({R,sc,g,x,hemi,sun,k,more,old}){if(!want())return old();const f=Models.room(true);let e;const ok=await wait(async p=>{const[d]=await load(f,p);e=env(R,d);return true});if(!ok)return old();
 set(1,1);for(const b of[U.b0,U.b1,U.bc])b.value.x+=x;g.add(f);if(more)more(g);sc.environment=e;R.toneMappingExposure=.86;hemi.intensity=.45;hemi.color.set(0xfff0d6);sun.intensity=1.18;sun.position.copy(sun.target.position).add(V(-40,62,-14).multiplyScalar(k));/* 光の来る向きは、窓に合わせる */}
return{start,load,set,env,envs,tx,art,want,wait,page}})();
