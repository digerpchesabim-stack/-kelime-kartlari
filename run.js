// Kelime Kartları otomatik test seti — kullanım: python3 src/build.py && node tests/run.js
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const NESTED=path.basename(__dirname)==='tests';const ROOT=NESTED?path.join(__dirname,'..','docs'):__dirname;const BUILD=NESTED?path.join(__dirname,'..','src','build.py'):path.join(__dirname,'build.py');const SHOTS=require('os').tmpdir();const PORT=8800+Math.floor(Math.random()*100);
const MT={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const MISS=new Set();
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0].split('#')[0]);if(u==='/')u='/index.html';if(MISS.has(u)){r.statusCode=404;return r.end('nf')}const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.statusCode=404;return r.end('nf')}r.setHeader('content-type',MT[path.extname(f)]||'text/plain');r.end(fs.readFileSync(f))}).listen(PORT);
const URL0=`http://localhost:${PORT}/`;let pass=0,fail=0;const fails=[];
function ok(name,cond,info){if(cond){pass++;console.log('  ✓',name)}else{fail++;fails.push(name);console.log('  ✗',name,info===undefined?'':JSON.stringify(info))}}
async function mocks(ctx){
 await ctx.route(/translate\.googleapis\.com/,r=>{const q=new URL(r.request().url()).searchParams.get('q')||'';r.fulfill({contentType:'application/json',body:JSON.stringify([[['TR('+q+')',q,null,null,1]],null,'en'])})});
 await ctx.route(/tatoeba\.org/,r=>r.fulfill({contentType:'application/json',body:JSON.stringify({results:[]})}));
 await ctx.route(/wiktionary\.org|wikipedia\.org|mymemory/,r=>r.abort());
 await ctx.route(/dictionaryapi\.dev/,r=>r.fulfill({contentType:'application/json',body:'[{"phonetic":"/x/","meanings":[{"partOfSpeech":"noun","definitions":[{"definition":"d","example":"This is a good example sentence here."}]}]}]'}));
 await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs/,r=>{const f=path.join(__dirname,'qrcode.min.js');fs.existsSync(f)?r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)}):r.abort()});
}
async function fresh(b,name='T',opts={}){const ctx=await b.newContext(Object.assign({viewport:{width:390,height:844}},opts));await mocks(ctx);const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.goto(URL0);await p.waitForTimeout(150);if(name){await p.fill('#pn',name);await p.click('[data-act=saveprof]');await p.waitForTimeout(150)}return {ctx,p}}
const T={};
// ---------- A: motor ----------
T.motor=async b=>{const {ctx,p}=await fresh(b);const E=(f,a)=>p.evaluate(f,a);
 const r1=await E(()=>{const id=WORDS.find(w=>hasData(w)&&P(w.id).status==='unseen'&&!setIds().includes(w.id)).id;getList('main').ids.push(id);save();grade(id,true,false);const a=P(id).status;grade(id,true,false);grade(id,true,false);return{id,a,b:P(id).status,due:Math.round((P(id).due-Date.now())/864e5)}});
 ok('1 liste kelimesi ilk cevapta çalışılıyor olur',r1.a==='active',r1);ok('1 liste kelimesi 3 doğruda öğrenilir',r1.b==='learned',r1);
 ok('1 liste kelimesi set sayısını şişirmez',await E(()=>setIds().length===S.settings.activeSize));
 const r3=await E(()=>{const id=learnedIds()[0];const L0=learnedIds().length;PW(id).due=Date.now()-1;startSession('review');const inq=session.queue.includes(id);grade(id,false,false);return{inq,st:P(id).status,L:learnedIds().length,L0}});
 ok('3 tekrarda bilinemeyen kelime çalışma setine döner',r3.inq&&r3.st==='active'&&r3.L===r3.L0-1,r3);
 const r4=await E(()=>{const ids=WORDS.filter(w=>hasData(w)&&P(w.id).status==='unseen').slice(0,8).map(w=>w.id);const L={id:'x1',name:'x',ids};lists().push(L);
  const d=ids[0];grade(d,true,false);PW(d).due=Date.now()-1;let hit=0;for(let i=0;i<10;i++){startSession('flash');if(session.queue.includes(d))hit++}return hit});
 ok('4 tekrarı gelmiş liste kelimesi her oturumda öncelikli',r4===10,r4);
 const r5=await E(()=>{const real=Date.now;const t=new Date(2026,9,31,0,30).getTime();const D=Date;return today()});
 ok('5 tarih yerel saate göre',r5===await E(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}));
 const r6=await E(()=>{S.cw={zz:{id:'zz',word:'zz',tr:'x',en:'The zz is here now.',entr:'',custom:1}};save();reloadCustom();const a=!!byId.zz;S=StorageService.reset();reloadCustom();return{a,b:!!byId.zz}});
 ok('6 sıfırlamada özel kelimeler kalkar',r6.a&&!r6.b,r6);
 const r8=await E(()=>{const w=WORDS.find(x=>x.word==='forgot(ten)');return accepts(w).map(x=>x.length).join(' ya da ')});ok('8 parantezli kelimede harf ipucu',r8==='6 ya da 9',r8);
 const r8b=await E(()=>{const L={id:'emp',name:'e',ids:[]};lists().push(L);curList='emp';go('lst');return [...document.querySelectorAll('[data-act=startl]')].every(x=>x.disabled)});ok('8 boş listede düğmeler pasif',r8b);
 const r8c=await E(()=>{let bad=0;for(let i=0;i<40;i++){const w=WORDS.filter(hasData)[i*13];session={m:'fill',queue:[w.id],idx:0,res:{ok:0,bad:0},total:1};go('study');const o=session.opts.map(x=>shortTr(byId[x.id]));if(new Set(o).size!==o.length)bad++}session=null;go('home');return bad});ok('8 boşluk doldurda aynı anlamlı şık yok',r8c===0,r8c);
 // migration
 const r2=await E(()=>{const id=WORDS.filter(hasData)[500].id;S.progress[id]={status:'unseen',mastery:0,seen:4,ok:4,bad:1,step:3};S.mig=0;ensureActive();return P(id)});
 ok('2 eski veri geçişi takılı kelimeyi düzeltir',r2.status==='learned'||(r2.status==='active'&&r2.mastery===3),r2);
 ok('A hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.offline=async b=>{const {ctx,p}=await fresh(b);await p.waitForTimeout(1200);await p.reload();await p.waitForTimeout(500);
 const ctl=await p.evaluate(()=>!!navigator.serviceWorker.controller);ok('7 servis çalışanı devrede',ctl);
 const ext=await p.evaluate(async()=>{const ks=await caches.keys();let n=0,ext=0;for(const k of ks){const c=await caches.open(k);for(const r of await c.keys()){n++;if(!r.url.startsWith(location.origin))ext++}}return{n,ext,ks}});
 ok('7 dış istekler önbelleğe yazılmıyor',ext.ext===0,ext);
 await ctx.setOffline(true);await p.reload();await p.waitForTimeout(400);ok('7 çevrimdışı açılış',await p.evaluate(()=>WORDS.length===1288||WORDS.length>1288));await ctx.setOffline(false);await ctx.close()};
T.swbuild=async()=>{const {execFileSync}=require('child_process'),crypto=require('crypto');const SW=path.join(ROOT,'sw.js'),RE=/const C='(kelime-[^']*)';/;
 const build=()=>execFileSync('python3',[BUILD],{encoding:'utf8'});const ver=()=>(fs.readFileSync(SW,'utf8').match(RE)||[])[1];
 const orig=fs.readFileSync(SW,'utf8');fs.writeFileSync(SW,orig.replace(RE,"const C='kelime-eski';"));
 const out=build();const v1=ver();const h0=crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,'index.html')));['manifest.json','icon.svg','icon-large.svg','icon-192.png','icon-512.png'].forEach(n=>{const f=path.join(ROOT,n);if(fs.existsSync(f))h0.update(Buffer.concat([Buffer.from([0]),fs.readFileSync(f)]))});const h=h0.digest('hex').slice(0,10);
 ok('30 build.py sw.js sürümünü içerik hash\'iyle günceller',v1==='kelime-'+h,{v1,h});ok('30 build çıktı satırı korunur',/hazir: \d+ \/ \d+ \| cumle-eslesmeyen: \[\] \| CHECK: \[\]/.test(out));
 build();ok('30 aynı girdide sürüm aynı kalır',ver()===v1,ver());ok('30 sw.js geri kalanı değişmez',fs.readFileSync(SW,'utf8').replace(RE,'')===orig.replace(RE,''))};
