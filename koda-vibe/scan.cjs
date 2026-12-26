const {chromium,webkit}=require('playwright')
const link='https://htmlpreview.github.io/?https://cdn.jsdelivr.net/gh/danilyan11-ctrl/koda@'+process.env.GITHUB_SHA+'/koda-vibe/scan.html'
function sample(){
let a=[],uv=[],ix=[];
function face(A,B,C,D){let n=a.length/3;a.push(...A,...B,...C,...D);uv.push(0,0,.49,0,.49,.49,0,.49);ix.push(n,n+1,n+2,n,n+2,n+3)}
face([0,0,0],[4,0,0],[4,0,3],[0,0,3])
face([0,0,0],[4,0,0],[4,2.7,0],[0,2.7,0])
face([0,0,0],[0,2.7,0],[0,2.7,3],[0,0,3])
const parts=[Buffer.from(new Float32Array(a).buffer),Buffer.from(new Float32Array(uv).buffer),Buffer.from(new Uint16Array(ix).buffer),require('fs').readFileSync('koda-vibe/rooms.png')]
let offset=0,views=parts.map(p=>{let v={buffer:0,byteOffset:offset,byteLength:p.length};offset+=p.length;return v})
let json={asset:{version:"2.0"},buffers:[{byteLength:offset}],bufferViews:views,images:[{bufferView:3,mimeType:'image/png'}],textures:[{source:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}],accessors:[{componentType:5126,count:a.length/3,type:'VEC3',bufferView:0},{componentType:5126,count:a.length/3,type:'VEC2',bufferView:1},{componentType:5123,count:ix.length,type:'SCALAR',bufferView:2}],meshes:[{primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},indices:2,material:0}]}],nodes:[{translation:[15,3,7],children:[1]},{mesh:0,rotation:[0,Math.sin(.21),0,Math.cos(.21)]}],scenes:[{nodes:[0]}]}
let s=JSON.stringify(json);while(s.length%4)s+=' '
let size=17745788,b=Buffer.alloc(size);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(size,8);b.writeUInt32LE(s.length,12);b.write('JSON',16);b.write(s,20);b.writeUInt32LE(size-s.length-28,s.length+20);b.write('BIN',s.length+24);Buffer.concat(parts).copy(b,s.length+28);return b
}
async function check(safari){
const name=safari?'WebKit':'Chrome'
const b=await (safari?webkit.launch({headless:true,env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1'}}):chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']}))
try{
const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:1,hasTouch:true,isMobile:true})
const errors=[]
p.on('pageerror',err=>{errors.push(err.message);console.log('ERROR',name,String(err).slice(0,300))})
p.setDefaultTimeout(15500)
let live=false,watch=false
p.on('request',req=>{if(watch&&/^https?:/.test(req.url()))console.log('NETWORK',name,req.method(),req.url().slice(0,140))})
const take=async n=>{await p.waitForTimeout(600);let s=(await p.screenshot({type:'jpeg',quality:70})).toString('base64')
for(let i=0;i<s.length;i+=3400)console.log('IMG'+name+n+'#'+s.slice(i,i+3400)+'#END')}
for(let url of [link,link,'http://127.0.0.1:8765/koda-vibe/scan.html']){
try{let r=await p.goto(url,{waitUntil:'domcontentloaded',timeout:22000});await p.waitForSelector('#ssInput',{timeout:15000});live=url===link;console.log('LIVE',name,url,r.status());break}
catch(e){console.log('LINK',name,e.message.slice(0,110))}}
const tap=id=>p.locator('#ss'+id).tap()
await take('entry')
watch=true
const open=buffer=>p.locator('#ssInput').setInputFiles({name:'fixture.glb',mimeType:'model/gltf-binary',buffer})
await open(Buffer.alloc(42));await p.waitForSelector('#ssErr')
await open(sample());await p.waitForTimeout(1600)
if(await p.locator('#ssErr').isVisible())throw Error(await p.locator('#ssErr').innerText())
await p.waitForSelector('#ssView')
await take('scan')
const stats=await p.locator('#ssStats').innerText()
console.log('PASS',name,stats.replaceAll('\n',' '))
if(!stats.includes('1 из 1')||!stats.includes('2,70'))throw Error('wrong stats')
await tap('Plan');await tap('GL');await p.waitForSelector('#ssPad')
await tap('Orbit');await tap('Report');await p.waitForSelector('#ssImage')
await take('report')
if(await p.locator('#ssImage').evaluate(i=>i.naturalWidth)!==1200)throw Error('no report')
await tap('Back');await tap('Reset')
console.log('PASS',name,'plan walk orbit report reset')
if(!live||errors.length)throw Error('Live check '+name+' '+errors.join(' ').slice(0,250))
}finally{await b.close()}}
Promise.allSettled([check(false),check(true)]).then(rs=>{for(let r of rs)if(r.status==='rejected'){console.log('ERROR',r.reason);process.exitCode=1}})
