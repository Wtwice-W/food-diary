'use strict';
/* Съеденное по фото: запись появляется сразу, потом телефон сам пишет, что на тарелке. Ничего не спрашиваем */
const NONAME='Еда на фото';
/* История снимков лежит только в этом телефоне: ничего не пропадает, даже если закрыть камеру */
let shotDb;const db=()=>shotDb||(shotDb=new Promise((ok,bad)=>{const r=indexedDB.open('shots',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{shotDb=null;bad(r.error)}}));
const inDb=async(mode,fn)=>{const t=(await db()).transaction('s',mode),r=fn(t.objectStore('s'));return new Promise((ok,bad)=>{t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>bad(t.error)})};
async function keepShots(kind,pics){if(!pics.length)return;try{const now=Date.now();await inDb('readwrite',s=>{pics.forEach((p,i)=>s.put({id:p.id||uid(),t:now+i,kind,data:p.data}))});const all=await allShots();if(all.length>300)await inDb('readwrite',s=>{all.slice(300).forEach(x=>s.delete(x.id))})}catch(e){}}
const allShots=async()=>{try{return(await inDb('readonly',s=>s.getAll())).sort((a,b)=>b.t-a.t)}catch(e){return[]}};
const wipeShots=()=>inDb('readwrite',s=>{s.clear()}).catch(()=>{});
async function openShots(){const all=await allShots(),out=[];let d='',g;all.forEach(x=>{const k=iso(new Date(x.t));if(k!==d){d=k;out.push(el('h2',{text:dayName(k)}),g=el('div',{class:'shots'}))}g.append(el('button',{type:'button','aria-label':'Фото '+new Date(x.t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),on:()=>openShot(x)},el('img',{src:x.data,alt:'',loading:'lazy'})))});
  openInfo('Фото',out.length?[el('p',{class:'hint',style:'margin-top:0',text:'Хранятся только в этом телефоне'}),...out]:[el('div',{class:'empty',text:'Здесь будут все снимки еды и продуктов'})])}
function openShot(x){openInfo('Фото',[el('img',{class:'bigshot',src:x.data,alt:'Снимок'}),btn('big','Это я съел',async()=>{const d=new Date(x.t),e=blank();e.date=iso(d);e.time=pad(d.getHours())+':'+pad(d.getMinutes());shootMeal(await small([{id:uid(),data:x.data}]),e)}),btn('soft','Приготовить из этого',()=>openCook([{id:x.id,data:x.data}])),btn('link','Все фото',openShots)])}

/* Обзор тарелки: только то, что можно посчитать */
function plateNotes(e){const items=itemsOf(e),t=sum(items),p=person(e.owner)||{},names=items.map(i=>i.n),out=[],add=(c,x)=>out.push([c,x]);if(!items.length)return out;
  const f=fits(names,p,foodsOf(e.owner));f.no.forEach(x=>add('no',x));f.warn.forEach(x=>add('test',x));
  before(e).filter(x=>x.good<x.all).forEach(x=>add('test',x.n+': раньше без жалоб '+x.good+' из '+x.all));
  if(+p.kcal)add('n0',Math.round(t.k/p.kcal*100)+' % дневной нормы');
  if(t.k>150){if(t.p*4/t.k>=.25)add('ok','Много белка, дольше сытно');else if(t.p*4/t.k<.1)add('n0','Белка мало');if(names.some(n=>GROUP.veg.has(n)))add('ok','Есть овощи');}
  return out.slice(0,5)}
const seeing=new Map(),others9={};
const entryOf=id=>data.entries.find(x=>x.id===id);
function changeMeal(id,o){const e=entryOf(id);if(!e||e.owner!==me)return;enqueue('saveEntry','entries',Object.assign({},e,o));calm()}
/* Названия с фото → продукты. Большая модель даёт и граммы, маленькая только блюдо */
async function seeMeal(id){if(seeing.has(id))return seeing.get(id).job;const e=entryOf(id),st={text:'Смотрю, что на фото…'};if(!ids(e).length)return;seeing.set(id,st);const tell=()=>mealPaint&&mealPaint(id);eyeSay=x=>{st.text=x<1?'Скачиваю распознавание… '+Math.round(x*100)+' %':'Запускаю…';tell()};
  st.job=(async()=>{try{const src=(await Promise.all(ids(e).map(rawOf))).filter(Boolean),names=[],items=[],alt=[];let unsure=false,vec=null;for(const p of src){const m=await lookMeal(p,x=>{st.text=x;tell()}),l=m.items?m.names:m.names.filter(n=>guess(n).items.length);if(src.length===1)vec=m.vec;if(!l.length)continue;if(m.none){alt.push(...l);continue}if(!m.sure)unsure=true;if(!names.includes(l[0])){names.push(l[0]);items.push(...m.items||guess(l[0]).items)}alt.push(...l.slice(1,m.sure?4:6))}
      const cur=entryOf(id);if(!cur)return;others9[id]=Object.assign([...new Set(alt)].filter(n=>!names.includes(n)).slice(0,5),{unsure,vec});if(names.length&&cur.food===NONAME)changeMeal(id,{food:names.filter(Boolean).join(', '),items:JSON.stringify(items.slice(0,20))});}
    catch(x){st.bad=x.shown?x.message:'Сейчас не получилось посмотреть фото'}finally{eyeSay=()=>{};st.done=1;const s=st;seeing.delete(id);if(s.bad)others9[id]=Object.assign([],{bad:s.bad});tell()}})();return st.job}
let mealPaint=null;
function openMeal(id){const e0=entryOf(id);if(!e0)return;if(e0.owner!==me)return readEntry(Object.assign({},e0,{fresh:[]}));let fix=false;const box=el('div',{class:'plate'}),n=ids(e0).length,strip=el('div',{class:'pstrip'},...ids(e0).map(x=>el('img',{alt:'Фото еды','data-pic':x}))),dots=el('div',{class:'dots'},...Array.from({length:n>1?n:0},(_,i)=>el('i',{class:i?'':'on'})));
  strip.onscroll=()=>{const k=Math.round(strip.scrollLeft/Math.max(1,strip.clientWidth));[...dots.children].forEach((d,i)=>d.classList.toggle('on',i===k))};
  const rename=t=>{const g=guess(t);learn(t,others9[id]?.vec);changeMeal(id,{food:t,items:JSON.stringify(g.items)});others9[id]=Object.assign([],{vec:others9[id]?.vec});fix=false;paint()};
  const paint=()=>{const e=entryOf(id);if(!e)return;const st=seeing.get(id),items=itemsOf(e),t=sum(items),alt=others9[id]||[],unnamed=e.food===NONAME,wait=!!st&&!st.done;
    const grams=(x,i)=>{const g=el('input',{inputmode:'numeric','aria-label':x.n+', граммы',value:String(x.g)});g.onchange=()=>{const v=Math.min(3000,Math.max(0,Math.round(+g.value.replace(',','.'))||0)),l=itemsOf(entryOf(id));if(v)Object.assign(l[i],{g:v,a:0});else l.splice(i,1);changeMeal(id,{items:JSON.stringify(l)});paint()};return el('div',{class:'row'},el('span',{},el('span',{class:'t',text:x.n})),el('span',{class:'s',text:int(x.k*x.g/100)+' ккал'}),el('label',{class:'gr'},g,'г'))};
    const field=()=>{const i=el('input',{type:'text','aria-label':'Что это',placeholder:'Например: гречка с курицей',autocomplete:'off'}),ok=()=>i.value.trim()?rename(i.value.trim().slice(0,200)):0;i.onkeydown=k=>{if(k.key==='Enter')ok()};const tips=el('div',{class:'chips'});i.oninput=()=>tips.replaceChildren(...suggest(i.value,6).map(f=>btn('',f.n,()=>rename(f.n))));return el('div',{},el('div',{class:'addrow'},i,btn('soft','ОК',ok)),tips)};
    const big=bigEye(),need=unnamed&&!wait&&!alt.bad&&(big?recall('eye-ok')!=='1':!eyeReady());
    box.replaceChildren(...[wait?el('div',{class:'thinking bare',role:'status'},el('i'),el('span',{text:st.text})):el('h2',{class:'rt',text:unnamed?(alt.bad||'Что на фото?'):e.food}),
      need?el('div',{},btn('big',big?'Можно, узнавай еду по фото':'Узнавать еду по фото',()=>{if(big)keep('eye-ok','1');seeMeal(id);paint()}),el('p',{class:'hint',text:big?'Фото еды уйдут на обработку в Cloudflare. Мы их там не сохраняем. Имя и записи дневника не отправляются.':'Один раз скачается 67 МБ. Фото остаются в телефоне.'})):null,
      alt.unsure&&!wait&&!fix&&!unnamed&&alt.length?el('div',{class:'maybe'},el('span',{class:'s',text:'Не это? Нажми верное'+(alt.vec?', я запомню':'')}),el('div',{class:'chips'},...alt.map(n=>btn('',n,()=>rename(n))),btn('','Другое',()=>{fix=true;paint()}))):null,
      !wait&&unnamed&&!need||fix?el('div',{class:'fix'},alt.length?el('div',{class:'chips'},...alt.map(n=>btn('',n,()=>rename(n)))):null,field()):null,
      items.length?el('div',{class:'sumline'},el('b',{class:'num',text:int(t.k)}),el('span',{class:'s',text:'ккал'}),...MAC.map(([k,w,nm])=>el('span',{class:'md m-'+k},el('i'),el('b',{text:int(t[k])+' г'}),el('span',{class:'s',text:nm})))):null,
      ...plateNotes(e).map(([c,x])=>el('p',{class:'note '+c},el('i'),el('span',{text:x}))),
      items.length?el('div',{class:'group'},...items.map(grams)):null,
      btn('big','Готово',()=>sheet.close()),el('div',{class:'quiet'},wait||need?null:btn('',fix?'Не менять':'Исправить',()=>{fix=!fix;paint()}),btn('','Подробнее',()=>openEntry(Object.assign({},entryOf(id),{fresh:[]}))),e.level?null:btn('','Самочувствие',()=>openRate(entryOf(id))))].filter(Boolean))};
  mealPaint=x=>{if(x===id&&box.isConnected)paint()};openInfo('',[strip,dots.children.length?dots:null,box]);sheet.dataset.kind='meal';paint();loadPics(strip)}
/* Камера → запись. Крестик её уже не потеряет */
function shootMeal(got,e){if(!got.length)return say('Фото не получилось, попробуй ещё раз');e=e||blank();e.fresh=got.slice(0,MAXPIC);e.food=NONAME;e.items='[]';enqueue('saveEntry','entries',e);last.fresh=e.id;if(tab==='today')day=e.date;draw();if(bigEye()?recall('eye-ok')==='1':eyeReady())seeMeal(e.id);openMeal(e.id)}
