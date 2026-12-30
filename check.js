'use strict';
/* «Можно ли мне?»: сравнивает состав из открытой базы с опросом и списком человека. Это подсказка, не решение врача. */
const RULES=[
  ['meat','мясо',/^(meat|chicken|beef|pork|turkey|veal|lamb|duck|ham|bacon|sausage|poultry)(-|$)|-meat$/],
  ['fish','рыба или морепродукты',/^(fish|seafood|crustaceans?|molluscs?|salmon|tuna|shrimps?)(-|$)/],
  ['dairy','молочное',/^(dairy|milk|cheese|cream|butter|whey|yogurt|kefir|lactose|(skimmed|whole|cow-s)-milk.*)$/],
  ['bread','пшеница или глютен',/^(gluten|wheat|rye|barley|spelt|semolina)(-|$)/],
  ['grain','крупы или макароны',/^(cereal|rice|buckwheat|oats?|pasta|corn|millet)$/],
  ['veg','овощи',/^vegetable$/],['fruit','фрукты',/^fruit$/]];
const BYKIND=[['bread','хлеб или выпечка',/^(breads|pastries|biscuits|cakes|viennoiseries|biscuits-and-cakes)$/],['grain','крупы или макароны',/^(pastas|cereals-and-their-products|breakfast-cereals)$/],['sweet','сладкое',/^(sweet-snacks|confectioneries|desserts|chocolates|candies|cakes|ice-creams|sweet-spreads|biscuits-and-cakes)$/]];
const WORDS=[[/^молок/,/^(milk|dairy)$/],[/^сыр$/,/^cheese(-|$)|^cheeses$/],[/^сметан/,/sour-cream/],[/^слив(к|оч)/,/^cream$/],[/^яйц/,/^(eggs?|egg-.*)$/],[/^банан/,/^bananas?$/],[/^(пшениц|глютен)/,/^(wheat|gluten)(-|$)/],[/^манк/,/semolina/],
  [/^кофе/,/^coffees?(-|$)|^caffeine$/],[/^алкогол/,/^(alcohol|wine|beer|alcoholic-beverages)$/],[/^энергет/,/^energy-drinks$/],[/^гриб/,/^mushrooms?$/],[/^орех/,/^(nuts?|tree-nut)$/],[/^арахис/,/^peanuts?$/],[/^шоколад/,/^(chocolates?|cocoa)$/],[/^со[яи]$/,/^(soy|soya|soybeans)(-|$)/],
  [/^рыб/,/^fish$/],[/^куриц/,/^chicken(-|$)/],[/^гречк/,/^buckwheat/],[/^рис$/,/^rice$/],[/^ов(ёс|ес|сян)/,/^oats?$/],[/^м[её]д$/,/^honey$/],[/^(томат|помидор)/,/^tomato(es)?$/],[/^лук$/,/^onions?$/],[/^чеснок/,/^garlic$/],[/^сахар/,/^sugar$/]];
const SKIP=/альтернатив|безглютен|веган|безлактоз|растительн|кокос|миндальн|соев/;
const ALLERG={milk:'молоко',gluten:'глютен',eggs:'яйца',nuts:'орехи',peanuts:'арахис',soybeans:'соя',fish:'рыба',crustaceans:'ракообразные',molluscs:'моллюски',celery:'сельдерей',mustard:'горчица','sesame-seeds':'кунжут','sulphur-dioxide-and-sulphites':'сульфиты',lupin:'люпин'};
const bare=a=>[...new Set((a||[]).map(t=>String(t).replace(/^[a-z]{2}:/,'')))];
/* «Сыр, сметана» → два продукта; «Булочка с кремом» не разбираем: по ней нельзя судить о каждом составе */
function known(name){return String(name).toLowerCase().split(',').map(s=>s.replace(/\(.*?\)/g,'').replace(/(^|\s)обычн\S*/g,' ').trim()).filter(s=>s&&!SKIP.test(s)&&s.split(/\s+/).length===1).map(s=>(WORDS.find(w=>w[0].test(s))||[])[1]).filter(Boolean)}
function judge(p,person,foods){const what=bare([...(p.ingredients_tags||[]),...(p.ingredients_hierarchy||[]),...(p.allergens_tags||[])]),kind=bare(p.categories_tags),trace=bare(p.traces_tags),has=(l,re)=>l.some(t=>re.test(t));
  const no=[],warn=[],ok=[],unknown=[],seen={};
  const add=(k,t)=>{if(seen[k])return;seen[k]=1;const v=person[k],why=person[k+'_why']||'';if(v==='yes')ok.push(t);else if(v==='mixed')warn.push(t+(why?': '+why:': в опросе «по-разному»'));else if(v==='no')(why==='не люблю'?warn:no).push(t+': '+(why||'в опросе «не ем»'));else unknown.push(t)};
  RULES.forEach(r=>has(what,r[2])&&add(r[0],r[1]));BYKIND.forEach(r=>has(kind,r[2])&&add(r[0],r[1]));
  RULES.forEach(r=>{if(!seen[r[0]]&&has(trace,r[2])&&person[r[0]]==='no'&&person[r[0]+'_why']!=='не люблю')warn.push('могут быть следы: '+r[1])});
  foods.forEach(f=>{if(known(f.name).some(re=>has(what,re)||has(kind,re))){const t=f.name+(f.known?': '+f.known:'');if(f.status==='no')no.push('пока нельзя: '+t);else if(f.status==='test')warn.push('ещё проверяется: '+t);else ok.push(f.name.toLowerCase())}});
  const full=(p.ingredients_tags||[]).length>0;
  return{v:no.length?'no':warn.length?'warn':full&&!unknown.length&&ok.length?'ok':'none',no,warn,ok,unknown,full}}
if(typeof module!=='undefined')module.exports={judge,known};
