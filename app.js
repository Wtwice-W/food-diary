'use strict';
const LEVEL=[['0','Нормально','ok'],['1','Урчит','test'],['2','Болит, вздутие','no'],['3','Сильно, диарея','no']];
const levelOf=v=>LEVEL.find(l=>l[0]===v)||['','Ждёт ответа','wait'];
const STATUS={ok:'Можно',test:'Проверить',no:'Пока нет'};
const SYM=['урчание','боль','вздутие','диарея','тошнота','тяжесть'];
const TASTE=[['yes','Вкусно'],['mid','Нормально'],['no','Не вкусно']],MOOD=[['good','Хорошее'],['mid','Обычное'],['bad','Плохое']],MAXPIC=4;
const CTX=['стресс','месячные','плохой сон','болезнь','пропуск еды','таблетка от боли'];
const $=id=>document.getElementById(id),app=$('app'),msg=$('msg'),sheet=$('sheet');
const KINDS=[['meat','Мясо'],['fish','Рыба'],['dairy','Молочное'],['grain','Крупы и макароны'],['veg','Овощи'],['fruit','Фрукты'],['bread','Хлеб и выпечка'],['sweet','Сладкое']];
const EAT={yes:['Ем','ok'],mixed:['По-разному','test'],no:['Не ем','no']},WHY=['не люблю','бывает плохо','запретил врач'];
let data={entries:[],foods:[],people:[],links:[]},token=recall('token'),me='',who='',drafts={},pics={},tab='today',draft=null,query='',group='ok',timer;

