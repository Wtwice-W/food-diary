'use strict';
/* Упаковка: если по виду непонятно, что это, помогает надпись. Слова на латышском, русском, английском, литовском, эстонском, польском и немецком.
   Порядок важен: «biezpiena sieriņš» раньше, чем «biezpiens», «riekstu krēms» раньше, чем «krēms» */
const PACK=[
  ['Творожный сырок',/biezpiena sieri|glaz\S* sieri|karums|творожн\S* сырок|сырок глаз|glaz\S* varsk\S* sureli|kohuke|serek wanil/],
  ['Творожный сыр',/kremsier|krem\S* siers|svaigsier|творожн\S* сыр|сливочн\S* сыр|cream cheese|frischkase|philadelphia|serek/],
  ['Плавленый сыр',/kausetais siers|kausets siers|плавлен\S* сыр|lydytas suris|sulatatud juust|schmelzkase|ser topion|processed cheese/],
  ['Греческий йогурт',/grieku jogurt|grieku tip|греческ\S* йогурт|greek (style )?yogh?urt|graikisk\S* jogurt|kreeka jogurt|jogurt grecki|skyr/],
  ['Сгущёнка',/iebiezinat\S* pien|сгущ[её]н|condensed milk|sutirstint\S* pien|kondensmilch|kondenspiim|mleko (za|s)gesz/],
  ['Овсяное молоко',/auzu dzerien|auzu piens|овсян\S* (молок|напит)|oat (drink|milk)|haferdrink|haver ?drink|aviziniu gerim|kaerajook|napoj owsian/],
  ['Миндальное молоко',/mandelu dzerien|миндальн\S* (молок|напит)|almond (drink|milk)|mandeldrink|napoj migdal/],
  ['Соевое молоко',/sojas dzerien|соев\S* (молок|напит)|soy(a)? (drink|milk)|sojadrink|napoj sojow/],
  ['Кокосовое молоко',/kokosriekst\S* pien|kokosa pien|кокосов\S* молок|coconut milk|kokosmilch|mleczko kokos/],
  ['Молочный шоколад',/piena sokolad|молочн\S* шоколад|milk chocolate|milchschokolade|pieninis sokolad|piimasokolaad/],
  ['Шоколадная паста',/riekstu krem|sokolad\S* krem|шоколадн\S* паст|ореховая паста|nutella|hazelnut spread|nuss.?nougat/],
  ['Арахисовая паста',/zemesriekstu (sviest|krem|past)|арахисов\S* паст|peanut butter|erdnussbutter|maslo orzech|zemes riesutu (sviest|krem)/],
  ['Кефир',/\bkefir|кефир|keefir/],['Ряженка',/ryazhenka|rjazenka|ряженк/],['Айран',/\bayran|айран/],
  ['Сметана',/(skabais|skabs) krejum|\bkrejums\b.{0,12}(1[5-9]|2\d|30)|сметан|sour cream|grietine|hapukoor|saure sahne|schmand|smietana/],
  ['Сливки',/salda(is|jam)? krejum|\bслив(ки|ок)\b|whipping cream|grietinel|vahukoor|schlagsahne|smietanka/],
  ['Творог',/biezpien|\bтвор(ог|ож)|cottage cheese|varske|kohupiim|speisequark|\bquark\b|twarog|kodolinu/],
  ['Йогурт',/jogurt|yogh?urt|joghurt|йогурт/],
  ['Сливочное масло',/\bsviests\b|sviesta|сливочн\S* масл|\bbutter\b|\bsviestas\b|\bvoi\b|maslo ekstra/],['Маргарин',/margarin|маргарин/],
  ['Моцарелла',/mozzarella|моцарел|mocarel/],['Пармезан',/parmesan|parmigiano|grana padano|пармезан/],['Фета',/\bfeta\b|\bфета\b/],['Камамбер',/camembert|камамбер/],['Сулугуни',/сулугуни|suluguni/],
  ['Сыр',/\bsiers\b|\bsiera\b|\bсыр\b|\bcheese\b|\bsuris\b|\bjuust\b|\bkase\b|\bgouda\b|\bser zolty\b/],
  ['Майонез',/majonez|mayonn?ais|майонез|majonees/],['Кетчуп',/kecup|ketchup|кетчуп|ketsup/],['Горчица',/sinep|mustard|горчиц|garstyci|senf\b|musztard/],
  ['Томатная паста',/tomatu past|томатн\S* паст|tomato paste|pomidoru past|tomatenmark|koncentrat pomid/],['Соевый соус',/sojas merc|соев\S* соус|soy sauce|sojos padaz|sojasauce|sos sojow/],
  ['Песто',/\bpesto\b|песто/],['Хумус',/hum(m)?us|хумус/],
  ['Оливковое масло',/olivella|оливков\S* масл|olive oil|olio (extra|di oliva)|alyvuogiu alie|olivenol/],['Подсолнечное масло',/saulespuku ella|подсолнечн\S* масл|sunflower oil|saulegrazu alie|sonnenblumenol/],['Рапсовое масло',/rapsu ella|рапсов\S* масл|rapeseed oil|rapsol\b/],
  ['Мёд',/\bmedus\b|\bм[её]д\b|\bhoney\b|\bhonig\b|\bmesi\b|\bmiod\b/],['Варенье',/ievarij|dzems|джем|варень|\bjam\b|uogien|konfitur|\bmoos\b|dzem\b/],
  ['Овсянка',/auzu parslas|auzu putra|овсян|oat ?(meal|flakes)|rolled oats|haferflocken|aviziniu? (dribsn|kos)|kaerahelb|platki owsian/],
  ['Гречка',/griki|\bgriku|гречк|гречнев|buckwheat|grikiai|tatar|kasza gryczana/],['Рис',/\brisi\b|\brisu\b|\bрис\b|\brice\b|\bryziai\b|\briis\b|\breis\b|\bryz\b|basmati/],
  ['Манная каша',/mannas? putraim|\bmanna\b|\bманн|semolina|manu kruop/],['Перловка',/gruba|перлов|pearl barley/],['Чечевица',/lecas|чечевиц|lentil|lesiai/],
  ['Мюсли',/musli|muesli|мюсли/],['Гранола',/granola|гранол/],['Хлопья',/brokastu parslas|cornflakes|corn flakes|kukuruzas parslas|хлопья|dribsniai/],
  ['Лапша быстрого приготовления',/atri pagatavojam\S* nudel|instant noodle|быстрого приготовления|rollton|роллтон|доширак|doshirak/],
  ['Макароны',/makaron|spag(h)?et|fusilli|penne\b|farfalle|\bpasta\b|макарон|спагетти|вермишел/],['Мука',/\bmilti\b|\bmiltu\b|\bмука\b|\bflour\b|\bmiltai\b|\bjahu\b|\bmehl\b|\bmaka\b/],
  ['Пельмени',/pelmen|пельмен/],['Вареники',/varenik|вареник/],['Рыбные палочки',/zivju pirkstin|рыбн\S* палоч|fish finger|zuvu pirsteliai|fischstabchen/],['Крабовые палочки',/krabju nujin|крабов\S* палоч|surimi/],
  ['Сосиски',/\bcisin|сосиск|frankfurter|desrel|viiner|wiener|parowk/],['Салями',/salami|салями/],['Ветчина',/skinkis|ветчин|\bham\b|kumpis|\bsink\b|schinken|szynka/],['Бекон',/bekon|\bbacon|бекон/],
  ['Паштет',/pastet|паштет|\bpate\b/],['Колбаса',/\bdesa\b|\bdesas\b|колбас|desra|vorst\b|wurst|kielbas/],['Фарш',/malt\S* gal|\bфарш|minced|malta mesa|hakkliha|hackfleisch|mielone/],
  ['Куриная грудка',/vistas? (krutin|fileja)|курин\S* (груд|филе)|chicken (breast|fillet)|vistienos|kana(rind|filee)/],
  ['Тунец',/tuncis|tuncu|тунец|тунц|\btuna\b|tunas\b|tuunikala|thunfisch|tunczyk/],['Шпроты',/sprot|шпрот|\bsprats?\b/],['Сардины',/sardin|сардин/],['Лосось',/\blas(is|a)\b|лосос|salmon|lasisa|lohe\b|\blachs|losos/],['Сельдь',/silk(e|es)\b|сельд|herring|hering\b|heeringas|sledz/],
  ['Квашеная капуста',/skabeti kaposti|skabie kaposti|квашен|sauerkraut|hapukapsas|rauginti kopust/],['Маринованный огурец',/marinet\S* gurk|gurkisi|огурц\S* марин|марин\S* огурц|gherkin|pickled cucumber|agurk\S* marin/],
  ['Кукуруза',/konserv\S* kukuruz|salda kukuruz|sweet ?corn|кукуруз|kukuruza/],['Горошек',/zirnisi|горош|green peas|zirneliai|erbsen|groszek/],['Нут',/turku zirn|\bнут\b|chick ?pea|avinzirn|kikerhern/],['Фасоль',/pupinas|фасол|kidney beans|pupeles|\boad\b|fasola/],['Оливки',/\bolivas\b|олив|маслин|\bolives\b/],
  ['Чипсы',/\bcips|чипс|\bchips\b|\bcrisps\b|\bkrops/],['Попкорн',/popkorn|popcorn|попкорн/],['Сухарики',/grauzdin|сухар|\bcrouton/],['Крекер',/krekeri|\bcracker|крекер/],['Рисовые хлебцы',/risu galet|rice cake|рисов\S* хлебц/],
  ['Вафли',/\bvafel|вафл|\bwafer|\bwaffel/],['Печенье',/cepumi|печень[ея]|\bcookies?\b|\bbiscuits?\b|sausain|kupsis|\bkeks\b|ciastk/],['Мармелад',/marmelad|мармелад|gummi/],['Зефир',/zefir|зефир|marshmallow/],['Халва',/\bhalva|халва/],
  ['Протеиновый батончик',/proteina baton|protein bar|протеинов\S* батон/],['Шоколад',/sokolad|chocolate|шоколад|schokolade/],['Конфеты',/konfekt|конфет|\bcandy\b|saldain|kommid|cukierk/],
  ['Мороженое',/saldejum|морожен|ice cream|\bledai\b|jaatis|\blody\b/],
  ['Энергетик',/energijas dzerien|energy drink|энергетич|red bull|monster energy|dynami/],['Кола',/coca.?cola|\bpepsi/],['Квас',/\bkvass?\b|\bквас\b|\bkali\b/],['Лимонад',/limonad|лимонад|lemonade|\bfanta\b|\bsprite\b/],
  ['Холодный чай',/ledus teja|ice(d)? ?tea|холодн\S* чай|fuze ?tea|\blipton ice/],['Сок',/\bsula\b|\bsulas\b|\bсок\b|\bjuice\b|\bsultys\b|\bmahl\b|\bsaft\b|\bsok\b|nektar/],['Вода',/minerlaudens|mineral\S* udens|dzeramais udens|минеральн\S* вод|mineral water|mineralinis vanduo|mineralwasser/],
  ['Пиво',/\balus\b|\bпиво\b|\bbeer\b|\bolu\b|\bbier\b|\bpiwo\b/],['Кофе',/\bkafija|\bкофе\b|\bcoffee\b|\bkava\b|\bkohv\b|\bkaffee\b|\bkawa\b|espresso/],['Чай',/\bteja\b|\bчай\b|\btea\b|\barbata\b|\btee\b|\bherbata\b/],['Какао-порошок',/\bkakao\b|\bcocoa\b|\bкакао\b/],
  ['Чёрный хлеб',/rupjmaiz|rudzu maiz|ржан\S* хлеб|бородинск|rye bread|rugine duona|ruisleib/],['Хлеб',/\bmaize\b|\bхлеб\b|\bbread\b|\bduona\b|\bleib\b|\bbrot\b|\bchleb\b|tostermaiz/],
  ['Яйцо',/\bolas\b|\bяйц[оа]\b|\beggs\b|\bkiausin|\bmunad\b|\beier\b|\bjaja\b/],['Сахар',/\bcukurs\b|\bсахар\b|\bsugar\b|\bcukrus\b|\bsuhkur\b|\bzucker\b/],['Соль',/\bsals\b|\bсоль\b|\bdruska\b|\bspeisesalz\b/],
  ['Молоко',/\bpiens\b|\bmolok|\bмолок|\bmilk\b|\bpienas\b|\bpiim\b|\bmilch\b|\bmleko\b/]];
/* \b не понимает кириллицу, поэтому границы слов это пробелы */
PACK.forEach(p=>p[1]=new RegExp(p[1].source.replace(/\\b(?=[\p{L}([])/gu,'(?:^| )').replace(/\\b/g,'(?= |$)')));
/* Надпись → продукт. Список состава не считаем: там слова о другом */
function readPack(text){let t=String(text||'').toLowerCase().replace(/й/g,'\u0001').replace(/ё/g,'\u0002').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'й').replace(/\u0002/g,'ё').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/[^\p{L}\d%]+/gu,' ').trim();
  const cut=t.search(/sastavdal|(^| )состав( |$)|ingredient|sudedamosios|koostisosad|zutaten|skladniki/);if(cut>=0&&cut<40)return[];if(cut>0)t=t.slice(0,cut);const got=[];for(const [n,re] of PACK){if(re.test(t)){got.push(n);t=t.replace(re,' ')}if(got.length===3)break}return got}
if(typeof module!=='undefined')module.exports={PACK,readPack};
