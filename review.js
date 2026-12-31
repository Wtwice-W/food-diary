'use strict';
/* Отзыв о еде: тонкая полоска из пяти точек. Две слева открывают симптомы, две справа вкус, середина ничего */
const FEELQ='Насколько тебе хорошо от этой еды?',TASTEQ='Насколько вкусно?';
const now16=()=>{const d=new Date();return iso(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())};
function scale(title,opts,get,set,cls){const g=el('div',{class:'scale '+(cls||''),role:'group','aria-label':title}),at=()=>opts.findIndex(o=>o[0]===get());let drag=null,skip=false;
  const paint=n=>[...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n)),pickI=i=>{set(opts[i][0]);paint(at())};
  opts.forEach(([v,t],i)=>g.append(el('button',{type:'button','aria-label':t,on:()=>{if(skip){skip=false;return}pickI(i)}},el('i'))));
  /* По полоске можно и вести пальцем вбок; прокрутка вниз оценку не меняет */
  const from=x=>{const r=g.getBoundingClientRect();return Math.min(opts.length-1,Math.max(0,Math.floor((x-r.left)/r.width*opts.length)))};
  g.onpointerdown=e=>{drag={x:e.clientX,i:-1};skip=false};g.onpointermove=e=>{if(!drag||!e.buttons||drag.i<0&&Math.abs(e.clientX-drag.x)<12)return;drag.i=from(e.clientX);paint(drag.i)};
  g.onpointerup=()=>{if(drag&&drag.i>=0){skip=true;setTimeout(()=>skip=false,60);pickI(drag.i)}drag=null};g.onpointercancel=g.onpointerleave=()=>{if(drag){drag=null;paint(at())}};paint(at());return g}
