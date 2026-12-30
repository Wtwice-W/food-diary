'use strict';
/* Слева плохо, справа отлично. Коды 0, 2, 3 старые, поэтому прежние записи не меняются */
const LEVEL=[['3','Очень плохо','no'],['2','Плохо','no'],['0','Нормально','mid'],['5','Хорошо','ok'],['4','Отлично','ok']];
const levelOf=v=>v==='1'?['1','Урчал живот','test']:LEVEL.find(l=>l[0]===v)||['','Ждёт ответа','wait'];
const STATUS={ok:'Можно',test:'Проверить',no:'Пока нет'};
const SYM=['урчание','боль','вздутие','диарея','тошнота','тяжесть','изжога'];
const TASTE=[['yes','Вкусно'],['mid','Нормально'],['no','Не вкусно']],MOOD=[['good','Хорошее'],['mid','Обычное'],['bad','Плохое']],MAXPIC=4;
const CTX=['стресс','месячные','плохой сон','болезнь','пропуск еды','таблетка от боли'];
const $=id=>document.getElementById(id),app=$('app'),msg=$('msg'),sheet=$('sheet');
const KINDS=[['meat','Мясо'],['fish','Рыба'],['dairy','Молочное'],['grain','Крупы и макароны'],['veg','Овощи'],['fruit','Фрукты'],['bread','Хлеб и выпечка'],['sweet','Сладкое']];
const EAT={yes:['Ем','ok'],mixed:['По-разному','test'],no:['Не ем','no']},WHY=['не люблю','бывает плохо','запретил врач'];
let data={entries:[],foods:[],people:[],links:[]},token=recall('token'),me='',who='',drafts={},pics={},tab='today',draft=null,query='',group='ok',timer;

