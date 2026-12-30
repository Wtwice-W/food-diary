/* Распознавание еды внутри телефона. Фото никуда не уходят: сюда приходят только уменьшенные кадры, обратно — оценки.
   Модель SigLIP2 base (Google, Apache-2.0), сжатая до 63 МБ, скачивается один раз и лежит в памяти браузера. */
import * as ort from './see-ort.js';
const REV='dedd1e35000301332db9d8d769b3c0f9d5af72ad',URL1='https://huggingface.co/onnx-community/siglip2-base-patch16-224-ONNX/resolve/'+REV+'/onnx/vision_model_q4.onnx',SHA='03e61be280fb24114facd87a1e1e6b2b654aad49845686da2f930c72740914aa',SIZE=63267466,STORE='see-1';
const unzip=async r=>new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
async function model(){let box=null;try{box=await caches.open(STORE);const old=await box.match(URL1);if(old){const b=new Uint8Array(await old.arrayBuffer());if(b.length===SIZE)return b;await box.delete(URL1)}}catch(e){}
  const r=await fetch(URL1);if(!r.ok)throw new Error('load '+r.status);const all=new Uint8Array(SIZE),rd=r.body.getReader();let n=0,said=0;for(;;){const {done,value}=await rd.read();if(done)break;if(n+value.length>SIZE)throw new Error('size');all.set(value,n);n+=value.length;if(n-said>5e5){said=n;postMessage({load:n/SIZE})}}
  const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',all))].map(x=>x.toString(16).padStart(2,'0')).join('');if(n!==SIZE||h!==SHA)throw new Error('hash');
  try{await box?.put(URL1,new Response(all,{headers:{'content-type':'application/octet-stream'}}))}catch(e){postMessage({nostore:1})}return all}
let words=null;
/* Слова для сравнения посчитаны заранее: каждому продукту и блюду отвечает строка чисел */
async function rows(){const j=await(await fetch('see.json')).json(),b=new Int8Array(await(await fetch('see.bin')).arrayBuffer()),D=j.dim,out={};let at=0;for(const k of ['food','dish']){const n=j[k].length,m=new Float32Array(n*D);for(let i=0;i<n;i++){let s=0;for(let d=0;d<D;d++)s+=b[at+i*D+d]**2;s=Math.sqrt(s);for(let d=0;d<D;d++)m[i*D+d]=b[at+i*D+d]/s}out[k]={names:j[k],m,D};at+=n*D}return out}
let ready=null;
const start=()=>ready||(ready=(async()=>{ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;const [w,l,m]=await Promise.all([fetch('see-ort.wasm.gz').then(r=>{if(!r.ok)throw new Error('ort');return unzip(r)}),rows(),model()]);ort.env.wasm.wasmBinary=w;words=l;postMessage({load:1});return ort.InferenceSession.create(m,{executionProviders:['wasm']})})().catch(e=>{ready=null;throw e}));
async function one(s,px,kind){const x=new Float32Array(150528);for(let p=0;p<50176;p++)for(let c=0;c<3;c++)x[c*50176+p]=px[p*4+c]/127.5-1;const r=await s.run({pixel_values:new ort.Tensor('float32',x,[1,3,224,224])}),v=r.pooler_output.data,n=Math.hypot(...v),{names,m,D}=words[kind],best={};
  for(let i=0;i<names.length;i++){let t=0;for(let d=0;d<D;d++)t+=v[d]*m[i*D+d];t/=n;if(!(best[names[i]]>=t))best[names[i]]=t}return{o:best,v:Int8Array.from(v,x=>Math.max(-127,Math.min(127,Math.round(x/n*700))))}}
let line=Promise.resolve();
onmessage=e=>{const {id,kind,frames}=e.data;line=line.then(async()=>{try{const s=await start(),t=performance.now();const l=[];for(const f of frames||[])l.push(await one(s,f,kind));postMessage({id,scores:l.map(x=>x.o),vecs:l.map(x=>x.v),ms:performance.now()-t})}catch(x){postMessage({id,bad:String(x&&x.message||x)})}})};