/* Новая оценка запоминает своё время. Ушли от «нехорошо»: симптомы больше не про эту еду */
const levelSet=(e,v)=>Object.assign({level:v,rated:now16()},(e.level==='2'||e.level==='3')&&v!=='2'&&v!=='3'?{symptoms:'',power:'',after:'',lasted:''}:{});
function ratedText(e){if(!e.rated)return'';const m=Math.round((new Date(e.rated)-new Date(e.date+'T'+e.time))/6e4),h=Math.floor(m/60),t=e.rated.slice(11);if(!(m>=0&&m<1440))return'отзыв '+e.rated.slice(8,10)+'.'+e.rated.slice(5,7)+' в '+t;return'отзыв в '+t+(m<1?'':', через '+[h&&h+' ч',m%60&&m%60+' мин'].filter(Boolean).join(' '))}
let lastRev='';
function reviewBox(id,changed){const box=el('div',{class:'rev'}),save=o=>{lastRev=id;changeMeal(id,o);paint();if(changed)changed()};
  const chips=e=>{const has=e.symptoms?e.symptoms.split(', '):[],own=has.filter(x=>!SYM.includes(x)),put=l=>{const p=Object.entries(powers(entryOf(id))).filter(x=>l.includes(x[0]));save({symptoms:l.join(', '),power:p.map(x=>x.join(':')).join(',')})};
    const i=el('input',{type:'text','aria-label':'Другой симптом',placeholder:'Другое, своими словами',maxlength:'60',autocomplete:'off'}),ok=()=>{const t=i.value.replace(/[,:]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();if(!t)return;i.value='';const cur=entryOf(id).symptoms?entryOf(id).symptoms.split(', '):[];if(!cur.includes(t))put([...cur,t])};i.onkeydown=k=>{if(k.key==='Enter')ok()};i.onchange=ok;
    return el('div',{class:'more9'},el('span',{class:'s',text:'Что именно? Можно несколько'}),el('div',{class:'chips',role:'group','aria-label':'Побочные эффекты'},...[...SYM,...own].map(s=>{const b=btn('',s[0].toUpperCase()+s.slice(1),()=>put(has.includes(s)?has.filter(x=>x!==s):[...has,s]));b.setAttribute('aria-pressed',has.includes(s));return b})),el('div',{class:'addrow'},i,btn('soft','Добавить',ok)),
      e.level==='3'||powers(e)['боль']===3?el('div',{class:'err',text:'Чёрный стул, рвота с кровью, обморок или боль не проходит: звоните 113'}):null)};
  const paint=()=>{const e=entryOf(id);if(!e)return;const on=e.level in FACE,good=e.level==='4'||e.level==='5',bad=e.level==='2'||e.level==='3',open=lastRev===id;
    box.replaceChildren(...[el('div',{class:'revq'},el('span',{class:on?'t':'s',text:on?levelOf(e.level)[1]:FEELQ}),on&&e.symptoms&&!open?el('span',{class:'s cut',text:e.symptoms}):on&&e.taste&&!open?el('span',{class:'s',text:label(TASTE,e.taste).toLowerCase()}):null),scale(FEELQ,LEVEL,()=>entryOf(id).level,v=>save(levelSet(entryOf(id),v))),
      good&&(open||!e.taste)?el('div',{class:'more9'},el('div',{class:'revq'},el('span',{class:e.taste?'t':'s',text:e.taste?label(TASTE,e.taste):TASTEQ})),scale(TASTEQ,[...TASTE].reverse(),()=>entryOf(id).taste,v=>save({taste:v}),'plain')):null,bad&&(open||!e.symptoms)?chips(e):null].filter(Boolean))};
  paint();return box}

/* Штучная еда: вес одной штуки */
const PIECE=[[/яичниц|глазунь/,55],[/перепел\S* яй|яй\S* перепел/,10],[/яйц|яиц/,55],[/яблок/,150],[/банан/,120],[/груш/,160],[/апельсин/,160],[/мандарин/,70],[/грейпфрут/,250],[/киви/,75],[/персик/,130],[/нектарин/,130],[/^слив[аыу]?$/,35],[/абрикос/,35],[/лимон/,100],[/лайм/,65],[/^гранат[ыа]?$/,200],[/хурм/,170],[/инжир/,40],[/финик/,8],[/авокадо/,150],[/черри/,15],[/помидор|^томат[ыа]?$/,120],[/огур/,100],[/болгарск|сладк\S* перец/,150],[/морков/,80],[/картоф|картош/,100],[/котлет/,90],[/тефтел/,40],[/фрикадел/,20],[/сосиск/,50],[/сардел/,90],[/наггетс/,20],[/голен|куриная ножка/,90],[/крыл/,40],[/пельмен/,12],[/вареник/,25],[/хинкал/,60],[/^манты/,60],[/голубц/,140],[/сырник/,60],[/олад/,35],[/блин/,60],[/драник/,60],[/вафл/,40],[/^тост|гренк/,35],[/булоч|булк/,80],[/круассан/,60],[/пирож/,80],[/пончик/,60],[/маффин|кекс/,70],[/печенье|печенья/,12],[/пряник/,30],[/конфет/,12],[/зефир/,35],[/эклер/,60],[/батончик/,45],[/хлебц/,10],[/бургер/,220],[/сэндвич|сендвич|бутерброд/,120],[/хот-?дог/,150],[/шаурм/,350],[/буррито/,300],[/чебурек/,130],[/самс/,120],[/^суши|^ролл/,28],[/пицц/,110,'кус.'],[/^(\S+ )?(хлеб|батон|багет)$/,30,'кус.']];
const NOPIECE=/суп|салат|сок|пюре|джем|варень|пирог|чипс|запекан|соус|компот|фри|паст|рагу|крем|каш|омлет|белок|желтк|желток|порош|мука|масло|смузи|суш[её]н|вял|тушен|тушён|икр|начинк|запеч[её]нн\S* картоф\S* пюре|лапш|цедр|цукат|орех/;
function pieceOf(n){const t=n.toLowerCase().replace(/ё/g,'е').split(/,|\.| с | со | и | в | из | на /)[0].trim();if(NOPIECE.test(t))return null;const p=PIECE.find(x=>x[0].test(t));return p?{g:p[1],u:p[2]||'шт'}:null}
const pcs=x=>{if(x.q)return x.q;const p=pieceOf(x.n);return p?Math.max(.5,Math.round(x.g/p.g*2)/2):0};
/* Штуки, которые посчитал ИИ. Вес берём его же, если он похож на правду, иначе по обычному весу одной штуки */
function seenPieces(x,q){const p=pieceOf(x.n);q=Math.round((+q||0)*2)/2;if(q<.5||q>99||!p&&(q<2||NOPIECE.test(x.n.toLowerCase())))return x;const r=p?x.g/q/p.g:1;return Object.assign(x,{q,g:r<.5||r>1.5?Math.min(3000,Math.round(q*p.g)):x.g})}
/* Название поправили: количество остаётся */
function keepPieces(items,was,t){const w=was.filter(x=>x.q),l=items.filter(x=>pieceOf(x.n));if(w.length===1&&l.length===1&&!/\d/.test(t)){const x=l[0];x.g=Math.min(3000,Math.round(w[0].q*pieceOf(x.n).g));x.q=w[0].q;x.a=1}return items}
const pcsText=n=>n===.5?'½':n%1?Math.floor(n)+'½':String(n);
/* − 2 шт +: вес одной штуки сохраняется, даже если его поправили */
function counter(x,done){const p=pieceOf(x.n)||{u:'шт'},n=pcs(x),go=k=>{if(k<.5||k>99)return;x.g=Math.min(3000,Math.max(1,Math.round(x.g/n*k)));x.q=k;x.a=0;done()};return el('span',{class:'step cnt'},el('button',{type:'button','aria-label':'Меньше: '+x.n,text:'−',on:()=>go(n<=1?.5:Math.ceil(n)-1)}),el('b',{'aria-live':'polite',text:(x.a&&x.q&&n>=10?'≈ ':'')+pcsText(n)+' '+p.u}),el('button',{type:'button','aria-label':'Больше: '+x.n,text:'+',on:()=>go(Math.floor(n)+1)}))}

/* «Что можно» пополняется само из отзывов. Записанное человеком (в том числе запреты врача) сайт не меняет */
const RELY=3,NOLIST=new Set(['Вода','Соль','Сахар','Чёрный перец','Масло']);
const times=n=>n+' '+(n%10>1&&n%10<5&&(n%100<10||n%100>20)?'раза':'раз'),dm=d=>d.slice(8)+'.'+d.slice(5,7);
function foodStats(id){const m=new Map();data.entries.filter(e=>e.owner===id&&e.level in FACE).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).forEach(e=>{const good=(e.level==='4'||e.level==='5')&&!e.symptoms,bad=(e.level==='2'||e.level==='3')&&!e.context;if(!good&&!bad)return;
    new Set(itemsOf(e).filter(x=>x.g>=10).map(x=>roots(x.n)[1]||x.n)).forEach(n=>{if(NOLIST.has(n))return;const s=m.get(n)||{n,good:0,row:0,bad:null,ids:[]};if(good){s.good++;s.row++}else{s.bad=e;s.row=0;s.had=s.good}s.ids.push(e.id);m.set(n,s)})});return m}