function recall(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function keep(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
/* Без cookies: Google не выбирает аккаунт, вход только по нашему ключу */
async function call(fn,arg,ms){let r;try{r=await(await fetch(API,{method:'POST',body:JSON.stringify({fn,arg,token}),credentials:'omit',signal:AbortSignal.timeout?.(ms||45000)})).json()}catch(e){throw Object.assign(new Error('Нет связи, попробуй ещё раз.'),{net:true})}
  if(r.error){if(r.auth&&token)signedOut();throw Object.assign(new Error(r.error),{net:/^Ошибка сервера/.test(r.error)})}return r.data}
function signedOut(){token='';keep('token','');keep('cache','');queue=[];clearTimeout(again);data={entries:[],foods:[],people:[],links:[]};me=who='';draft=null;drafts={};pics={};if(sheet.open)sheet.close();show('enter')}
/* Пароль не покидает телефон: на сервер уходит только вычисленный из него ключ */
async function secret(login,pass){const t=new TextEncoder(),k=await crypto.subtle.importKey('raw',t.encode(pass),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:t.encode('food-diary|'+login),iterations:310000},k,256);return[...new Uint8Array(b)].map(x=>pad(x.toString(16))).join('')}
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const norm=s=>s.trim().toLowerCase().replace(/ё/g,'е');
const person=id=>data.people.find(p=>p.id===id),mine=list=>data[list].filter(x=>x.owner===who),own=()=>who===me;
function blank(){const d=new Date();return{id:uid(),date:iso(d),time:pad(d.getHours())+':'+pad(d.getMinutes()),food:'',level:'',symptoms:'',after:'',context:'',note:'',taste:'',mood:'',full:'',energy:'',power:'',lasted:'',photos:'',fresh:[],owner:me,isNew:true}}
function dayName(s){const [y,m,d]=s.split('-').map(Number),x=new Date(y,m-1,d),y1=new Date();y1.setDate(y1.getDate()-1);return s===iso(new Date())?'Сегодня':s===iso(y1)?'Вчера':x.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}
function el(t,p,...kids){const n=document.createElement(t);for(const k in p||{}){if(k==='on')n.onclick=p.on;else if(k==='text')n.textContent=p.text;else n.setAttribute(k,p[k])}n.append(...kids.filter(x=>x!=null));return n}
const btn=(cls,text,on)=>el('button',{class:cls,type:'button',text,on});
function say(t){msg.textContent=t;msg.hidden=false;clearTimeout(timer);timer=setTimeout(()=>msg.hidden=true,3500)}
function head(title,over,add){const b=add?el('button',{class:'plus',type:'button','aria-label':add[0],on:add[1]}):null;if(b)b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';return el('header',{},el('div',{},over?el('p',{text:over}):null,el('h1',{text:title})),b)}
function whose(){if(data.people.length<2)return null;const box=el('div',{class:'chips scroll whose',role:'group','aria-label':'Чей дневник'});
  data.people.forEach(p=>{const b=btn('',p.name,()=>{who=p.id;draft=null;query='';draw()});b.setAttribute('aria-pressed',p.id===who);box.append(b)});return box}
const sorted=()=>mine('entries').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
function put(list,item){const l=data[list],i=l.findIndex(x=>x.id===item.id);if(item.deleted==='1'){if(i>=0)l.splice(i,1)}else if(i<0)l.push(item);else l[i]=item}
/* Очередь: запись сразу видна и лежит в телефоне, на сервер уходит в фоне и повторяется, пока не дойдёт */
let queue=[],rev=0,flying=null,again,hold=0,late=false;
const saveQueue=()=>{try{queue.length?localStorage.setItem('queue',JSON.stringify(queue)):localStorage.removeItem('queue');return true}catch(e){return false}};
const waiting=id=>queue.find(q=>q.arg.id===id);
const shown=q=>q.gone?{id:q.arg.id,deleted:'1'}:Object.assign({},q.arg,{fresh:undefined});
function enqueue(fn,list,item){const c=Object.assign({},item,{owner:me}),old=queue.find(q=>q.arg.id===c.id&&!q.sent);delete c.isNew;let q;
  if(c.deleted)q={fn:fn.replace('save','delete'),list,arg:{id:c.id},gone:1,owner:me};
  else{if(list==='entries'){const got=ids(c);c.fresh=[...(old&&old.arg.fresh||[]).filter(p=>got.includes(p.id)),...(c.fresh||[])];c.fresh.forEach(p=>pics[p.id]=p.data);c.photos=[...new Set([...got,...c.fresh.map(p=>p.id)])].join(',')}q={fn,list,arg:c,owner:me}}
  queue=queue.filter(x=>x!==old);queue.push(q);rev++;put(list,shown(q));if(!saveQueue())say('Память телефона заполнена. Не закрывай сайт, пока запись отправляется');flush()}
function flush(){clearTimeout(again);if(flying||!token)return flying;flying=(async()=>{let q;while(token&&(q=queue.find(x=>!x.err))){q.sent=1;try{const got=await call(q.fn,q.arg);if(!queue.includes(q))return;queue=queue.filter(x=>x!==q);rev++;if(!queue.some(x=>x.arg.id===q.arg.id))put(q.list,q.gone?{id:q.arg.id,deleted:'1'}:got)}
      catch(e){q.sent=0;if(!token)return;if(e.net){again=setTimeout(flush,15000);break}q.err=e.message;say('Не сохранилось: '+e.message)}saveQueue();cache();calm()}saveQueue();calm()})().finally(()=>flying=null);return flying}
const cache=()=>me&&token&&keep('cache',JSON.stringify(data));
/* Не перерисовывать под пальцем: иначе нажатие теряется */
function calm(){if(hold||sheet.open||$('cam').open||/search|range/.test(document.activeElement?.type||'')&&document.activeElement.isConnected&&hold){late=true;return}late=false;draw()}
const lift=()=>setTimeout(()=>{hold=0;if(late)calm()},350);
document.addEventListener('pointerdown',()=>hold=1,true);['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,lift,true));
addEventListener('online',()=>flush());
const ids=e=>e.photos?e.photos.split(','):[];
async function loadPics(root){const need=[...root.querySelectorAll('img[data-pic]')];need.forEach(i=>{if(pics[i.dataset.pic])i.src=pics[i.dataset.pic]});
  const miss=[...new Set(need.map(i=>i.dataset.pic).filter(x=>!pics[x]))].slice(0,12);if(!miss.length)return;
  try{(await call('photos',{ids:miss})).forEach(p=>pics[p.id]=p.data);need.forEach(i=>{if(pics[i.dataset.pic])i.src=pics[i.dataset.pic]})}catch(e){}}

function entryRow(e){const q=waiting(e.id);return el('button',{class:'row',type:'button',on:()=>openEntry(Object.assign({fresh:[]},e))},ids(e)[0]?el('img',{class:'mini',alt:'','data-pic':ids(e)[0]}):null,
  el('span',{},el('span',{class:'t',text:e.food}),el('span',{class:'s',text:[e.time,itemsOf(e).length&&int(sum(itemsOf(e)).k)+' ккал',pains(e),e.symptoms&&afterText(e.after),label(TASTE,e.taste),label(FULL,e.full),e.context,q&&(q.err?'Не отправлено: '+q.err:'Отправляется…')].filter(Boolean).join(' · ')})),mark(e))}
const mark=e=>{const l=levelOf(e.level);return el('span',{class:'pill '+l[2]},miniFace(e.level),l[1])};
/* Самочувствие: пять кнопок и ползунок показывают одно и то же */
const FACE={'3':0,'2':25,'0':50,'5':75,'4':100},near=x=>LEVEL[Math.round(x/25)][0];
function feelBox(o,k,after){const NS='http://www.w3.org/2000/svg',s=(t,p)=>{const n=document.createElementNS(NS,t);for(const a in p)n.setAttribute(a,p[a]);return n};
  const face=s('svg',{viewBox:'0 0 80 80',class:'face','aria-hidden':'true'}),mouth=s('path',{}),eyes=[s('ellipse',{cx:28,cy:32,rx:4,ry:5}),s('ellipse',{cx:52,cy:32,rx:4,ry:5})];face.append(s('circle',{cx:40,cy:40,r:37}),...eyes,mouth);
  const word=el('b',{class:'word','aria-live':'polite'}),range=el('input',{type:'range',min:0,max:100,step:1,'aria-label':'Самочувствие'}),row=el('div',{class:'five',role:'group','aria-label':'Как самочувствие?'}),box=el('div',{class:'feel'},el('div',{class:'mood'},face,word),range,row);
  const look=(x,set)=>{const y=52+(x-50)*.02,c=(x-50)*.24;mouth.setAttribute('d','M24 '+(y-c/2)+' Q40 '+(y+c)+' 56 '+(y-c/2));eyes.forEach(e=>e.setAttribute('ry',set&&x>88?2.500:5));const v=near(x),i=LEVEL.findIndex(l=>l[0]===v);
    box.style.setProperty('--h',Math.round(4+x*1.360));box.classList.toggle('set',!!set);word.textContent=set?LEVEL[i][1]:'Нажми или потяни';range.setAttribute('aria-valuetext',set?LEVEL[i][1]:'не выбрано');[...row.children].forEach((b,n)=>b.setAttribute('aria-pressed',!!set&&n===i))};
  const set=v=>{const was=o[k];o[k]=v;if(was!==v&&after)after(v)};
  let anim;const go=(to)=>{cancelAnimationFrame(anim);const from=Number(range.value),t0=performance.now(),slow=!matchMedia('(prefers-reduced-motion:reduce)').matches;const step=t=>{const p=slow?Math.min(1,(t-t0)/260):1,x=from+(to-from)*(1-Math.pow(1-p,3));range.value=x;look(x,true);if(p<1)anim=requestAnimationFrame(step)};step(performance.now())};
  LEVEL.forEach(([v,t])=>row.append(btn('',t,()=>{set(v);go(FACE[v])})));
  range.oninput=()=>{cancelAnimationFrame(anim);const x=Number(range.value);look(x,true);set(near(x))};range.onchange=()=>go(FACE[near(Number(range.value))]);
  const x=o[k] in FACE?FACE[o[k]]:50;range.value=x;look(x,o[k] in FACE);return box}
const asks={};
function askCard(e){const o=asks[e.id]||(asks[e.id]={level:''}),go=btn('big','Сохранить',()=>{delete asks[e.id];const next=Object.assign({},e,{level:o.level});enqueue('saveEntry','entries',next);draw();if(o.level==='2'||o.level==='3')openRate(next);else say('Записано: '+levelOf(o.level)[1].toLowerCase())});go.disabled=!o.level;
  return el('div',{class:'ask'},el('span',{class:'t',text:e.food}),el('span',{class:'s',text:dayName(e.date)+', '+e.time}),feelBox(o,'level',()=>go.disabled=false),go,btn('link','Оценить подробнее',()=>openRate(Object.assign({},e,{level:o.level}))))}

/* Калории: если продукты ещё не сохранены в записи, оцениваем по названию */
function itemsOf(e){if(e.items)try{return JSON.parse(e.items)}catch(x){}return e.items===undefined||e.items===''?parseFood(e.food).items:[]}
const MAC=[['p','protein','Белки'],['c','carbs','Углеводы'],['f','fat','Жиры']],int=x=>Math.round(x).toLocaleString('ru-RU');
const DRAW={apple:'<path d="M12 8c-2-1.900-7.500-1.500-7.500 4.500C4.500 17 7.300 21 9.700 21c1 0 1.300-.5 2.300-.5s1.300.5 2.300.5c2.400 0 5.200-4 5.200-8.500C19.500 6.500 14 6.100 12 8zM12 7.500C12 5 13.300 3.300 15.500 3"/>',flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.380-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.500 2 4.900 4 6.500 2 1.600 3 3.500 3 5.500a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.500 2.500 0 0 0 2.500 2.500z"/>',p:'<path d="M14 4.500a5 5 0 0 0-5 5c0 1.500-2.500 3-3.500 4.500a3 3 0 0 0 4.500 4c1.500-1 3-3.500 4.500-3.500a5 5 0 0 0-.5-10zM6 18l-2 2"/>',c:'<path d="M12 21V9M12 12c-3 0-4.500-1.500-4.500-4.500C10.500 7.500 12 9 12 12zM12 12c3 0 4.500-1.500 4.500-4.500C13.500 7.500 12 9 12 12zM12 17.500c-3 0-4.500-1.500-4.500-4.500 3 0 4.500 1.500 4.500 4.500zM12 17.500c3 0 4.500-1.500 4.500-4.500-3 0-4.500 1.500-4.500 4.500zM12 6.500c-1-1-1-2.500 0-3.500 1 1 1 2.500 0 3.500z"/>',f:'<path d="M12 3.500c3 4 5.500 6.700 5.500 10.500a5.500 5.500 0 0 1-11 0c0-3.800 2.500-6.500 5.500-10.500z"/>',plate:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>'};
function ico(k,cls){const s=el('span',{class:'ico '+(cls||''),'aria-hidden':'true'});s.innerHTML='<svg viewBox="0 0 24 24">'+DRAW[k]+'</svg>';return s}
/* Кольца и числа доезжают от прошлого значения; повторный показ того же экрана ничего не дёргает */
const last={},still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function ring(key,part,cls,kid){const R=44,L=2*Math.PI*R,s=el('span',{class:'ring '+(cls||''),'aria-hidden':'true'}),to=L*(1-Math.min(1,Math.max(0,part||0))),from=last[key]??L;s.innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="go" cx="50" cy="50" r="44" stroke-dasharray="'+L+'"/></svg>';const g=s.querySelector('.go');g.style.strokeDashoffset=from;g.style.opacity=part>0?1:0;last[key]=to;if(from!==to)requestAnimationFrame(()=>requestAnimationFrame(()=>g.style.strokeDashoffset=to));if(kid)s.append(kid);return s}
function count(key,to,unit){const n=el('b',{class:'num'}),from=last['n'+key]??0,put=x=>n.replaceChildren(int(x),...unit?[el('small',{text:unit})]:[]);last['n'+key]=to;if(from===to||still()){put(to);return n}put(from);const t0=performance.now(),go=t=>{const k=Math.min(1,(t-t0)/600);put(from+(to-from)*(1-Math.pow(1-k,3)));if(k<1&&n.isConnected)requestAnimationFrame(go)};requestAnimationFrame(t=>{if(n.isConnected)go(t);else put(to)});return n}
let day=iso(new Date()),today0=day,page=0,eaten=recall('eaten')==='1';
const dayOf=n=>{const d=new Date();d.setDate(d.getDate()+n);return d};
function streak(){const days=new Set(mine('entries').map(e=>e.date));let n=0,i=days.has(iso(new Date()))?0:-1;while(days.has(iso(dayOf(i)))){n++;i--}return n}
const total=d=>sum(mine('entries').filter(e=>e.date===d).flatMap(itemsOf));
function week(goal){const box=el('div',{class:'week',role:'group','aria-label':'День'});for(let i=-6;i<=0;i++){const d=dayOf(i),k=iso(d),has=mine('entries').some(e=>e.date===k),b=el('button',{type:'button','aria-pressed':k===day,'aria-label':dayName(k)+(has?', есть записи':''),on:()=>{day=k;draw()}},el('span',{text:d.toLocaleDateString('ru-RU',{weekday:'short'})}),ring('w'+who+k,has?(goal?total(k).k/goal:1):0,has?'':'none',el('i',{text:String(d.getDate())})));box.append(b)}return box}
function pages(p,t,list){const goal=+p.kcal||0,g=k=>+p[k]||0,flip=()=>{eaten=!eaten;keep('eaten',eaten?'1':'');draw()};
  const show=(x,want,have=Math.round(x))=>!want||eaten?[have,'']:have<=want?[want-have,'осталось']:[have-want,'сверх нормы'],a=show(t.k,goal);
  const main=el('button',{class:'card main',type:'button',on:goal?flip:openNorm,'aria-label':'Калории: съедено '+int(t.k)+(goal?' из '+int(goal):'')},el('span',{},count('k'+who,a[0]),el('span',{class:'s',text:goal?(a[1]?'ккал '+a[1]:'ккал съедено из '+int(goal)):'ккал съедено'})),ring('k'+who,goal?t.k/goal:0,'xl',ico('apple')));
  const three=el('div',{class:'three'},...MAC.map(([k,w,n])=>{const x=show(t[k],g(w));return el('button',{class:'card m-'+k,type:'button',on:goal?flip:openNorm,'aria-label':n+': съедено '+int(t[k])+' г'+(g(w)?' из '+g(w):'')},count(k+who,x[0],'г'),el('span',{class:'s',text:n+(x[1]==='осталось'?'':x[1]?' сверх':'')}),ring(k+who,g(w)?t[k]/g(w):0,'',ico(k)))}));
  const feels=list.map(e=>FACE[e.level]).filter(x=>x!==undefined),avg=feels.length?feels.reduce((x,y)=>x+y,0)/feels.length:null,word=avg===null?'Пока нет ответа':levelOf(near(avg))[1],foods=mine('foods'),fs=foodsOf(who);
  const second=el('div',{class:'pg'},el('div',{class:'card main'},el('span',{},el('b',{class:'num word2',text:word}),el('span',{class:'s',text:'самочувствие за день'})),faceOf(avg)),el('div',{class:'three'},...[[list.length,'приёмов еды'],[fs.filter(f=>f.status==='ok').length,'можно есть'],[fs.filter(f=>f.status==='test').length,'проверяем']].map(([n,x])=>el('div',{class:'card'},el('b',{class:'num',text:String(n)}),el('span',{class:'s',text:x})))));
  const box=el('div',{class:'pages',tabindex:'0','aria-label':'Калории и самочувствие, листать вбок'},el('div',{class:'pg'},main,three),second),dots=el('div',{class:'dots'},...[0,1].map(i=>{const b=el('button',{type:'button','aria-label':i?'Самочувствие':'Калории',on:()=>box.scrollTo({left:i*box.clientWidth,behavior:still()?'auto':'smooth'})});return b}));
  const mark=()=>[...dots.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===page));box.onscroll=()=>{const n=Math.round(box.scrollLeft/Math.max(1,box.clientWidth));if(n!==page){page=n;mark()}};mark();requestAnimationFrame(()=>{if(page)box.scrollLeft=page*box.clientWidth});return[box,dots]}
function faceOf(x){const c=x===null?0:(x-50)*.24,y=52+((x??50)-50)*.02,s=el('span',{class:'feel'+(x===null?'':' set'),style:'margin:0;--h:'+Math.round(4+(x??50)*1.36),'aria-hidden':'true'});s.innerHTML='<svg viewBox="0 0 80 80" class="face big2"><circle cx="40" cy="40" r="37"/><ellipse cx="28" cy="32" rx="4" ry="5"/><ellipse cx="52" cy="32" rx="4" ry="5"/><path d="M24 '+(y-c/2)+' Q40 '+(y+c)+' 56 '+(y-c/2)+'"/></svg>';return s}
function meal(e){const t=sum(itemsOf(e)),q=waiting(e.id),pic=ids(e)[0];return el('button',{class:'meal',type:'button','data-id':e.id,on:()=>openEntry(Object.assign({fresh:[]},e))},pic?el('img',{alt:'','data-pic':pic}):el('span',{class:'nopic'},ico('plate')),
  el('span',{class:'in'},el('span',{class:'hd'},el('span',{class:'t',text:e.food}),el('span',{class:'tm',text:e.time})),el('span',{class:'kc'},ico('apple'),el('b',{text:itemsOf(e).length?int(t.k)+' ккал':'калории не указаны'})),itemsOf(e).length?el('span',{class:'mc'},...MAC.map(([k,w,n])=>el('span',{class:'m-'+k,'aria-label':n+' '+int(t[k])+' г'},ico(k),int(t[k])+' г'))):null,el('span',{class:'ft'},mark(e),!q&&e.symptoms?el('span',{class:'s cut',text:e.symptoms}):null,q?el('span',{class:'s',text:q.err?'Не отправлено: '+q.err:'Отправляется…'}):null)))}

function viewToday(){const now=iso(new Date());if(now!==today0){if(day===today0)day=now;today0=now}const p=person(who)||{},all=sorted(),list=all.filter(e=>e.date===day),wait=own()?all.filter(e=>e.level===''):[],n=streak();
  const top=el('header',{class:'home'},el('span',{class:'logo'},el('img',{src:'icon.png',alt:''}),el('h1',{text:'Дневник еды'})),el('span',{class:'side'},el('span',{class:'fire','aria-label':'Дней подряд: '+n},ico('flame'),el('b',{text:String(n)})),person(me)?el('button',{class:'ava',type:'button','aria-label':'Профиль: '+person(me).name,on:openProfile,text:person(me).name.trim()[0].toUpperCase()}):null));
  const row=(t,s,on)=>el('button',{class:'cook',type:'button',style:'width:100%;text-align:left',on},el('span',{},el('span',{class:'t',text:t}),el('span',{class:'s',text:s})),el('span',{class:'s','aria-hidden':'true',text:'›'}));
  const out=[top,whose(),week(+p.kcal||0),...pages(p,total(day),list)];
  if(own()&&!p.kcal)out.push(row('Рассчитать мою норму','Калории, белки, жиры и углеводы на день',openNorm));
  if(own()&&!p.done)out.push(row('Короткий опрос о еде','1–2 минуты, потом меньше вопросов',()=>openPerson(p)));
  data.links.filter(l=>!l.ok&&!l.mine).forEach(l=>out.push(linkCard(l)));
  if(wait.length&&day===now)out.push(el('h2',{text:'Как ты после еды?'}),askCard(wait[0]),wait.length>1?btn('link','Ещё ждут ответа: '+(wait.length-1),()=>show('log')):null);
  if(own()&&day===now)out.push(row('Что приготовить?','Сними продукты, подберу блюда',()=>{mode3='cook';snap()}));
  const nm=dayName(day);out.push(el('div',{class:'cap'},el('h2',{text:day===now?'Записано сегодня':nm[0].toUpperCase()+nm.slice(1)}),own()?el('button',{class:'plus sm',type:'button','aria-label':'Записать без фото',on:()=>{openEntry();if(day!==now&&draft&&!draft.food){draft.date=day;const i=$('f-date');if(i)i.value=day}},text:'+'}):null));
  out.push(list.length?el('div',{class:'meals'},...list.map(meal)):el('div',{class:'empty first'},ico('plate'),el('b',{text:day===now?'Сегодня записей ещё нет':'В этот день записей нет'}),own()&&day===now?el('span',{class:'s',text:'Нажми на камеру внизу и сними первую еду'}):null));
  return out}

/* Норма на день. Только «чтобы вес держался»: цели худеть нет намеренно */
function openNorm(){const p=person(me),key='n'+me,o=drafts[key]||(drafts[key]=Object.assign({},p)),year=new Date().getFullYear(),card=el('div',{class:'card norm'}),dec=k=>o[k]=String(o[k]||'').replace(',','.').trim();
  const inp={};const paint=r=>{MAC.concat([['k','kcal','Калории']]).forEach(([,w])=>{if(r)o[w]=String(r[w]);inp[w].value=o[w]||''});ringBox.replaceChildren(ring('norm',o.kcal?1:0,'xl',ico('apple')));thin.hidden=!(year-o.birth>=19&&o.weight/Math.pow(o.height/100,2)<18.5)};
  const calc=()=>{dec('weight');dec('height');const r=norm0(o,year);if(r)paint(r)};
  const num=(label,k,ph)=>{const n=line(label,o,k,'text',{inputmode:'decimal',autocomplete:'off',placeholder:ph}),i=n.querySelector('input'),f=i.oninput;i.oninput=()=>{f();calc()};return n};
  const cell=(k,w,n)=>{const i=inp[w]=el('input',{id:'f-'+w,inputmode:'numeric',autocomplete:'off',placeholder:'—'});i.oninput=()=>o[w]=i.value.trim();return el('label',{class:'nc m-'+k},el('span',{class:'s',text:n}),i)};
  const ringBox=el('span'),thin=el('p',{class:'hint',hidden:'',text:'Для твоего роста вес невысокий. Старайся есть не меньше нормы.'});
  card.append(el('div',{class:'main'},el('span',{},cell('k','kcal','ккал в день')),ringBox),el('div',{class:'three'},...MAC.map(([k,w,n])=>cell(k,w,n+', г'))));
  openSheet('Моя норма',o,'savePerson','people',x=>{const v=+x.kcal;if(!x.kcal)return'Заполни пол, год рождения, рост, вес и движение';if(!(v>=1200&&v<=6000))return'Калории: от 1200 до 6000';for(const [,w] of MAC)if(!/^\d{0,3}$/.test(x[w]||''))return'Проверь граммы';if(!norm0(x,year)&&(x.weight||x.height||x.birth))return'Проверь год рождения, рост и вес';return''},
    [pick('Пол',[['m','Мужской'],['f','Женский']],o,'sex',false,calc),num('Год рождения','birth','2005'),num('Рост, см','height','170'),num('Вес, кг','weight','60'),pick('Сколько двигаешься?',ACTIVE,o,'active',false,calc),el('span',{class:'lab',text:'Твоя норма, числа можно поменять'}),card,thin,el('p',{class:'hint',text:'Столько нужно примерно, чтобы вес держался. Рост и вес видишь только ты.'})],()=>{delete drafts[key]});paint()}

/* Калории внутри записи */
const pastItem=w=>{for(const x of sorted())if(x.items)for(const i of itemsOf(x))if(norm(i.n)===norm(w)&&i.k>0)return Object.assign({},i,{a:1});return null};
function guess(text){const r=parseFood(text),un=[];r.unknown.forEach(w=>{const k=pastItem(w);k?r.items.push(k):un.push(w)});return{items:r.items,unknown:un}}
function nutriBox(e){let adding=false,whole=false;const g0=guess(e.food);let list=e.items?itemsOf(e):g0.items;const box=el('div'),aiOut=el('div'),off=new Set(),store=()=>e.items=JSON.stringify(list),left=()=>unknown.filter(w=>!list.some(x=>norm(x.n)===norm(w)));let unknown=g0.unknown;if(!e.items&&list.length)store();
  /* Еда по фото: телефон предлагает названия, человек выбирает */
  const src=()=>e.fresh?.[0]?.data||pics[ids(e)[0]],ask=async()=>{const p=src();if(!p)return;aiOut.replaceChildren(el('div',{class:'empty thinking',role:'status'},el('i'),el('span',{text:'Смотрю, что на фото…'})));const line=aiOut.querySelector('span');eyeSay=x=>line.textContent=x<1?'Скачиваю распознавание… '+Math.round(x*100)+' %':'Запускаю распознавание…';
    try{const l=(await lookDish(p)).filter(n=>parseFood(n).items.length);if(!box.isConnected)return;aiOut.replaceChildren(...l.length?[el('span',{class:'lab',text:'Похоже на это? Нажми'}),el('div',{class:'chips see'},...l.map(n=>btn('',n,()=>{const b=$('f-food');e.food=e.food.trim()?e.food.trim()+', '+n.toLowerCase():n;if(b)b.value=e.food;box.sync();aiOut.querySelectorAll('button').forEach(x=>x.textContent===n&&x.remove())})))]:[el('p',{class:'hint',text:'Не узнал еду. Напиши название словами.'})])}catch(x){aiOut.replaceChildren(el('div',{class:'err',text:'Узнать по фото не получилось. Напиши название словами.'}))}finally{eyeSay=()=>{}}};
  /* Большая открытая база: ищем по слову только после нажатия */
  const look=async(w,b)=>{b.disabled=true;b.textContent='Ищу…';try{const l=await findWord(w);if(!box.isConnected)return;if(!l.length){b.textContent='В большой базе тоже нет';return}b.replaceWith(el('div',{class:'found'},...l.map(x=>el('button',{type:'button',on:()=>{list.push(Object.assign({},x,{n:w[0].toUpperCase()+w.slice(1),g:100,a:0}));store();paint()}},el('span',{text:x.n}),el('b',{text:int(x.k)+' ккал'})))))}catch(e){b.disabled=false;b.textContent='База не ответила, ещё раз'}};
  const unk=w=>{const m={v:'',g:''},put=()=>{const k=+m.v.replace(',','.'),g=+(m.g||100).toString().replace(',','.');if(!(k>0&&g>0&&g<=3000&&k/g*100<=950))return say('Напиши калории и граммы числом');list.push({n:w[0].toUpperCase()+w.slice(1),g:Math.round(g),k:Math.round(k/g*1000)/10,p:0,f:0,c:0,a:0});store();paint()};const f=(o,ph,l)=>{const i=el('input',{inputmode:'numeric',placeholder:ph,'aria-label':l+': '+w});i.oninput=()=>m[o]=i.value.trim();return i};
    return el('div',{class:'unk'},el('b',{text:'Не знаю: '+w}),el('span',{class:'s',text:'Напиши один раз, дальше запомню'}),el('div',{},el('label',{},f('v','90','Калории'),'ккал в'),el('label',{},f('g','100','Граммы'),'г'),btn('','Готово',put)),el('button',{class:'wide',type:'button',text:'Найти в большой базе',on:ev=>look(w,ev.currentTarget)}))};
  const paint=()=>{const t=sum(list),head=el('div',{class:'nut'},el('div',{class:'card kcalc'},ico('apple'),el('span',{},el('span',{class:'s',text:'Калории, примерно'}),el('b',{class:'num',text:int(t.k)}))),el('div',{class:'three'},...MAC.map(([k,w,n])=>el('div',{class:'card m-'+k},el('span',{class:'s'},ico(k),n),el('b',{text:int(t[k])+' г'})))));
    const rows=list.map((x,i)=>{const g=el('input',{inputmode:'numeric','aria-label':x.n+', граммы',value:String(x.g)}),kc=el('span',{class:'s',text:int(x.k*x.g/100)+' ккал'}),set=v=>{x.g=Math.min(3000,Math.max(0,Math.round(v)||0));x.a=0;store();paint()};g.onchange=()=>set(+g.value.replace(',','.'));const st=x.g>=100?25:x.g>=40?10:5;
      return el('div',{class:'row ing'},el('span',{},el('span',{class:'t',text:x.n}),kc),el('span',{class:'step'},el('button',{type:'button','aria-label':'Меньше: '+x.n,text:'−',on:()=>set(x.g-st)}),el('label',{},g,'г'),el('button',{type:'button','aria-label':'Больше: '+x.n,text:'+',on:()=>set(x.g+st)})),el('button',{class:'rm',type:'button','aria-label':'Убрать: '+x.n,text:'×',on:()=>{off.add(x.n);list.splice(i,1);store();paint()}}))});
    const m={n:'',g:'',k:'',p:'',f:'',c:''},form=adding?el('div',{class:'manual'},line('Название',m,'n','text',{autocomplete:'off'}),line('Граммы',m,'g','text',{inputmode:'decimal',placeholder:'100'}),line('Калории на всю порцию',m,'k','text',{inputmode:'decimal'}),...MAC.map(([k,w,n])=>line(n+', г',m,k,'text',{inputmode:'decimal',placeholder:'можно пропустить'})),btn('soft','Добавить продукт',()=>{const v=x=>+String(x||0).replace(',','.'),g=v(m.g)||100;if(!m.n.trim()||!m.k.trim()||['g','k','p','f','c'].some(k=>!(v(m[k])>=0)))return say('Напиши название и калории числом');const per=x=>Math.round(v(x)/g*1000)/10;const x={n:m.n.trim().slice(0,80),g:Math.round(g),k:per(m.k),p:per(m.p),f:per(m.f),c:per(m.c),a:0};if(g>3000||x.k>950)return say('Проверь граммы и калории');list.push(x);if(!e.food.trim()){e.food=x.n;const b=$('f-food');if(b)b.value=x.n}adding=false;store();paint()})):null;
    box.replaceChildren(...[aiOut,head,rows.length?el('div',{class:'group',style:'margin-top:10px'},...rows):null,...left().map(unk),form||btn('link','Добавить продукт вручную',()=>{adding=true;paint()})].filter(Boolean))};
  /* Текст изменился: свои правки остаются, угаданное обновляется */
  box.sync=()=>{if(whole)return;const r=guess(e.food);unknown=r.unknown;const kept=list.filter(x=>!x.a);list=[...kept,...r.items.filter(x=>!off.has(x.n)&&!kept.some(y=>y.n===x.n))].slice(0,20);store();paint()};
  paint();const first=()=>{if(!src()||e.food.trim())return;eyeReady()?ask():aiOut.replaceChildren(btn('soft','Узнать еду по фото',ask),el('p',{class:'hint',text:'Один раз скачается 67 МБ, лучше по Wi‑Fi. Фото остаются в телефоне.'}))};if(e.isNew)setTimeout(first,0);return box}
/* Поиск еды по названию в Open Food Facts: средние значения на 100 г */
const words9=new Map();async function findWord(w){if(words9.has(w))return words9.get(w);const r=await fetch('https://search.openfoodfacts.org/search?page_size=24&fields=product_name,brands,nutriments&q='+encodeURIComponent(w.slice(0,60)),{signal:AbortSignal.timeout?.(12000)});if(!r.ok)throw new Error();const got=new Set(),l=(await r.json()).hits.map(h=>{const u=h.nutriments||{},v=k=>Math.round((+u[k+'_100g']||0)*10)/10;return{n:String(h.product_name||'').trim().slice(0,60),k:v('energy-kcal'),p:v('proteins'),f:v('fat'),c:v('carbohydrates')}}).filter(x=>x.n&&x.k>0&&x.k<=900&&!got.has(x.n.toLowerCase())&&got.add(x.n.toLowerCase())).slice(0,5);words9.set(w,l);return l}

function viewLog(){const out=[head('Дневник','',own()?['Записать еду',()=>openEntry()]:null),whose()],all=sorted();if(!all.length)return[...out,el('div',{class:'empty',text:'Здесь появятся все записи'})];
  let day='',box;all.forEach(e=>{if(e.date!==day){day=e.date;const n=dayName(day);box=el('div',{class:'group'});const k=total(day).k;out.push(el('h2',{},n[0].toUpperCase()+n.slice(1),k?el('span',{class:'sumk',text:int(k)+' ккал'}):''),box)}box.append(entryRow(e))});
  out.push(btn('link','Скопировать последние 14 дней',copyLog));return out}
async function copyLog(){const d=new Date();d.setDate(d.getDate()-14);const from=iso(d);
  const text=person(who).name+':\n'+sorted().filter(e=>e.date>=from).reverse().map(e=>[e.date+' '+e.time,e.food,levelOf(e.level)[1],pains(e),e.symptoms&&afterText(e.after),e.lasted&&'длилось: '+e.lasted,label(FULL,e.full),label(ENERGY,e.energy),e.context,e.note].filter(Boolean).join(' | ')).join('\n');
  try{await navigator.clipboard.writeText(text);say('Скопировано')}catch(x){const t=el('textarea',{rows:8,'aria-label':'Текст для копирования'});t.value=text;app.append(t);t.focus();t.select();say('Скопируй выделенный текст')}}

function viewFoods(){const box=el('div',{class:'list'}),seg=el('div',{class:'seg',role:'group','aria-label':'Показать'}),search=el('input',{class:'search',type:'search',placeholder:'Найти продукт','aria-label':'Найти продукт'});search.value=query;
  const row=(f,tag)=>el(own()?'button':'div',own()?{class:'row',type:'button',on:()=>openFood(Object.assign({},f))}:{class:'row'},el('span',{},el('span',{class:'t',text:f.name}),f.known?el('span',{class:'s',text:f.known}):null,f.next?el('span',{class:'s',text:'Дальше: '+f.next}):null),tag?el('span',{class:'pill '+f.status,text:STATUS[f.status]}):null);
  const paint=()=>{const q=norm(query),l=mine('foods').filter(f=>q?norm(f.name).includes(q):f.status===group);seg.hidden=!!q;
    [...seg.children].forEach((b,i)=>b.setAttribute('aria-pressed',Object.keys(STATUS)[i]===group));
    box.replaceChildren(l.length?el('div',{class:'group'},...l.map(f=>row(f,q))):el('div',{class:'empty',text:q?'Такого продукта в списке нет: его ещё не проверяли':'Здесь пока пусто'}));if(q)box.style.marginTop='14px';else box.style.marginTop=''};
  for(const s in STATUS)seg.append(btn('',STATUS[s]+' '+mine('foods').filter(f=>f.status===s).length,()=>{group=s;paint()}));
  search.oninput=()=>{query=search.value;paint()};paint();return[head('Что можно','',own()?['Добавить продукт',()=>openFood()]:null),whose(),search,seg,box,...survey()]}
function survey(){const p=person(who);if(!p)return[];
  return[el('h2',{text:'Коротко о еде'}),el('div',{class:'group'},...KINDS.map(([k,t])=>{const a=EAT[p[k]]||['Не указано','wait'];return el('div',{class:'row'},el('span',{},el('span',{class:'t',text:t}),p[k+'_why']&&p[k]!=='yes'?el('span',{class:'s',text:p[k+'_why']}):null),el('span',{class:'pill '+a[1],text:a[0]}))})),
    p.note?el('div',{class:'group text sub',text:p.note}):null,own()?btn('link',p.done?'Изменить ответы':'Пройти опрос',()=>openPerson(p)):null]}

/* Вход и регистрация */
let mode='in';
function viewEnter(){const up=mode==='up',o={},err=el('div',{class:'err',role:'alert',hidden:''}),go=el('button',{class:'big',type:'submit',style:'margin-top:20px',text:up?'Создать аккаунт':'Войти'});
  const f=(label,k,type,extra)=>{const i=el('input',Object.assign({id:'a-'+k,name:k,type,autocapitalize:'none',spellcheck:'false'},extra));i.oninput=()=>o[k]=i.value;return el('label',{class:'line'},el('span',{text:label}),i)};
  const form=el('form',{novalidate:''},up?f('Код приглашения','invite','text',{autocomplete:'off'}):null,up?f('Имя','name','text',{autocomplete:'given-name',autocapitalize:'words'}):null,
    f('Логин','username','text',{autocomplete:'username',placeholder:up?'латиницей':''}),f('Пароль','password','password',{autocomplete:up?'new-password':'current-password',placeholder:up?'от 8 знаков':''}),
    up?el('p',{class:'hint',text:'Сохрани пароль, когда телефон предложит. Восстановить его автоматически пока нельзя.'}):null,err,go);
  form.onsubmit=async e=>{e.preventDefault();new FormData(form).forEach((v,k)=>o[k]=v);const login=(o.username||'').trim().toLowerCase(),t=go.textContent;err.hidden=true;
    const fail=x=>{err.textContent=x;err.hidden=false;go.disabled=false;go.textContent=t};
    if(!/^[a-z0-9_.-]{3,30}$/.test(login))return fail('Логин: 3–30 латинских букв или цифр');if((o.password||'').length<(up?8:1))return fail(up?'Пароль: хотя бы 8 знаков':'Напиши пароль');if(up&&!(o.name||'').trim())return fail('Напиши имя');if(up&&!(o.invite||'').trim())return fail('Напиши код приглашения');
    go.disabled=true;go.textContent='Подожди…';try{const key=await secret(login,o.password);token='';token=(await call(up?'register':'login',{login,key,name:o.name,invite:o.invite})).token;keep('token',token);mode='in';await start();if(up&&person(me))openPerson(person(me))}catch(x){fail(x.message)}};
  return[el('div',{class:'brand'},el('img',{src:'icon.png',alt:''}),el('h1',{text:'Дневник еды'}),el('p',{text:up?'Создай свой профиль':'Что ты ешь и как себя чувствуешь'})),form,btn('link',up?'У меня уже есть аккаунт':'Создать аккаунт',()=>{mode=up?'in':'up';draw()})]}

function viewHelp(){const list=a=>el('div',{class:'group'},...a.map(t=>el('div',{class:'row'},el('span',{text:t}))));return[head('Правила'),
  el('h2',{text:'Новый продукт'}),list(['Один новый продукт за раз','День 1: маленькая порция','День 2: обычная порция','Потом 2 дня только наблюдать','Не проверять при месячных, стрессе, болезни и на праздниках']),
  el('h2',{text:'Когда менять список'}),list(['Две спокойные порции в разные недели: можно','Урчит: повторить позже','Боль, вздутие или диарея: пока нет, минимум 4 недели','Запрет врача снимает только врач']),
  el('h2',{text:'Каждый день'}),list(['Есть 3 раза, не пропускать еду','Не убирать продукт, если реакции не было']),
  el('h2',{text:'Сразу звонить 113'}),el('div',{class:'group text',text:'Чёрный стул, рвота с кровью, обморок, сильная непроходящая боль, отёк лица, трудно дышать'}),el('a',{class:'big call',href:'tel:113',text:'Позвонить 113'})]}

/* Окна записи */
function area(label,o,k,ph){const id='f-'+k,t=el('textarea',{id,rows:2,placeholder:ph||''});t.value=o[k]||'';t.oninput=()=>o[k]=t.value;return el('div',{},el('label',{class:'lab',for:id,text:label}),t)}
function line(label,o,k,type,extra){const i=el('input',Object.assign({id:'f-'+k,type},extra||{}));i.value=o[k]||'';i.oninput=()=>o[k]=i.value;return el('label',{class:'line'},el('span',{text:label}),i)}
function pick(label,opts,o,k,many,after){const box=el('div',{class:'chips',role:'group','aria-label':label}),get=()=>o[k]?o[k].split(', '):[];
  const paint=()=>[...box.children].forEach((b,i)=>b.setAttribute('aria-pressed',many?get().includes(opts[i][0]):o[k]===opts[i][0]));
  opts.forEach(([v,t])=>box.append(btn('',t,()=>{if(many){const s=get();o[k]=(s.includes(v)?s.filter(x=>x!==v):[...s,v]).join(', ')}else o[k]=o[k]===v&&k!=='status'?'':v;paint();if(after)after()})));paint();
  return el('div',{},el('span',{class:'lab',text:label}),box)}
function openSheet(title,item,fn,list,check,kids,after,view,keepIt){if(list==='entries'&&item.items===undefined)item.items='';const err=el('div',{class:'err',role:'alert',hidden:''}),go=btn('big','Сохранить');
  const fail=t=>{err.textContent=t;err.hidden=false;err.scrollIntoView({block:'nearest'})};
  const run=async(b,obj,done)=>{if(list!=='people'){if(list==='entries'&&!obj.deleted&&!obj.items)obj.items=JSON.stringify(guess(obj.food).items);enqueue(fn,list,obj);if(list==='entries'){if(item.isNew){draft=null;last.fresh=item.id}if(!obj.deleted&&tab==='today')day=item.date}sheet.close();draw();return say(done)}const t=b.textContent;b.disabled=true;b.textContent='Сохраняю…';err.hidden=true;try{const c=Object.assign({},obj);delete c.isNew;put(list,await call(fn,c));cache();sheet.close();if(after)after();draw();say(done)}catch(e){b.disabled=false;b.textContent=t;fail('Не сохранилось. Текст на месте, проверь связь и попробуй ещё раз. '+(e.message||''))}};
  go.onclick=()=>{const bad=check(item);if(bad)return fail(bad);run(go,item,'Сохранено')};
  let del=null;if(!keepIt&&!item.isNew&&list!=='people'&&item.owner===me){let sure=false;del=btn('link danger','Удалить',()=>{if(!sure){sure=true;del.textContent='Точно удалить?';return}run(del,Object.assign({},item,{deleted:'1'}),'Удалено')})}
  sheet.replaceChildren(el('div',{class:'top'},btn('','Отмена',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:title}),el('span')),el('div',{class:'body'},...kids,...view?[]:[err,go,del||'']));const bd=sheet.querySelector('.body');['input','click'].forEach(t=>bd.addEventListener(t,x=>{if(!go.contains(x.target))err.hidden=true}));if(!sheet.open)sheet.showModal();sheet.scrollTop=0}

function photoBox(e){const box=el('div',{}),paint=()=>{const list=[...ids(e).map(id=>({id})),...e.fresh],row=el('div',{class:'pics'});
    list.forEach(p=>{const i=el('img',{alt:'Фото еды'});if(p.data)i.src=p.data;else i.dataset.pic=p.id;row.append(el('div',{},i,el('button',{type:'button','aria-label':'Убрать фото',text:'×',on:()=>{e.photos=ids(e).filter(x=>x!==p.id).join(',');e.fresh=e.fresh.filter(x=>x.id!==p.id);paint()}})))});
    box.replaceChildren(list.length?row:'',list.length<MAXPIC?btn('soft',list.length?'Добавить ещё фото':'Добавить фото',async()=>{const got=await camera('eat',MAXPIC-list.length);if(got)e.fresh.push(...await small(got.pics));paint()}):'');box.firstChild&&(box.lastChild.style.marginTop='10px');loadPics(box)};paint();return box}
function readEntry(e){const l=levelOf(e.level),T=label,rows=[['Когда',dayName(e.date)+', '+e.time],['Калории',itemsOf(e).length&&'примерно '+int(sum(itemsOf(e)).k)],['Самочувствие',l[1]],['Что именно',pains(e)],['Когда началось',e.symptoms&&afterText(e.after)],['Сколько длилось',e.lasted],['Сытость',T(FULL,e.full)],['Энергия',T(ENERGY,e.energy)],['Вкус',T(TASTE,e.taste)],['Настроение',T(MOOD,e.mood)],['Что ещё было',e.context],['Заметка',e.note]].filter(r=>r[1]);
  const row=el('div',{class:'pics'},...ids(e).map(id=>el('img',{alt:'Фото еды','data-pic':id})));openSheet(person(e.owner).name,e,'','',null,[el('h2',{text:e.food}),row,el('div',{class:'group',style:'margin-top:12px'},...rows.map(r=>el('div',{class:'row'},el('span',{text:r[0]}),el('span',{class:'s',text:r[1]}))))],null,true);loadPics(row)}
const small=async l=>(await Promise.all(l.map(async p=>({id:p.id,data:await fromUrl(p.data,x=>shrink(x,x.naturalWidth,x.naturalHeight)).catch(()=>'')})))).filter(p=>p.data);
let mode3='eat',scan3='code';
async function snap(){const got=await camera();if(!got){newCode='';newGood=null;return}if(got.mode!=='check'||!got.pic){newCode='';newGood=null}mode3=got.mode;if(who!==me){who=me;draw()}if(got.mode==='check')got.pic?openLabel(got.pic):openCheck(got.code);else if(got.mode==='cook')openCook(got.pics);else shootMeal(await small(got.pics));behind(got.still)}
function shootMeal(got){if(!got.length)return say('Фото не получилось, попробуй ещё раз');const old=draft&&(draft.food||draft.fresh.length)?draft:null;draft=old||blank();draft.fresh=[...draft.fresh,...got].slice(0,MAXPIC);openEntry(draft)}
function openEntry(e){if(e&&e.owner!==me)return readEntry(e);if(!e){if(!draft)draft=blank();else if(!draft.food&&!draft.fresh.length){const id=draft.id;draft=Object.assign(blank(),{id})}e=draft}
  const food=area('Что съедено?',e,'food','Например: гречка, овощи, соус'),box=food.querySelector('textarea'),fast=el('div',{class:'chips scroll',role:'group','aria-label':'Быстро добавить'});
  const nut=nutriBox(e),typed=box.oninput;let tm;box.oninput=()=>{typed();clearTimeout(tm);tm=setTimeout(()=>nut.isConnected&&nut.sync(),450)};box.onchange=()=>{clearTimeout(tm);nut.sync()};
  mine('foods').filter(f=>f.status==='ok').forEach(f=>fast.append(btn('',f.name,()=>{e.food=e.food.trim()?e.food.trim()+', '+f.name.toLowerCase():f.name;box.value=e.food;nut.sync()})));
  openSheet(e.isNew?'Новая запись':'Запись',e,'saveEntry','entries',x=>x.food.trim()?'':'Напиши, что было съедено',[photoBox(e),food,fast,nut,line('День',e,'date','date'),line('Время',e,'time','time'),
    el('span',{class:'lab',text:'Как самочувствие? Можно ответить позже'}),rateBox(e,true)])}
function openFood(f){f=f||{id:uid(),name:query,status:'test',known:'',next:'',owner:me,isNew:true};
  openSheet(f.isNew?'Новый продукт':'Продукт',f,'saveFood','foods',x=>x.name.trim()?'':'Напиши название продукта',[area('Продукт',f,'name'),pick('Можно ли есть?',Object.entries(STATUS),f,'status'),area('Что известно',f,'known'),area('Что дальше',f,'next')])}

/* Профиль и опрос: незаконченные ответы остаются, если окно закрыть */
function openPerson(p){const key=p.id,o=drafts[key]||(drafts[key]=Object.assign({},p));['sex','birth','height','weight','active','kcal','protein','fat','carbs'].forEach(k=>delete o[k]);
  const kids=KINDS.map(([k,t])=>{const more=el('div',{class:'sub'}),paint=()=>{const v=o[k];if(v==='yes'||!v)o[k+'_why']='';if(v==='no'&&!WHY.includes(o[k+'_why']))o[k+'_why']='';if(v==='mixed'&&WHY.includes(o[k+'_why']))o[k+'_why']='';
      more.replaceChildren(...v==='no'?[pick('Почему?',WHY.map(x=>[x,x]),o,k+'_why')]:v==='mixed'?[area('Что можно, а что нет?',o,k+'_why')]:[])};paint();
    return el('div',{},pick(t,Object.entries(EAT).map(([v,a])=>[v,a[0]]),o,k,false,paint),more)});
  openSheet('Опрос о еде',o,'savePerson','people',x=>{if(!x.name.trim())return'Напиши имя';x.done=iso(new Date());return''},
    [line('Имя',o,'name','text',{placeholder:'Как тебя зовут',autocomplete:'off'}),el('p',{class:'s sub',text:'Непонятное можно пропустить и дополнить потом.'}),...kids,pick('Отмечать месячные в дневнике?',[['1','Да']],o,'cycle'),area('Что ещё важно?',o,'note','Аллергии, нелюбимое, запреты врача')],
    ()=>{delete drafts[key]})}
function linkCard(l){return el('div',{class:'ask',style:'margin-top:12px'},el('span',{class:'t',text:l.name+' хочет общий дневник'}),el('span',{class:'s',text:'Вы будете видеть записи и опрос друг друга. Прекратить можно в любой момент.'}),el('div',{class:'two'},btn('soft','Нет',()=>act('answer',{id:l.id},'Отклонено')),btn('soft','Согласиться',()=>act('answer',{id:l.id,yes:true},'Теперь дневники общие'))))}
async function act(fn,arg,done){try{await call(fn,arg);if(sheet.open)sheet.close();who=me;await refresh();draw();say(done)}catch(e){say(e.message)}}
function openProfile(){const p=person(me),o={login:''},rows=data.links.filter(l=>l.ok||l.mine);
  sheet.replaceChildren(el('div',{class:'top'},btn('','Закрыть',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:p.name}),el('span')),el('div',{class:'body'},btn('big',p.kcal?'Моя норма: '+int(p.kcal)+' ккал':'Рассчитать мою норму',openNorm),btn('soft',p.done?'Изменить ответы опроса':'Пройти опрос',()=>openPerson(p)),
    el('span',{class:'lab',text:'Общий дневник'}),rows.length?el('div',{class:'group'},...rows.map(l=>el('div',{class:'row'},el('span',{},el('span',{class:'t',text:l.ok?l.name:'Запрос отправлен'}),el('span',{class:'s',text:l.ok?'Вы видите дневники друг друга':'Ждёт согласия'})),btn('danger',l.ok?'Прекратить':'Отменить',()=>act('answer',{id:l.id},'Готово'))))):null,
    line('Логин человека',o,'login','text',{autocapitalize:'none',autocomplete:'off',spellcheck:'false'}),btn('link','Попросить общий доступ',()=>o.login.trim()?act('ask',o,'Если такой логин есть, запрос отправлен'):say('Напиши логин')),
    btn('link danger','Выйти',async e=>{const b=e.currentTarget;if(queue.length&&!b.dataset.sure){b.disabled=true;await flush();b.disabled=false;if(queue.length){b.dataset.sure=1;b.textContent='Не отправлено записей: '+queue.length+'. Всё равно выйти?';return}}queue=[];saveQueue();try{await call('logout',{})}catch(e){}signedOut()})));if(!sheet.open)sheet.showModal()}

/* Камера. Возвращает снятые фото, уже уменьшенные; оригиналы не сохраняются и не отправляются */
function shrink(src,w,h){const c=document.createElement('canvas');let side=560,q=.72,out='';for(let i=0;i<9;i++){const k=Math.min(1,side/Math.max(w,h));c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<42000)return out;if(q>.5)q-=.11;else side=Math.round(side*.8)}return out.length<45000?out:''}
async function fromUrl(u,fn){const i=new Image();await new Promise((ok,bad)=>{i.onload=ok;i.onerror=bad;i.src=u});return fn(i)}
async function fromFile(f,fn){const u=URL.createObjectURL(f);try{return await fromUrl(u,fn)}finally{URL.revokeObjectURL(u)}}
function draw2(src,w,h,side){const k=Math.min(1,side/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);return c}
let zx;function loadZx(){return zx||(zx=new Promise((ok,bad)=>{const s=el('script',{src:'zxing.js'});s.onload=()=>{const Z=window.ZXing,r=new Z.MultiFormatReader(),F=Z.BarcodeFormat;r.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E]],[Z.DecodeHintType.TRY_HARDER,true]]));ok(c=>{try{return r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText()}catch(e){return''}})};s.onerror=()=>{zx=null;s.remove();bad(new Error())};document.head.append(s)}))}
const MODES=[['cook','Приготовить',20,'<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 12h2M20 12h2M9 6c0-1.500 1.500-1.500 1.500-3M14 6c0-1.500 1.500-1.500 1.500-3"/>'],['eat','Съедено',MAXPIC,'<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3z"/>'],['check','Можно ли?',0,'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5"/>']];
const calmMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function svg(d){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML=d;return s}
/* Без режима: три на выбор. С режимом (добавить фото к записи): только он */
function camera(only,limit){return new Promise(done=>{const cam=$('cam'),got=[];let stream=null,over=false,mode=only||mode3,scan=0,live=false,caught=false,warm=false,zoom=1,hard=1,caps={},light=false;
  const max=()=>limit||MODES.find(m=>m[0]===mode)[2],track=()=>stream&&stream.getVideoTracks()[0];
  const stop=()=>{clearInterval(scan);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null},end=r=>{if(over)return;over=true;stop();document.removeEventListener('visibilitychange',away);cam.oncancel=null;cam.close();cam.replaceChildren();done(r||null)};
  const round=(cls,label,d,on)=>{const b=el('button',{class:'rnd '+cls,type:'button','aria-label':label,on});b.append(svg(d));return b};
  const video=el('video',{playsinline:'',muted:'',autoplay:'',hidden:''});video.muted=true;
  const shoot=el('button',{id:'shoot',type:'button','aria-label':'Снять',disabled:''},el('i')),stack=el('span',{class:'stack'}),ready=el('button',{class:'done',type:'button',on:()=>end({mode,pics:got,still:got[got.length-1]?.data})},stack,el('span',{class:'dt',text:'Готово'})),view=el('div',{class:'why'},el('p',{text:'Включаю камеру…'})),white=el('div',{class:'white'}),scene=el('div',{class:'scene'},video,el('div',{class:'shade'}),white),aim=el('div',{class:'aim','aria-hidden':'true'},el('i'),el('i'),el('i'),el('i'),el('b')),tip=el('div',{class:'tip',role:'status'}),pill=el('span',{class:'slide'}),strip=el('div',{class:'modes glass',role:'group','aria-label':'Режим камеры'},pill),kind=el('div',{class:'kind glass',role:'group','aria-label':'Что снимаем'}),zooms=el('div',{class:'zoom glass',role:'group','aria-label':'Приближение'}),torch=round('glass','Фонарик','<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',async()=>{const v=!light;try{await track().applyConstraints({advanced:[{torch:v}]});light=v;torch.setAttribute('aria-pressed',v)}catch(e){torch.classList.add('gone')}});torch.classList.add('gone');
  [['code','Штрихкод'],['list','Состав']].forEach(([v,t])=>{const b=btn('',t,()=>{if(caught)return;scan3=v;paint()});b.dataset.v=v;kind.append(b)});
  const hint=t=>{tip.textContent=t;tip.classList.toggle('gone',!t)};
  /* Приближение: сразу увеличиваем картинку, потом просим саму камеру, если она умеет */
  const scale=()=>Math.max(1,zoom/hard),look2=()=>{video.style.transform='scale('+scale()+')';[...zooms.children].forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z===zoom))};
  const lens=async()=>{const z=zoom,t=track();if(!t||!caps.zoom||z===hard||z<caps.zoom.min||z>caps.zoom.max)return;try{await t.applyConstraints({advanced:light?[{zoom:z,torch:true}]:[{zoom:z}]});const now=t.getSettings().zoom;if(now>0){hard=now;look2();if(zoom!==z)lens()}}catch(e){caps.zoom=null}};
  const setZoom=(z,settle)=>{zoom=Math.min(5,Math.max(1,z));look2();if(settle)lens()};
  [1,2,3].forEach(z=>{const b=btn('',z+'×',()=>setZoom(z,true));b.dataset.z=z;b.setAttribute('aria-label','Приближение '+z);zooms.append(b)});
  /* Кадр с учётом приближения */
  const grab=side=>{const s=scale(),w=video.videoWidth/s,h=video.videoHeight/s,k=Math.min(1,side/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d',{willReadFrequently:true}).drawImage(video,(video.videoWidth-w)/2,(video.videoHeight-h)/2,w,h,0,0,c.width,c.height);return c};
  const place=()=>{const b=strip.querySelector('[aria-pressed=true]');if(b){pill.style.left=b.offsetLeft+'px';pill.style.width=b.offsetWidth+'px'}};
  const paint=()=>{cam.dataset.m=mode;cam.dataset.k=mode==='check'?scan3:mode;strip.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));place();const c=mode==='check',list=c&&scan3==='list';kind.hidden=!c;[...kind.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===scan3));view.hidden=live;video.hidden=aim.hidden=zooms.hidden=!live;
    ready.classList.toggle('gone',c||!got.length);stack.replaceChildren(...got.length?[...got.slice(-2).map(p=>el('img',{src:p.data,alt:''})),el('b',{text:String(got.length)})]:[]);ready.setAttribute('aria-label','Готово, фото: '+got.length);
    if(list)warmText().catch(()=>{});if(mode==='cook'&&live&&eyeReady()&&!warm){warm=true;askEye('food').catch(()=>{})}hint(!live?'':list?'Весь состав в рамку':c?'Наведи на штрихкод':got.length>max()?'Здесь до '+max()+' фото, лишние не добавятся':got.length?'':mode==='cook'?'Снимай по 1–4 продукта':'Тарелка целиком в кадре');
    clearInterval(scan);if(c&&!list&&!caught){loadZx().catch(()=>hint('Не загрузилось, проверь связь'));scan=setInterval(look,280)}};
  /* Штрихкод найден: кадр замирает, уголки сжимаются и зеленеют */
  const found=code=>{if(!code||over)return false;if(caught)return true;caught=true;clearInterval(scan);navigator.vibrate?.(60);let still='';if(live&&video.videoWidth){still=grab(900).toDataURL('image/jpeg',.7);video.pause();aim.classList.add('hit');hint('Нашёл')}setTimeout(()=>end({mode:'check',code,still}),live&&!calmMotion()?480:0);return true};
  let busy=false;const look=async()=>{if(busy||caught||mode!=='check'||scan3!=='code'||!video.videoWidth||!stream)return;busy=true;try{const code=(await loadZx())(grab(1000));if(mode==='check'&&scan3==='code')found(code)}catch(e){}busy=false};
  /* Снимок улетает в стопку, кнопка при этом свободна */
  const fly=src=>{if(calmMotion()||!live)return;const a=cam.getBoundingClientRect(),b=stack.getBoundingClientRect(),i=el('img',{class:'fly',src,alt:''});cam.append(i);i.animate([{inset:'0px',borderRadius:'0px'},{inset:a.height*.16+'px '+a.width*.11+'px '+a.height*.3+'px',borderRadius:'32px',offset:.35},{inset:(b.top-a.top)+'px '+(a.right-b.right)+'px '+(a.bottom-b.bottom)+'px '+(b.left-a.left)+'px',borderRadius:'14px'}],{duration:560,easing:'cubic-bezier(.5,0,.2,1)'}).onfinish=()=>i.remove();white.animate([{opacity:.8},{opacity:0}],{duration:260})};
  const add=d=>{if(over)return;if(got.length>=max())return hint('Уже '+max()+' фото, нажми «Готово»');got.push({id:uid(),data:d});paint();fly(d);if(only&&got.length>=max())setTimeout(()=>end({mode,pics:got}),live&&!calmMotion()?560:0)};
  const files=async i=>{const l=[...i.files];i.value='';for(const f of l.slice(0,mode==='check'?1:20)){try{if(mode==='check'&&scan3==='list')end({mode,pic:await fromFile(f,x=>draw2(x,x.naturalWidth,x.naturalHeight,2200))});else if(mode==='check'){const read=await loadZx(),code=await fromFile(f,x=>read(draw2(x,x.naturalWidth,x.naturalHeight,1600))||read(draw2(x,x.naturalWidth,x.naturalHeight,800)));if(!found(code))hint('Штрихкод не найден, сними ближе')}else add(await fromFile(f,x=>draw2(x,x.naturalWidth,x.naturalHeight,1280).toDataURL('image/jpeg',.8)))}catch(e){hint('Фото не открылось')}if(over)return}};
  /* Состав: только то, что в рамке, меньше лишнего текста и быстрее */
  const cut=()=>{const v=video.getBoundingClientRect(),a=aim.getBoundingClientRect(),k=Math.max(v.width/video.videoWidth,v.height/video.videoHeight),X=x=>Math.min(video.videoWidth,Math.max(0,(x-v.left-v.width/2)/k+video.videoWidth/2)),Y=y=>Math.min(video.videoHeight,Math.max(0,(y-v.top-v.height/2)/k+video.videoHeight/2)),x=X(a.left),y=Y(a.top),w=X(a.right)-x,h=Y(a.bottom)-y,c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(video,x,y,w,h,0,0,c.width,c.height);return c};
  const lib=el('input',{type:'file',accept:'image/*',multiple:'','aria-label':'Выбрать из галереи'});lib.onchange=()=>files(lib);
  shoot.onclick=async()=>{if(!video.videoWidth||caught||over)return;if(mode==='check'&&scan3==='list')end({mode,pic:cut(),still:grab(900).toDataURL('image/jpeg',.7)});else if(mode==='check'){try{if(!found((await loadZx())(grab(1600))))hint('Не вижу штрихкод, поднеси ближе')}catch(e){hint('Не загрузилось, проверь связь')}}else add(grab(1280).toDataURL('image/jpeg',.8))};
  const pickMode=m=>{if(caught||only||m===mode)return;mode=m;paint()};
  if(!only)MODES.forEach(([m,t,,d])=>{const b=btn('','',()=>pickMode(m));b.append(svg(d),el('span',{text:t}));b.dataset.m=m;strip.append(b)});
  const mid=el('div',{class:'mid2'},aim,view),lb=el('label',{class:'lib rnd glass'},svg('<rect x="3.500" y="4.500" width="17" height="15" rx="3.500"/><circle cx="9" cy="10" r="1.700"/><path d="M4 17l4.500-4 3 2.500 3.500-4 5.500 5"/>'),lib);
  cam.replaceChildren(scene,el('div',{class:'bar'},round('glass','Отмена','<path d="M6 6l12 12M18 6L6 18"/>',()=>end()),tip,torch),mid,el('div',{class:'tools'},kind,zooms),only?'':strip,el('div',{class:'low'},lb,shoot,ready));cam.oncancel=e=>{e.preventDefault();end()};
  /* Два пальца приближают, свайп меняет режим */
  let t0=null;const gap=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  mid.ontouchstart=e=>{t0=e.touches.length===2?{d:gap(e),z:zoom}:{x:e.touches[0].clientX,y:e.touches[0].clientY}};
  mid.ontouchmove=e=>{e.preventDefault();if(t0&&t0.d&&e.touches.length===2)setZoom(t0.z*gap(e)/t0.d)};
  mid.ontouchend=e=>{if(!t0)return;if(t0.d){if(e.touches.length<2){lens();t0=null}return}const p=e.changedTouches[0],x=p.clientX-t0.x;if(Math.abs(x)>55&&Math.abs(x)>1.500*Math.abs(p.clientY-t0.y)){const i=MODES.findIndex(m=>m[0]===mode)+(x<0?1:-1);if(MODES[i])pickMode(MODES[i][0])}t0=null};
  cam.showModal();paint();look2();
  const on=async()=>{try{if(!navigator.mediaDevices?.getUserMedia)throw new Error();const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false});if(over||stream){s.getTracks().forEach(t=>t.stop());return}
      stream=s;hard=1;light=false;torch.setAttribute('aria-pressed','false');video.srcObject=s;video.hidden=false;await video.play();live=true;shoot.disabled=false;try{caps=track().getCapabilities?.()||{}}catch(e){caps={}}torch.classList.toggle('gone',!caps.torch);paint();look2();lens()}
    catch(e){if(over)return;stop();live=false;shoot.disabled=true;torch.classList.add('gone');const n=el('input',{type:'file',accept:'image/*',capture:'environment','aria-label':'Снять обычной камерой'});n.onchange=()=>files(n);view.replaceChildren(el('p',{text:e.name==='NotAllowedError'?'Нет разрешения на камеру внутри сайта. Можно снять обычной камерой телефона.':'Камера внутри сайта не включилась. Можно снять обычной камерой телефона.'}),el('label',{class:'big file'},'Открыть камеру',n));paint()}};
  const away=()=>{if(caught)return;if(document.hidden){stop();shoot.disabled=true}else if(!stream&&live)on()};document.addEventListener('visibilitychange',away);on()})}