function recall(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function keep(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}
/* Без cookies: Google не выбирает аккаунт, вход только по нашему ключу */
async function call(fn,arg){let r;try{r=await(await fetch(API,{method:'POST',body:JSON.stringify({fn,arg,token}),credentials:'omit',signal:AbortSignal.timeout?.(45000)})).json()}catch(e){throw new Error('Нет связи, попробуй ещё раз.')}
  if(r.error){if(r.auth&&token)signedOut();throw new Error(r.error)}return r.data}
function signedOut(){token='';keep('token','');data={entries:[],foods:[],people:[],links:[]};me=who='';draft=null;drafts={};pics={};if(sheet.open)sheet.close();show('enter')}
/* Пароль не покидает телефон: на сервер уходит только вычисленный из него ключ */
async function secret(login,pass){const t=new TextEncoder(),k=await crypto.subtle.importKey('raw',t.encode(pass),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:t.encode('food-diary|'+login),iterations:310000},k,256);return[...new Uint8Array(b)].map(x=>pad(x.toString(16))).join('')}
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const norm=s=>s.trim().toLowerCase().replace(/ё/g,'е');
const person=id=>data.people.find(p=>p.id===id),mine=list=>data[list].filter(x=>x.owner===who),own=()=>who===me;
function blank(){const d=new Date();return{id:uid(),date:iso(d),time:pad(d.getHours())+':'+pad(d.getMinutes()),food:'',level:'',symptoms:'',after:'',context:'',note:'',taste:'',mood:'',photos:'',fresh:[],owner:me,isNew:true}}
function dayName(s){const [y,m,d]=s.split('-').map(Number),x=new Date(y,m-1,d),y1=new Date();y1.setDate(y1.getDate()-1);return s===iso(new Date())?'Сегодня':s===iso(y1)?'Вчера':x.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})}
function el(t,p,...kids){const n=document.createElement(t);for(const k in p||{}){if(k==='on')n.onclick=p.on;else if(k==='text')n.textContent=p.text;else n.setAttribute(k,p[k])}n.append(...kids.filter(x=>x!=null));return n}
const btn=(cls,text,on)=>el('button',{class:cls,type:'button',text,on});
function say(t){msg.textContent=t;msg.hidden=false;clearTimeout(timer);timer=setTimeout(()=>msg.hidden=true,3500)}
function head(title,over,add){const b=add?el('button',{class:'plus',type:'button','aria-label':add[0],on:add[1]}):null;if(b)b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';return el('header',{},el('div',{},over?el('p',{text:over}):null,el('h1',{text:title})),b)}
function whose(){if(data.people.length<2)return null;const box=el('div',{class:'chips scroll whose',role:'group','aria-label':'Чей дневник'});
  data.people.forEach(p=>{const b=btn('',p.name,()=>{who=p.id;draft=null;query='';draw()});b.setAttribute('aria-pressed',p.id===who);box.append(b)});return box}
const sorted=()=>mine('entries').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
function put(list,item){const l=data[list],i=l.findIndex(x=>x.id===item.id);if(item.deleted==='1'){if(i>=0)l.splice(i,1)}else if(i<0)l.push(item);else l[i]=item}
async function send(fn,list,item){const c=Object.assign({},item);delete c.isNew;if(c.deleted){await call(fn.replace('save','delete'),{id:c.id});return put(list,c)}
  const saved=await call(fn,c);(c.fresh||[]).forEach(p=>pics[p.id]=p.data);put(list,saved)}
const ids=e=>e.photos?e.photos.split(','):[];
async function loadPics(root){const need=[...root.querySelectorAll('img[data-pic]')];need.forEach(i=>{if(pics[i.dataset.pic])i.src=pics[i.dataset.pic]});
  const miss=[...new Set(need.map(i=>i.dataset.pic).filter(x=>!pics[x]))].slice(0,12);if(!miss.length)return;
  try{(await call('photos',{ids:miss})).forEach(p=>pics[p.id]=p.data);need.forEach(i=>{if(pics[i.dataset.pic])i.src=pics[i.dataset.pic]})}catch(e){}}

function entryRow(e){const l=levelOf(e.level);return el('button',{class:'row',type:'button',on:()=>openEntry(Object.assign({fresh:[]},e))},ids(e)[0]?el('img',{class:'mini',alt:'','data-pic':ids(e)[0]}):null,
  el('span',{},el('span',{class:'t',text:e.food}),el('span',{class:'s',text:[e.time,e.symptoms,e.after&&'через '+e.after+' ч',(TASTE.find(t=>t[0]===e.taste)||[])[1],e.context].filter(Boolean).join(' · ')})),el('span',{class:'pill '+l[2],text:l[1]}))}
function askCard(e){const box=el('div',{class:'quick'});LEVEL.forEach(([v,t,c])=>box.append(btn(c,t,async()=>{const all=[...box.children];all.forEach(b=>b.disabled=true);
    const next=Object.assign({},e,{level:v});try{await send('saveEntry','entries',next);draw();if(v==='0')say('Записано');else openEntry(Object.assign({fresh:[]},next))}catch(x){all.forEach(b=>b.disabled=false);say('Нет связи, попробуй ещё раз')}})));
  return el('div',{class:'ask'},el('span',{class:'t',text:e.food}),el('span',{class:'s',text:dayName(e.date)+', '+e.time}),box)}

function viewToday(){const now=iso(new Date()),all=sorted(),wait=own()?all.filter(e=>e.level===''):[],done=all.filter(e=>e.date===now&&(!own()||e.level!==''));
  const over=new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
  const top=head('Сегодня',over[0].toUpperCase()+over.slice(1)),p=person(who);
  if(person(me))top.append(el('button',{class:'ava',type:'button','aria-label':'Профиль: '+person(me).name,on:openProfile,text:person(me).name.trim()[0].toUpperCase()}));
  const poll=who===me&&p&&!p.done?el('button',{class:'cook',type:'button',style:'width:100%;text-align:left',on:()=>openPerson(p)},el('span',{},el('span',{class:'t',text:'Короткий опрос о еде'}),el('span',{class:'s',text:'1–2 минуты, потом меньше вопросов'})),el('span',{class:'s','aria-hidden':'true',text:'›'})):null;
  const out=[top,whose(),own()?btn('soft','Записать без фото',()=>openEntry()):null,poll];
  data.links.filter(l=>!l.ok&&!l.mine).forEach(l=>out.push(linkCard(l)));
  if(wait.length)out.push(el('h2',{text:'Как живот после еды?'}),...wait.map(askCard));
  if(done.length)out.push(el('h2',{text:'Записано'}),el('div',{class:'group'},...done.map(entryRow)));
  if(!wait.length&&!done.length)out.push(el('h2',{text:'Записано'}),el('div',{class:'empty',text:'Сегодня записей ещё нет'}));
  return out}

function viewLog(){const out=[head('Дневник','',own()?['Записать еду',()=>openEntry()]:null),whose()],all=sorted();if(!all.length)return[...out,el('div',{class:'empty',text:'Здесь появятся все записи'})];
  let day='',box;all.forEach(e=>{if(e.date!==day){day=e.date;const n=dayName(day);box=el('div',{class:'group'});out.push(el('h2',{text:n[0].toUpperCase()+n.slice(1)}),box)}box.append(entryRow(e))});
  out.push(btn('link','Скопировать последние 14 дней',copyLog));return out}
async function copyLog(){const d=new Date();d.setDate(d.getDate()-14);const from=iso(d);
  const text=person(who).name+':\n'+sorted().filter(e=>e.date>=from).reverse().map(e=>[e.date+' '+e.time,e.food,levelOf(e.level)[1],e.symptoms,e.after&&'через '+e.after+' ч',e.context,e.note].filter(Boolean).join(' | ')).join('\n');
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
function openSheet(title,item,fn,list,check,kids,after,view){const err=el('div',{class:'err',role:'alert',hidden:''}),go=btn('big','Сохранить');
  const fail=t=>{err.textContent=t;err.hidden=false;err.scrollIntoView({block:'nearest'})};
  const run=async(b,obj,done)=>{const t=b.textContent;b.disabled=true;b.textContent='Сохраняю…';err.hidden=true;try{await send(fn,list,obj);if(list==='entries'&&item.isNew)draft=null;sheet.close();if(after)after();draw();say(done)}catch(e){b.disabled=false;b.textContent=t;fail('Не сохранилось. Текст на месте, проверь связь и попробуй ещё раз. '+(e.message||''))}};
  go.onclick=()=>{const bad=check(item);if(bad)return fail(bad);run(go,item,'Сохранено')};
  let del=null;if(!item.isNew&&list!=='people'&&item.owner===me){let sure=false;del=btn('link danger','Удалить',()=>{if(!sure){sure=true;del.textContent='Точно удалить?';return}run(del,Object.assign({},item,{deleted:'1'}),'Удалено')})}
  sheet.replaceChildren(el('div',{class:'top'},btn('','Отмена',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:title}),el('span')),el('div',{class:'body'},...kids,...view?[]:[err,go,del||'']));if(!sheet.open)sheet.showModal();sheet.scrollTop=0}

function photoBox(e){const box=el('div',{}),paint=()=>{const list=[...ids(e).map(id=>({id})),...e.fresh],row=el('div',{class:'pics'});
    list.forEach(p=>{const i=el('img',{alt:'Фото еды'});if(p.data)i.src=p.data;else i.dataset.pic=p.id;row.append(el('div',{},i,el('button',{type:'button','aria-label':'Убрать фото',text:'×',on:()=>{e.photos=ids(e).filter(x=>x!==p.id).join(',');e.fresh=e.fresh.filter(x=>x.id!==p.id);paint()}})))});
    box.replaceChildren(list.length?row:'',list.length<MAXPIC?btn('soft',list.length?'Добавить ещё фото':'Добавить фото',async()=>{const got=await camera('eat',MAXPIC-list.length);if(got)e.fresh.push(...await small(got.pics));paint()}):'');box.firstChild&&(box.lastChild.style.marginTop='10px');loadPics(box)};paint();return box}
function readEntry(e){const l=levelOf(e.level),T=(a,v)=>(a.find(x=>x[0]===v)||[])[1],rows=[['Когда',dayName(e.date)+', '+e.time],['Живот',l[1]],['Что именно',e.symptoms],['Через',e.after&&e.after+' ч'],['Вкус',T(TASTE,e.taste)],['Настроение',T(MOOD,e.mood)],['Что ещё было',e.context],['Заметка',e.note]].filter(r=>r[1]);
  const row=el('div',{class:'pics'},...ids(e).map(id=>el('img',{alt:'Фото еды','data-pic':id})));openSheet(person(e.owner).name,e,'','',null,[el('h2',{text:e.food}),row,el('div',{class:'group',style:'margin-top:12px'},...rows.map(r=>el('div',{class:'row'},el('span',{text:r[0]}),el('span',{class:'s',text:r[1]}))))],null,true);loadPics(row)}
const small=async l=>(await Promise.all(l.map(async p=>({id:p.id,data:await fromUrl(p.data,x=>shrink(x,x.naturalWidth,x.naturalHeight)).catch(()=>'')})))).filter(p=>p.data);
let mode3='eat';
async function snap(){const got=await camera();if(!got)return;mode3=got.mode;if(who!==me){who=me;draw()}if(got.mode==='check')return openCheck(got.code);if(got.mode==='cook')return openCook(got.pics);shootMeal(await small(got.pics))}
function shootMeal(got){if(!got.length)return say('Фото не получилось, попробуй ещё раз');const old=draft&&(draft.food||draft.fresh.length)?draft:null;draft=old||blank();draft.fresh=[...draft.fresh,...got].slice(0,MAXPIC);openEntry(draft)}
function openEntry(e){if(e&&e.owner!==me)return readEntry(e);if(!e){if(!draft)draft=blank();else if(!draft.food&&!draft.fresh.length){const id=draft.id;draft=Object.assign(blank(),{id})}e=draft}
  const more=el('div',{}),paint=()=>{more.replaceChildren();if(e.level==='3')more.append(el('div',{class:'err',text:'Чёрный стул, рвота с кровью, обморок или боль не проходит: звоните 113'}));if(e.level&&e.level!=='0')more.append(pick('Что именно?',SYM.map(x=>[x,x]),e,'symptoms',true),line('Через сколько часов',e,'after','text',{inputmode:'decimal',placeholder:'1,5'}))};paint();
  const food=area('Что съедено?',e,'food','Например: гречка, овощи, соус'),box=food.querySelector('textarea'),fast=el('div',{class:'chips scroll',role:'group','aria-label':'Быстро добавить'});
  mine('foods').filter(f=>f.status==='ok').forEach(f=>fast.append(btn('',f.name,()=>{e.food=e.food.trim()?e.food.trim()+', '+f.name.toLowerCase():f.name;box.value=e.food})));
  openSheet(e.isNew?'Новая запись':'Запись',e,'saveEntry','entries',x=>x.food.trim()?'':'Напиши, что было съедено',[photoBox(e),food,fast,pick('Вкусно?',TASTE,e,'taste'),line('День',e,'date','date'),line('Время',e,'time','time'),
    pick('Как живот? Можно ответить позже',LEVEL,e,'level',false,paint),more,pick('Настроение после еды',MOOD,e,'mood'),pick('Что ещё было?',CTX.filter(x=>x!=='месячные'||person(me)?.cycle==='1').map(x=>[x,x]),e,'context',true),area('Заметка',e,'note','Соус, соль, приправы, магазин, лекарства')])}
function openFood(f){f=f||{id:uid(),name:query,status:'test',known:'',next:'',owner:me,isNew:true};
  openSheet(f.isNew?'Новый продукт':'Продукт',f,'saveFood','foods',x=>x.name.trim()?'':'Напиши название продукта',[area('Продукт',f,'name'),pick('Можно ли есть?',Object.entries(STATUS),f,'status'),area('Что известно',f,'known'),area('Что дальше',f,'next')])}

/* Профиль и опрос: незаконченные ответы остаются, если окно закрыть */
function openPerson(p){const key=p.id,o=drafts[key]||(drafts[key]=Object.assign({},p));
  const kids=KINDS.map(([k,t])=>{const more=el('div',{class:'sub'}),paint=()=>{const v=o[k];if(v==='yes'||!v)o[k+'_why']='';if(v==='no'&&!WHY.includes(o[k+'_why']))o[k+'_why']='';if(v==='mixed'&&WHY.includes(o[k+'_why']))o[k+'_why']='';
      more.replaceChildren(...v==='no'?[pick('Почему?',WHY.map(x=>[x,x]),o,k+'_why')]:v==='mixed'?[area('Что можно, а что нет?',o,k+'_why')]:[])};paint();
    return el('div',{},pick(t,Object.entries(EAT).map(([v,a])=>[v,a[0]]),o,k,false,paint),more)});
  openSheet('Опрос о еде',o,'savePerson','people',x=>{if(!x.name.trim())return'Напиши имя';x.done=iso(new Date());return''},
    [line('Имя',o,'name','text',{placeholder:'Как тебя зовут',autocomplete:'off'}),el('p',{class:'s sub',text:'Непонятное можно пропустить и дополнить потом.'}),...kids,pick('Отмечать месячные в дневнике?',[['1','Да']],o,'cycle'),area('Что ещё важно?',o,'note','Аллергии, нелюбимое, запреты врача')],
    ()=>{delete drafts[key]})}
function linkCard(l){return el('div',{class:'ask',style:'margin-top:12px'},el('span',{class:'t',text:l.name+' хочет общий дневник'}),el('span',{class:'s',text:'Вы будете видеть записи и опрос друг друга. Прекратить можно в любой момент.'}),el('div',{class:'two'},btn('soft','Нет',()=>act('answer',{id:l.id},'Отклонено')),btn('soft','Согласиться',()=>act('answer',{id:l.id,yes:true},'Теперь дневники общие'))))}
async function act(fn,arg,done){try{await call(fn,arg);if(sheet.open)sheet.close();who=me;await refresh();draw();say(done)}catch(e){say(e.message)}}
function openProfile(){const p=person(me),o={login:''},rows=data.links.filter(l=>l.ok||l.mine);
  sheet.replaceChildren(el('div',{class:'top'},btn('','Закрыть',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:p.name}),el('span')),el('div',{class:'body'},btn('big',p.done?'Изменить ответы опроса':'Пройти опрос',()=>openPerson(p)),
    el('span',{class:'lab',text:'Общий дневник'}),rows.length?el('div',{class:'group'},...rows.map(l=>el('div',{class:'row'},el('span',{},el('span',{class:'t',text:l.ok?l.name:'Запрос отправлен'}),el('span',{class:'s',text:l.ok?'Вы видите дневники друг друга':'Ждёт согласия'})),btn('danger',l.ok?'Прекратить':'Отменить',()=>act('answer',{id:l.id},'Готово'))))):null,
    line('Логин человека',o,'login','text',{autocapitalize:'none',autocomplete:'off',spellcheck:'false'}),btn('link','Попросить общий доступ',()=>o.login.trim()?act('ask',o,'Если такой логин есть, запрос отправлен'):say('Напиши логин')),
    btn('link danger','Выйти',async()=>{try{await call('logout',{})}catch(e){}signedOut()})));if(!sheet.open)sheet.showModal()}