T.swopt=async b=>{MISS.add('/icon-512.png');try{const {ctx,p}=await fresh(b,'');await p.waitForTimeout(1200);await p.reload();await p.waitForTimeout(400);
 ok('31 opsiyonel dosya 404 olsa da SW kurulur',await p.evaluate(()=>!!navigator.serviceWorker.controller));
 const c=await p.evaluate(async()=>{const c=await caches.open((await caches.keys()).find(k=>k.startsWith('kelime-')));const u=(await c.keys()).map(r=>new URL(r.url).pathname);return{idx:u.some(x=>x.endsWith('/index.html')),i512:u.some(x=>x.endsWith('icon-512.png')),man:u.some(x=>x.endsWith('manifest.json'))}});
 ok('31 zorunlu ve diğer dosyalar önbellekte, 404 dosya yok',c.idx&&c.man&&!c.i512,c);
 await ctx.setOffline(true);await p.goto(URL0+'?l=abc');await p.waitForTimeout(400);ok('31 çevrimdışı ?l= linki index.html\'den açılır',await p.evaluate(()=>typeof WORDS!=='undefined'&&WORDS.length>=1288));
 const st=await p.evaluate(()=>fetch('icon-512.png').then(r=>r.status).catch(()=>'err'));ok('31 çevrimdışı eksik dosyaya HTML dönmez',st!==200,st);
 await ctx.setOffline(false);await ctx.close()}finally{MISS.delete('/icon-512.png')}};