/* Снимок остаётся на экране, окно с результатом выезжает поверх него */
function behind(src){document.querySelector('.shotbg')?.remove();if(!src||!sheet.open)return;document.body.append(el('img',{class:'shotbg',src,alt:''}));sheet.classList.add('over')}
sheet.addEventListener('close',()=>{if(sheet.open)return;document.querySelector('.shotbg')?.remove();sheet.classList.remove('over')});

/* Окно без сохранения */
function openInfo(title,kids){sheet.replaceChildren(el('div',{class:'top'},btn('','Закрыть',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:title}),el('span')),el('div',{class:'body'},...kids.filter(Boolean)));if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
const foodsOf=id=>data.foods.filter(f=>f.owner===id);

/* Режим «Можно ли мне?»: в базу уходит только номер штрихкода */
const VERDICT={ok:['Подходит','ok'],warn:['Осторожно','test'],no:['Лучше не надо','no'],none:['Мало данных','wait']};
const shootAgain=v=>{sheet.close();mode3='check';scan3=v;snap()};
function verdicts(p,photo,mineIs){return data.people.map(x=>{const r=judge(p,x,foodsOf(x.id)),v=VERDICT[r.v];if(x.id===me)mineIs(r);const why=[...r.no,...r.warn,...r.unknown.map(t=>'не отмечено в опросе: '+t)];if(!r.full)why.push(photo?'не нашёл знакомых ингредиентов':'в базе нет состава');else if(r.v==='none'&&!why.length)why.push('не с чем сравнить: в составе нет знакомых групп');
    return el('div',{class:'verdict '+v[1]},data.people.length>1?el('span',{class:'s',text:x.name}):null,el('b',{text:photo&&r.v==='ok'?'Плохого не нашёл':v[0]}),r.v==='ok'?el('span',{class:'s',text:'По опросу и списку ничего плохого: '+r.ok.join(', ')}):el('ul',{},...why.map(t=>el('li',{text:t}))),x.note?el('span',{class:'s',text:'Заметка из опроса: '+x.note}):null)})}
