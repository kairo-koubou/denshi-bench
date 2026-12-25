// ゲームの中のパソコン：フォルダーとファイル（ブラウザの保存域に入れる）。場所は「フォルダー/名前」で表す
window.Pc={
 HOME:'3Dモデル',BASE:['デスクトップ','3Dモデル','ドキュメント'],
 name:s=>(String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim().replace(/\.(stl|step|cad|lzr|svg|dxf)$/i,'')||'buhin').slice(0,40),
 _r(){try{return JSON.parse(localStorage.pcFiles||'[]').map(f=>({...f,dir:f.dir||this.HOME}))}catch(e){return[]}},
 _w(L){localStorage.pcFiles=JSON.stringify(L)},// 容量を超えると例外。そのときは前の中身が残る
 path:f=>f.dir+'/'+f.name,base:p=>String(p||'').split('/').pop(),
 split(p){p=String(p||'');const i=p.indexOf('/');return i<0?[this.HOME,p]:[p.slice(0,i),p.slice(i+1)]},
 dirs(){let d=[];try{d=JSON.parse(localStorage.pcDirs||'[]')}catch(e){}return[...new Set([...this.BASE,...d,...this._r().map(f=>f.dir),...this.ro().map(f=>f.dir)])]},
 mkdir(n){n=String(n||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'').trim().slice(0,30);if(!n)return'';const d=this.dirs();if(!d.includes(n))localStorage.pcDirs=JSON.stringify([...d.filter(x=>!this.BASE.includes(x)),n]);return n},
 ro(){const L=this._r();return(window.HeadParts?HeadParts.files:[]).filter(f=>!L.some(q=>q.dir===f.dir&&q.name===f.name))},// はじめから入っている物。消したり名前を変えたりはできない
 list(dir){const L=[...this._r(),...this.ro()].sort((a,b)=>b.t-a.t);return dir?L.filter(f=>f.dir===dir):L},
 find(p){const[d,n]=this.split(p),L=[...this._r(),...this.ro()];return L.find(f=>f.dir===d&&f.name===n)||(String(p).includes('/')?null:L.find(f=>f.name===n))||null},
 put(p,buf){const[dir,name]=this.split(p),u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));const L=this._r().filter(f=>!(f.dir===dir&&f.name===name));L.unshift({name,dir,t:Date.now(),size:u.length,b:btoa(s)});this._w(L);return dir+'/'+name},
 get(p){const f=this.find(p);if(!f)return null;if(f.ro)return HeadParts.stl(f.k);const s=atob(f.b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer},
 rename(p,n){const f=this.find(p);if(!f)return'';if(f.ro)return this.path(f);const L=this._r(),g=L.find(x=>x.dir===f.dir&&x.name===f.name);g.name=n;this._w(L);return this.path(g)},
 del(p){const f=this.find(p);if(f&&!f.ro)this._w(this._r().filter(x=>!(x.dir===f.dir&&x.name===f.name)))},
 job(){try{const j=JSON.parse(localStorage.printJob||'null');return j&&this.find(j.name)?j:null}catch(e){return null}},
 // 本物のパソコンに保存する
 save(name,data){const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}};