// ---------- B: hızlı kazançlar ----------
T.quick=async b=>{const {ctx,p}=await fresh(b);const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 const m=await E(()=>{const id=setIds()[0];grade(id,false,false);const a=mistIds().includes(id);grade(id,false,false);const b2=mistIds().includes(id);grade(id,true,false);grade(id,true,false);const c=mistIds().includes(id);grade(id,true,false);return{a,b2,c,d:mistIds().includes(id)}});
 ok('9 iki yanlışta Hatalarım\'a girer',!m.a&&m.b2,m);ok('9 üç doğruda Hatalarım\'dan çıkar',m.c&&!m.d,m);
 await E(()=>{const id=setIds()[1];grade(id,false,false);grade(id,false,false);go('hard')});await W(80);
 ok('9 Hatalarım listesi Listelerim\'de',await E(()=>!!document.querySelector('[data-act=openl][data-l=mist]')));
 await p.click('[data-act=openl][data-l=mist]');await W(80);
 ok('9 Hatalarım adı değiştirilemez, silinemez',await E(()=>!document.querySelector('#rnm')&&!document.querySelector('[data-act=dellist]')&&!document.querySelector('[data-act=unlist]')));
 ok('9 Hatalarım listesi çalışılabilir',await E(()=>{startSession('flash','mist');return session&&session.queue.length>0}));
 await E(()=>{session=null;go('smenu')});await W(80);await p.click('[data-act=setdir][data-d=tr]');await W(50);await p.click('[data-act=start][data-m=flash]');await W(80);
 const front=await E(()=>({txt:document.querySelector('.fc').innerText,tr:byId[session.queue[0]].tr}));ok('10 ters yönde önde Türkçe',front.txt.includes(front.tr),front);
 await p.click('[data-act=flip]');await W(50);ok('10 ters yönde arkada İngilizce kelime',await E(()=>document.querySelector('.fc').innerText.includes(byId[session.queue[0]].word)));
 await E(()=>{S.settings.dir='en';session=null;startSession('type')});await W(80);
 const wd=await E(()=>accepts(byId[session.queue[0]])[0]);
 if(wd.length>=4){await p.fill('#ti',wd.slice(0,-1)+(wd.slice(-1)==='z'?'q':'z'));await p.click('[data-act=tsubmit]');await W(60);
  ok('11 tek harf hatası "neredeyse doğru"',await E(()=>session.lastOk&&session.near&&document.body.innerText.includes('Neredeyse')))}
 else{await p.click('[data-act=tskip]');await W(60)}
 await p.click('[data-act=next]');await W(60);
 const w2=await E(()=>accepts(byId[session.queue[0]])[0]);await p.click('[data-act=thint]');await p.click('[data-act=thint]');await W(40);
 ok('11 harf al girdiye harf yazar',await E(()=>document.querySelector('#ti').value)===w2.slice(0,2));
 await p.fill('#ti',w2);await p.click('[data-act=tsubmit]');await W(50);const L=w2.length;
 ok('11 ipucuyla doğru: yarıdan az ipucu doğru sayılır',await E(()=>session.lastOk)===(2<Math.ceil(L/2)),{L});
 await E(()=>{session=null;showUpd()});ok('12 yeni sürüm bildirimi',await E(()=>!!document.querySelector('#upd button')));
 await E(()=>{document.getElementById('upd').remove();go('settings')});await W(60);await p.selectOption('#fsz','1.3');await W(80);
 ok('13 yazı boyutu uygulanır',await E(()=>document.querySelector('#app').style.zoom==='1.3'));
 await E(()=>go('home'));await W(80);ok('13 büyük yazıda yatay taşma yok',await E(()=>document.documentElement.scrollWidth<=window.innerWidth+1),await E(()=>[document.documentElement.scrollWidth,window.innerWidth]));
 await p.screenshot({path:path.join(SHOTS,'shot_b_home13.png')});
 await E(()=>{S.settings.fs=1;applyFs()});
 ok('B hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- C: seviye eleme ----------
T.sort=async b=>{const {ctx,p}=await fresh(b);const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 ok('15 yeni profilde eleme önerisi',await E(()=>!!document.querySelector('[data-act=sortgo]')&&!!document.querySelector('[data-act=sortoff]')));
 await p.click('.card [data-act=sortgo]');await W(100);ok('14 eleme ekranı açılır',await E(()=>view==='sort'&&!!document.querySelector('#sortcard')));
 const id0=await E(()=>sortSt.q[0]);await p.click('[data-act=sortk]');await W(60);
 const k=await E(id=>({st:P(id).status,days:Math.round((P(id).due-Date.now())/864e5)}),id0);ok('14 biliyorum → öğrenildi',k.st==='learned',k);ok('16 biliyorum → ~2 hafta sonra kontrol',k.days>=14&&k.days<=15,k);
 await p.click('[data-act=sortundo]');await W(60);ok('14 geri al çalışır',await E(id=>P(id).status==='unseen'&&sortSt.i===0,id0));
 const box=await p.$eval('#sortcard',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
 await p.mouse.move(box.x,box.y);await p.mouse.down();await p.mouse.move(box.x-60,box.y,{steps:4});await p.mouse.move(box.x-140,box.y,{steps:4});await p.mouse.up();await W(80);
 const u=await E(id=>({i:sortSt.i,front:S.order[0]===id,n:sortSt.n}),id0);ok('14 sola kaydırma → bilmiyorum, sıranın başına',u.i===1&&u.front&&u.n.u===1,u);
 await p.click('[data-act=speak]');ok('14 eleme ekranında seslendirme hatasız',p.errs.length===0,p.errs);
 await E(()=>{for(let i=0;i<30;i++){if(sortSt.i>=sortSt.q.length)break;sortAct(i%3===0?'k':i%3===1?'u':'s')}});await W(60);
 ok('14 bitiş özeti',await E(()=>document.body.innerText.includes('Ayıklama bitti')));
 await p.click('[data-act=sortend]');await W(60);ok('15 öneri bir kez gösterilir',await E(()=>!document.querySelector('[data-act=sortoff]')));
 const r=await E(()=>{const id=learnedIds().find(i=>P(i).via==='sort');PW(id).due=Date.now()-1;return dueIds().includes(id)});ok('16 tarihi gelince Tekrar\'a girer',r);
 ok('C hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- D: metin ----------
T.text=async b=>{const {ctx,p}=await fresh(b);const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>{curText=allTexts()[0].id;go('text')});await W(100);await p.click('[data-act=txdone]');await W(100);
 const q=await E(()=>({v:view,m:session&&session.m,n:session&&session.queue.length,qq:session&&session.qq}));ok('19 Okudum → metin sınavı açılır',q.v==='study'&&q.m==='fill'&&q.n>=2&&q.n<=5,q);
 const inText=await E(()=>{const ids=twAll(getText(curText)).ids;return session.qq.every(id=>ids.includes(id))});ok('19 sınav soruları metnin kelimeleri',inText);
 await E(()=>{while(session.queue.length){grade(session.queue[0],true,false);session.queue.shift()}go('end')});await W(80);
 ok('19 bitişte "Metne dön"',await E(()=>!!document.querySelector('[data-act=backtext]')));await p.click('[data-act=backtext]');await W(80);
 ok('19 okunan metinde sınavı tekrar çöz',await E(()=>!!document.querySelector('[data-act=txquiz]')));
 await E(()=>go('texts'));await W(80);ok('20 kapsama yüzdesi gösterilir',await E(()=>/Bildiğin kırmızı kelime oranı: %\d+/.test(document.body.innerText)));
 await E(()=>{const t=allTexts()[3];twAll(t).ids.slice(0,12).forEach(id=>{if(hasData(byId[id]))learn(id)})});await p.click('[data-act=txsort][data-s=fit]');await W(80);
 const top=await E(()=>{const cards=[...document.querySelectorAll('[data-act=opentx]')].map(e=>e.dataset.id);const unread=cards.filter(id=>!(S.read||{})[id]);return{first:unread[0],best:allTexts().filter(t=>!(S.read||{})[t.id]).sort((a,b)=>txCov(b)-txCov(a))[0].id}});
 ok('20 "En uygun" en yüksek kapsamayı üste alır',top.first===top.best,top);
 await E(()=>go('settings'));await W(80);await p.fill('#ptt','Benim Metnim');await p.fill('#ptx','My brother likes football very much.\n\nEvery Sunday he plays with his friends in the park near our house.');await p.click('[data-act=addplain]');await W(120);
 const pt=await E(()=>{const t=getText(curText);return{v:view,title:t&&t.title,paras:t&&t.paragraphs.length,custom:t&&t.custom}});ok('21 düz metin eklenir ve açılır',pt.v==='text'&&pt.title==='Benim Metnim'&&pt.paras===2,pt);
 // speech mock
 await E(()=>{window.__spoken=[];window.SpeechSynthesisUtterance=function(t){this.text=t};window.speechSynthesis.speak=function(u){window.__spoken.push(u.text);setTimeout(()=>{u.onstart&&u.onstart();setTimeout(()=>{u.onboundary&&u.onboundary({name:'word',charIndex:3});window.__hl={rd:document.querySelectorAll('.tk.rd').length,rw:[...document.querySelectorAll('.tk.rw')].map(e=>e.textContent)};},20)},10)};window.speechSynthesis.cancel=function(){}});
 await p.click('[data-act=txlisten]');await W(120);const hl=await E(()=>({sp:window.__spoken,hl:window.__hl,btn:document.querySelector('[data-act=txlisten]').textContent}));
 ok('22 cümle cümle okunur',hl.sp.length===1&&hl.sp[0].startsWith('My brother'),hl);ok('22 okunan cümle vurgulanır',hl.hl&&hl.hl.rd>=5,hl);ok('22 okunan kelime vurgulanır',hl.hl&&hl.hl.rw[0]==='brother',hl);ok('22 Durdur düğmesi',hl.btn.includes('Durdur'),hl);
 await p.click('[data-act=txrate]');ok('22 hız değişir',await E(()=>S.settings.rate===1.15));
 await p.click('[data-act=txlisten]');await W(50);ok('22 durdurunca vurgu temizlenir',await E(()=>!window._spk&&!document.querySelector('.tk.rd')));
 ok('D hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- E: öğretmen ----------
T.teacher=async b=>{let {ctx,p}=await fresh(b,'Öğretmen');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>{const ids=WORDS.filter(hasData).slice(40,52).map(w=>w.id);S.cw={zorbla:{id:'zorbla',word:'zorbla',tr:'deneme kelime',en:'The zorbla is on the table.',entr:'Zorbla masada.',ipa:'/z/',pos:'noun',custom:1}};reloadCustom();ids.push('zorbla');lists().push({id:'ls1',name:'7-A Hafta 3',ids});save();curList='ls1';go('lst')});await W(80);
 ok('23 listede Paylaş düğmesi',await E(()=>!!document.querySelector('[data-act=sharel]')));
 await E(()=>{window.QRCode=function(el,o){el.innerHTML='<canvas data-len="'+o.text.length+'"></canvas>'};window.QRCode.CorrectLevel={L:1}});
 await p.click('[data-act=sharel]');await W(150);const url=await p.$eval('#shurl',e=>e.value);
 ok('23 paylaşım linki üretilir',/#l=[A-Za-z0-9_-]+$/.test(url),url.slice(0,80));ok('23 QR çizilir',await E(()=>!!document.querySelector('#qr canvas')));
 await ctx.close();
 // QR fallback (CDN yok)
 ({ctx,p}=await fresh(b,'X'));await ctx.unroute(/cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs/);await ctx.route(/cdnjs/,r=>r.abort());
 await p.evaluate(()=>{lists().push({id:'q',name:'q',ids:[WORDS.find(hasData).id]});shareSt={lid:'q'};go('share')});await p.waitForTimeout(300);
 ok('23 internet yoksa QR yerine açıklama',await p.evaluate(()=>/internet gerekir/.test(document.querySelector('#qr').innerText)));await ctx.close();
 // öğrenci tarafı
 const c2=await b.newContext({viewport:{width:390,height:844}});await mocks(c2);const s=await c2.newPage();s.errs=[];s.on('pageerror',e=>s.errs.push(e.message));
 await s.goto(url.replace(/^https?:\/\/[^/]+\//,URL0));await s.waitForTimeout(200);await s.fill('#pn','Öğrenci');await s.click('[data-act=saveprof]');await s.waitForTimeout(150);
 ok('23 öğrenci linki açınca liste önizlemesi',await s.evaluate(()=>view==='share'&&document.body.innerText.includes('7-A Hafta 3')));
 await s.click('[data-act=shareadd]');await s.waitForTimeout(120);
 const got=await s.evaluate(()=>{const L=lists().find(l=>l.name==='7-A Hafta 3');return{n:L&&L.ids.length,custom:!!byId.zorbla&&byId.zorbla.tr,hash:location.hash}});
 ok('23 liste öğrenciye eklenir (özel kelime dahil)',got.n===13&&got.custom==='deneme kelime',got);ok('23 link adresten temizlenir',got.hash==='',got);
 await s.evaluate(()=>{location.hash='#l=bozukveri'});await s.reload();await s.waitForTimeout(200);ok('23 bozuk link güvenle reddedilir',s.errs.length===0&&await s.evaluate(()=>view!=='share'),s.errs);await c2.close();
 // rapor
 ({ctx,p}=await fresh(b,'Ali'));await p.evaluate(()=>{const a=setIds();a.forEach(id=>{grade(id,true,false);grade(id,true,false);grade(id,true,false)});grade(setIds()[0],false,false);go('settings')});await p.waitForTimeout(80);
 await p.click('[data-act=goreport]');await p.waitForTimeout(100);const rp=await p.evaluate(()=>document.body.innerText);
 ok('24 rapor açılır',/RAPORU|raporu/.test(rp)&&/Öğrenilen kelime\n?\s*10/.test(rp),rp.slice(0,200));ok('24 zorlanılan kelimeler tablosu',/1 yanlış/.test(rp));
 await p.emulateMedia({media:'print'});ok('24 yazdırmada menü ve düğmeler gizli',await p.evaluate(()=>getComputedStyle(document.querySelector('nav')).display==='none'&&getComputedStyle(document.querySelector('.no-print')).display==='none'));await p.emulateMedia({media:'screen'});
 await p.screenshot({path:path.join(SHOTS,'shot_e_report.png'),fullPage:true});
 // basit mod
 await p.evaluate(()=>go('settings'));await p.waitForTimeout(60);await p.selectOption('#smp','1');await p.evaluate(()=>go('smenu'));await p.waitForTimeout(60);
 ok('25 basit modda Yazarak/Eşleştirme/Eleme gizli',await p.evaluate(()=>!document.querySelector('[data-m=type]')&&!document.querySelector('[data-m=match]')&&!document.querySelector('[data-act=sortgo]')));
 ok('25 basit modda 5+1 kelimelik oturum',await p.evaluate(()=>{startSession('flash');return session.queue.length<=6}));
 ok('25 basit modda 3 şık',await p.evaluate(()=>{startSession('fill');go('study');return session.opts.length===3}));
 ok('25 basit modda yazı büyür',await p.evaluate(()=>document.querySelector('#app').style.zoom==='1.15'));
 ok('E hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.handlers=async b=>{const {ctx,p}=await fresh(b,'Ali',{timezoneId:'Europe/Istanbul'});const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await p.clock.setFixedTime(new Date('2026-10-31T01:30:00+03:00'));ok('5 İstanbul 01:30 → bugün 31 Ekim',await E(()=>today())==='2026-10-31');
 const bk=await E(()=>{const st=JSON.parse(JSON.stringify(S));st.cw={qqq:{id:'qqq',word:'qqq',tr:'d',en:'A qqq is here now.',entr:'',custom:1}};return JSON.stringify({app:'kelime-kartlari',state:st})});
 await E(()=>go('settings'));await W(80);const ta=await p.$('#bk');if(ta){await p.fill('#bk',bk);await p.click('[data-act=loadbk]');await W(120);ok('6 yedekten yüklemede özel kelime hemen görünür',await E(()=>!!byId.qqq))}else ok('6 yedek metin alanı bulundu',false);
 await E(()=>go('settings'));await W(60);await p.click('[data-act=reset]');await p.click('[data-act=reset]');await W(120);const rs=await E(()=>({qqq:!!byId.qqq,cw:Object.keys(S.cw||{}).length,learned:learnedIds().length,seen:totalSeen()}));ok('6 Sıfırla düğmesi özel kelimeleri kaldırır',!rs.qqq&&rs.cw===0&&rs.learned===0&&rs.seen===0,rs);
 ok('H hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.guard=async b=>{const {ctx,p}=await fresh(b,'Ali');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 // bozuk/kötü niyetli yedek: şema temizliği + XSS
 const bad=JSON.stringify({state:{v:1,progress:{x:{status:'zzz',mastery:99,seen:'a'},y:5},settings:{goal:'<img src=x onerror="window.__x=1">',rate:'fast',evil:1},stats:'no',lists:[{id:'l1',name:'<b id=xb>x</b>',ids:['a',3]},7],junk:{a:1}}});
 await E(()=>go('settings'));await W(60);await p.fill('#bk',bad);await p.click('[data-act=loadbk]');await W(150);
 const r=await E(()=>({ks:Object.keys(S).includes('junk'),ev:'evil' in S.settings,g:S.settings.goal,st:S.stats&&S.stats.today&&S.stats.today.n,pr:S.progress.x,py:'y' in S.progress,l:S.lists,x:window.__x,xb:!!document.getElementById('xb')}));
 ok('26 yedek: bilinmeyen alanlar atılır, tipler düzeltilir',!r.ks&&!r.ev&&r.g===undefined&&r.st===0&&r.pr.status==='unseen'&&r.pr.mastery===3&&r.pr.seen===0&&!r.py&&r.l.filter(l=>l.id==='l1').length===1&&r.l.find(l=>l.id==='l1').ids.length===1&&r.l.length<=2,r);
 await E(()=>go('hard'));await W(60);ok('26 liste adı kaçışlı, betik çalışmaz',!(await E(()=>window.__x))&&!(await E(()=>!!document.getElementById('xb'))));
 // bozuk localStorage + kota
 const c=await E(()=>{localStorage.setItem(curP().key,'{bozuk');bootProfile();const okb=S.v===1&&typeof S.progress==='object';const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){const e=new Error('q');e.name='QuotaExceededError';throw e};save();Storage.prototype.setItem=o;return{okb,t:[...document.querySelectorAll('.toast')].map(x=>x.textContent).join('|')}});
 ok('27 bozuk JSON varsayılana döner',c.okb,c);ok('27 kota dolunca uyarı',/dolu/.test(c.t),c);
 // TTS yoksa çökmez
 ok('28 speechSynthesis yoksa çökmez',await E(()=>{const d=Object.getOwnPropertyDescriptor(window,'speechSynthesis');delete window.speechSynthesis;let ok=true;try{speak('hello')}catch(e){ok=false}if(d)Object.defineProperty(window,'speechSynthesis',d);return ok}));
 // çift dokunma
 const d=await E(()=>{const id=WORDS.find(w=>hasData(w)).id;session={m:'flash',queue:[id,id],idx:0,res:{ok:0,bad:0},total:2,flip:true};go('study');const bt=document.querySelector('[data-act=ans]');if(!bt)return null;bt.click();const b2=document.querySelector('[data-act=ans]');b2&&b2.click();return session?session.res.ok+session.res.bad:-1});
 ok('29 çift dokunmada cevap bir kez sayılır',d===1,d);
 ok('G hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- L: mantık ----------
T.logic=async b=>{const {ctx,p}=await fresh(b,'Ali',{timezoneId:'Europe/Istanbul'});const E=(f,a)=>p.evaluate(f,a);
 ok('L1 erken tekrar aralığı şişirmez',await E(()=>{const id=WORDS.find(w=>hasData(w)&&P(w.id).status==='unseen').id;learn(id);const d0=P(id).due,s0=P(id).step;for(let i=0;i<5;i++)grade(id,true,false);const a=P(id).due===d0&&P(id).step===s0;PW(id).due=Date.now()-1;grade(id,true,false);return a&&P(id).step===s0+1}));
 const sk=await E(()=>{S.stats.last='2026-01-01';S.stats.streak=5;go('home');const h=/ 5 gün/.test(document.body.innerText);S.stats.last=dkey(dAgo(1));go('home');return{h,y:/ 5 gün/.test(document.body.innerText)}});
 ok('L2 kopan seri ekranda 0 görünür, dünkü seri korunur',!sk.h&&sk.y,sk);
 await p.clock.setFixedTime(new Date('2026-10-31T01:30:00+03:00'));
 ok('L3 haftalık grafik gün adı yerel saate göre',await E(()=>{const c=weekChart();return c.lastIndexOf('Ct')>c.lastIndexOf('Cu')}));
 ok('L4 büyük liste paylaşım kodu çökmez, gidiş-dönüş',await E(()=>{S.cw={};for(let i=0;i<400;i++){const k='zq'+String.fromCharCode(97+i%26)+String.fromCharCode(97+(i/26|0)%26);S.cw[k]={id:k,word:k,tr:'ş'.repeat(80),en:'The '+k+' '+'x'.repeat(200),entr:'ğ'.repeat(150),custom:1}}reloadCustom();const d=parseShare(shareCode({name:'Çğüşİö',ids:Object.keys(S.cw)}));S.cw={};reloadCustom();return !!d&&d.n==='Çğüşİö'&&d.w.length===400&&d.c.zqaa.tr==='ş'.repeat(80)}));
 ok('L5 aynı paylaşım linki iki kez eklenmez',await E(()=>{const n0=lists().length,code=shareCode({name:'Ğ liste',ids:WORDS.slice(10,15).map(w=>w.id)});for(let i=0;i<2;i++){inShare=parseShare(code);const bt=document.createElement('button');bt.dataset.act='shareadd';document.body.appendChild(bt);bt.click();bt.remove()}return lists().length===n0+1}));
 ok('L6 bayraksız özel kelime sıfırlamada sızmaz',await E(()=>{const n0=WORDS.length;S.cw={qq1:{id:'qq1',word:'qq1',tr:'t',en:'a qq1 b',entr:''}};reloadCustom();const a=!!byId.qq1;S=StorageService.reset();reloadCustom();return a&&!byId.qq1&&WORDS.length===n0}));
 ok('L hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- P: performans / uç durum (eşikler CI için cömert) ----------
T.perf=async b=>{const {ctx,p}=await fresh(b,'Ç'.repeat(40));const E=(f,a)=>p.evaluate(f,a);const W=()=>E(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);
 const ms=f=>`(()=>{const t=performance.now();(${f})();document.body.offsetHeight;return performance.now()-t})()`;
 const a=await E(`(()=>{WORDS.forEach(w=>{if(hasData(w)){const q=PW(w.id);q.status='learned';q.mastery=3;q.seen=4;q.ok=4;q.step=3;q.due=Date.now()+9e8;q.learnedAt=Date.now()}});save();
  const t1=${ms("()=>{ensureActive();go('home')}")},t2=${ms("()=>go('list')")};let st=0;try{startSession('flash');startSession('review');go('smenu')}catch(e){st=e.message}
  return{t1,t2,st,set:setIds().length,home:(go('home'),/Tüm kelimeleri öğrendin/.test(document.body.innerText))}})()`);
 ok('P1 1288 öğrenilmiş kelime: ana sayfa/oturum çökmez, set boş, mesaj doğru',a.st===0&&a.set===0&&a.home,a);
 ok('P2 1288 öğrenilmiş: ana sayfa <500ms, liste <1500ms',a.t1<500&&a.t2<1500,a);
 const sz=await E(()=>{const raw=localStorage.getItem(curP().key),o=JSON.parse(raw),k=Object.keys(o.progress)[0];bootProfile();const q=S.progress[k];return{len:raw.length,slim:!('bad' in o.progress[k])&&!('isHard' in o.progress[k]),back:q.bad===0&&q.isHard===false&&q.hardOk===0&&q.status==='learned'}});
 ok('P3 depo varsayılan alanları yazmaz, yüklemede geri gelir, tam profil <220KB',sz.slim&&sz.back&&sz.len<220000,sz);
 const t=await E(`(()=>{const base=TEXTS[0].paragraphs;S.custom=[];for(let k=0;k<60;k++)S.custom.push({id:'c'+k,title:'M'.repeat(k?20:150),date:'2026-10-'+String(k%28+1).padStart(2,'0'),cat:'gunluk',paragraphs:base.concat(TEXTS[k%TEXTS.length].paragraphs)});save();
  const t1=${ms("()=>go('texts')")};txSort='fit';const t2=${ms("()=>go('texts')")};txSort='new';
  const tx=S.custom[1],id=txToks(tx).uniq.find(i=>hasData(byId[i])&&P(i).status==='learned');const s0=txStats(tx).l;PW(id).status='active';const s1=txStats(tx).l;PW(id).status='learned';
  return{t1,t2,inv:s1<s0,n:document.querySelectorAll('[data-act=opentx]').length}})()`);
 ok('P4 60+ metin listesi <800ms, sıralama <800ms',t.t1<800&&t.t2<800,t);ok('P5 metin önbelleği ilerleme değişince güncel',t.inv&&t.n>=60,t);ok('P5b uzun başlık yatay taşma yapmaz',await W());
 const big=await E(`(()=>{go('settings');$('#ptt').value='B'.repeat(300);let s='';let i=0;while(s.length<20000){s+=WORDS[(i*7)%WORDS.length].word+(i%12===11?'. ':' ');i++}$('#ptx').value=s;
  const t=${ms("()=>document.querySelector('[data-act=addplain]').click()")};const tx=getText(curText);return{t,view,np:tx.paragraphs.length,max:Math.max(...tx.paragraphs.map(x=>x.length)),join:tx.paragraphs.join(' ').replace(/\s+/g,' ')===s.trim().replace(/\s+/g,' ')}})()`);
 ok('P6 20 bin karakterlik metin <1500ms açılır, parçalanır, içerik kaybolmaz',big.view==='text'&&big.t<1500&&big.np>10&&big.max<=2000&&big.join,big);ok('P6b uzun metin/başlık taşma yapmaz',await W());
 await E(()=>{filter='';go('list')});await p.type('#q','abou',{delay:20});await p.waitForTimeout(400);
 const q=await E(()=>({f:document.activeElement&&document.activeElement.id,n:document.querySelectorAll('#wl .it').length,c:$('#wln').textContent,all:WORDS.filter(w=>w.word.toLowerCase().includes('abou')||(w.tr||'').toLowerCase().includes('abou')).length}));
 ok('P7 arama gecikmeli süzer, odak kaybolmaz',q.f==='q'&&q.n===q.all&&q.n>0&&q.c===q.all+' kelime',q);
 const ax=await E(()=>{const bad=[];for(const v of ['home','list','hard','settings','texts','smenu','profiles','badges']){go(v);document.querySelectorAll('#app button,nav button').forEach(b=>{if(!b.offsetParent)return;const t=(b.getAttribute('aria-label')||b.textContent||'').trim();if(!/[0-9A-Za-zÇĞİÖŞÜçğıöşü]/.test(t))bad.push(v+':'+(b.dataset.act||b.dataset.nav))})}go('text',{curText:allTexts()[0].id});return{bad,lang:document.documentElement.lang,en:!!document.querySelector('.tx p[lang=en]'),fv:[...document.styleSheets].some(s=>[...s.cssRules].some(r=>/focus-visible/.test(r.selectorText||'')))}});
 ok('P8 erişilebilirlik: adsız düğme yok, lang tr/en, odak halkası',!ax.bad.length&&ax.lang==='tr'&&ax.en&&ax.fv,ax);
 for(let i=0;i<30;i++)await p.click(`nav button >> nth=${i%5}`,{force:true,noWaitAfter:true});
 await ctx.setOffline(true);const off=await E(async()=>{const r=[];for(const v of ['home','list','hard','settings','texts','text','twords','smenu']){try{go(v,{curText:allTexts()[0].id});await new Promise(s=>setTimeout(s,80))}catch(e){r.push(v+':'+e.message)}}return r});
 ok('P9 hızlı sekme geçişi ve çevrimdışı tüm sekmeler hatasız',!off.length&&p.errs.length===0,{off,e:p.errs});await ctx.close()};
// ---------- v2.3: okuma ekranı, koyu tema, veri güvenliği ----------
T.ux=async b=>{
 const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*m[0]+.7152*m[1]+.0722*m[2]};
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
 for(const scheme of ['light','dark']){const {ctx,p}=await fresh(b,'U',{colorScheme:scheme});
  await p.evaluate(()=>{curText=allTexts()[0].id;go('text')});await p.waitForTimeout(150);
  const r=await p.evaluate(()=>{const els=[...document.querySelectorAll('.txchips .badge, .txact .tbtn')];return{n:els.length,wrap:els.filter(e=>{const rg=document.createRange();rg.selectNodeContents(e);const ls=new Set([...rg.getClientRects()].map(x=>Math.round(x.top)));return ls.size>1}).map(e=>e.textContent),small:[...document.querySelectorAll('.txact .tbtn')].filter(e=>e.getBoundingClientRect().height<40).length,dc:[...document.querySelectorAll('.badge[class*="dc-"]')].map(e=>{const s=getComputedStyle(e);return[s.color,s.backgroundColor]})}});
  ok(`A araç çubuğunda bölünen yazı yok (${scheme})`,r.n>=4&&r.wrap.length===0,r.wrap);ok(`A düğmeler en az 40 px (${scheme})`,r.small===0,r.small);
  ok(`A zorluk çipi kontrastı ≥ 4.5 (${scheme})`,r.dc.length>0&&r.dc.every(([c,bg])=>ratio(c,bg)>=4.5),r.dc.map(([c,bg])=>ratio(c,bg).toFixed(2)));
  await ctx.close()}
 // oynatıcı şeridi
 {const {ctx,p}=await fresh(b,'P');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
  await E(()=>{window.__sp=[];window.SpeechSynthesisUtterance=function(t){this.text=t};speechSynthesis.speak=function(u){window.__sp.push(u.text);setTimeout(()=>{u.onstart&&u.onstart()},5)};speechSynthesis.cancel=function(){};speechSynthesis.getVoices=()=>[{lang:'en-GB',name:'x'}];curText=allTexts()[0].id;go('text')});await W(150);
  await p.click('[data-act=txlisten]');await W(200);
  const g=await E(()=>{const pl=document.querySelector('#player'),nv=document.querySelector('nav');if(!pl)return null;const a=pl.querySelector('.pb').getBoundingClientRect(),n=nv.getBoundingClientRect();return{txt:pl.innerText,above:a.bottom<=n.top+1,sp:window.__sp.length,rd:document.querySelectorAll('.tk.rd').length,btn:document.querySelector('[data-act=txlisten]').textContent}});
  ok('A dinlerken oynatıcı şeridi görünür, alt menünün üstünde',g&&g.above&&/Okunuyor · 1\//.test(g.txt),g);ok('A okunan cümle vurgulanır, düğme Durdur olur',g&&g.rd>0&&/Durdur/.test(g.btn),g);
  await p.click('#player [data-act=rdpp]');await W(80);const ps=await E(()=>({txt:document.querySelector('#player').innerText,k:RD.k,spk:window._spk}));
  ok('A duraklat: okuma durur, şerit "Duraklatıldı"',/Duraklatıldı/.test(ps.txt)&&!ps.spk,ps);
  await p.click('#player [data-act=rdpp]');await W(150);const rs=await E(()=>({sp:window.__sp.slice(),k:RD.k}));
  ok('A devam: aynı cümleden sürer',rs.sp.length===2&&rs.sp[0]===rs.sp[1],rs.sp);
  await p.click('#player [data-act=txrate]');await W(60);ok('A şeritten hız değişir',await E(()=>S.settings.rate===1.15&&/Hızlı/.test(document.querySelector('#player').innerText)));
  await p.click('#player [data-act=rdstop]');await W(60);ok('A ✕ şeridi kapatır',await E(()=>!document.querySelector('#player')&&!rdOn()&&!document.body.classList.contains('has-player')));
  await p.click('[data-act=txlisten]');await W(100);await E(()=>go('home'));await W(100);ok('A ekrandan çıkınca okuma ve şerit kapanır',await E(()=>!document.querySelector('#player')&&!rdOn()));
  ok('A hata yok',p.errs.length===0,p.errs);await ctx.close()}
 // kalıcı depolama + yedek hatırlatması + feed zaman aşımı
 {const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'});await mocks(ctx);
  await ctx.addInitScript(()=>{window.__persist=0;try{Object.defineProperty(navigator,'storage',{configurable:true,value:{persisted:()=>Promise.resolve(false),persist:()=>{window.__persist++;return Promise.resolve(true)},estimate:()=>Promise.resolve({})}})}catch(e){}});
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto(URL0);await p.waitForTimeout(150);await p.fill('#pn','B');await p.click('[data-act=saveprof]');await p.waitForTimeout(150);
  await p.reload();await p.waitForTimeout(300);ok('C açılışta kalıcı depolama istenir',await p.evaluate(()=>window.__persist>=1));
  ok('C az ilerlemede yedek hatırlatması çıkmaz',await p.evaluate(()=>{go('home');return !document.querySelector('[data-act=bkdl]')}));
  await p.evaluate(()=>{const ids=setIds();for(let i=0;i<20;i++)grade(ids[i%ids.length],true,false);go('home')});await p.waitForTimeout(80);
  ok('C 20+ tekrarda haftalık yedek kartı çıkar',await p.evaluate(()=>!!document.querySelector('[data-act=bkdl]')&&/Henüz hiç yedek/.test(document.body.innerText)));
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('[data-act=bkdl]')]);
  ok('C tek dokunuşla JSON yedek iner',/^kelime-yedek-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()),dl.suggestedFilename());
  ok('C yedekten sonra kart kaybolur, tarih kaydedilir',await p.evaluate(()=>!document.querySelector('[data-act=bkdl]')&&!!BK.get().last));
  await p.evaluate(()=>{BK.set({last:Date.now()-8*864e5});go('home')});await p.waitForTimeout(60);ok('C 7 gün geçince kart yeniden çıkar',await p.evaluate(()=>/8 gün önce/.test(document.body.innerText)));
  await p.click('[data-act=bksnooze]');await p.waitForTimeout(60);ok('C ✕ hatırlatmayı bir hafta erteler',await p.evaluate(()=>!document.querySelector('[data-act=bkdl]')&&BK.get().snooze>Date.now()+6*864e5));
  await ctx.route(/feed\.json/,r=>setTimeout(()=>r.fulfill({contentType:'application/json',body:'{"texts":[]}'}).catch(()=>{}),9000));
  const ms=await p.evaluate(async()=>{const t0=performance.now();try{await jget('feed.json?x=1',{tmo:5000})}catch(e){}return performance.now()-t0});ok('C feed isteği 5 sn içinde vazgeçer',ms<6500&&ms>4500,Math.round(ms));
  ok('C hata yok',p.errs.length===0,p.errs);await ctx.close()}
 // sekmeler arası eşitleme
 {const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await mocks(ctx);const a=await ctx.newPage();a.errs=[];a.on('pageerror',e=>a.errs.push(e.message));
  await a.goto(URL0);await a.waitForTimeout(150);await a.fill('#pn','S');await a.click('[data-act=saveprof]');await a.waitForTimeout(150);
  const c=await ctx.newPage();c.errs=[];c.on('pageerror',e=>c.errs.push(e.message));await c.goto(URL0);await c.waitForTimeout(300);
  const id=await c.evaluate(()=>{const id=setIds()[0];grade(id,true,false);grade(id,true,false);return id});await a.waitForTimeout(200);
  const sa=await a.evaluate(id=>({ok:P(id).ok,key:curP()&&curP().key,view}),id);ok('C diğer sekmenin ilerlemesi bu sekmeye gelir',sa.ok===2,Object.assign(sa,{id}));
  const id2=await a.evaluate(()=>{const id=setIds()[1];grade(id,true,false);return id});await c.waitForTimeout(200);
  ok('C bu sekme kaydedince diğerinin ilerlemesi ezilmez',await c.evaluate(([x,y])=>P(x).ok===2&&P(y).ok===1,[id,id2]));
  ok('C eşitlemede hata yok',a.errs.length===0&&c.errs.length===0,a.errs.concat(c.errs));await ctx.close()}
};
T.uxfix=async b=>{
 {const {ctx,p}=await fresh(b,'F');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
  await E(()=>go('settings'));await W(80);await p.selectOption('#as','5');await W(80);await p.reload();await W(250);
  ok('D1 çalışma seti boyutu yenilemeden sonra korunur',await E(()=>S.settings.activeSize===5),await E(()=>S.settings.activeSize));
  const id=await E(()=>{WORDS.forEach(w=>{if(hasData(w)&&P(w.id).status==='unseen'){const q=PW(w.id);q.status='learned';q.mastery=3}});save();ensureActive();startSession('flash');go('study');return session.queue[0]});
  await p.click('[data-act=flip]');await W(80);await p.click('[data-act=learnnow]');await W(450);await p.reload();await W(250);
  ok('D2 hazır kelime kalmasa da "Öğrendim" kaydedilir',await E(id=>P(id).status==='learned',id),id);
  await E(()=>{window.__sp=[];window.SpeechSynthesisUtterance=function(t){this.text=t};speechSynthesis.speak=u=>{window.__sp.push(u.text);setTimeout(()=>{u.onstart&&u.onstart();setTimeout(()=>u.onend&&u.onend(),60)},5)};speechSynthesis.cancel=()=>{};curText=allTexts()[0].id;go('text')});await W(120);
  await p.click('[data-act=txlisten]');await W(30);await p.focus('#player [data-act=rdpp]');await W(250);
  ok('D3 cümle değişince şerit düğmesindeki odak korunur',await E(()=>document.activeElement&&document.activeElement.dataset.act==='rdpp'&&window.__sp.length>=2),await E(()=>[document.activeElement.tagName,window.__sp.length]));
  await E(()=>{stopSpeak();window.__sp=[];ttsRdy=false;speechSynthesis.getVoices=()=>[]});await E(()=>{document.querySelector('[data-act=txlisten]').click();document.querySelector('[data-act=txlisten]').click();document.querySelector('[data-act=txlisten]').click()});await W(1700);
  ok('D4 hızlı Dinle→Durdur→Dinle tek okuma başlatır',await E(()=>window.__sp.length>=1&&new Set(window.__sp.slice(0,2)).size===window.__sp.slice(0,2).length&&RD.k<=window.__sp.length),await E(()=>({sp:window.__sp.slice(0,3),k:RD.k})));
  ok('D hata yok',p.errs.length===0,p.errs);await ctx.close()}
 {const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await mocks(ctx);const a=await ctx.newPage();await a.goto(URL0);await a.waitForTimeout(150);await a.fill('#pn','X');await a.click('[data-act=saveprof]');await a.waitForTimeout(150);
  await a.evaluate(()=>{mkProfile('Y','🐻')});await a.waitForTimeout(100);const c=await ctx.newPage();await c.goto(URL0);await c.waitForTimeout(250);
  await c.evaluate(()=>{startSession('flash');go('study')});const pidC=await c.evaluate(()=>curP().id);
  await a.evaluate(pid=>{const m=PS.m();m.list=m.list.filter(x=>x.id!==pid);if(m.active===pid)m.active=m.list[0].id;PS.save()},pidC);await c.waitForTimeout(250);
  ok('D5 başka sekmede profil silinince yarım oturum kapanır',await c.evaluate(pid=>curP()&&curP().id!==pid&&session===null&&view==='home',pidC));await ctx.close()}
};
T.bkrestore=async b=>{const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await mocks(ctx);const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.goto(URL0);await p.waitForTimeout(150);await p.fill('#pn','R');await p.click('[data-act=saveprof]');await p.waitForTimeout(150);
 const bk=await p.evaluate(()=>{const ids=setIds();for(let i=0;i<25;i++)grade(ids[i%ids.length],true,false);return JSON.stringify({app:'kelime-kartlari',state:S})});
 await p.evaluate(()=>{localStorage.removeItem('kelime_bk_v1');go('settings')});await p.waitForTimeout(80);await p.fill('#bk',bk);await p.click('[data-act=loadbk]');await p.waitForTimeout(120);
 ok('E metinden geri yükleme yedek tarihini kaydeder, kart çıkmaz',await p.evaluate(()=>!!BK.get().last&&!BK.get().snooze&&view==='home'&&!document.querySelector('[data-act=bkdl]')));
 await p.evaluate(()=>{localStorage.removeItem('kelime_bk_v1');go('settings')});await p.waitForTimeout(80);
 await p.setInputFiles('#file',{name:'yedek.json',mimeType:'application/json',buffer:Buffer.from(bk)});await p.waitForTimeout(300);
 ok('E dosyadan geri yükleme yedek tarihini kaydeder, kart çıkmaz',await p.evaluate(()=>!!BK.get().last&&view==='home'&&!document.querySelector('[data-act=bkdl]')));
 ok('E hata yok',p.errs.length===0,p.errs);await ctx.close()};
// ---------- v2.4: geniş ekran düzeni, yan panel, kısayollar, hover ----------
T.wide=async b=>{
 {const {ctx,p}=await fresh(b,'W',{viewport:{width:1280,height:800}});const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
  await E(()=>{S.sortOff=1;go('home')});await W(150);
  const L=await E(()=>{const n=document.querySelector('nav').getBoundingClientRect(),c=[...document.querySelectorAll('.hcol')].map(e=>e.getBoundingClientRect());return{nav:[n.width,n.height],cols:c.map(r=>[Math.round(r.left),Math.round(r.top),Math.round(r.width)]),sw:document.documentElement.scrollWidth}});
  ok('B1 geniş ekranda menü solda dikey',L.nav[0]<=110&&L.nav[1]>=790,L.nav);ok('B2 ana sayfa iki sütun',L.cols.length===2&&L.cols[1][0]>L.cols[0][0]+200&&Math.abs(L.cols[0][1]-L.cols[1][1])<4,L.cols);ok('B yatay taşma yok',L.sw<=1280,L.sw);
  await E(()=>{curText=allTexts()[0].id;go('text')});await W(120);await E(()=>document.querySelector('.tk').click());await W(150);
  const P1=await E(()=>{const s=document.querySelector('#sheet .sheet').getBoundingClientRect(),art=document.querySelector('.tk').closest('.card,.txt,article,div').getBoundingClientRect(),bg=document.querySelector('#sheet .sbg');return{right:Math.round(s.right),left:Math.round(s.left),top:Math.round(s.top),textRight:Math.round(art.right),bg:bg?getComputedStyle(bg).display:'yok',sel:document.querySelectorAll('.tk.sel').length}});
  ok('B3 kelime kartı sağda sabit panel, karartma yok',P1.right>=1250&&P1.top<=30&&P1.bg==='none',P1);ok('B3 metin paneli altında kalmıyor',P1.textRight<=P1.left,P1);ok('B3 seçili kelime vurgulu',P1.sel===1,P1);
  await p.click('[data-act=txtr]');await W(150);ok('B3 panel açıkken ekran yenilense de vurgu kalır',await E(()=>document.querySelectorAll('.tk.sel').length===1&&!!document.querySelector('#sheet .sheet')));
  await E(()=>[...document.querySelectorAll('.tk')][3].click());await W(100);ok('B3 başka kelimeye geçince vurgu ona taşınır',await E(()=>{const s=document.querySelectorAll('.tk.sel');return s.length===1&&s[0]===[...document.querySelectorAll('.tk')][3]}));
  await p.click('#sheet .sheet [data-act=shclose]');await W(80);ok('B3 kapat düğmesi paneli ve vurguyu temizler',await E(()=>!document.querySelector('#sheet .sheet')&&!document.querySelector('.tk.sel')&&!document.body.classList.contains('side-open')));
  await E(()=>document.querySelector('.tk').click());await W(80);await p.keyboard.press('Escape');await W(80);ok('B4 Esc paneli ve vurguyu temizler',await E(()=>!document.querySelector('#sheet .sheet')&&!document.querySelector('.tk.sel')&&!document.querySelector('#sheet').classList.contains('side')));
  await E(()=>{startSession('flash');go('study')});await W(100);await p.keyboard.press(' ');await W(80);ok('B4 Space kartı çevirir',await E(()=>session.flip===true));
  const id1=await E(()=>session.queue[0]);await p.keyboard.press('2');await W(450);ok('B4 2 = Bildim',await E(id=>P(id).ok>=1,id1));
  await p.keyboard.press(' ');await W(80);const id2=await E(()=>session.queue[0]);await p.keyboard.press('1');await W(450);ok('B4 1 = Bilemedim',await E(id=>P(id).bad>=1,id2));
  await E(()=>{startSession('type');go('study')});await W(80);await p.focus('#ti');await p.keyboard.press('2');await W(80);ok('B4 yazı alanındayken kısayol çalışmaz',await E(()=>document.querySelector('#ti').value==='2'&&!session.answered));
  await E(()=>{session=null;sortStart()});await W(100);const sid=await E(()=>sortSt.q[0]);await p.keyboard.press('ArrowRight');await W(300);ok('B4 → eleme ekranında Biliyorum',await E(id=>P(id).status==='learned'&&sortSt.i===1,sid));
  await p.keyboard.press('ArrowLeft');await W(300);ok('B4 ← eleme ekranında Bilmiyorum',await E(()=>sortSt.i===2&&sortSt.n.u===1));
  await E(()=>{sortSt=null;window.SpeechSynthesisUtterance=function(t){this.text=t};speechSynthesis.speak=u=>setTimeout(()=>u.onstart&&u.onstart(),5);speechSynthesis.cancel=()=>{};curText=allTexts()[0].id;go('text')});await W(100);await p.click('[data-act=txlisten]');await W(150);
  ok('B oynatıcı şeridi geniş ekranda altta, menünün sağında',await E(()=>{const r=document.querySelector('#player .pb').getBoundingClientRect();return r.left>=96&&innerHeight-r.bottom>=18&&innerHeight-r.bottom<=40}));
  ok('B5 hover kuralları yalnızca (hover:hover) ve 820 px üstünde',await E(()=>{let hov=0,bad=0;for(const sh of document.styleSheets){for(const r of sh.cssRules){if(r.media&&/hover/.test(r.conditionText||'')){hov++;if(!/min-width:\s*821px/.test(r.conditionText))bad++}else if(r.selectorText&&/:hover/.test(r.selectorText))bad++}}return hov===1&&bad===0}));
  ok('B hata yok',p.errs.length===0,p.errs);await ctx.close()}
 {const {ctx,p}=await fresh(b,'M');const E=(f,a)=>p.evaluate(f,a);
  await E(()=>{S.sortOff=1;go('home')});await p.waitForTimeout(100);
  ok('B telefonda menü altta, ana sayfa tek sütun',await E(()=>{const n=document.querySelector('nav').getBoundingClientRect(),c=[...document.querySelectorAll('.hcol')].map(e=>e.getBoundingClientRect());return n.top>700&&c[1].top>c[0].bottom-1&&Math.abs(c[0].left-c[1].left)<2}));
  await E(()=>{startSession('flash');go('study')});await p.waitForTimeout(80);await p.keyboard.press(' ');await p.waitForTimeout(80);ok('B telefonda kısayollar kapalı',await E(()=>!session.flip));
  await E(()=>{session=null;curText=allTexts()[0].id;go('text')});await p.waitForTimeout(80);await E(()=>document.querySelector('.tk').click());await p.waitForTimeout(100);
  ok('B telefonda kelime kartı alttan açılır (karartma var)',await E(()=>{const s=document.querySelector('#sheet .sheet').getBoundingClientRect();return s.bottom>=innerHeight-1&&getComputedStyle(document.querySelector('#sheet .sbg')).display!=='none'}));
  ok('B hata yok (telefon)',p.errs.length===0,p.errs);await ctx.close()}
};
T.widefix=async b=>{const {ctx,p}=await fresh(b,'X',{viewport:{width:1000,height:800}});const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>{curText=allTexts()[0].id;go('text')});await W(100);await E(()=>document.querySelector('.tk').click());await W(100);
 await p.click('[data-act=twl][data-k=all]');await W(150);ok('F1 panel açıkken ekran değişince kart kapanır',await E(()=>view==='twords'&&!sheetSt&&!document.querySelector('#sheet .sheet')&&!document.body.classList.contains('side-open')));
 await E(()=>{curText=allTexts()[0].id;go('text')});await W(100);await E(()=>document.querySelector('.tk').click());await W(100);await p.click('[data-act=txdone]');await W(200);
 ok('F1 Okudum → sınavda kart kapalı, kısayollar çalışır',await E(()=>view==='study'&&!document.querySelector('#sheet').innerHTML));await p.keyboard.press(' ');await W(80);ok('F1 sınavda Space çalışır',await E(()=>session.flip===true||session.m!=='flash'));
 await E(()=>{startSession('flash');go('study');document.querySelector('[data-act=flip]').click()});await W(80);const id=await E(()=>session.queue[0]);
 await p.focus('[data-act=ans][data-v="1"]');await p.keyboard.press(' ');await W(450);ok('F2 odak Bildim düğmesindeyken Space ona basar, kart geri dönmez',await E(id=>P(id).ok===1,id));
 await E(()=>{S.settings.fs=1.3;applyFs();curText=allTexts()[0].id;go('text')});await W(100);await E(()=>document.querySelector('.tk').click());await W(150);
 const g=await E(()=>{const s=document.querySelector('#sheet .sheet').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();return{panelLeft:Math.round(s.left),textRight:Math.round(m.right)}});
 ok('F3 büyük yazıda panel metnin üstüne binmez',g.textRight<=g.panelLeft,g);
 ok('F hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.rdscroll=async b=>{const {ctx,p}=await fresh(b,'K');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>{const paras=[];for(let i=0;i<14;i++)paras.push('This is sentence number '+(i+1)+' in a long reading text. It has a second part too.');S.custom=(S.custom||[]).concat({id:'uscroll',title:'Uzun',topic:'',cat:'gunluk',date:today(),paragraphs:paras,more:[],tr:[],gloss:{},custom:1});save();
  window.__u=[];window.SpeechSynthesisUtterance=function(t){this.text=t};speechSynthesis.speak=u=>{window.__u.push(u);setTimeout(()=>u.onstart&&u.onstart(),5)};speechSynthesis.cancel=()=>{};curText='uscroll';go('text');scrollTo(0,0)});await W(150);
 await p.click('[data-act=txlisten]');await W(200);const y0=await E(()=>scrollY);
 await E(()=>{RD.k=20;window.__u[window.__u.length-1].onend()});await W(900);
 const r1=await E(()=>{const e=document.querySelector('.tk.rd').getBoundingClientRect();return{y:scrollY,top:Math.round(e.top),bot:Math.round(e.bottom),h:innerHeight}});
 ok('S1 okunan cümle görünüm dışındaysa ekrana kaydırılır',r1.y>y0&&r1.top>=0&&r1.bot<=r1.h-150,r1);
 await W(400);await E(()=>{scrollTo(0,0);dispatchEvent(new Event('scroll'))});await W(100);
 await E(()=>{RD.k=24;window.__u[window.__u.length-1].onend()});await W(700);ok('S2 elle kaydırdıktan sonraki 3 sn içinde otomatik kaydırma yok',await E(()=>scrollY)<5,await E(()=>scrollY));
 await E(()=>{RD.uScr=Date.now()-3500;RD.k=26;window.__u[window.__u.length-1].onend()});await W(800);ok('S3 3 sn sonra otomatik kaydırma yeniden çalışır',await E(()=>scrollY)>50,await E(()=>scrollY));
 ok('S hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.motiv=async b=>{const {ctx,p}=await fresh(b,'M');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>{window.__u=[];window.SpeechSynthesisUtterance=function(t){this.text=t};speechSynthesis.speak=u=>{window.__u.push(u)};speechSynthesis.cancel=()=>{};go('home')});await W(150);
 const m1=await E(()=>({id:motToday().id,card:!!document.querySelector('[data-act=motopen]'),t:document.querySelector('[data-act=motopen]')?.dataset.id}));
 await E(()=>render());const m2=await E(()=>motToday().id);
 ok('M1 günün metni kartı görünür ve aynı gün deterministik',m1.card&&m1.t===m1.id&&m2===m1.id,m1);
 ok('M2 yerleşik metinler metin listesine eklenmez',await E(()=>!allTexts().some(t=>/^mot/.test(t.id))));
 await p.click('[data-act=motopen]');await W(150);ok('M3 Oku metni açar',await E(id=>view==='text'&&curText===id&&document.body.innerText.includes(getText(id).title),m1.id));
 await E(()=>go('home'));await W(100);await p.click('[data-act=motlisten]');await W(250);
 ok('M4 Dinle metni açar ve okumayı başlatır',await E(id=>view==='text'&&curText===id&&window.__u.length>0,m1.id));
 await E(()=>{stopSpeak&&stopSpeak();S.stats.today={d:today(),n:S.settings.goal||20};save();go('home')});await W(100);
 ok('M5 hedef tamamlanınca sakin not',await E(()=>/Bugünlük hedef tamam/.test(document.querySelector('.calm')?.textContent||'')));
 await E(()=>{S.stats.today={d:today(),n:0};save();go('home')});await W(100);
 const c0=await E(()=>({calm:document.querySelector('.calm')?.textContent||'',s:streakNow()}));ok('M6 seri/hedef yokken not gösterilmez',c0.s<2?c0.calm==='':true,c0);
 await E(()=>{S.progress={};go('home')});await W(80);await p.click('[data-act=quick]');await W(150);
 ok('M7 bekleyen yokken hızlı tekrar uyarır, oturum açmaz',await E(()=>view==='home'));
 const ids=await E(()=>{const w=WORDS.filter(hasData).slice(0,12).map(x=>x.id);w.forEach((id,i)=>{S.progress[id]=Object.assign({},P(id),{status:i<5?'learned':'learning',due:Date.now()-864e5,learnedAt:Date.now()-5*864e5,isHard:i>=5,mastery:i<5?3:0,bad:2})});save();go('home');return w});await W(100);
 const q=await E(()=>quickIds());ok('M8 kuyruk ≤8, yalnızca tekrarı gelen/zorlanan',q.length===8&&q.every(id=>ids.includes(id)),q);
 const due5=await E(()=>dueIds().length);ok('M9 tekrarı gelenler önce',(await E(q=>q.slice(0,5).every(id=>P(id).status==='learned'),q))||due5<5,due5);
 await p.click('[data-act=quick]');await W(150);ok('M10 tek dokunuşla oturum başlar',await E(()=>!!session&&session.src==='quick'&&session.queue.length<=8));
 await E(()=>{go('end')});await W(120);
 ok('M11 bitişte "Metne dön" yok',await E(()=>!document.querySelector('[data-act=backtext]')));
 await p.setViewportSize({width:375,height:760});await E(()=>go('home'));await W(150);
 ok('M12 telefonda yatay taşma yok',await E(()=>document.documentElement.scrollWidth<=innerWidth));
 ok('M hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.atelier=async b=>{const {ctx,p}=await fresh(b,'A');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await E(()=>go('home'));await W(150);
 const cs=(sel,pr)=>E(([s,k])=>{const e=document.querySelector(s);return e?getComputedStyle(e)[k]:null},[sel,pr]);
 const bg=await E(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
 ok('A1 zemin saf beyaz/siyah değil',!/^#(fff|ffffff|000|000000)$/i.test(bg),bg);
 const sup=await E(()=>CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)'));
 const bf=await cs('.card','backdropFilter');ok('A2 kartta cam bulanıklığı (destek varsa)',!sup||/blur/.test(bf||''),bf);
 ok('A3 kartta 1 px kenar ışığı',(await cs('.card','borderTopWidth'))==='1px');
 ok('A4 halka gömülü (inset)',/inset/.test(await cs('.ring','boxShadow')||''));
 ok('A5 alt menü cam yüzey',(await cs('nav','borderTopWidth'))==='1px');
 await p.emulateMedia({forcedColors:'active'});await W(80);
 ok('A6 opak düşüş: efekt kapalıyken bulanıklık yok',/none/.test(await cs('.card','backdropFilter')||'none'));
 await p.emulateMedia({forcedColors:'none',media:'print'});await W(80);
 const pr=await E(()=>({nav:getComputedStyle(document.querySelector('nav')).display,bf:getComputedStyle(document.querySelector('.card')).backdropFilter,sh:getComputedStyle(document.querySelector('.card')).boxShadow}));
 ok('A7 baskıda efektler kapalı, menü gizli',pr.nav==='none'&&/none/.test(pr.bf||'none')&&pr.sh==='none',pr);
 await p.emulateMedia({media:'screen'});await p.setViewportSize({width:375,height:760});await W(100);
 ok('A8 telefonda yatay taşma yok',await E(()=>document.documentElement.scrollWidth<=innerWidth));
 ok('A hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.icon=async b=>{const {ctx,p}=await fresh(b,'I');const E=(f,a)=>p.evaluate(f,a);
 const m=await E(()=>fetch('manifest.json').then(r=>r.json()));
 ok('I1 manifest renkleri #ece8df',m.theme_color==='#ece8df'&&m.background_color==='#ece8df',m.theme_color+' '+m.background_color);
 const sz=await E(async()=>{const o={};for(const n of [192,512]){const bl=await fetch('icon-'+n+'.png').then(r=>r.blob());const im=await createImageBitmap(bl);o[n]=im.width+'x'+im.height}return o});
 ok('I2 PNG ikonlar doğru boyutta',sz[192]==='192x192'&&sz[512]==='512x512',sz);
 const sv=await E(async()=>{const a=await fetch('icon.svg').then(r=>r.text()),b=await fetch('icon-large.svg').then(r=>r.text());return[a,b].every(s=>/#24221e/i.test(s)&&/#d66853/i.test(s)&&/#ece8df/i.test(s))});
 ok('I3 SVG ikonlar logo paletinde',sv);
 const px=await E(async()=>{const im=await createImageBitmap(await fetch('icon-512.png').then(r=>r.blob()));const c=new OffscreenCanvas(512,512),x=c.getContext('2d');x.drawImage(im,0,0);const g=(a,b)=>[...x.getImageData(a,b,1,1).data].slice(0,3).join(',');return{bg:g(4,4),dark:g(150,150),coral:g(380,380)}});
 ok('I4 PNG: zemin krem, sol-üst kömür, sağ-alt mercan',px.bg==='236,232,223'&&px.dark==='36,34,30'&&px.coral==='214,104,83',px);
 const tc=await E(()=>[...document.querySelectorAll('meta[name=theme-color]')].map(x=>x.content).join(' '));
 ok('I5 tema rengi meta açık/koyu',tc==='#ece8df #13161c',tc);
 ok('I hata yok',p.errs.length===0,p.errs);await ctx.close()};
T.splash=async b=>{const {ctx,p}=await fresh(b,'S');const E=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms);
 await p.reload();const s0=await E(()=>{const s=document.getElementById('splash-screen');if(!s)return null;const c=getComputedStyle(s);return{pos:c.position,z:c.zIndex,pe:c.pointerEvents,op:c.opacity,ver:document.getElementById('sp-ver').textContent,name:s.querySelector('.sp-name').textContent,k:getComputedStyle(s.querySelector('.sp-name b')).color,tag:s.querySelector('.sp-tag').textContent,bar:s.querySelector('.sp-bar').getBoundingClientRect().width,logo:s.querySelector('.sp-logo').getBoundingClientRect().width,t:performance.now()}});
 ok('SP1 açılışta tam ekran katman görünür',s0&&s0.pos==='fixed'&&s0.z==='9999'&&s0.op==='1',s0);
 ok('SP2 Klime başlığı, mercan K, slogan',s0&&s0.name==='Klime'&&s0.k==='rgb(214, 104, 83)'&&s0.tag==='Sakin tekrar, kalıcı hafıza',s0);
 ok('SP3 logo 88px, çubuk 180px',s0&&s0.logo===88&&s0.bar===180,s0);
 ok('SP4 sürüm etiketi APP_VER ile aynı',s0&&s0.ver===await E(()=>'v'+APP_VER),s0&&s0.ver);
 ok('SP5 tıklamayı engellemez',s0&&s0.pe==='none');
 await E(()=>new Promise(r=>setTimeout(r,Math.max(0,(window.__sp0||0)+1700-performance.now()))));ok('SP6a görünme anından 1.7 sn sonra hâlâ ekranda',await E(()=>{const s=document.getElementById('splash-screen');return!!s&&!s.classList.contains('out')}));
 await E(()=>new Promise(r=>setTimeout(r,Math.max(0,(window.__sp0||0)+2500-performance.now()))));ok('SP6 ~2.0 sn görünür, 0.4 sn solar ve DOM\'dan çıkar',await E(()=>!document.getElementById('splash-screen')));
 const m=await E(()=>fetch('manifest.json').then(r=>r.json()));ok('SP7 manifest adı Klime',m.name==='Klime — Kelime Kartları'&&m.short_name==='Klime',m.name);
 ok('SP8 sayfa başlığı',await E(()=>document.title)==='Klime — Kelime Kartları');
 ok('SP hata yok',p.errs.length===0,p.errs);await ctx.close()};
(async()=>{const only=process.argv[2];const b=await chromium.launch();for(const k of Object.keys(T)){if(only&&!only.split(',').includes(k))continue;console.log('▶',k);try{await T[k](b)}catch(e){fail++;fails.push(k+': '+e.message.split('\n')[0]);console.log('  ✗ HATA',e.message.split('\n')[0])}}
 await b.close();srv.close();console.log(`\n${pass} geçti, ${fail} kaldı`);if(fail){console.log('Kalanlar:',fails.join(' | '));process.exit(1)}})();