/* Чтение состава: библиотека и словарь лежат на нашем сайте, фото телефон не покидает */
let ocr,ocrSay=()=>{},ocrEnd;function warmText(){clearTimeout(ocrEnd);return ocr||(ocr=(async()=>{if(!window.Tesseract)await new Promise((ok,bad)=>{const s=el('script',{src:'ocr.js'});s.onload=ok;s.onerror=()=>{s.remove();bad(new Error())};document.head.append(s)});
  const at=f=>new URL(f,location.href).href;return Tesseract.createWorker('lav',1,{workerPath:at('ocr-worker.js'),corePath:at('ocr-core.js'),langPath:at('.').replace(/\/$/,''),workerBlobURL:false,gzip:true,logger:m=>ocrSay(m.status==='recognizing text'?m.progress:0),errorHandler(){}})})().catch(e=>{ocr=null;throw e}))}
async function readText(pic,on){ocrSay=on;const w=await warmText();try{return(await w.recognize(pic,{rotateAuto:true})).data.text.trim()}catch(e){ocr=null;w.terminate();throw e}finally{ocrSay=()=>{};clearTimeout(ocrEnd);if(ocr)ocrEnd=setTimeout(()=>{ocr=null;w.terminate()},180000)}}
async function openLabel(pic){const forGood=newCode,was=newGood;newCode='';newGood=null;const bar=el('i'),state=el('p',{class:'s',text:'Готовлю чтение. В первый раз загружается около 5 МБ…'}),o={text:'',name:''},view=el('img',{class:'label',alt:'Фото состава'});view.src=pic.toDataURL('image/jpeg',.6);
  const again=()=>btn('link','Снять состав ещё раз',()=>{newCode=forGood;newGood=was;shootAgain('list')});openInfo('Состав',[view,el('div',{class:'empty reading',role:'status'},state,el('div',{class:'load'},bar))]);const body=sheet.querySelector('.body');let bad=false;
  try{o.text=await readText(pic,p=>{if(p){state.textContent='Читаю состав… '+Math.round(p*100)+' %';bar.style.width=Math.round(p*100)+'%'}})}catch(e){bad=true}
  if(!body.isConnected||!sheet.open)return;let mineR,timer2;const out=el('div'),list=el('p',{class:'hint'}),text=area('Прочитанный текст, ошибки можно исправить',o,'text','Сюда можно вставить состав текстом'),box=text.querySelector('textarea');box.rows=7;
  const count=()=>{const p=readLabel(o.text);mineR=null;if(p.words<3){out.replaceChildren(el('div',{class:'empty',text:bad?'Чтение не загрузилось. Проверь связь или вставь текст ниже.':'Текст не прочитался. Сними ближе, ровно и при хорошем свете.'}));list.textContent='';return}
    out.replaceChildren(...verdicts(p,true,r=>mineR=r));const f=t=>bare(t).map(x=>FOUND[x]||x).join(', ');list.textContent=[p.ingredients_tags.length?'Нашёл: '+f(p.ingredients_tags):'',p.traces_tags.length?'Возможны следы: '+f(p.traces_tags):''].filter(Boolean).join('. ')};
  const old=box.oninput;box.oninput=()=>{old();clearTimeout(timer2);timer2=setTimeout(count,400)};count();
  body.replaceChildren(...[view,out,list,text,el('p',{class:'hint',text:'Это подсказка, не решение врача. Фото может прочитаться с ошибкой: сверь текст с упаковкой. Фото не отправляется и не сохраняется.'}),line('Название продукта',o,'name','text',{placeholder:'Например: булочка'}),
    forGood?btn('big','Дальше: название и калории',()=>openGood(Object.assign({},was||{},{code:forGood,name:o.name.trim()||was?.name||'',text:o.text},Object.fromEntries(Object.entries(readNutri(o.text)).filter(([k])=>!was?.[k]))))):null,btn(forGood?'link':'big','Добавить в мой список',()=>{if(!o.name.trim())return say('Напиши название продукта');openFood({id:uid(),name:o.name.trim(),status:mineR&&mineR.v==='no'?'no':'test',known:mineR?[...mineR.no,...mineR.warn][0]||'':'',next:'',owner:me,isNew:true})}),again()].filter(Boolean))}
