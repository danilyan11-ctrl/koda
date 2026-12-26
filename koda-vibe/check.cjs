const {chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox']})
try{
let page=await browser.newPage({viewport:{width:852,height:393},deviceScaleFactor:1,isMobile:true,hasTouch:true})
page.on('pageerror',err=>console.log('PAGE ERROR',String(err).slice(0,320)))
page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,180))})
const take=async(name)=>{
const s=(await page.screenshot({type:'jpeg',quality:68})).toString('base64')
for(let i=0;i<s.length;i+=3400)console.log('IMG'+name+'#'+s.slice(i,i+3400)+'#END')
}
page.setDefaultTimeout(14000)
await page.goto('http://127.0.0.1:8765/koda-vibe/',{waitUntil:'load'})
await page.waitForTimeout(1700)
console.log('BOOT',await page.locator('#help').innerText(),await page.locator('#kv').getAttribute('data-art'))
await take('start')
await page.locator('#go').tap()
await page.waitForTimeout(1000)
await take('lake')
await page.locator('#places').tap()
await page.locator('#panel button').filter({hasText:'Лес'}).tap()
await page.waitForTimeout(850)
await take('forest')
await page.locator('#places').tap()
await page.locator('#panel button').filter({hasText:'Пайнвуд'}).tap()
await page.waitForTimeout(850)
await take('town')
await page.locator('#sky').tap()
await page.getByText('Быстро',{exact:true}).tap()
await page.getByText('Зима',{exact:true}).tap()
await page.locator('#close').tap()
await page.locator('#fm').tap()
await page.getByText('After Rain',{exact:true}).tap()
await page.locator('#close').tap()
await page.locator('#walk').tap()
await page.setViewportSize({width:393,height:852})
await page.waitForTimeout(4300)
await take('snow')
console.log('PASS mobile controls')
const main='https://raw.githack.com/danilyan11-ctrl/koda/main/koda-vibe/index.html'
for (const url of [main,'https://rawcdn.githack.com/danilyan11-ctrl/koda/'+process.env.GITHUB_SHA+'/koda-vibe/index.html','https://htmlpreview.github.io/?https://github.com/danilyan11-ctrl/koda/blob/main/koda-vibe/index.html']){
try{
let p=await browser.newPage({viewport:{width:750,height:380},hasTouch:true})
let r=await p.goto(url,{waitUntil:'domcontentloaded',timeout:17000})
await p.waitForTimeout(2200)
console.log('LIVE',url,r.status(),await p.title(),(await p.locator('body').innerText()).slice(0,250))
if((await p.locator('#go').count())===0&&url.includes('githack.com')){
let link=p.locator('button, a').filter({hasText:/continue|confirm|proceed|open page|visit/i}).first()
if(await link.count())await link.click({timeout:4000})
}
await p.waitForSelector('#go',{timeout:6500})
await p.locator('#go').tap({timeout:6000})
await p.waitForTimeout(2200)
console.log('PLAYING',url,await p.locator('#kv').getAttribute('data-art'),await p.locator('#hud').isVisible())
await p.close()
}catch(e){console.log('LINK',e.message.slice(0,215))}}
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})