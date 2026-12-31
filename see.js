'use strict';
/* Что на фото: оценки модели превращаются в «вижу» и «вопрос». Считает see-worker.js, фото остаётся в телефоне */
const SURE=12.3,GAP=1.7,MAYBE=10.4,CLEAR=14.4;
/* Эти слова модель любит слишком сильно: банка и стакан мерещатся ей вместо ягод и фруктов */
const LESS={'Варенье':1.8,'Сок':1.8,'Помело':.8,'Шпроты':.6,'Вода':1,'Конфеты':.8};
const rank=o=>Object.entries(o).map(([n,v])=>[n,v*100-(LESS[n]||0)]).sort((a,b)=>b[1]-a[1]);
/* Похожие продукты: здесь нужен больший отрыв, иначе лучше спросить */
const TWINS=['Персик,Слива,Абрикос','Свинина,Говядина,Баранина','Курица,Индейка,Утка','Сметана,Йогурт,Греческий йогурт,Кефир,Сливки,Творожный сыр','Черника,Ежевика,Смородина','Мука,Сахар,Манная каша','Молоко,Кефир,Овсяное молоко'].map(x=>x.split(','));
const twin=(a,b)=>TWINS.some(t=>t.includes(a)&&t.includes(b));
/* Одного кадра целиком хватает, если на нём явно один продукт */
const clear1=o=>{const r=rank(o);return r[0][0]!=='-'&&r[0][1]>=CLEAR&&r[0][1]-r[1][1]>=(twin(r[0][0],r[1][0])?2.7:2.3)};
/* Кадры одного фото → {sure:[имена],ask:[[варианты]]} */
function decide(frames){const sure=new Map(),maybe=[];
  frames.forEach((o,k)=>{const r=rank(o),top=r[0];if(top[0]==='-'||top[1]<MAYBE)return;const near=r.filter(x=>x[0]!=='-'&&top[1]-x[1]<(twin(top[0],x[0])?2.7:GAP)).slice(0,4);
    if(top[1]>=SURE+(k?.5:0)&&near.length===1&&r[1][0]!=='-')sure.set(top[0],Math.max(top[1],sure.get(top[0])||0));else maybe.push({v:top[1]-(k?0:.7),o:(near.length>1?near:r.filter(x=>x[0]!=='-').slice(0,3)).map(x=>x[0]),k})});
  const ask=[];maybe.sort((a,b)=>b.v-a.v).forEach(m=>{if(m.o.slice(0,3).some(n=>sure.has(n)))return;const old=ask.find(q=>q.o.slice(0,2).some(n=>m.o.slice(0,2).includes(n)));if(old){m.o.forEach(n=>old.o.includes(n)||old.o.length>=4||old.o.push(n));return}ask.push({o:[...m.o],k:m.k,v:m.v})});
  /* Общий кадр при нескольких продуктах смешивает их: его вопрос нужен, только если больше ничего нет */
  const q=ask.filter(a=>a.k||ask.length+sure.size===1).slice(0,frames.length>1?3:1);return{sure:[...sure.keys()],ask:q}}
/* Полки холодильника: кадр режем на 12 кусков внахлёст. Уверенное добавляем, остальное предлагаем кнопками. Границы подобраны на 6 фото холодильников */
const SHELF=11.7,SHELF2=9.4,SAME9=[['Йогурт','Греческий йогурт'],['Молоко','Кефир'],['Сливки','Сметана','Сгущёнка'],['Майонез','Сливочное масло']];
function shelves(frames){const m=new Map();frames.forEach(o=>Object.entries(o).filter(x=>x[0]!=='-').sort((a,b)=>b[1]-a[1]).slice(0,3).forEach(([n,v])=>{if(v*100>(m.get(n)||0))m.set(n,v*100)}));
  const l=[...m].sort((a,b)=>b[1]-a[1]),keep=l.filter(([n,v],i)=>!l.slice(0,i).some(([k])=>SAME9.some(g=>g.includes(n)&&g.includes(k))));return{sure:keep.filter(x=>x[1]>=SHELF).map(x=>x[0]),maybe:l.filter(x=>x[1]>=SHELF2&&!(x[1]>=SHELF&&keep.includes(x))).map(x=>x[0]).slice(0,8)}}