const FOUND={wheat:'пшеница',rye:'рожь',barley:'ячмень или солод',spelt:'полба',gluten:'глютен',dairy:'молочное',eggs:'яйца',nuts:'орехи',peanuts:'арахис',soya:'соя',fish:'рыба',crustaceans:'ракообразные',meat:'мясо',rice:'рис',oat:'овёс',buckwheat:'гречка',corn:'кукуруза',cocoa:'какао',coffee:'кофе',caffeine:'кофеин',alcohol:'алкоголь',mushrooms:'грибы',garlic:'чеснок',onion:'лук',tomato:'томаты',honey:'мёд',sugar:'сахар',banana:'банан',vegetable:'овощи',fruit:'фрукты'};
/* Товар ищем сразу в трёх местах: память телефона, открытая база, наша база */
const OFF='https://world.openfoodfacts.org/api/v2/product/',OFFQ='?fields=product_name,product_name_ru,product_name_lv,product_name_en,brands,ingredients_text,ingredients_text_ru,ingredients_text_lv,ingredients_text_en,ingredients_tags,ingredients_hierarchy,allergens_tags,traces_tags,categories_tags,nutriments,serving_quantity';
const seen=()=>{try{return JSON.parse(recall('goods')||'{}')||{}}catch(e){return{}}};
function remember(code,p){const all=seen();delete all[code];all[code]={t:Date.now(),p};keep('goods',JSON.stringify(Object.fromEntries(Object.entries(all).slice(-40))))}
const ourGood=r=>Object.assign(r.text?readLabel(r.text):{},{product_name:r.name,ingredients_text:r.text,our:r,nutriments:r.k===''?{}:{'energy-kcal_100g':+r.k,proteins_100g:+r.p||0,fat_100g:+r.f||0,carbohydrates_100g:+r.c||0}});
async function findGood(code){const old=seen()[code];if(old&&Date.now()-old.t<30*864e5)return old.p;
  let failed=false;const open=fetch(OFF+encodeURIComponent(code)+OFFQ,{credentials:'omit',signal:AbortSignal.timeout?.(12000)}).then(async r=>{if(!r.ok&&r.status!==404)throw new Error();return(await r.json()).product||null}).catch(()=>{failed=true;return null}),our=call('product',{code}).then(r=>r&&ourGood(r)).catch(()=>{failed=true;return null});
  const p=await open||await our;if(p)remember(code,p);else if(failed)throw new Error();return p}
