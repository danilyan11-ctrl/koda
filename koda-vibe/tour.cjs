const {chromium,webkit}=require('playwright')
const link='https://htmlpreview.github.io/?https://cdn.jsdelivr.net/gh/danilyan11-ctrl/koda@'+process.env.GITHUB_SHA+'/koda-vibe/tour.html'
async function check(safari){
const name=safari?'WebKit':'Chrome'
const b=await (safari?webkit.launch({headless:true,env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1'}}):chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}))
try{
const p=await b.newPage({viewport:safari?{width:393,height:852}:{width:852,height:393},deviceScaleFactor:1,hasTouch:true,isMobile:true})
const errors=[]
p.on('response',r=>{if(r.status()>=400)console.log("HTTP",name,r.status(),r.url().slice(0,200))})
p.on('pageerror',err=>{errors.push(err.message);console.log('ERROR',name,String(err).slice(0,200))})
p.on('console',m=>{if(m.type()==='error')console.log('ERROR',name,m.text().slice(0,260),m.location().url?.slice(0,180))})
p.setDefaultTimeout(15500)
let live=false
const take=async n=>{await p.waitForTimeout(1150);let s=(await p.screenshot({type:'jpeg',quality:74})).toString('base64')
for(let i=0;i<s.length;i+=3400)console.log('IMG'+name+n+'#'+s.slice(i,i+3400)+'#END')}
for(let url of [link,link,'http://127.0.0.1:8765/koda-vibe/tour.html']){
try{let r=await p.goto(url,{waitUntil:'domcontentloaded',timeout:22000});await p.waitForSelector('#kv[data-textile="1"]',{timeout:18000});live=url===link;console.log('LIVE',name,url,r.status());break}
catch(e){console.log('LINK',name,e.message.slice(0,110))}}
const tap=id=>p.locator('#'+id).tap()
const action=label=>p.locator('#list button').filter({hasText:label}).first().tap()
const go=async label=>{await tap('place');await action(label);await p.waitForSelector('#kv[data-room="'+label+'"]')}
const act=async label=>{await tap('menu');await action(label)}
const checkSize=async(width,height)=>{
await p.setViewportSize({width,height})
await p.waitForFunction(([width,height])=>{
const view=document.getElementById('view'),{width:w,height:h}=view.getBoundingClientRect(),gl=view.getContext('webgl'),pr=gl.getParameter(gl.CURRENT_PROGRAM),[fx,fy]=gl.getUniform(pr,gl.getUniformLocation(pr,'lens'))
return Math.abs(fx*w/(fy*h)-1)<.003&&Math.abs(width-w)<2&&Math.abs(height-h)<2&&Math.abs(w/h*view.height/view.width-1)<.009
},[width,height],{timeout:8000})
let m=await p.evaluate(()=>{
let view=document.getElementById('view'),{width:w,height:h}=view.getBoundingClientRect(),gl=view.getContext('webgl'),pr=gl.getParameter(gl.CURRENT_PROGRAM),[fx,fy]=gl.getUniform(pr,gl.getUniformLocation(pr,'lens'))
return [w,h,view.width,view.height,fx*w/(fy*h),360/Math.PI*Math.atan(1/Math.min(fx,fy))]})
console.log("PASS sizing",name,...m)
if(Math.abs(m[4]-1)>.003||m[5]>84||m[5]<68||Math.abs(m[0]/m[1]*m[3]/m[2]-1)>.009||Math.abs(width-m[0])>2||Math.abs(height-m[1])>2)throw Error('Projection '+JSON.stringify(m))
}
await checkSize(393,852);await checkSize(852,393)
if(safari)await checkSize(393,852)
await take('start')
await tap('go')
await take('lounge');await tap('place');await take('plan');await tap('close')
await act('Открыть шкаф');await act('Закрыть шкаф')
await act('Сесть на диван');await act('Приставка');await action('Удар');await tap('close');await act('Встать')
await act('Закрыть дверь A');await act('Открыть дверь A')
await go('Mix Room A');await take('A')
await act('Взгляд на вход');await take('reverse')
if(safari){await checkSize(932,430);await take('turn');await checkSize(393,852)}
await go('Mix Room A')
await act('За компьютер');await act('Пульт');await action('Запустить сессию');await act('Встать')
await act('Микрофон');await p.waitForSelector('button.wide.light');if(!safari){await action('Включить микрофон');await p.waitForSelector('text=Выключить микрофон');console.log('PASS synthetic mic')};await tap('close')
await act('Закрыть дверь B');await p.waitForTimeout(900);await act('Открыть дверь B');await p.waitForTimeout(800)
await go('Mix Room B');await take('B')
await act('Клавиши');await p.locator('[aria-label="MIDI 61"]').tap();await tap('close')
await tap('light');await go('Курилка');await take('end');await act('Закрыть курилку');await p.waitForTimeout(1200);await act('Открыть курилку');await act('Покурить');await act('Потушить');await act('Отойти')
await tap('place');await action('Экскурсия');await p.waitForSelector('#kv[data-room="Вход"]')
await take('stairs');await tap('use');await act('Сесть на скамью');await take('bench');await act('Встать');await go('Гостиная');await p.keyboard.down('KeyW');await p.waitForTimeout(760);await p.keyboard.up('KeyW')
console.log('PASS',name,'interactions')
if(!safari){
const url='http://127.0.0.1:8765/koda-vibe/tour.html'
await p.route(url,async route=>{
const r=await route.fetch()
const body=(await r.text()).replace('studioBuild();resize();render();', 'studioBuild();resize();render();window.previewPose=(a,b,c,d)=>{visit(2);moveTo([a,b,c,d]);doors[1].f=doors[1].goal=0;refresh();deadline=0};')
await route.fulfill({response:r,body})})
await p.goto(url)
for(let [n,...pose] of [['doorB',12.369,2.667,1.63,.029],['right',9.65,2.52,-.65,-.102],['left',9.63,1.793,-2.496,-.108],['deskB',15.356,2.568,.07,-.294]]){
await p.evaluate(pose=>window.previewPose(...pose),pose);await take(n)}
}
if(!live||errors.length)throw Error('Live check '+name+' '+errors.join(' ').slice(0,250))
}finally{await b.close()}}

async function walk(safari){
const name=safari?'iOS':'Droid'
const b=await (safari?webkit.launch({headless:true,env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1'}}):chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']}))
try{
const p=await b.newPage({viewport:safari?{width:393,height:852}:{width:852,height:393},deviceScaleFactor:1,hasTouch:true,isMobile:true})
const errors=[]
p.on('pageerror',err=>{errors.push(err.message);console.log('ERROR',name,String(err).slice(0,360))})
p.setDefaultTimeout(15500)
let live=false
const take=async n=>{await p.waitForTimeout(540);let s=(await p.screenshot({type:'jpeg',quality:81})).toString('base64')
for(let i=0;i<s.length;i+=3400)console.log('IMG'+name+n+'#'+s.slice(i,i+3400)+'#END')
if(!['cover','map'].includes(n)){
const [tiles,edges]=await p.evaluate(async jpg=>{
const img=new Image();img.src='data:image/jpeg;base64,'+jpg;await img.decode()
let c=document.createElement('canvas');c.width=300;c.height=180;let ctx=c.getContext('2d');ctx.drawImage(img,0,0,300,180)
let data=ctx.getImageData(10,66,280,56).data,edges=0
for(let i=0;i<data.length;i+=4){if(Math.abs(data[i]-data[i+4])>17)edges++}
return [+document.getElementById('walk').dataset.tiles,edges]
},s)
console.log('FRAME',name,n,tiles,edges)
if(tiles<1||edges<55)errors.push('Empty view '+n)
}}
const url=link.replace('tour.html','approach.html')
for(let u of [url,url,'http://127.0.0.1:8765/koda-vibe/approach.html']){
try{let r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:22000});await p.waitForSelector('#walk[data-ready="1"]',{timeout:14000});live=u===url;console.log('LIVE',name,u,r.status());break}
catch(e){console.log('LINK',name,e.message.slice(0,120))}}
const tap=id=>p.locator('#'+id).tap()
await take('cover');await tap('demo')
await p.waitForFunction(()=>+document.getElementById('walk').dataset.m>2)
await tap('auto')
await tap('mapBtn');await take('map')
const marker=await p.evaluate(()=>{
let el=document.getElementById('plan'),ctx=el.getContext('2d')
let px=ctx.getImageData(878,100,1,1).data
return px[0]>230&&px[1]>161&&px[2]<160
})
if(!marker)errors.push('Missing gate marker')
await p.locator('#points button').nth(1).tap()
await take('avenue')
if(safari){await p.setViewportSize({width:932,height:430});await p.waitForTimeout(620)}
const jump=async v=>p.evaluate(v=>{let e=document.getElementById('rail');e.value=v;e.dispatchEvent(new Event('input'))},v)
for(const [m,n] of [[15,'path'],[419,'cross'],[702,'lights'],[740,'street'],[794,'court'],[824,'block'],[856,'entry']]){await jump(m);await p.waitForFunction(m=>Math.abs(+document.getElementById('walk').dataset.m-m)<1,m);if(!safari||m===740||m===856)await take(n)}
await tap('auto');await p.waitForSelector('#end:visible')
await take('arrive')
if(!(await p.locator('#end a').getAttribute('href')).endsWith('/koda-vibe/tour.html'))throw Error('Missing tour')
await tap('again');await tap('speed')
await p.keyboard.down('ArrowDown');await p.waitForTimeout(1600);await p.keyboard.up('ArrowDown')
await p.waitForFunction(()=>+document.getElementById('walk').dataset.m<844)
if(!live||errors.length)throw Error('Street test '+name+' '+errors.join(' ').slice(0,250))
console.log('PASS',name,'walking, checkpoints, rotate, arrival, reverse')
}finally{await b.close()}}
Promise.allSettled([walk(false),walk(true)]).then(rs=>{for(let r of rs)if(r.status==='rejected'){console.log('ERROR',r.reason);process.exitCode=1}}).then(()=>Promise.allSettled([check(false),check(true)])).then(rs=>{for(let r of rs)if(r.status==='rejected'){console.log('ERROR',r.reason);process.exitCode=1}})