const grid=(W,H)=>{const x=W>H?4:3,y=W>H?3:4,w=1.3/x,h=1.3/y,at=(i,n,s)=>Math.min(1-s,Math.max(0,(i+.5)/n-s/2));return Array.from({length:12},(_,i)=>[at(i%x,x,w),at(i/x|0,y,h),w,h])};
/* Доли кадра: целиком и четыре угла внахлёст */
const BOXES=[[0,0,1,1],[0,0,.6,.6],[.4,0,.6,.6],[0,.4,.6,.6],[.4,.4,.6,.6]];
let eye=null,eyeN=0,eyeEnd;const eyeJobs=new Map();let eyeSay=()=>{};
const eyeReady=()=>recall('eye')==='1';
function eyeWorker(){if(eye)return eye;eye=new Worker('see-worker.js',{type:'module'});const all=t=>{eyeJobs.forEach(j=>j.bad(new Error(t)));eyeJobs.clear();eye?.terminate();eye=null};
  eye.onmessage=e=>{const m=e.data;if(m.load!==undefined)return eyeSay(m.load);if(m.nostore)return;const j=eyeJobs.get(m.id);if(!j)return;eyeJobs.delete(m.id);if(m.bad){j.bad(new Error(m.bad));if(!eyeJobs.size){eye.terminate();eye=null}}else{keep('eye','1');j.ok(m)}};eye.onerror=()=>all('worker');return eye}
/* Через 3 минуты без дела модель освобождает память телефона */
function askEye(kind,frames){clearTimeout(eyeEnd);return new Promise((ok,bad)=>{const id=++eyeN;eyeJobs.set(id,{ok,bad});try{eyeWorker().postMessage({id,kind,frames})}catch(e){eyeJobs.delete(id);bad(e)}}).finally(()=>{clearTimeout(eyeEnd);eyeEnd=setTimeout(()=>{if(!eyeJobs.size&&eye){eye.terminate();eye=null}},180000)})}
const frame=(img,[x,y,w,h])=>{const W=img.naturalWidth,H=img.naturalHeight;let c=document.createElement('canvas'),sw=Math.round(W*w),sh=Math.round(H*h);c.width=sw;c.height=sh;c.getContext('2d').drawImage(img,W*x,H*y,sw,sh,0,0,sw,sh);
  /* Уменьшаем в несколько шагов, чтобы не терять детали */
  while(c.width>448||c.height>448){const d=document.createElement('canvas');d.width=Math.max(224,c.width>>1);d.height=Math.max(224,c.height>>1);const g=d.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,d.width,d.height);c=d}
  const d=document.createElement('canvas');d.width=d.height=224;const g=d.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(c,0,0,224,224);return g.getImageData(0,0,224,224).data};
/* Продукты на одном фото */
async function lookFood(src,tell){return fromUrl(src,async img=>{const whole=await askEye('food',[frame(img,BOXES[0])]),a=whole.scores;if(clear1(a[0]))return decide(a);const own=ownLike(whole.vecs?.[0]);if(own&&parseFood(own).items.length)return{sure:parseFood(own).items.map(i=>i.n),ask:[]};const top=rank(a[0]).find(x=>x[0]!=='-')[1],fridge=(a[0]['-']||0)*100>=13.5&&top<11,d=fridge?{sure:[],ask:[]}:decide([...a,...(await askEye('food',BOXES.slice(1).map(b=>frame(img,b)))).scores]);
  /* Модель видит полку холодильника: углы пропускаем, сразу по полкам. Один предмет крупно или пара продуктов: хватает. Мелко и много: смотрим по полкам */
  if(d.sure.length+d.ask.length>1||top>=11){if(!d.sure.length){tell&&tell('Читаю надписи…',[]);const w=await lookPack(src);if(w.length)return{sure:[w[0]],ask:[]}}d.ask.forEach(q=>q.k?0:q.vec=whole.vecs?.[0]);return d}const g=grid(img.naturalWidth,img.naturalHeight),all=[];for(let i=0;i<12;i+=3){tell&&tell('Смотрю по полкам: '+(i/3+1)+' из 4…',all.length?shelves(all).sure:[]);all.push(...(await askEye('food',g.slice(i,i+3).map(b=>frame(img,b)))).scores)}
  const s=shelves(all);return s.sure.length+s.maybe.length?{sure:[...new Set([...d.sure,...s.sure])],maybe:s.maybe.filter(n=>!d.sure.includes(n)),ask:[]}:d})}