/* Нового товара нет нигде: один раз внести, дальше его найдут все */
function openGood(o){const g=Object.assign({id:o.code,code:o.code,name:'',text:'',k:'',p:'',f:'',c:''},o),num=(l,k)=>line(l,g,k,'text',{inputmode:'decimal',autocomplete:'off',placeholder:k==='k'?'':'можно пропустить'});
  const go=btn('big','Сохранить товар',async()=>{if(!g.name.trim())return say('Напиши название товара');if(!g.text.trim()&&!g.k.trim())return say('Нужны калории или состав');go.disabled=true;go.textContent='Сохраняю…';try{remember(g.code,ourGood(await call('saveProduct',g)));newCode='';openCheck(g.code);say('Товар сохранён, теперь его найдут все')}catch(e){go.disabled=false;go.textContent='Сохранить товар';say(e.message)}});
  openInfo('Новый товар',[el('p',{class:'hint',style:'margin-top:0',text:'Штрихкод '+g.code+'. Название, состав и числа увидят все, кто пользуется сайтом. Кто добавил, не видно.'}),line('Название',g,'name','text',{autocomplete:'off',placeholder:'Например: печенье, марка'}),el('span',{class:'lab',text:'На 100 г, с упаковки'}),num('Калории, ккал','k'),...MAC.map(([k,w,n])=>num(n+', г',k)),area('Состав',g,'text','Можно снять камерой или вставить текст'),btn('soft','Снять состав камерой',()=>{newCode=g.code;newGood=g;shootAgain('list')}),go])}