/* Камера. Возвращает снятые фото, уже уменьшенные; оригиналы не сохраняются и не отправляются */
function shrink(src,w,h){const c=document.createElement('canvas');let side=560,q=.72,out='';for(let i=0;i<9;i++){const k=Math.min(1,side/Math.max(w,h));c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<42000)return out;if(q>.5)q-=.11;else side=Math.round(side*.8)}return out.length<45000?out:''}
async function fromUrl(u,fn){const i=new Image();await new Promise((ok,bad)=>{i.onload=ok;i.onerror=bad;i.src=u});return fn(i)}
async function fromFile(f,fn){const u=URL.createObjectURL(f);try{return await fromUrl(u,fn)}finally{URL.revokeObjectURL(u)}}
function draw2(src,w,h,side){const k=Math.min(1,side/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);return c}
let zx;function loadZx(){return zx||(zx=new Promise((ok,bad)=>{const s=el('script',{src:'zxing.js'});s.onload=()=>{const Z=window.ZXing,r=new Z.MultiFormatReader(),F=Z.BarcodeFormat;r.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E]],[Z.DecodeHintType.TRY_HARDER,true]]));ok(c=>{try{return r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText()}catch(e){return''}})};s.onerror=()=>{zx=null;s.remove();bad(new Error())};document.head.append(s)}))}
const MODES=[['cook','Что приготовить',20],['eat','Что съедено',MAXPIC],['check','Можно ли мне?',0]];
/* Без режима: три на выбор. С режимом (добавить фото к записи): только он */
function camera(only,limit){return new Promise(done=>{const cam=$('cam'),got=[];let stream=null,over=false,mode=only||mode3,scan=0;
  const max=()=>limit||MODES.find(m=>m[0]===mode)[2];
  const stop=()=>{clearInterval(scan);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null},end=r=>{if(over)return;over=true;stop();document.removeEventListener('visibilitychange',away);cam.oncancel=null;cam.close();cam.replaceChildren();done(r||null)};
  const video=el('video',{playsinline:'',muted:'',autoplay:''});video.muted=true;
  const shoot=el('button',{id:'shoot',type:'button','aria-label':'Снять',disabled:''}),stack=el('div',{class:'stack'}),ready=btn('','Готово',()=>end({mode,pics:got})),view=el('div',{class:'why'},el('p',{text:'Включаю камеру…'})),scene=el('div',{class:'scene'},view),aim=el('div',{class:'aim'}),tip=el('div',{class:'tip',role:'status'},el('span')),strip=el('div',{class:'modes',role:'group','aria-label':'Режим камеры'});
  const hint=t=>{tip.firstChild.textContent=t;tip.hidden=!t};
  const paint=()=>{[...strip.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));const c=mode==='check';aim.hidden=!c||!video.isConnected;stack.hidden=c;stack.replaceChildren(...got.length?[el('img',{src:got[got.length-1].data,alt:'Последнее фото'}),el('b',{text:String(got.length)})]:[]);ready.hidden=c||!got.length;
    hint(c?'Наведи на штрихкод':got.length>max()?'В этом режиме до '+max()+' фото, лишние не добавятся':mode==='cook'&&!got.length?'Сними продукты: холодильник, полки, упаковки':'');
    clearInterval(scan);if(c){loadZx().catch(()=>hint('Не загрузилось, проверь связь'));scan=setInterval(look,280)}};
  const found=code=>{if(!code||over)return false;navigator.vibrate?.(60);end({mode:'check',code});return true};
  let busy=false;const look=async()=>{if(busy||mode!=='check'||!video.videoWidth||!stream)return;busy=true;try{found((await loadZx())(draw2(video,video.videoWidth,video.videoHeight,1000)))}catch(e){}busy=false};
  const add=d=>{if(over)return;if(got.length>=max())return hint('Уже '+max()+' фото, нажми «Готово»');got.push({id:uid(),data:d});paint();if(only&&got.length>=max())end({mode,pics:got})};
  const files=async i=>{const l=[...i.files];i.value='';for(const f of l.slice(0,mode==='check'?1:20)){try{if(mode==='check'){const read=await loadZx(),code=await fromFile(f,x=>read(draw2(x,x.naturalWidth,x.naturalHeight,1600))||read(draw2(x,x.naturalWidth,x.naturalHeight,800)));if(!found(code))hint('Штрихкод не найден, сними ближе')}else add(await fromFile(f,x=>draw2(x,x.naturalWidth,x.naturalHeight,1280).toDataURL('image/jpeg',.8)))}catch(e){hint('Фото не открылось')}if(over)return}};
  const lib=el('input',{type:'file',accept:'image/*',multiple:'','aria-label':'Выбрать из галереи'});lib.onchange=()=>files(lib);
  shoot.onclick=async()=>{if(!video.videoWidth)return;if(mode==='check'){try{if(!found((await loadZx())(draw2(video,video.videoWidth,video.videoHeight,1600))))hint('Штрихкод не найден, поднеси ближе')}catch(e){hint('Не загрузилось, проверь связь')}}else add(draw2(video,video.videoWidth,video.videoHeight,1280).toDataURL('image/jpeg',.8))};
  if(!only)MODES.forEach(([m,t])=>{const b=btn('',t,()=>{mode=m;paint()});b.dataset.m=m;strip.append(b)});
  cam.replaceChildren(el('div',{class:'bar'},btn('','Отмена',()=>end()),ready),scene,only?'':strip,el('div',{class:'low'},el('div',{},stack),shoot,el('label',{class:'lib'},el('span',{text:'Галерея'}),lib)));scene.append(aim,tip);cam.oncancel=e=>{e.preventDefault();end()};cam.showModal();paint();
  const on=async()=>{try{if(!navigator.mediaDevices?.getUserMedia)throw new Error();const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false});if(over||stream){s.getTracks().forEach(t=>t.stop());return}
      stream=s;video.srcObject=s;if(view.isConnected)view.replaceWith(video);await video.play();shoot.disabled=false;paint()}
    catch(e){if(over)return;stop();shoot.disabled=true;const n=el('input',{type:'file',accept:'image/*',capture:'environment','aria-label':'Снять обычной камерой'});n.onchange=()=>files(n);view.replaceChildren(el('p',{text:e.name==='NotAllowedError'?'Нет разрешения на камеру внутри сайта. Можно снять обычной камерой телефона.':'Камера внутри сайта не включилась. Можно снять обычной камерой телефона.'}),el('label',{class:'big file'},'Открыть камеру',n));if(video.isConnected)video.replaceWith(view);paint()}};
  const away=()=>{if(document.hidden){stop();shoot.disabled=true}else if(!stream&&video.isConnected)on()};document.addEventListener('visibilitychange',away);on()})}