/* Сильная модель на нашем Cloudflare Worker: понимает холодильник целиком. Включается адресом EYE в config.js */
function bigEye(){return typeof EYE==='string'&&!!EYE}
/* Общий кадр и увеличенные части внахлёст: мелкие упаковки и надписи иначе не видны */
const parts=(kind,W,H)=>{const [x,y]=kind==='meal'?[2,2]:W>H?[3,2]:[2,3],w=1.25/x,h=1.25/y,at=(i,n,s)=>Math.min(1-s,Math.max(0,(i+.5)/n-s/2));return[[0,0,1,1],...Array.from({length:x*y},(_,i)=>[at(i%x,x,w),at(i/x|0,y,h),w,h])]};
async function askBig(kind,src){const pics=await fromUrl(src,x=>parts(kind,x.naturalWidth,x.naturalHeight).map(([l,t,w,h])=>{const W=x.naturalWidth*w,H=x.naturalHeight*h,k=768/Math.max(W,H),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(x,x.naturalWidth*l,x.naturalHeight*t,W,H,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}));let r;try{r=await(await fetch(EYE,{method:'POST',body:JSON.stringify({kind,pics,token}),credentials:'omit',signal:AbortSignal.timeout?.(60000)})).json()}catch(e){throw new Error('Нет связи с распознаванием.')}if(r.error)throw Object.assign(new Error(r.error),{shown:1});return r.data}
async function lookBig(src,tell){let d;try{d=await askBig('cook',src)}catch(e){if(!eyeReady())throw e;return lookFood(src,tell)}
  const known=n=>parseFood(n).items.map(i=>i.n),sure=[],other=[];d.sure.forEach(n=>{const k=known(n);k.length?sure.push(...k):other.push(n)});return{sure:[...new Set(sure)],other,ask:d.unsure.map(u=>({where:u.where,o:[...new Set(u.options.flatMap(n=>known(n).slice(0,1)))]})).filter(u=>u.o.length)}}
/* Тарелка: наша таблица важнее чисел модели, если продукт в ней есть */
async function lookPlate(src){const d=await askBig('meal',src);return{title:d.title,other:d.other||[],items:d.items.map(x=>{const k=parseFood(x.n).items,one=k.length===1?k[0]:null;return seenPieces(one?Object.assign({},one,{g:x.g,a:1}):{n:x.n[0].toUpperCase()+x.n.slice(1),g:x.g,k:x.k,p:x.p,f:x.f,c:x.c,a:1},x.q)})}}
/* Память исправлений: отпечаток фото и имя, которое дал человек. Лежит в телефоне, самих фото тут нет */
const SAME1=.88,cos8=(a,b)=>{let s=0,x=0,y=0;for(let i=0;i<a.length;i++){s+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return s/Math.sqrt(x*y||1)};
let own9=null;const ownAll=()=>{if(own9)return own9;try{own9=JSON.parse(recall('eye-own')||'[]').map(x=>({n:x.n,v:Int8Array.from(atob(x.v),c=>c.charCodeAt(0)<<24>>24)}))}catch(e){own9=[]}return own9};
function learn(n,v){if(!v||!n||n.length>120)return;const l=ownAll().filter(x=>cos8(x.v,v)<.97);l.push({n,v});own9=l.slice(-150);keep('eye-own',JSON.stringify(own9.map(x=>({n:x.n,v:btoa(String.fromCharCode(...new Uint8Array(x.v.buffer,x.v.byteOffset,x.v.length)))}))))}
const ownLike=v=>v?ownAll().map(x=>[x.n,cos8(x.v,v)]).filter(x=>x[1]>=SAME1).sort((a,b)=>b[1]-a[1])[0]?.[0]||'':'';
/* Готовое блюдо или продукт: до шести названий, самое вероятное первым. sure: можно не переспрашивать */
const DSURE=12,DGAP=1;
async function lookDish(src){const a=await fromUrl(src,img=>askEye('dish',[frame(img,BOXES[0]),frame(img,[.15,.15,.7,.7])])),sum={};a.scores.forEach(o=>Object.entries(o).forEach(([n,v])=>sum[n]=(sum[n]||0)+v/a.scores.length));const r=rank(sum),l=r.filter(x=>x[0]!=='-'),out=l.slice(0,6).map(x=>x[0]);
  out.vec=a.vecs?.[0];out.sure=r[0][0]!=='-'&&l[0][1]>=DSURE&&l[0][1]-l[1][1]>=DGAP;out.none=r[0][0]==='-'&&r[0][1]-l[0][1]>4;const mine=ownLike(out.vec);if(mine){out.sure=true;const i=out.indexOf(mine);if(i>=0)out.splice(i,1);out.unshift(mine)}return out}
/* Надпись на упаковке. Крупный кадр, чтобы буквы читались */
async function lookPack(src){try{const c=await fromUrl(src,x=>draw2(x,x.naturalWidth,x.naturalHeight,1280));return readPack(await readText(c,()=>{}))}catch(e){return[]}}
/* Штрихкод, случайно попавший в кадр: это точный ответ */
async function lookCode(src){try{const z=await loadZx(),code=await fromUrl(src,x=>z(draw2(x,x.naturalWidth,x.naturalHeight,1600)));if(!code)return null;const p=await findGood(code);if(!p)return null;const u=p.nutriments||{},v=k=>Math.round((+u[k+'_100g']||0)*10)/10,n=String(p.product_name_ru||p.product_name_lv||p.product_name||'').trim().slice(0,80);return n&&v('energy-kcal')>0&&v('energy-kcal')<=950?{n,g:+p.serving_quantity>=5&&+p.serving_quantity<=1000?Math.round(+p.serving_quantity):100,k:v('energy-kcal'),p:v('proteins'),f:v('fat'),c:v('carbohydrates'),a:0}:null}catch(e){return null}}
/* Всё вместе для одной съёмки: штрихкод, свои исправления, вид, надпись */
async function lookMeal(src,tell){const good=await lookCode(src);if(good)return{names:[good.n],items:[good],sure:true};
  /* Сильная модель. Нет связи или кончился дневной предел: смотрит сам телефон, если его распознавание уже скачано */
  if(bigEye())try{const r=await lookPlate(src);if(r.items.length)return{names:[r.title,...r.other],items:r.items,sure:!r.other.length};return{names:[],items:[],sure:false}}catch(e){if(!eyeReady())throw e}
  const l=await lookDish(src);if(l.sure)return{names:l,sure:true,vec:l.vec};tell&&tell('Читаю надписи…');const w=await lookPack(src);
  /* Надпись совпала с одним из вариантов по виду или прочитана на явной упаковке */
  const both=w.find(n=>l.includes(n));if(w.length)return{names:[...new Set([both||w[0],...l,...w])].slice(0,6),sure:!!both,vec:l.vec};return{names:l,sure:false,none:l.none,vec:l.vec}}
if(typeof module!=='undefined')module.exports={shelves,grid,decide,rank,clear1};
