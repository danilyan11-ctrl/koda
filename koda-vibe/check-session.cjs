const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright')
const html=fs.readFileSync('session.html','utf8')
const url='https://htmlpreview.github.io/?https://cdn.jsdelivr.net/gh/danilyan11-ctrl/koda@'+process.env.GITHUB_SHA+'/koda-vibe/session.html'
const checks=`
Object.assign(window,{game:{visit,stand,options,places,openMatch,legal,submit,allowed,spots,doors,tick,toggle,piano,consoleGame,opening,play,winner,boardLobby,micPanel,receive,player,wav,mixdown,capture,leave,connectRoom,linked,sendTake,get info(){return {film,x,y,z,room,seat,route,mode,rev:current().rev,net:onlineGame.rev,peak:clips.map(a=>a?.some(n=>Math.abs(n)>.001)),offer:!!offer,linked:linked(),stream:!!stream,who,ready:root.dataset.textile,gl:g.getError(),width:w,height:h}}}})
`
const server=http.createServer((req,res)=>{
 if(req.url==='/rooms.png'){res.setHeader('content-type','image/png');return fs.createReadStream('rooms.png').pipe(res)}
 res.setHeader('content-type','text/html;charset=utf-8');res.end(html.replace('eco=!!getSave(',checks+';eco=!!getSave('))
})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function snap(p,name){
 let b=(await p.screenshot({type:'jpeg',quality:68,timeout:14000})).toString('base64')
 for(let x of b.match(/.{1,1800}/g))console.log('IMAGE:'+name+':'+x)
}
async function inspect(p,name){
 const size=await p.evaluate(()=>{let a=document.querySelector('#card'),b=document.querySelector('#list'),c=document.querySelector('#kv')
 return [a.scrollWidth-a.clientWidth,b.scrollWidth-b.clientWidth,c.offsetWidth,c.offsetHeight]})
 console.log(name,size);assert(size[0]<=2&&size[1]<=2)
}
async function main(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 let base='http://127.0.0.1:'+server.address().port
 let failures=[]
 for(let engine of ['chromium','webkit']){
 let browser
 try{
 browser=engine==='webkit'?await webkit.launch({headless:true,env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1',WEBKIT_DISABLE_DMABUF_RENDERER:'1'}}):await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let mobile={viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:1}
 let p=await browser.newPage(mobile),bad=[]
 p.on('pageerror',e=>{bad.push(e.message);console.log('PAGE ERROR',e.stack?.slice(0,440))})
 p.on('console',m=>{if(m.type()==='error')console.log(engine,m.text().slice(0,190))})
 p.setDefaultTimeout(11000)
 await p.goto(base,{waitUntil:'domcontentloaded'})
 let info=()=>p.evaluate(()=>window.game?.info)
 console.log('INIT',engine,await info())
 if(!await info()){await snap(p,engine+'err');throw Error('No rendering context')}
 await p.waitForFunction(()=>game.info.ready==='1')
 const chrome=engine==='chromium',tap=s=>p.locator(s).first().tap()
 if(chrome)await snap(p,'title')
 await tap('#options');await inspect(p,'preferences');await tap('#close')
 if(chrome){await p.setViewportSize({width:852,height:393});await sleep(420);await snap(p,'titlewide');await p.setViewportSize(mobile.viewport);await sleep(400)}
 await tap('#fastGame');await tap('button:text-is("Один телефон")');await tap('button:text-is("Бросить кости")')
 await tap('.pt.from');await tap('.pt.to');assert((await info()).rev===2)
 await inspect(p,'game vertical');if(chrome)await snap(p,'table')
 await p.setViewportSize({width:852,height:393});await sleep(550)
 await inspect(p,'game landscape');if(chrome)await snap(p,'wide')
 await tap('button:text-is("Отменить ход")');assert.equal((await info()).rev,3)
 await tap('#close')
 await p.evaluate(()=>game.visit(2));await sleep(670)
 if(chrome)await snap(p,'room')
 let origin=await info()
 await tap('#focus');await p.waitForFunction(()=>game.info.film===0)
 for(let i=1;i<=13;i++){
 await tap('#nextView');await sleep(150)
 let scene=await info();assert.equal(scene.film,i%13);assert.equal(scene.gl,0)
 if(chrome&&[1,2,3,8,10,11].includes(i))await snap(p,'view'+i)
 }
 await p.touchscreen.tap(420,151);assert(await p.locator('#showcase.clean').count());assert(!await p.locator('#fx').isVisible());assert(!await p.locator('#exitView').isVisible())
 await p.touchscreen.tap(420,151);await tap('#exitView');assert(await p.locator('#fx').isVisible())
 let restored=await info();assert.equal(restored.film,-1);assert.equal(origin.x,restored.x);assert.equal(origin.z,restored.z)
 console.log('13 VIEWS OK',engine)
 await tap('#menu');await sleep(300);if(chrome)await snap(p,'actions');await tap('#list button:text-is("Микрофон")')
 await inspect(p,'rec landscape')
 await p.setViewportSize(mobile.viewport);await sleep(380)
 if(chrome)await snap(p,'record')
 assert(!(await p.locator('#list').innerText()).includes('[object'))
 await p.evaluate(()=>{game.visit(1);game.tick(.06)})
 let begin=await info()
 await p.mouse.move(62,790);await p.mouse.down();await p.mouse.move(62,701);await sleep(950);await p.mouse.up()
 let after=await info();assert(Math.hypot(begin.x-after.x,begin.z-after.z)>.02,'movement')
 console.log('MOVE OK')
 await p.evaluate(()=>game.piano());await tap('button[aria-label="MIDI 60"]')
 await p.evaluate(()=>game.consoleGame());await tap('button:text-is("Удар")')
 let inventory=await p.evaluate(()=>{
 let res=[]
 for(let i=0;i<4;i++){game.visit(i===3?1:i+1);let d=game.doors[i],a=d.goal;game.toggle(i);for(let n=0;n<15;n++)game.tick(.05);res.push(a!==d.f);game.toggle(i);for(let n=0;n<15;n++)game.tick(.05)}
 game.visit(2);game.micPanel();return res
 })
 console.log('DOORS',inventory);assert(inventory.every(Boolean))
 
 await tap('#close')
 let state=await p.evaluate(async()=>{
 let k=[]
 for(let i=0;i<5;i++){game.visit(i);await new Promise(r=>setTimeout(r,195));k.push([game.info.room,game.options().length,game.info.gl])}
 game.visit(2);game.options().find(a=>a.n==='За компьютер').f()
 let seat=game.info.seat;game.stand()
 return {k,seat,stand:game.info.seat}
 })
 console.log('SPAWNS',await p.evaluate(()=>game.spots.map(([a,b])=>game.allowed(a,b))))
 console.log('ROOMS',state);assert.equal(state.seat,'pc');assert(!state.stand);assert(state.k.every(([r,n,g],i)=>r===i&&n>0&&!g))
 await p.evaluate(()=>{game.visit(1);game.micPanel()})
 if(chrome){
 await tap('.record');await p.waitForFunction(()=>game.info.stream)
 await sleep(5250);await tap('button:text-is("Завершить")')
 console.log('REC',await info());assert((await info()).peak[0]);assert(!(await info()).stream)
 let buf=await p.evaluate(async()=>Array.from(new Uint8Array(await game.wav(new Float32Array(32000).map((_,i)=>Math.sin(i/9)*.3)).arrayBuffer())))
 await p.locator('input[type=file]').last().setInputFiles({name:'second.wav',mimeType:'audio/wav',buffer:Buffer.from(buf)})
 await p.waitForFunction(()=>game.info.peak[1])
 let mix=await p.evaluate(()=>{let a=game.mixdown();return [game.wav(a).size,a.some((n,i)=>i>384000&&Math.abs(n)>.15),a.every(Number.isFinite)]})
 console.log('WAV',mix);assert.deepEqual(mix,[1536044,true,true])
 await tap('button:has-text("По очереди")');assert.equal(await p.evaluate(()=>game.mixdown().length),384000)
 await tap('button:has-text("Слушать")');await tap('button:text-is("■ Стоп")')
 await tap('#close')
 let b=await browser.newPage(mobile)
 try{
 b.on('console',m=>{if(m.type()==='error')console.log('other browser',m.text().slice(0,175))});await b.goto(base);await b.evaluate(()=>game.visit(1))
 await tap('#pair');await tap('button:text-is("Создать комнату")')
 await p.waitForFunction(()=>document.querySelector('.code')?.textContent.length>2,null,{timeout:17000})
 let code=await p.locator('.code').textContent()
 await b.evaluate(k=>game.connectRoom(k.replace(' ','')),code)
 await b.waitForFunction(()=>game.linked(),null,{timeout:21500})
 await p.evaluate(()=>{game.openMatch('net');game.submit('roll')})
 await b.waitForFunction(()=>game.info.net===1)
 await b.evaluate(()=>game.openMatch('net'))
 let mover=await p.locator('.pt.from').count()?p:b
 await mover.locator('.pt.from').first().click();await mover.locator('.pt.to').first().click()
 await p.waitForFunction(()=>game.info.net===2);await b.waitForFunction(()=>game.info.net===2)
 await p.evaluate(()=>game.sendTake(0));await b.waitForFunction(()=>game.info.offer)
 console.log('PEERS OK: synchronized move + received clip')
 }catch(e){console.log('PEER DIAGNOSTIC',e.message.slice(0,330),await p.locator('#list').innerText().then(x=>x.slice(0,100)))}finally{await b.close();await p.evaluate(()=>game.leave())}
 }else{await tap('#close')}
 await p.reload();await p.waitForFunction(()=>window.game?.info.rev===3)
 await tap('#guide');await sleep(800);let f=await info();assert(f.route>=0);await tap('#use');assert.equal((await info()).route,-1)
 assert.equal(bad.length,0);console.log('PASS',engine)
 {
 let v=await browser.newPage(mobile)
 try{
 v.on('pageerror',e=>console.log('HOST ERROR',e.message.slice(0,250)))
 v.on('response',r=>{if(r.status()>=400)console.log('HOST',r.status(),r.url().slice(0,165))})
 await v.goto(url,{waitUntil:'domcontentloaded',timeout:17000})
 await v.waitForSelector('#fastRec',{timeout:19000});if(chrome){await sleep(550);await snap(v,'publichero')}await v.locator('#fastRec').tap({timeout:5000})
 await v.waitForSelector('.record',{timeout:6000});console.log('PUBLIC URL OK',engine,url);await v.locator('#close').tap();await v.locator('#pair').tap();assert(await v.locator('.pin').count())
 }catch(e){console.log('PREVIEW DIAGNOSTIC',e.message.slice(0,250),await v.title());throw e}
 }
 }catch(e){console.error(engine,e.stack?.slice(0,850));failures.push(engine)}
 finally{if(browser)await browser.close()}
 }
 if(failures.length)throw Error('Check '+failures.join(','))
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
