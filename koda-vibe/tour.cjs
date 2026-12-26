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
p.on('console',m=>{if(m.type()==='error')console.log('ERROR',name,m.text().slice(0,260))})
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
await take('start')
await tap('go')
await take('lounge');await tap('place');await take('plan');await tap('close')
await act('Открыть шкаф');await act('Закрыть шкаф')
await act('Сесть на диван');await act('Приставка');await action('Удар');await tap('close');await act('Встать')
await act('Закрыть дверь A');await act('Открыть дверь A')
await go('Mix Room A');await take('A')
await act('За компьютер');await act('Пульт');await action('Запустить сессию');await act('Встать')
await act('Микрофон');await p.waitForSelector('button.wide.light');if(!safari){await action('Включить микрофон');await p.waitForSelector('text=Выключить микрофон');console.log('PASS synthetic mic')};await tap('close')
await go('Mix Room B');await take('B')
await act('Клавиши');await p.locator('[aria-label="MIDI 61"]').tap();await tap('close')
await tap('light');await go('Курилка');await take('end');await act('Закрыть курилку');await p.waitForTimeout(1200);await act('Открыть курилку');await act('Покурить');await act('Потушить');await act('Отойти')
await tap('place');await action('Экскурсия');await p.waitForSelector('#kv[data-room="Вход"]')
await take('stairs');await tap('use');await go('Гостиная');await p.keyboard.down('KeyW');await p.waitForTimeout(760);await p.keyboard.up('KeyW')
console.log('PASS',name,'interactions')
if(!live||errors.length)throw Error('Live check '+name+' '+errors.join(' ').slice(0,250))
}finally{await b.close()}}
Promise.allSettled([check(false),check(true)]).then(rs=>{for(let r of rs)if(r.status==='rejected'){console.log('ERROR',r.reason);process.exitCode=1}})
