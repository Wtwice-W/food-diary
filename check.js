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
/* Состав по фото: слова с этикетки (латышский, английский, русский, немного литовского и эстонского) → те же метки, что в открытой базе */
const flat=s=>String(s).toLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/[\u0300-\u0305\u0307-\u036f]/g,'').normalize('NFC');
const STEMS={wheat:'kviesu kviesi wheat пшени kvieci nisu mannas semolina',rye:'rudzu rye ржан rugi rukki',barley:'miezu iesala barley malt ячмен солод',spelt:'speltas spelt полб',gluten:'gluten глютен клейковин lipekl',
  dairy:'piens piena pienu sukal sviests sviesta krejum siers siera biezpien jogurt kefir laktoz milk whey butter cream cheese yogurt lactose молок молоч сливк сливоч сметан сыр сыворот творог йогурт кефир лактоз pieno piima',
  eggs:'olas olu ola egg eggs яйц яичн kiausini muna',nuts:'nut nuts riekst mandel lazdu pistacij hazelnut almond walnut cashew орех миндал фундук',peanuts:'zemesriekst peanut арахис',soya:'sojas soja soy soya соев соя',
  fish:'zivs zivju lasis lasa tunci fish salmon tuna рыб лосос тунец',crustaceans:'garnel krab shrimp prawn креветк краб',meat:'galas gala cukgal liellop vistas titar skink bekon desa meat pork beef chicken turkey ham bacon мяс свин говя кури индей ветчин бекон',
  rice:'risu risi rice рис рисов',oat:'auzu auzas oat oats овся',buckwheat:'griku griki buckwheat гречн гречк',corn:'kukuruz corn maize кукуруз',cocoa:'kakao cocoa chocolate sokolad какао шоколад',coffee:'kafija kafijas coffee кофе',caffeine:'kofein caffeine кофеин',alcohol:'alkohol etilspirt alcohol алкогол',
  mushrooms:'senes senu sampinjon mushroom гриб шампиньон',garlic:'kiplok garlic чеснок чесноч',onion:'sipol onion лук луков',tomato:'tomat tomato томат помидор',honey:'medus honey мед медов',sugar:'cukur sugar сахар',banana:'banan banana банан',
  vegetable:'darzen burkan kabac kartupel vegetable carrot potato овощ морков картоф',fruit:'augl abol zemen avene fruit apple strawberry фрукт яблок клубник'};
const SHORT=new Set('nut nuts ola olu egg eggs сыр рис лук мед соя ham soy oat oats rye corn milk fish meat rice malt gala desa лосос краб krab muna medus lasa lasis nisu soja'.split(' '));
const PLANT=/(kokosriekstu|kokosa?|mandelu|auzu|sojas|risu|zemesriekstu|kakao|coconut|almond|oat|soya?|rice|peanut|cocoa|кокосов\S*|миндальн\S*|овсян\S*|соев\S*|рисов\S*|арахисов\S*|какао)[\s-]+(pien\S*|sviest\S*|krejum\S*|milk|butter|cream|молок\S*|масл\S*|сливк\S*)/g;
const FREE=/(^|[\s(])(bez|без)\s+\S+|\S+[\s-]+free(?=$|[\s,.;)])/g,MAY=/(var satur|pedas|pedu|may contain|traces|может содерж|могут содерж|след[ыо]|gali b|voib sis)/;
function off1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return d+(a.length-i)+(b.length-j)<=1}
const same=(w,s)=>SHORT.has(s)?w===s||s.length>3&&w.startsWith(s):w.startsWith(s)||s.length>5&&w.length>=s.length&&off1(w.slice(0,s.length),s);
const LIST=Object.entries(STEMS).flatMap(([t,s])=>s.split(' ').map(x=>[t,x]));
function tagsOf(text){const out=new Set();(text.match(/[\p{L}]+/gu)||[]).forEach(w=>{if(w.length>2)LIST.forEach(([t,s])=>same(w,s)&&out.add('en:'+t))});return[...out]}
function readLabel(text){const plain=flat(text).replace(/-\s*\n\s*/g,'').replace(FREE,' ').replace(PLANT,'$1');const main=[],may=[];
  /* «Может содержать…» действует до точки */
  plain.split(/[.!?](?=\s|$)|\n\s*\n/).forEach(p=>{const m=MAY.exec(p);if(!m)main.push(p);else if(/^(pedas|pedu|traces|след)/.test(m[0]))may.push(p);else{main.push(p.slice(0,m.index));may.push(p.slice(m.index))}});
  const has=tagsOf(main.join('\n')),words=(plain.match(/\p{L}{3,}/gu)||[]).length;
  return{ingredients_tags:has,traces_tags:tagsOf(may.join('\n')).filter(t=>!has.includes(t)),ingredients_text:text,words}}
/* Числа с упаковки: берём первое подходящее после слова, это значения на 100 г */
function readNutri(text){const t=flat(text).replace(/(\d),(\d)/g,'$1.$2').replace(/\s+/g,' '),out={},n=(k,re,max)=>{const m=re.exec(t);if(m&&+m[1]<=max)out[k]=m[1]};
  n('k',/(\d{1,3}(?:\.\d)?)\s*(?:kcal|ккал)/,950);n('p',/(?:olbaltumviel\S*|protein\S*|белк\S*)[^\d]{0,12}(\d{1,3}(?:\.\d+)?)/,100);n('f',/(?:tauki\S*|\bfat\b|жир\S*)[^\d]{0,12}(\d{1,3}(?:\.\d+)?)/,100);n('c',/(?:oglhidrat\S*|carbohydrate\S*|углевод\S*)[^\d]{0,12}(\d{1,3}(?:\.\d+)?)/,100);return out}
if(typeof module!=='undefined')module.exports={judge,known,readLabel,readNutri};
