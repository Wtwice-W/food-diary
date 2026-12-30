'use strict';
/* Напитки: название|ккал|белки|жиры|углеводы на 100 мл. Средние значения, у марок могут отличаться */
const DRINKS=`#💧|Вода
Вода|0|0|0|0
Газированная вода|0|0|0|0
Минеральная вода|0|0|0|0
Вода с лимоном|2|0|0|0.5
Вода с мёдом|24|0|0|6
Вода с огурцом и мятой|1|0|0|0.2
Вода со вкусом, без сахара|1|0|0|0.1
Вода со вкусом, с сахаром|18|0|0|4.5
#🍵|Чай
Чёрный чай|1|0|0|0.3
Зелёный чай|1|0|0|0
Белый чай|1|0|0|0
Улун|1|0|0|0
Пуэр|1|0|0|0
Чай с сахаром|20|0|0|5
Чай с мёдом|18|0|0|4.6
Чай с лимоном|2|0|0|0.4
Чай с молоком|15|0.6|0.6|1.8
Чай масала|45|1.6|1.6|6
Матча на воде|2|0.2|0|0.2
Матча латте|50|2.6|1.8|6
#🌿|Травяной чай
Ромашковый чай|1|0|0|0.2
Мятный чай|1|0|0|0.2
Имбирный чай|3|0|0|0.7
Липовый чай|1|0|0|0.2
Каркаде|1|0|0|0.2
Ройбуш|1|0|0|0.2
Шиповник|10|0.1|0|2.4
Фруктовый чай|2|0|0|0.4
Чабрец|1|0|0|0.2
Иван-чай|1|0|0|0.2
#☕|Кофе
Чёрный кофе|2|0.1|0|0.2
Эспрессо|9|0.1|0.2|1.7
Американо|2|0.1|0|0.3
Капучино|45|2.5|2|4
Латте|43|2.8|1.6|4.3
Флэт уайт|50|3|2.4|4.2
Раф|110|2|8|8
Мокко|64|2.6|1.5|10.2
Кофе с молоком|40|1.7|1.1|5.6
Кофе с сахаром|20|0.1|0|5
Латте на растительном молоке|28|1|1.4|2.8
Айс латте|35|2.2|1.3|3.6
Фраппе|68|1.6|0.9|13.4
Кофе без кофеина|2|0.1|0|0.2
Цикорий|8|0.2|0|1.7
#🥛|Молоко
Молоко 0,5 %|37|3.4|0.5|4.9
Молоко 1,5 %|46|3.3|1.5|4.8
Молоко 2 %|50|3.3|2|4.8
Молоко 2,5 %|52|3.2|2.5|4.7
Молоко 3,2 %|60|3.2|3.2|4.7
Безлактозное молоко|50|3.3|2|4.8
Козье молоко|69|3.6|4.1|4.5
Топлёное молоко|67|3|4|4.7
Молоко с мёдом|70|3.1|2.4|9.5
Шоколадное молоко|76|3.2|2.1|11
Банановое молоко|68|2.9|1.6|10.5
#🌱|Растительное молоко
Овсяное молоко|46|1|1.5|6.7
Миндальное молоко, без сахара|15|0.5|1.2|0.3
Миндальное молоко, с сахаром|24|0.5|1.1|3
Кокосовое молоко, напиток|20|0.2|0.9|2.7
Соевое молоко|40|3.3|1.8|2.5
Рисовое молоко|47|0.3|1|9.2
Гречневое молоко|50|0.6|1.2|9
Фундучное молоко|29|0.4|1.6|3.1
Гороховое молоко|35|2.8|1.8|1.5
#🥄|Кисломолочное
Кефир|50|3.3|2.5|4
Ряженка|60|3|3|4.3
Питьевой йогурт|70|2.9|1.5|11
Питьевой йогурт, без сахара|52|3.4|2|4.7
Айран|36|1.8|2|2.5
Простокваша|56|3|3|4
Пахта|40|3.3|0.9|4.8
Ацидофилин|58|3|3.2|3.8
#🧃|Сок
Апельсиновый сок|45|0.7|0.2|10.4
Яблочный сок|46|0.1|0.1|11.3
Томатный сок|17|0.8|0.2|3.5
Морковный сок|40|0.9|0.2|9.3
Виноградный сок|60|0.4|0.1|14.8
Гранатовый сок|54|0.2|0.3|13.1
Вишнёвый сок|50|0.5|0.1|12
Грейпфрутовый сок|39|0.5|0.1|9.2
Ананасовый сок|53|0.4|0.1|12.9
Персиковый нектар|54|0.3|0|13.9
Мультифруктовый сок|46|0.3|0.1|11
Свекольный сок|42|1|0|9.9
Берёзовый сок|10|0.1|0|2.4
Сок с водой|23|0.2|0|5.5
#🍒|Компот и морс
Компот из яблок|40|0.1|0|10
Компот из сухофруктов|45|0.3|0|11
Компот из вишни|45|0.2|0|11
Клюквенный морс|42|0.1|0|10.5
Брусничный морс|40|0.1|0|10
Смородиновый морс|41|0.1|0|10
Кисель|55|0.1|0|13.5
Узвар|45|0.3|0|11
#🍓|Смузи
Смузи ягодный|50|0.8|0.3|11.5
Смузи банановый|65|1.3|0.4|15
Смузи зелёный|40|1|0.3|9
Смузи тропический|58|0.7|0.2|14
Смузи с йогуртом|65|2.4|1|12
Смузи с овсянкой|75|2.3|1.3|13.5
Смузи на растительном молоке|50|0.9|0.9|10
#🍨|Коктейли
Молочный коктейль|112|3.5|3|18
Шоколадный коктейль|119|3|2.7|21
Клубничный коктейль|113|3.4|2.8|18.9
Безалкогольный мохито|32|0|0|8
Бабл-ти|55|0.5|0.8|12
Детский пунш|40|0.1|0|10
#🍫|Какао
Какао на молоке|75|3.3|2.7|10
Какао на воде|31|1.3|0.2|5.9
Какао на растительном молоке|54|1.2|1.2|9.5
Горячий шоколад|95|3.3|3.6|12.5
#🥤|Газировка
Кола|42|0|0|10.6
Кола без сахара|1|0|0|0
Апельсиновая газировка|42|0|0|10.4
Лимонная газировка|40|0|0|10
Тоник|34|0|0|8.8
Имбирный эль|34|0|0|8.8
Крем-сода|50|0|0|12.8
Газировка без сахара|1|0|0|0.1
Квас|27|0.2|0|5.2
Комбуча|15|0|0|3.5
#🍋|Лимонад и холодный чай
Домашний лимонад|40|0.1|0|10
Лимонад|46|0|0|12.1
Холодный чай, с сахаром|28|0|0|7
Холодный чай, без сахара|1|0|0|0.2
Лимонад без сахара|2|0|0|0.4
#🏃|Спорт
Изотоник|26|0|0|6.4
Изотоник без сахара|3|0|0|0.5
Протеин на воде|48|9.5|0.8|1
Протеин на молоке|88|11.5|2.9|5
Готовый протеиновый напиток|60|10|1|3
Гейнер на молоке|140|8|3|21
BCAA, напиток|3|0.5|0|0.2
Вода с электролитами|2|0|0|0.4
#🥥|Кокосовое и овощное
Кокосовая вода|19|0.7|0.2|3.7
Сок сельдерея|14|0.7|0.1|3
Овощной сок|19|0.6|0.1|4
Огуречный сок|14|0.6|0.1|3
Сок алоэ, напиток|38|0|0|9.3
#⚡|Энергетики
Энергетик|45|0|0|11
Энергетик без сахара|3|0|0|0.6
Мате|1|0|0|0.2
#🍲|Бульон
Куриный бульон|15|1.6|0.5|1
Говяжий бульон|13|1.9|0.2|0.5
Овощной бульон|6|0.2|0.1|1
Костный бульон|18|3.6|0.3|0.2
Рыбный бульон|16|2|0.6|0.3`.split('\n').reduce((a,l)=>{if(l[0]==='#'){const[i,n]=l.slice(1).split('|');a.push({i,n,l:[]})}else{const[n,k,p,f,c]=l.split('|');a[a.length-1].l.push({n,k:+k,p:+p,f:+f,c:+c})}return a},[]);
/* Напиток, снятый на фото или записанный как еда, тоже идёт в питьё */
const isDrink=n=>{n=n.toLowerCase().replace(/ё/g,'е').split(/,| с | со | на /)[0].trim();return!/сгущ|порош|сух|смесь/.test(n)&&(/^(вода|минералка|чай|кофе|капучино|латте|эспрессо|американо|какао|компот|морс|сок|смузи|кола|лимонад|квас|энергетик|кефир|ряженка|молоко|айран|кисель|матча|коктейль)(?![а-я-])/.test(n)||/ (чай|сок|морс|коктейль|лимонад|напиток|молоко|вода|кофе|компот|квас|смузи|газировка)$/.test(n))};
const drinkRow=(id,d)=>(data.water||[]).find(w=>w.owner===id&&w.date===d),drinkList=w=>{try{return JSON.parse(w&&w.list||'[]')}catch(e){return[]}};
const drinkFood=(id,d)=>data.entries.filter(e=>e.owner===id&&e.date===d).flatMap(e=>itemsOf(e).filter(x=>x.g>=100&&isDrink(x.n)).map(x=>Object.assign({},x,{t:e.time,e:e.id})));
const drunk=(id,d)=>+(drinkRow(id,d)?.ml||0)+drinkFood(id,d).reduce((s,x)=>s+x.g,0);
/* Своя норма. Пока её нет: EFSA, 2 л воды в день женщинам и 2,5 мужчинам вместе с едой, на питьё примерно 80 % */
const drinkAim=p=>+(p||{}).drink||{f:1600,m:2000}[(p||{}).sex]||1800;
function saveDrinks(d,list,ml){enqueue('saveWater','water',Object.assign({id:'w'+d+'-'+me,date:d},drinkRow(me,d),{ml:String(Math.min(10000,Math.max(0,Math.round(ml)))),list:JSON.stringify(list)}))}
function addDrink(x,g,d){const w=drinkRow(me,d),l=drinkList(w),n=new Date();if(l.length>=60)return say('За день уже 60 напитков');if(+(w?.ml||0)+g>10000)return say('За день уже 10 литров');l.push({t:d===iso(n)?pad(n.getHours())+':'+pad(n.getMinutes()):'',n:x.n,g,k:x.k,p:x.p,f:x.f,c:x.c});saveDrinks(d,l,+(w?.ml||0)+g);return true}
function dropDrink(i,d){const w=drinkRow(me,d),l=drinkList(w);if(!w)return;if(i<0){if(!l.length)return saveDrinks(d,l,Math.max(0,+w.ml-100));i=l.length-1}const x=l.splice(i,1)[0];saveDrinks(d,l,+w.ml-x.g)}
const WATER=DRINKS[0].l[0];
function waterCard(){if(!Array.isArray(data.water))return null;const p=person(who),box=el('div',{class:'card water'}),paint=()=>{const d=day,ml=drunk(who,d),aim=drinkAim(p),mineMl=+(drinkRow(who,d)?.ml||0),add=n=>{addDrink(WATER,n,d);paint()};
    box.replaceChildren(el('div',{class:'wt'},el('button',{class:'wopen',type:'button','aria-label':'Напитки подробнее',on:()=>openDrinks(d)},ico('cup'),el('span',{},el('b',{text:int(ml)+' мл'}),el('span',{class:'s',text:ml>=aim?'норма '+int(aim)+' мл выполнена':'из '+int(aim)+' мл'})),el('span',{class:'s go','aria-hidden':'true',text:'›'})),own()&&mineMl?el('button',{type:'button',class:'undo','aria-label':'Убрать последнее',text:'↶',on:()=>{dropDrink(-1,d);paint()}}):''),el('div',{class:'load','aria-hidden':'true'},el('i',{style:'width:'+Math.min(100,ml/aim*100)+'%'})),
      own()?el('div',{class:'chips'},...[200,330,500].map(n=>btn('','+ '+n,()=>add(n))),btn('','Напитки',()=>openDrinks(d))):'')};paint();return box}