let newCode='',newGood=null;
async function openCheck(code){const o={code};newCode='';newGood=null;
  const again=()=>[line('Номер под штрихкодом',o,'code','text',{inputmode:'numeric',autocomplete:'off'}),btn('link','Проверить этот номер',()=>/^\d{8,14}$/.test(o.code.trim())?openCheck(o.code.trim()):say('Напиши 8–13 цифр')),btn('link','Снять штрихкод ещё раз',()=>shootAgain('code'))];
  openInfo('Можно ли мне?',[el('div',{class:'empty',text:'Ищу продукт…'})]);const body=sheet.querySelector('.body');let p;
  try{p=await findGood(code)}catch(e){if(body.isConnected)body.replaceChildren(el('div',{class:'empty',text:'База продуктов не ответила. Проверь связь.'}),...again());return}
  if(!body.isConnected||!sheet.open)return;
  if(!p){body.replaceChildren(el('div',{class:'empty',text:'Этого товара ещё нет ни в открытой базе, ни в нашей. Добавь его один раз, дальше он будет находиться сразу.'}),btn('big','Снять состав и добавить',()=>{newCode=code;shootAgain('list')}),btn('link','Ввести калории вручную',()=>openGood({code})),...again());return}
  const one=k=>p[k+'_ru']||p[k+'_lv']||p[k+'_en']||p[k]||'',name=[one('product_name')||'Без названия',(p.brands||'').split(',')[0]].filter(Boolean).join(', '),text=one('ingredients_text'),all=bare(p.allergens_tags).map(a=>ALLERG[a]||a);let mineR;
  const cards=verdicts(p,!!(p.our&&p.our.text),r=>mineR=r);
  const nu=p.nutriments||{},v1=k=>{const x=+nu[k+'_100g'];return x>=0?Math.round(x*10)/10:null},k1=v1('energy-kcal'),per=k1!==null&&nu['energy-kcal_100g']!==undefined&&k1<=950?{k:k1,p:Math.min(100,v1('proteins')||0),f:Math.min(100,v1('fat')||0),c:Math.min(100,v1('carbohydrates')||0)}:null;
  const reason=mineR?[...mineR.no,...mineR.warn][0]||'':'';
  body.replaceChildren(el('h2',{text:name}),...cards,el('span',{class:'lab',text:'Состав'}),el('div',{class:'group text',text:text||'В базе не указан'}),all.length?el('div',{class:'group text sub',text:'Аллергены: '+all.join(', ')}):'',el('p',{class:'hint',text:'Это подсказка, не решение врача. База открытая и может ошибаться: сверь состав с упаковкой.'}),
    per?el('div',{class:'group text sub',text:'На 100 г: '+int(per.k)+' ккал, белки '+per.p+' г, жиры '+per.f+' г, углеводы '+per.c+' г'}):'',btn('big','Записать, что съедено',()=>{const g=+p.serving_quantity;draft=Object.assign(blank(),{food:name},per?{items:JSON.stringify([Object.assign({n:name.slice(0,80),g:g>=5&&g<=1000?Math.round(g):100,a:0},per)])}:{});openEntry(draft)}),btn('link','Проверить по фото состава',()=>shootAgain('list')),btn('link','Добавить в мой список',()=>openFood({id:uid(),name,status:mineR&&mineR.v==='no'?'no':'test',known:reason,next:'',owner:me,isNew:true})),p.our&&p.our.mine?btn('link','Исправить товар',()=>openGood(Object.assign({code},p.our))):'',...again())}