/* Окно без сохранения */
function openInfo(title,kids){sheet.replaceChildren(el('div',{class:'top'},btn('','Закрыть',()=>sheet.close()),el('b',{id:'sheet-title',tabindex:'-1',autofocus:'',text:title}),el('span')),el('div',{class:'body'},...kids.filter(Boolean)));if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
const foodsOf=id=>data.foods.filter(f=>f.owner===id);

/* Режим «Можно ли мне?»: в базу уходит только номер штрихкода */
const VERDICT={ok:['Подходит','ok'],warn:['Осторожно','test'],no:['Лучше не надо','no'],none:['Мало данных','wait']};
async function openCheck(code){const o={code};
  const again=()=>[line('Номер под штрихкодом',o,'code','text',{inputmode:'numeric',autocomplete:'off'}),btn('link','Проверить этот номер',()=>/^\d{8,14}$/.test(o.code.trim())?openCheck(o.code.trim()):say('Напиши 8–13 цифр')),btn('link','Снять ещё раз',()=>{sheet.close();mode3='check';snap()})];
  openInfo('Можно ли мне?',[el('div',{class:'empty',text:'Ищу продукт…'})]);const body=sheet.querySelector('.body');let p;
  try{const r=await fetch('https://world.openfoodfacts.org/api/v2/product/'+encodeURIComponent(code)+'?fields=product_name,product_name_ru,product_name_lv,product_name_en,brands,ingredients_text,ingredients_text_ru,ingredients_text_lv,ingredients_text_en,ingredients_tags,ingredients_hierarchy,allergens_tags,traces_tags,categories_tags',{credentials:'omit',signal:AbortSignal.timeout?.(20000)});if(!r.ok&&r.status!==404)throw new Error();p=(await r.json()).product}
  catch(e){if(body.isConnected)body.replaceChildren(el('div',{class:'empty',text:'База продуктов не ответила. Проверь связь.'}),...again());return}
  if(!body.isConnected||!sheet.open)return;
  if(!p){body.replaceChildren(el('div',{class:'empty',text:'Этого продукта нет в открытой базе. Прочитай состав на упаковке.'}),...again());return}
  const one=k=>p[k+'_ru']||p[k+'_lv']||p[k+'_en']||p[k]||'',name=[one('product_name')||'Без названия',(p.brands||'').split(',')[0]].filter(Boolean).join(', '),text=one('ingredients_text'),all=bare(p.allergens_tags).map(a=>ALLERG[a]||a);let mineR;
  const cards=data.people.map(x=>{const r=judge(p,x,foodsOf(x.id)),v=VERDICT[r.v];if(x.id===me)mineR=r;const why=[...r.no,...r.warn,...r.unknown.map(t=>'не отмечено в опросе: '+t)];if(!r.full)why.push('в базе нет состава');else if(r.v==='none'&&!why.length)why.push('не с чем сравнить: в составе нет знакомых групп');
    return el('div',{class:'verdict '+v[1]},data.people.length>1?el('span',{class:'s',text:x.name}):null,el('b',{text:v[0]}),r.v==='ok'?el('span',{class:'s',text:'По опросу и списку ничего плохого: '+r.ok.join(', ')}):el('ul',{},...why.map(t=>el('li',{text:t}))),x.note?el('span',{class:'s',text:'Заметка из опроса: '+x.note}):null)});
  const reason=mineR?[...mineR.no,...mineR.warn][0]||'':'';
  body.replaceChildren(el('h2',{text:name}),...cards,el('span',{class:'lab',text:'Состав'}),el('div',{class:'group text',text:text||'В базе не указан'}),all.length?el('div',{class:'group text sub',text:'Аллергены: '+all.join(', ')}):'',el('p',{class:'hint',text:'Это подсказка, не решение врача. База открытая и может ошибаться: сверь состав с упаковкой.'}),
    btn('big','Записать, что съедено',()=>{draft=Object.assign(blank(),{food:name});openEntry(draft)}),btn('link','Добавить в мой список',()=>openFood({id:uid(),name,status:mineR&&mineR.v==='no'?'no':'test',known:reason,next:'',owner:me,isNew:true})),...again())}

/* Режим «Что приготовить»: сайт готовит запрос, рецепты пишет AI-приложение, которое выберет человек */
const WISH=['Горячее','Холодное','Салат','Суп','Завтрак','Десерт','Сытно','Лёгкое','До 20 минут'];
function limits(id){const p=person(id),f=foodsOf(id),by=s=>f.filter(x=>x.status===s).map(x=>x.name).join(', '),g=v=>KINDS.filter(k=>p[k[0]]===v).map(k=>k[1].toLowerCase()+(p[k[0]+'_why']?' ('+p[k[0]+'_why']+')':'')).join(', ');
  return[['Можно',[g('yes'),by('ok')]],['По-разному',[g('mixed')]],['Ещё не проверено, не использовать',[by('test')]],['Нельзя',[g('no'),by('no')]],['Важно',[p.note]]].map(([t,l])=>[t,l.filter(Boolean).join(', ')]).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n')}
function openCook(pics){const o={wish:'',text:'',with:me},others=data.people.filter(p=>p.id!==me);let ask;
  const make=()=>{const two=o.with!==me;ask.value='На фото продукты, которые есть дома. Сначала перечисли, что видишь, и отметь, в чём не уверен. Потом предложи 3 вкусных блюда: количество продуктов, шаги, время.\n'+(o.wish||o.text?'Хочется: '+[o.wish,o.text].filter(Boolean).join('. ')+'\n':'')+(two?'\nБлюдо для двоих. Оно должно подходить обоим, запреты каждого обязательны.\n\nПервый человек\n'+limits(me)+'\n\nВторой человек\n'+limits(o.with):'\nЧто мне можно\n'+limits(me))+'\n\nНе используй ничего из «Нельзя». Скрытый состав (соусы, упаковки) попроси проверить на упаковке.'};
  const wish=area('Своими словами',o,'text','Например: мало молока, мука только безглютеновая'),wt=wish.querySelector('textarea'),old=wt.oninput;wt.oninput=()=>{old();make()};
  const box=area('Запрос, его можно поправить',{a:''},'a');ask=box.querySelector('textarea');ask.rows=9;ask.oninput=null;
  const copy=async()=>{try{await navigator.clipboard.writeText(ask.value);return true}catch(e){return false}};
  const send=async()=>{const files=pics.map((p,i)=>new File([Uint8Array.from(atob(p.data.split(',')[1]),c=>c.charCodeAt(0))],'food-'+(i+1)+'.jpg',{type:'image/jpeg'}));const copied=copy();
    if(!navigator.canShare?.({files})){say(await copied?'Запрос скопирован. Вставь его в AI-приложение и добавь фото':'Скопируй запрос вручную');return}
    try{await navigator.share({files,text:ask.value});say('Если текста нет рядом с фото, вставь его: он скопирован')}catch(e){if(e.name!=='AbortError')say('Не отправилось. Запрос скопирован, фото добавь вручную')}};
  openInfo('Что приготовить',[el('div',{class:'pics',style:'margin-top:0'},...pics.map(p=>el('img',{src:p.data,alt:'Продукты'}))),others.length?pick('Для кого готовим?',[[me,'Только мне'],...others.map(p=>[p.id,'Мне и: '+p.name])],o,'with',false,()=>{if(!o.with){o.with=me}make()}):null,
    pick('Что хочется?',WISH.map(x=>[x,x]),o,'wish',true,make),wish,box,btn('big','Отправить в AI-приложение',send),btn('link','Только скопировать запрос',async()=>say(await copy()?'Скопировано':'Скопируй запрос вручную')),el('p',{class:'hint',text:'Рецепты внутри сайта появятся позже. Фото и запрос получит приложение, которое ты выберешь.'})]);make()}

function draw(){app.replaceChildren(...{today:viewToday,log:viewLog,foods:viewFoods,help:viewHelp,enter:viewEnter}[tab]().filter(Boolean));loadPics(app)}
function nav(){document.querySelector('nav').hidden=tab==='enter';document.querySelectorAll('nav [data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))}
function show(t){tab=t;nav();draw();scrollTo(0,0)}
function take(d){data=d;me=d.me;if(!person(who))who=me}
async function refresh(){if(!token)return;try{take(await call('load',{}));if(!sheet.open&&!$('cam').open&&document.activeElement?.type!=='search')draw()}catch(e){if(token)say('Нет связи, список может быть старым')}}
document.querySelectorAll('nav [data-tab]').forEach(b=>b.onclick=()=>{show(b.dataset.tab);refresh()});
$('snap').onclick=snap;
sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
let ready=false;document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden)refresh()});
async function start(){if(!token)return show('enter');try{take(await call('load',{}));ready=true;show('today')}catch(e){if(token)app.replaceChildren(head('Не открылось'),el('div',{class:'empty',text:e.message}),btn('link','Попробовать ещё раз',start))}}
start();