/* Подробный экран: сколько → что. Одно нажатие на напиток записывает его */
function openDrinks(d){const id=who,mineIs=own();let ml=+recall('sip')||250,cat=null,q='',other=false,form=null;const box=el('div',{class:'drinks'}),top=el('div'),pickBox=el('div'),day2=el('div');
  const often=()=>{const m=new Map();data.water.filter(w=>w.owner===me).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).flatMap(drinkList).forEach(x=>{const o=m.get(x.n);o?o.z++:m.set(x.n,{x,z:1})});return[...m.values()].sort((a,b)=>b.z-a.z).slice(0,6).map(o=>o.x)};
  const pour=x=>{if(!(ml>0&&ml<=3000))return say('Напиши от 1 до 3000 мл');if(addDrink(x,ml,d)){navigator.vibrate?.(15);say(x.n+', '+ml+' мл');paintTop();paintDay()}};
  const paintTop=()=>{const have=drunk(id,d),aim=drinkAim(person(id)),l=drinkList(drinkRow(id,d)),all=[...l,...drinkFood(id,d)],pure=all.filter(x=>/^(вода|газированная вода|минеральн)/i.test(x.n)).reduce((s,x)=>s+x.g,0)+Math.max(0,+(drinkRow(id,d)?.ml||0)-l.reduce((s,x)=>s+x.g,0)),kc=sum(all).k;
    top.replaceChildren(el('div',{class:'card main'},el('span',{},count('dr'+id,have,'мл'),el('span',{class:'s',text:have>=aim?'норма '+int(aim)+' мл выполнена':'осталось '+int(aim-have)+' из '+int(aim)+' мл'})),ring('dr'+id,have/aim,'xl m-f',ico('cup'))),el('div',{class:'dfacts'},el('span',{class:'s',text:'Чистой воды '+int(pure)+' мл'}),kc>=1?el('span',{class:'s',text:int(kc)+' ккал из напитков'}):null,mineIs?btn('','Моя норма',()=>openAim(()=>openDrinks(d))):null))};
  const line9=(x,i)=>el('div',{class:'row'},el('span',{},el('span',{class:'t',text:x.n}),el('span',{class:'s',text:[x.t,x.g+' мл',x.k*x.g>=100&&int(x.k*x.g/100)+' ккал',x.e&&'из дневника'].filter(Boolean).join(' · ')})),mineIs&&!x.e?el('button',{class:'rm',type:'button','aria-label':'Убрать: '+x.n,text:'×',on:()=>{dropDrink(i,d);paintTop();paintDay()}}):null);
  const paintDay=()=>{const l=drinkList(drinkRow(id,d)).map((x,i)=>[x,i]).reverse(),f=drinkFood(id,d),rest=+(drinkRow(id,d)?.ml||0)-l.reduce((s,x)=>s+x[0].g,0);day2.replaceChildren(...l.length||f.length||rest>0?[el('h2',{text:dayName(d)}),el('div',{class:'group'},...l.map(x=>line9(...x)),...f.map(x=>line9(x,-1)),rest>0?el('div',{class:'row'},el('span',{},el('span',{class:'t',text:'Записано раньше'}),el('span',{class:'s',text:int(rest)+' мл'}))):'')]:[])};
  const ban=x=>{const p=person(me);if(!p)return null;const f=fits([x.n],p,foodsOf(me));return f.no.length?['no','Нельзя']:f.warn.length?['test','Проверяем']:null};
  const rows=l=>el('div',{class:'group'},...l.map(x=>{const b=ban(x);return el('button',{class:'row',type:'button',on:()=>pour(x)},el('span',{},el('span',{class:'t',text:x.n}),el('span',{class:'s',text:x.k?int(x.k*ml/100)+' ккал в '+ml+' мл':'0 ккал'})),b?el('span',{class:'pill '+b[0],text:b[1]}):null,el('span',{class:'add9','aria-hidden':'true',text:'+'}))}));
  const list=el('div'),paintList=()=>{const w=norm(q);if(w.length>1){const st=w.split(' ').map(stemOf),l=DRINKS.flatMap(c=>c.l).filter(x=>{const t=norm(x.n).split(/[^а-яa-z0-9]+/);return st.every(s=>t.some(y=>y.startsWith(s)))}).slice(0,20);
      return list.replaceChildren(...[l.length?rows(l):null,ownForm(q.trim())].filter(Boolean))}
    if(cat){const c=cat;return list.replaceChildren(el('div',{class:'cath'},btn('','‹ Все напитки',()=>{cat=null;paintList()}),el('b',{text:c.i+' '+c.n})),rows(c.l))}
    const f=often();list.replaceChildren(...[f.length?el('div',{class:'chips often',role:'group','aria-label':'Часто пьёшь'},...f.map(x=>btn('',x.n,()=>pour(x)))):null,el('div',{class:'cats'},...DRINKS.map(c=>el('button',{type:'button',on:()=>{cat=c;paintList();pickBox.scrollIntoView({block:'start',behavior:still()?'auto':'smooth'})}},el('i',{'aria-hidden':'true',text:c.i}),el('span',{text:c.n})))),btn('link','Свой напиток',()=>{form=form||{};list.replaceChildren(ownForm(''))})].filter(Boolean))};
  const ownForm=name=>{const o={n:name?name[0].toUpperCase()+name.slice(1):'',k:''};return el('div',{class:'card ownd'},el('b',{text:'Свой напиток'}),line('Название',o,'n','text',{autocomplete:'off',maxlength:'60'}),line('Ккал на 100 мл',o,'k','text',{inputmode:'decimal',placeholder:'с упаковки, или 0'}),btn('soft','Записать',()=>{const k=+String(o.k||0).replace(',','.');if(!o.n.trim())return say('Напиши название');if(!(k>=0&&k<=950))return say('Проверь калории');pour({n:o.n.trim(),k,p:0,f:0,c:0});q='';paintPick()}),name?null:btn('link','Назад к напиткам',paintList))};
  const paintPick=()=>{if(!mineIs)return pickBox.replaceChildren();const amounts=el('div',{class:'chips amt',role:'group','aria-label':'Сколько'}),own2=el('input',{type:'text',inputmode:'numeric','aria-label':'Сколько миллилитров',placeholder:'мл'}),set=n=>{ml=n;keep('sip',String(n));paintAmt();paintList()};
    const paintAmt=()=>{amounts.replaceChildren(...[100,200,250,330,500].map(n=>{const b=btn('',String(n),()=>{other=false;set(n)});b.setAttribute('aria-pressed',!other&&ml===n);return b}),(()=>{const b=btn('',other||![100,200,250,330,500].includes(ml)?ml+' мл':'Своё',()=>{other=!other;own2.hidden=!other;if(other)own2.focus();paintAmt()});b.setAttribute('aria-pressed',other||![100,200,250,330,500].includes(ml));return b})())};
    own2.hidden=!other;own2.oninput=()=>{const v=Math.round(+own2.value.replace(',','.'));if(v>0&&v<=3000)set(v)};paintAmt();
    const s=el('input',{class:'search',type:'search',placeholder:'Найти напиток','aria-label':'Найти напиток'});s.value=q;s.oninput=()=>{q=s.value;paintList()};pickBox.replaceChildren(el('span',{class:'lab',text:'Сколько, мл'}),amounts,own2,el('span',{class:'lab',text:'Что пьёшь? Нажми, и запишется'}),s,list);paintList()};
  paintTop();paintDay();paintPick();box.append(top,pickBox,day2);openInfo('Напитки',[box])}
function openAim(after){const p=person(me),o={name:p.name,drink:p.drink||String(drinkAim(p))},f=line('Миллилитров в день',o,'drink','text',{inputmode:'numeric',autocomplete:'off'}),i=f.querySelector('input'),c=el('div',{class:'chips'},...[1500,2000,2500,3000].map(n=>btn('',int(n),()=>{o.drink=i.value=String(n)})));
  openSheet('Норма напитков',o,'savePerson','people',x=>{x.drink=String(x.drink).replace(/\s/g,'');return/^\d{3,4}$/.test(x.drink)&&+x.drink>=500&&+x.drink<=6000?'':'Напиши от 500 до 6000 мл'},[f,c,el('p',{class:'hint',text:'Считаются все напитки, не только вода. Если врач ограничил жидкость, поставь его число.'})],typeof after==='function'?after:null)}