function draw(){app.replaceChildren(...{today:viewToday,log:viewLog,foods:viewFoods,help:viewHelp,enter:viewEnter}[tab]().filter(Boolean));if(last.fresh){const n=app.querySelector('.meal[data-id="'+CSS.escape(last.fresh)+'"]');if(n)n.classList.add('new');last.fresh=''}loadPics(app)}
function nav(){document.querySelector('nav').hidden=tab==='enter';document.querySelectorAll('nav [data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function show(t){tab=t;nav();draw();scrollTo(0,0)}
function take(d){const was=me;data=d;me=d.me;if(was!==me)try{queue=JSON.parse(recall('queue')||'[]').filter(q=>q.owner===me).map(q=>(q.sent=0,q))}catch(e){queue=[]}queue.forEach(q=>put(q.list,shown(q)));if(!person(who))who=me}
/* Ответ, начатый до сохранения, уже устарел: спросить ещё раз */
async function load(){for(let i=0;;i++){const r=rev,d=await call('load',{});if(r===rev||i>2)return d}}
async function refresh(){if(!token)return;flush();try{const d=await load(),was=JSON.stringify(data);take(d);cache();if(JSON.stringify(data)!==was)calm()}catch(e){if(token)say(queue.length?'Нет связи. Записи в телефоне, отправлю позже':'Нет связи, список может быть старым')}}
document.querySelectorAll('nav [data-tab]').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='today')day=iso(new Date());show(b.dataset.tab);refresh()});
$('snap').onclick=snap;
sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
let ready=false;document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden)refresh()});
async function start(){if(!token)return show('enter');try{const c=JSON.parse(recall('cache')||'null');if(c&&c.me){take(c);ready=true;show('today');return refresh()}}catch(e){}try{take(await load());cache();ready=true;show('today');flush()}catch(e){if(token)app.replaceChildren(head('Не открылось'),el('div',{class:'empty',text:e.message}),btn('link','Попробовать ещё раз',start))}}
start();