const named=f=>{const b=banOf(f.name);return b.length===1?b[0][0]:f.name};
function autoFoods(id,stats){const stored=data.foods.filter(f=>f.owner===id),have=new Set(stored.map(named)),p=person(id)||{},out=[];(stats||foodStats(id)).forEach(s=>{if(!s.good||have.has(s.n))return;const no=fits([s.n],p,stored).no[0],sure=s.row>=RELY,ok=!no&&(!s.bad||sure);
    out.push({id:'auto:'+s.n,owner:id,name:s.n,auto:1,s,status:ok?'ok':'test',sure:ok&&sure,known:no?no+', но отмечено хорошо':ok?times(s.good)+' хорошо':dm(s.bad.date)+' было нехорошо'+(s.bad.symptoms?': '+s.bad.symptoms:'')})});return out.sort((a,b)=>b.s.good-a.s.good||a.name.localeCompare(b.name))}
const foodsOf=id=>[...data.foods.filter(f=>f.owner===id),...autoFoods(id)];
/* Подсказка к продукту, который записан вручную */
function advice(f,stats){const s=stats.get(named(f));if(!s)return'';if(f.status==='ok')return s.bad&&!s.row?dm(s.bad.date)+' после этого было нехорошо':s.good?times(s.good)+' хорошо':'';return s.row?times(s.row)+' подряд хорошо'+(f.status==='test'&&s.row>=RELY?', можно перенести в «Можно»':''):''}
function openAuto(f){const say9=f.status==='ok'?(f.sure?'Надёжно':'Хорошо, но пока мало раз'):'Проверяем';openInfo('Продукт',[el('h2',{class:'rt',text:f.name}),el('p',{class:'note '+f.status},el('i'),el('span',{text:say9+': '+f.known})),el('span',{class:'lab',text:'Когда ты это ешь'}),el('div',{class:'group'},...f.s.ids.slice(-8).reverse().map(entryOf).filter(Boolean).map(entryRow)),
    own()?btn('soft','Изменить самому',()=>openFood({id:uid(),name:f.name,status:f.status,known:f.known,next:'',owner:me,isNew:true})):null,el('p',{class:'hint',text:'Добавлено само по твоим отзывам. После «нехорошо» продукт уходит в «Проверяем» и возвращается после трёх раз «хорошо».'})]);loadPics(sheet)}
