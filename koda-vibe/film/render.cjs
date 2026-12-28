const fs=require("node:fs"),path=require("node:path")
function adapt(src){
 const hook=`
 async function extract(){
 studioBuild()
 for(let n=0;!root.dataset.textile&&n<500;n++)await new Promise(r=>setTimeout(r,25))
 if(!root.dataset.textile)throw Error('Missing rooms atlas')
 const pieces=[...rooms,moving,glass]
 if(pieces.length!==6)throw Error("unexpected studio layout")
 for(let j=0;j<7;j++){
 let body=j===6?await new Promise(resolve=>studioCanvas.toBlob(resolve)):pieces[j].bytes
 let reply=await fetch('/shot/'+j,{method:'POST',body})
 if(!reply.ok)throw Error('mesh export')
 }
 }
 extract().catch(e=>fetch('/failure',{method:'POST',body:String(e.stack||e)}))
 `
 return src.replace('function buf(a,old){','function buf(a,old){return {bytes:new Float32Array(a)};').replace("studioBuild();resize();render();requestAnimationFrame(frame);",()=>hook)
 .replace("console.error(String(err));throw err","fetch('/failure',{method:'POST',body:String(err.stack||err)});throw err")
}
async function renderSite(){
 const {spawn}=require('node:child_process'),http=require('node:http'),os=require('node:os')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'koda-chrome-'))
 const doc=adapt(fs.readFileSync('site/tour.html','utf8')),texture=fs.readFileSync('site/rooms.png')
 let next=0,chrome,done=false,server,timer
 await new Promise((ok,fail)=>{
   function finish(e){if(done)return;done=true;clearTimeout(timer);server.close();chrome?.kill();if(e)fail(e);else ok()}
   server=http.createServer(async(req,res)=>{
    try{
     if(req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403);return res.end()}
     if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"});return res.end(doc)}
     if(req.url==='/rooms.png'){res.writeHead(200,{'Content-Type':'image/png'});return res.end(texture)}
     if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host){res.writeHead(404);return res.end()}
     let chunks=[],sum=0
     for await(let data of req){sum+=data.length;if(sum>64000000)throw Error('Excess frame data');chunks.push(data)}
     let bytes=Buffer.concat(chunks)
     if(req.url==='/failure')throw Error(bytes.toString().slice(0,500))
     if(req.url!=='/shot/'+next||!sum)throw Error('Incorrect frame '+next)
     fs.writeFileSync('site/'+(next===6?'atlas.png':next+'.bin'),bytes);console.error(next,sum)
     if(next%24===0||next===234)console.error('Tour',next)
     next++;res.end("ok");if(next===7)finish()
    }catch(e){res.writeHead(500);res.end();finish(e)}
   })
   server.listen(0,'127.0.0.1',()=>{
    const args=['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--window-size=1600,900','--force-device-scale-factor=1','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port+'/']
    chrome=spawn("google-chrome",args,{stdio:['ignore','ignore','pipe']})
    let msg=''
    chrome.stderr.on('data',d=>{msg=(msg+String(d)).slice(-950)})
    chrome.on('error',finish);chrome.on('close',code=>{if(!done)finish(Error('Browser quit '+code+' '+msg))})
    timer=setTimeout(()=>finish(Error('Timeout frame '+next+' '+msg)),90000)
   })
 })
}


function scene(id,frame,motion){
 let start=[0,90,180,234,288,360,414,468,504,576,648],end=[...start.slice(1),720],u=(frame-start[id])/(end[id]-start[id]),t=frame/24
 let seed=505,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),A=[],weather,wet,exposure,setup=()=>{},lamp=()=>{},halo=()=>{}
 const {sin,cos,abs,min,max,sqrt,pow,PI,floor,atan2,hypot,exp}=Math,cl=x=>max(0,min(1,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=x=>cl(x)**2*(3-2*cl(x)),rgb=n=>[n>>16,n>>8&255,n&255],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,f)=>a.map(v=>v*f),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
let time=t;const black=0x20232b,steel=0x8e99a5,white=0xe6e1d7,gold=0xff9944,red=0xe70804,blue=0x468dff,cyan=0x83efff,shade=()=>{}
let T=p=>p

 function paint(points,c,m=0){
  let f=points.map(T),co=rgb(c),mat=m<0?(m< -1.7?42:41):40+m
  for(let j=1;j+1<f.length;j++)for(let r of [0,j,j+1])A.push(...f[r],0,0,m<0?(m< -1.65?49:48):mat,0,...co.map(x=>x/255))
 }
 function box(x,y,z,w,h,d,c,mat=0,a=0){
let co=cos(a),si=sin(a);let p=[];for(let i=0;i<8;i++){let l=(i&1?.5:-.5)*w,r=(i&4?.5:-.5)*d;p.push([x+l*co+r*si,y+(i&2?.5:-.5)*h,z-l*si+r*co])}
for(let i of [0,1])paint([p[i],p[i+2],p[i+6],p[i+4]],c,mat)
for(let i of [0,4])paint([p[i],p[i+1],p[i+3],p[i+2]],c,mat)
for(let i of [0,2])paint([p[i],p[i+1],p[i+5],p[i+4]],c,mat)}
function rod(a,b,r,c,mat=0,r2=r,n=8){
let d=unit(sub(a,b)),u=unit(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),l=[],k=[]
for(let i=0;i<n;i++){let q=i*2*PI/n,t=add(mul(u,sin(q)),mul(v,cos(q)));l.push(add(a,mul(t,r)));k.push(add(b,mul(t,r2)))}
for(let i=0;i<n;i++){let j=(i+1)%n;paint([l[i],l[j],k[j],k[i]],c,mat)}paint(l,c,mat);paint(k,c,mat)}
function orb(x,y,z,w,h,d,c,m=0,n=16){
let prev;for(let t=0;t<=10;t++){let a=t*PI/10-PI/2,b=max(.001,cos(a)),p=[];for(let j=0;j<n;j++){let q=j*2*PI/n;p.push([x+sin(q)*w*b,y+sin(a)*h,z+cos(q)*d*b])}if(prev)for(let j=0;j<n;j++){let k=(j+1)%n;paint([prev[j],prev[k],p[k],p[j]],c,m)}prev=p}}

const alphabet={
A:'0f99f99',B:'0e9e99e',C:'0f8888f',D:'0e9999e',E:'0f8e88f',F:'0f8e888',G:'0f88b9f',H:'099f999',I:'0e4444e',J:'0711196',K:'09acaa9',L:'088888f',M:'09ff999',N:'09ddbb9',O:'0f9999f',P:'0f99f88',Q:'0f999bf',R:'0f99fa9',S:'0f88f1f',T:'0e44444',U:'099999f',V:'0999966',W:'0999ff9',X:'0996699',Y:'0aa4444',Z:'0f1248f','0':'0f9999f','1':'064444e','2':'0f11f8f','3':'0f17a1f','4':'0999f11','5':'0f88f1f','6':'0f88f9f','7':'0f11244','8':'0f9f99f','9':'0f99f1f','/':'0112244','П':'0f99999','Е':'0f8e88f','Р':'0f99f88','О':'0f9999f','В':'0e9e99e','Ы':'088daae','Х':'0996699','Д':'076669f','М':'09ff999','Т':'0e44444','А':'0699f99','Л':'0799999','У':'0999f1f','Г':'0f88888','З':'0f1711f','К':'09aca99','И':'099bbd9','Ч':'0999f11','С':'0f8888f','Н':'0999f99','Ь':'088f99f','Я':'0799f59'}
function label(str,x,y,z,h,c,m=-1.38,angle=0,space=5.3){
let u=h/6;for(let i=0;i<str.length;i++){let gl=alphabet[str[i]];if(!gl)continue;for(let j=1;j<=6;j++){let a=parseInt(gl[j],16);for(let b=0;b<4;b++)if(a&(8>>b)){let dx=((i-(str.length-1)/2)*space+b-1.5)*u;box(x+dx*cos(angle),y+(3.5-j)*u,z-dx*sin(angle),u*1.01,u*1.01,u*.09,c,m,angle)}}}}


 function city(x,y,z,side=1,h=7,col=0x987f71){
box(x,y+h*1.52-1,z,11,h*3.04+2,46,col,2)
let f=x-5.56*side;
for(let i=0;i<h;i++){let b=y+1.75+i*3.04;
box(f,b-1.42,z,.17,.13,46,0x94897c)
for(let j=-7;j<=7;j++){
let q=z+j*2.9,l=rand(),c=l>.7?(rand()<.75?0xffbc74:0xb1e5fb):0x384055;
box(f,b,q,.17,1.76,1.98,steel);box(f-side*.12,b,q,.04,1.58,1.8,c,l>.7?-.65-rand()*.87:0)
box(f-side*.17,b-.824,q,.31,.06,2.08,0x978c7c)
if(l>.77){for(let n=0;n<6;n++)box(f-side*.159,b+.42-n*.19,q-.56,.026,.186,.576,0x98633e,-.69+.055*cos(n))}
if(i>0&&j%3===0){box(f-side*.27,b-1.11,q+.574,.494,.373,.688,0x97918c);rod([f-side*.515,b-1.11,q+.62],[f-side*.53,b-1.11,q+.62],.145,0x434044,0,.146,10)}
box(f-side*.15,b,q-.23,.06,1.67,.074,black)
box(f-side*.145,b+.43,q,.04,.055,1.8,black)
if((j+8)%4===0&&i>0){box(f-side*.49,b-.86,q,1.15,.12,2.52,0xc0ad95);box(f-side*1.02,b-.53,q,.08,.63,2.44,0x645c56);box(f-side*1.04,b+.06,q,.067,.067,2.45,black);for(let n=-6;n<=6;n++)box(f-side*1.05,b-.06,q+n*.19,.043,.31,.026,black);box(f-side*.53,b-.43,q-1.21,1,.82,.08,0x554b42)}
}}
}
function tree(x,z,h){
let b=0x392c28;rod([x,0,z],[x+.22,h,z],.19,b,0,.045)
for(let i=0;i<14;i++){let a=rand()*6.28,y=h*(.37+rand()*.6),t=rand()*2.2+.65,p=[x+.18,y,z],q=add(p,[sin(a)*t,t*.9,cos(a)*t]);rod(p,q,.055,b,0,.012,4);for(let j=0;j<6;j++){let v=add(q,[rand()*1.8-.9,rand()*1.8,rand()*1.8-.9]);rod(q,v,.019,b,0,.006,4);for(let n=0;n<3;n++)rod(v,add(v,[rand()-.5,rand()*.84,rand()-.5]),.007,b,0,.002,3)}}
}
function auto(x,z,c,dir=1){
let row
for(let [h,w,d] of [[.232,.68,2.025],[.316,.896,2.145],[.5,.95,2.201],[.724,.935,2.185],[.814,.906,2.124],[.92,.866,1.646],[.924,.01,.01]]){
 let pts=Array.from({length:48},(_,k)=>{let a=k*PI/24,curve=v=>Math.sign(v)*abs(v)**.36;return [x+w*curve(cos(a)),h,z+d*curve(sin(a))]})
 if(row)for(let k=0;k<48;k++)paint([row[k],row[(k+1)%48],pts[(k+1)%48],pts[k]],c,18)
 row=pts
}
for(let i of [-1,1]){box(x+.594*i,.56,z-2.117,.043,.124,.05,black)
for(let k=0;k<4;k++)box(x,.427+k*.036,z-2.204,.898,.027,.02,0x15171f,5)
box(x+.569*i,.76,z-2.178,.503,.023,.023,dir>0?red:white,-2)
}
let p=(i,j,h)=>[x+i*(h?.711:.909),h?1.39:.877,z+(h?1.03:1.55)*j]
for(let i of [-1,1]){
paint([p(i,1,1),p(i,-1,1),p(i,-1,0),p(i,1,0)],0x273446,5)
paint([p(1,i,1),p(-1,i,1),p(-1,i,0),p(1,i,0)],0x243040,5)
for(let j of [-1,1])rod(p(i,j,0),p(i,j,1),.048,c,5)
box(x+i*.985,.95,z+.84,.201,.105,.18,c,5)
box(x+.949*i,.737,z-.578,.017,.041,.19,steel,5)
box(x+.949*i,.737,z+.443,.017,.041,.19,steel,5)
box(x+i*.946,.457,z,.012,.048,4.24,black)
}
box(x,1.39,z,1.45,.082,2.09,c,5);box(x,.344,z-2.17,1.79,.139,.081,black,5)
for(let i of [-1,1]){rod([x+i*.913,.876,z],[x+i*.713,1.396,z],.05,c,5);for(let j of [-1,1]){let q=z+j*1.37;rod([x+.76*i,.34,q],[x+.98*i,.34,q],.35,0x101018,17,.35,32);rod([x+.988*i,.34,q],[x+.995*i,.34,q],.233,0x292a30,10,.233,32)
for(let k=0;k<12;k++){let a=PI*k/6;rod([x+i*.999,.34,q],[x+i*.999,.34+.21*sin(a),q+.21*cos(a)],.023,0x747881,10,.014,7)}}
let ch=dir>0?red:0xffe6bd;box(x+i*.64,.7,z-2.195,.402,.072,.062,ch,-2);halo([x+i*.64,.7,z-2.25],ch,1.05,1.28)}
box(x,.57,z-2.22,.48,.12,.02,white)}
function outside(t){
let stair=t<3.75,v=stair?t/3.75:(t-3.75)/3.75,bob=.037*sin(13*t),z=stair?-4.47+v*5.9:1+v*8
let y=stair?1.56+min(0,.51*z):1.57;
setup([.055*sin(6.5*t),y+bob,z],[stair?.33+.86*v:-.46+.76*v,y+(stair?1.84-1.67*sm(v):-.09+.165*cos(v*5.1))+bob*.72,z+5.1],stair?82:76,[.26,.322,.426],.032,0x5c829b,0x0d1a39)
weather=1;wet=1.38
if(stair)lamp(1.46,2.38,1.28,red,4,.78,1.4);lamp(stair?-1.36:-1.85,stair?2.57:4,5,0xffd49b,stair?3:6,.72,1.48)
lamp(-3.85,1.12,12,red,4);lamp(-1.87,4,16.9,0xff9a4e,7,.55,2.4)
lamp(-3.6,.91,21,0xffd1a2,6)
if(stair)lamp(-.5,1.32,-3,0xffb565,2.4)
seed=230
box(0,-.24,47,120,.2,94,0x32323b,1);box(-13,-.24,-6,21,.2,12,0x32323b,1)
if(stair){
box(0,-.071,34,5,.14,68,0x686061,1)
for(let i=0;i<=22;i++){let yy=-.17*i,zz=-.165-i*.333;box(0,yy-.12,zz,3.48,.24,.335,0x918479,1);box(0,yy+.003,zz-.153,3.42,.012,.026,steel,5)}
for(let i of [-1,1]){box(i*1.86,-1.7,-3.66,.32,5.2,7.42,0x5c5b59,2);box(i*1.86,.94,-3.65,.39,.09,7.45,0x5c5246,5)
rod([i*1.52,-2.62,-7],[i*1.52,1,0],.045,steel,5)
for(let j=0;j<7;j++)box(i*1.61,.91-.51*j,-j,.2,.044,.042,steel,5)}
box(0,1.1,-4.76,4,.31,3.2,0x625746);box(0,.927,-3.47,1.3,.03,.19,white,-2)
box(1.47,1.03,1.5,.114,3.4,.114,black);box(1.47,1.8,1.43,.5,.49,.1,black);
let p=[[-.62,0],[-.35,.67],[0,.21],[.35,.67],[.62,0]]
for(let i=1;i<5;i++){let q=j=>[1.47+p[j][0],2.42+p[j][1],1.45];rod(q(i-1),q(i),.106,red,-2.15,.106,6)}
for(let i of [-1,1])box(1.47+i*.57,2.42,1.45,.42,.12,.18,red,-1.9)
box(-.41,2.18,5,2.18,.5,.09,0x12141c);box(-1.4,1.1,5,.068,2.14,.095,black); 
}else{
for(let j of [9.6,22.17]){
box(-1.84,1.58,j,.081,3.16,.08,steel,5)
box(-1.84,2.77,j,.764,.768,.071,0xacc13e,-.98)
box(-1.84,2.77,j-.05,.629,.63,.033,0x174fad,-1)
paint([[-2.109,2.529,j-.073],[-1.571,2.529,j-.073],[-1.84,3.047,j-.073]],white,-1.12)
orb(-1.838,2.86,j-.083,.03,.031,.017,black)
rod([-1.838,2.84,j-.08],[-1.863,2.71,j-.08],.023,black)
for(let i of [-1,1]){rod([-1.85,2.71,j-.08],[-1.85+i*.075,2.61,j-.08],.015,black);rod([-1.838,2.8,j-.08],[-1.85+i*.077,2.74,j-.08],.014,black)}
}
for(let j=0;j<9;j++)box(-2.87-j*.96,-.133,9.515,.516,.01,2.8,j%2?0xdbb34a:white)
box(0,-.065,20,4.4,.13,58,0x655f60,1);box(-2.2,-.038,20,.17,.165,58,0x938776,1)
box(4,-.085,20,3.75,.12,58,0x46433b,3)
for(let i=0;i<450;i++){let x=rand()*4.1-2,z=rand()*22;box(x,.008,z,.035+rand()*.08,.009,.067,rand()<.55?0xad5319:0xe6972f,0,rand()*3)}
for(let j=0;j<6;j++){let q=4+j*7.9;tree(3.1,q,5+rand()*2);if(j%2)tree(-1.82,q,6)}
for(let i=0;i<5;i++){let x=-1.87,z=i*12+4.96;rod([x,0,z],[x,4.16,z],.073,black);box(x,4.17,z,.57,.13,.56,black);box(x,4.09,z,.5,.07,.51,0xffd191,-3);halo([x,4.02,z-.14],gold,1.15,2.2)}
}
for(let j=0;j<6;j++){auto(-3.56,5.51+j*6.37+(j>0?1.67:0),rand()<.5?0x494e58:0x21242f);box(-5.3,-.13,5+j*7,.16,.03,3,white)}
for(let j=0;j<3;j++)for(let n=0;n<12;n++){let p=i=>[-15+1.84*i,6.43-1.198*sin(PI*i/12),10+j*17-i*.18];rod(p(n),p(n+1),.018,0x181e24,0,.018,4)}

seed=682;city(11,0,18,1,5);city(-20,0,18,-1,9);city(11,0,64,1,9)
}


 function entry(t){
if(t<9.75){
let u=(t-7.5)/2.25,v=sm((u-.38)/.58),z=-4.5+4.39*u,y=1.57+.025*sin(13*t)
setup([lerp(-1.32,-.02,sm(u)),y,z],[.36-.4*u,1.77-.55*u,.38+u*.88],75,[.25,.31,.42],.031,0x15192a,0x0b0c1a)
lamp(0,2.52,-.72,0xff983b,2.25,.56,.67);lamp(0,2.19,1.64,0xffa155,1.44,.72,1.12);lamp(-3,1.5,-4,blue,3)
weather=u<.8;wet=1
if(!motion){box(0,-.06,-2,18,.12,18,0x928074,1)
for(let i of [-1,1]){
box(i*5.73,2,0,10,8,.35,0x96836f,2);box(i*.732,1.15,-.04,.12,2.3,.44,0x49403b,5)
box(i*.81,1.2,2,.15,3,4,0xa5825f);box(i*.81,.38,2,.18,.76,4,0x376151)
box(i*2.85,1.82,-.24,1.83,1.58,.22,white);box(i*2.85,1.82,-.38,1.69,1.43,.06,0x1e2a35)
for(let j=-4;j<=4;j++)box(i*2.85+j*.18,1.82,-.45,.035,1.57,.05,black)}
box(0,3.72,0,3,2.96,.4,0x9d8c6f,2)
box(0,2.75,-.78,3.85,.22,1.9,0x65594e)
box(0,2.605,-.73,.54,.07,.29,white,-2)
box(0,1.52,4.1,2.36,3.1,.23,0xba9e80,2);box(0,2.44,2,1.6,.1,4,white)
box(0,.35,4,1.8,.7,.14,0x375143);box(.32,.435,3.55,.112,.87,.104,black);rod([.32,.87,3.55],[.32,.87,1.45],.04,black);box(.32,.435,1.45,.112,.87,.104,black);for(let j=0;j<7;j++)box(.32,.406,1.55+j*.3,.03,.812,.03,black);box(.02,1.51,3.916,.914,.319,.1,black);
box(1.48,2.24,-.21,1.18,.54,.12,0x143368);
box(-1.096,1.28,-.24,.23,.44,.135,black);for(let i=0;i<12;i++)box(-1.14+.047*(i%3),1.31-.042*floor(i/3),-.319,.029,.028,.02,steel)
box(-1.096,1.423,-.32,.137,.05,.011,0x47ffb1,-1.1)
return}let a=-1.52*v,x=-.68+.663*cos(a),q=-.13-.663*sin(a)
box(x,1.12,q,1.337,2.24,.103,0x333434,5,a)
for(let j=0;j<14;j++)box(x-.056*sin(a),.1+j*.152,q-.056*cos(a),1.29,.013,.008,0x171b1c,0,a)
box(x-.078*sin(a),1.68,q-.078*cos(a),.314,.33,.041,black,0,a)
label('2',x-.107*sin(a),1.68,q-.107*cos(a),.197,white,-1.16,a)
box(x+.49*cos(a)-.14*sin(a),1.07,q-.49*sin(a)-.14*cos(a),.042,.4,.055,steel,5,a)
}}

 function lyrics(t){
let u=(t-15)/1.5
setup([-.27+.2*u,1.19,-.144],[0,.8,.31],56,[.28,.19,.3],0,0x231e2b,0)
lamp(-.63,1.3,.52,0xff954c,.76);lamp(.52,1.55,.47,0x9256ff,.69)
box(0,.71,.3,1.7,.1,1,0x845233,4)
box(0,.78,.28,.458,.026,.354,0x181b24)
for(let j of [-1,1])box(j*.108,.799,.28,.213,.015,.339,0xd1bb93,0)

for(let j=0;j<16;j++)loop3(f=>[.013*cos(f*2*PI),.808+.012*sin(f*2*PI),.13+j*.02],14,.0014,steel,10)
for(let j of [-1,1])for(let i=0;i<17;i++)box(j*.108,.80663,.128+i*.0188,.194,.00005,.00035,0x917d65)
let v=u*2.999,b=.315-.038*floor(v),a=.028+.151*(v%1)
for(let i=0;i<3;i++){
 let q=k=>[.028+k*.151,.8071,.315-.038*i+.003*sin(k*102)*cos(k*63)+.005*sin(k*33+i)+.001*sin(k*290)]
 for(let k=0;k<120&&i+(k+1)/120<v;k++)if(k%36<32)rod(q(k/120),q((k+1)/120),.00065,0x2a2335,0,.00063,4)
}
let p=[a,.808,b+.004*sin(u*310)],q=add(p,[.093,.146,.028])
rod(p,q,.005,black,17,.005,20);rod(q,add(q,[.009,.014,.003]),.005,steel,10);rod(add(p,[.049,.077,.015]),add(p,[.052,.082,.016]),.0054,steel,10);rod(p,add(p,[.008,.013,.003]),.001,steel,5,.005)
orb(a+.094,.852,b-.046,.076,.042,.063,0x9f5c43,11,30)
for(let j=0;j<4;j++)rod([a+.083,.87,b-.019*j],[a+.018,.841,b-.018*j],.014,0xaa6544,11,.012,16)
rod([a+.09,.861,b-.038],[a+.312,.876,b-.189],.067,0x171820,3,.087)
rod([a+.055,.861,b-.037],[a+.043,.856,b-.037],.016,steel,5)
}


 function logo(x,y,z,s,c){
let p=(u,v)=>[x+u*s,y+v*s,z],line=(a,b)=>rod(p(...a),p(...b),s*.022,c,-3,s*.022,5)
for(let a of [-1,1]){let v=[0,.85];for(let q of [[.105*a,.27],[.58*a,.15],[.105*a,.045],[0,-.93]]){line(v,q);v=q}
v=[a*.28,.56];for(let i=0;i<=18;i++){let t=.94-2.45*i/18,q=[a*.47*cos(t),sin(t)*.77-.055];line(v,q);v=q}}
halo([x,y,z-.07],c,.36,s*1.58)}


// All performer coordinates are local, front +Z. One shared wardrobe from lounge to booth.
function loop3(f,n,r,c,m,closed=true){
 let a=f(0);for(let i=1;i<=n;i++){let b=f(i/n);rod(a,b,r,c,m,r,6);a=b}
}
function shape(rings,c,m,n=40,wrinkle=0){
 let last
 for(let [y,w,d,z=0,dx=0] of rings){
 let ring=Array.from({length:n},(_,i)=>{let a=2*PI*i/n,k=1+wrinkle*(sin(a*9+y*31)+cos(a*5-y*23)*.62);return [dx+w*sin(a)*k,y,z+d*cos(a)*k]})
 if(last)for(let i=0;i<n;i++){let j=(i+1)%n;paint([last[i],last[j],ring[j],ring[i]],c,m)}
 last=ring
 }}
function performer(t,host,g=0){
 let beat=2*PI*(t-21)/.75,breath=sin(beat*.5),nod=host?sin(beat*.32)*.4:sin(beat),skin=host?0x9b6244:0x995f48,coat=host?0x513b36:0x22212a,knit=0x17171e,chrome=0xc6c7d1
 let X=.011*breath,Y=1.621+.016*nod,Z=.032+.022*nod
 const world=T
 // Jeans, dropped shoulders, ribbed waist and pouch
 for(let j of [-1,1]){
 let a=[j*.115,.838,-.026],b=[j*.153,.457,.026],c=[j*.158,.113,-.038]
 rod(a,b,.129,0x15151d,15,.104,18);rod(b,c,.107,0x15151d,15,.094,18)
 orb(...b,.108,.086,.102,0x15151d,15)
 orb(c[0],.086,.034,.106,.08,.173,knit,17)
 }
 shape([[.754,.195,.145],[.778,.207,.158],[.809,.207,.161],[.824,.238,.172],[.892,.239,.181],[.939,.228,.178],[1.04,.217,.167],[1.146,.23,.162],[1.237,.239,.164],[1.31,.261,.155],[1.361,.267,.147],[1.395,.233,.136],[1.438,.133,.124],[1.459,.094,.084]],coat,15,48,.017)
 shape([[1.311,.116,.127,-.069],[1.366,.247,.194,-.068],[1.426,.251,.211,-.074],[1.474,.21,.181,-.069],[1.519,.15,.152,-.065],[1.524,.083,.107,-.048]],knit,15,48,.035)
 for(let j of [-1,1]){
 let a=[j*.228,1.31,0],b=[j*(host?.325:.364),1.062+(host?g*.13:.023*breath),.089]
 if(!host&&j===1)b=[.392,1.269+.02*breath,.169]
 let c=host?(j<0?[-.194,1.07+.254*g,.286+.115*g]:[.245,.934,.248]):(j>0?[X+.232,Y-.103,Z+.047]:[-.346+.039*nod,1.147+.086*nod,.408])
 let vector=unit(sub(c,b)),cuff=add(c,mul(vector,-.065))
 orb(...a,.108,.101,.121,coat,15,24);rod(a,b,.115,coat,15,.095,24);orb(...b,.103,.101,.101,coat,15,22)
 rod(b,cuff,.1,coat,15,.081,24);orb(...cuff,.079,.077,.081,coat,15)
 rod(cuff,c,.067,knit,12,.056,24)
 let p=add(c,mul(vector,.059))
 if(!host&&j>0)p=[X+.216,Y-.017,Z+.045]
 if(host||j<0){
  orb(...p,.053,.056,.055,skin,11,24)
  for(let k=0;k<4;k++){
   let f=add(p,[(k-1.5)*.021,.001,.04])
   let d=add(f,[.001,-.034,.012])
   rod(f,d,.013,skin,11,.011,10);orb(...f,.013,.013,.014,skin,11,10)
   rod(d,add(d,[0,-.013,-.024]),.012,skin,11,.009,10)
  }
  orb(...add(p,[-j*.035,.024,.021]),.022,.028,.039,skin,11)
 }else{
  rod(c,p,.04,skin,11,.038,16)
  orb(...p,.033,.059,.055,skin,11,24)
  for(let k=0;k<4;k++){
   let a=add(p,[.002,.032,.029-.022*k]),q=add(a,[-.009,.052-.005*abs(k-1),.01-.004*k]),b=add(q,[-.026,.022,.004])
   rod(a,q,.012,skin,11,.0101,12);orb(...q,.0105,.011,.011,skin,11,12)
   rod(q,b,.0104,skin,11,.009,10);orb(...b,.009,.009,.009,skin,11,12)
   if(k===2||k===0)rod(add(a,[-.003,.014,0]),add(a,[-.004,.022,0]),.013,chrome,10,.013,18)
  }
  orb(...add(p,[-.018,-.015,.043]),.018,.032,.026,skin,11)
  rod(add(c,[.005,.014,-.002]),add(c,[.004,.036,-.006]),.048,chrome,10,.048,26)
  orb(c[0]+.048,c[1]+.024,c[2],.013,.028,.028,chrome,10)
 }
 for(let k=0;k<2;k++){
 let a=[.046*j,1.416,.143],b=[.056*j,1.31,.172],c=[(.073+k*.004)*j,1.222+.031*j,.162]
 rod(a,b,.003,knit,12);rod(b,c,.003,knit,12);rod(c,add(c,[0,-.021,0]),.0032,chrome,10)
 }
 }
 // Chain laid on chest, drop pendant
 let chain=h=>[.145*cos(PI*h),1.412-.186*sin(PI*h)**2,.09+.094*sin(PI*h)]
 for(let i=0;i<42;i++){
 let p=chain(i/42),q=chain((i+1)/42)
 rod(p,q,.0049,chrome,10,.004,7);orb(...p,.005,.006,.005,chrome,10,8)
 }
 logo(0,1.184,.19,.045,0xffd697)
 rod([0,1.299,0],[X,Y,.01],.093,host?skin:knit,host?11:12,.082,28)
 let tilt=.068*nod+.04,turn=.087*breath
 T=([x,y,z])=>{let a=y*cos(tilt)-z*sin(tilt),b=y*sin(tilt)+z*cos(tilt);return world([X+x*cos(turn)+b*sin(turn),Y+a,Z+b*cos(turn)-x*sin(turn)])}
 // Sculpted jaw, bridge, lower face
 shape([[-.153,.016,.018,.058],[-.146,.049,.051,.056],[-.123,.077,.078,.043],[-.084,.099,.111,.018],[-.039,.111,.125,.009],[.008,.116,.127,.002],[.053,.114,.133,-.006],[.112,.104,.119,-.012],[.147,.074,.095,-.012],[.164,.004,.01]],skin,11,56)
 for(let j of [-1,1]){
 orb(j*.11,-.006,-.003,.022,.041,.023,skin,11)
 orb(j*.018,-.037,.13,.012,.009,.012,skin,11)
 }
 shape([[-.046,.009,.009,.132],[-.035,.021,.021,.136],[-.023,.018,.021,.136],[.019,.011,.012,.129],[.035,.006,.007,.123]],skin,11,24)
 shape([[-.16,.009,.013,.058],[-.153,.056,.063,.055],[-.124,.084,.085,.042],[-.095,.099,.105,.015],[-.082,.099,.111,.003],[-.045,.109,.114,-.013],[.027,.109,.106,-.016]],0x241712,12,44)
 let rap=host?.002:.002+.011*abs(sin(t*16)*cos(t*6))
 orb(0,-.073,.131,.035,rap+.005,.006,0x170c0c,16,24)
 orb(0,-.071-rap,.134,.03,.006,.007,0x8d493e,16,24)
 for(let j of [-1,1])orb(.017*j,-.06,.131,.022,.007,.006,0x3c2019,12,20)
 // curved wraparound glasses
 for(let j of [-1,1]){
 let F=(a,b)=>[j*(.004+.111*a),.007+b*(.036-.015*a)+.011*a,.148-.081*a*a+.004*b]
 for(let i=0;i<18;i++){
 let a=i/18,c=(i+1)/18
 paint([F(a,-1),F(c,-1),F(c,1),F(a,1)],0x23252e,14)
 rod(F(a,1),F(c,1),.0035,chrome,10);rod(F(a,-1),F(c,-1),.002,0x353544,10)
 }
 rod(F(1,.65),[j*.119,.012,-.037],.006,chrome,10)
 }
 box(0,.026,.148,.02,.009,.009,chrome,10)
 // folded knit cuff
 let hat=host?0x201e27:0x171721
 shape([[.04,.122,.147],[.046,.139,.157],[.113,.14,.157],[.13,.132,.148],[.155,.125,.141,-.005],[.183,.097,.118,-.009],[.203,.048,.079,-.014],[.207,.001,.001,-.016]],hat,12,64,.009)
 for(let j=0;j<110;j++){let a=j*PI/55;rod([.139*sin(a),.048,.157*cos(a)],[.14*sin(a),.113,.157*cos(a)],.00172,0x292832,12,.00164,4)}
 box(0,.081,.158,.067,.053,.006,0x08090e,17)
 logo(0,.082,.162,.024,0xefdfca)
 if(!host){
 for(let j of [-1,1]){
 let A=[j*.13,0,0]
 for(let [a,q,r,c,m] of [[.11,.157,.087,knit,17],[.154,.17,.091,chrome,10],[.17,.191,.084,0x242530,13],[.19,.196,.073,0x12141f,17]]){
 rod([j*a,0,0],[j*q,0,0],r,c,m,r,48)
 }
 for(let k=0;k<42;k++){let a=k*2*PI/42;rod([j*.198,.04*cos(a),.04*sin(a)],[j*.198,.069*cos(a),.069*sin(a)],.001,0x41404a,10)}
 loop3(h=>[j*.175*cos(h*1.571),.064+.165*sin(h*1.571),0],18,.012,chrome,10)
 loop3(h=>[j*.177*cos(h*1.571),.089+.148*sin(h*1.571),-.004],18,.02,knit,17)
 }}
 T=world
}
function people(t){
 if(id===4){
 let g=sm((u-.41)*3.45)*sm((1-u)*7)
 T=([x,y,z])=>[3.825-x,y,1.614-z]
 performer(t,true,g)
 T=p=>p
 if(g>0){
 let p=[3.614+.398*g,.34+.992*g,.557+.48*g],a=[3.5,.15,.095],b=add(p,[-.044,-.086,-.113])
 rod(a,b,.115,black,15,.072,26);rod(b,p,.061,0x905940,11,.054,24)
 orb(...p,.063,.066,.059,0x915c43,11,28)
 for(let i=0;i<4;i++){let q=add(p,[.021*(i-1.5),.041,.019]);orb(...q,.014,.025,.024,0x995f43,11,14);if(i===2)rod(q,add(q,[0,-.009,.012]),.017,steel,10)}
 }
 }
 if(id===8||id===9){
 T=([x,y,z])=>[9.79+z,y,.968-x]
 performer(t,false)
 T=p=>p
 }
if(id===5){
T=([a,b,c])=>[19.565+c-1,b-.02,3.012-a]
let b=min(1,(u*1.77)**2),y=.85+.64*(1-b)+.057*max(0,sin((u-.565)*16))*+(u>.565)

let x=.11+.06*sin(b*3),lift=sm((u-.24)*3.3),palm=[x+.035+lift*.72,y+.566+.3*lift,1.005-.45*lift]
let wrist=add(palm,[.13,.061,-.133]);rod(wrist,[1.22,1.89+.44*lift,.066],.102,0x151521,3,.146);orb(...palm,.095,.064,.062,0xac6842,11)
rod(wrist,palm,.062,0xac6842);for(let i=0;i<4;i++){let p=add(palm,[.024*i-.054,-.032,-.032]);rod(p,add(p,[.002,-.046,.043]),.017,0x995230,11)}
orb(...add(palm,[.047,-.034,-.05]),.044,.032,.03,0xb16c41,11)
shape([[y-.258,.01,.004,1.007,x],[y-.238,.23,.145,1.007,x],[y-.185,.254,.166,1.01,x],[y+.17,.257,.179,1.014,x],[y+.27,.238,.159,1.012,x],[y+.377,.179,.119,1.014,x],[y+.429,.071,.091,1.017,x],[y+.43,.003,.004,1,x]],0x262633,15,48,.011)
for(let j of [-1,1]){
 let a=[x+.207*j,y-.179,.763],b=[x+.2*j,y+.083,.77]
 rod(a,b,.006,0x554b44,17)
 loop3(f=>[x+j*(.252*cos(f*1.52)),y+.145+.29*sin(f*1.52),.976],24,.008,0x101018,17)
 for(let i=0;i<15;i++)box(x+j*.197,y-.164+i*.016,.78,.002,.006,.003,0xa0988d)
}
for(let j=0;j<90;j++)box(x-.203+j*.00457,y+.073,.765,.002,.008,.003,steel,10)
box(x+.174,y+.05,.757,.016,.051,.009,steel,10)
box(x+.174,y+.022,.754,.01,.044,.01,0xec6a27,17)
logo(x,y+.268,.84,.061,0xfdd69c)
box(x,y-.05,.856,.481,.296,.135,0x21232a,17);box(x,y+.065,.783,.413,.022,.013,0x211c22)
for(let j of [-1,1])rod([x+.09*j,y+.38,1.004],[x+.05*j,y+.54,1.029],.023,black)
rod([x-.05,y+.54,1.029],[x+.05,y+.54,1.029],.024,black)
box(x,y-.03,.782,.12,.061,.012,black);label('KODA',x,y-.03,.774,.025,white,-.88)
shade(x,.59,.9,.42,.19,.59)
}

if(id===8||id===9){
 rod([10.381,1.575,.969],[10.381,1.694,.969],.045,0x353544,10,.045,48)
 for(let i=0;i<60;i++){
 let h=i/60*PI*2
 rod([10.258,1.565+.109*cos(h),.969+.109*sin(h)],[10.258,1.565+.103*cos(h),.969+.103*sin(h)],.0014,0x302d31,10)
 }
 loop3(f=>[10.38+.014*sin(f*6),1.42-.62*f, .968-.308*f+.148*sin(f*PI)],24,.006,0x15151b,17)
for(let j=0;j<38;j++){
  const h=1.575+j*.00317
  rod([10.381,h,.969],[10.381,h+.00133,.969],.0456,0xc0c1c6,5,.0456,25)
}
for(let j=0;j<24;j++){
  let a=j*PI/12,q=[10.381+.045*sin(a),1.565,.969+.045*cos(a)]
  rod(q,add(q,[0,.131,0]),.0009,0x64666e,5,.0009,4)
  let ring=j=>[10.257,1.565+.112*cos(j*.261799),.969+.112*sin(j*.261799)]
  rod(ring(j),ring(j+1),.005,0x343238,5)
}
rod([10.381,1.561,.969],[10.381,1.574,.969],.046,0xdfb767,5,.046,25)
rod([10.381,1.696,.969],[10.381,1.707,.969],.046,steel,5,.046,25)
for(let j=0;j<20;j++){
let q=a=>[10.381+.081*sin(a),1.472,.969+.076*cos(a)]
rod(q(j*.31416),q((j+1)*.31416),.004,steel,5)
if(j%4===0)rod(q(j*.31416),[10.38,1.414,.969],.004,black)
}
}
}

 if(id===0||id===1){
 if(!motion)outside(t)
 else{
 let carz=45-5.68*t
 auto(-7.3,carz,0x33404a,-1)
 auto(-10.62,3+t*4,0x38313b)
 for(let j=0;j<3;j++){
 let a=j*7+t*6.9,s=.34*sin(a),x=.76+j*.393,z=13.4+j*5.9+t*(j===0?.85:-.57),h=1.48+.034*cos(a*2)
 let coat=[0x353031,0x1e2937,0x673c25][j]
 if(j!==1){
 let y=h+.31,r=.631
 rod([x-.236,1.13,z],[x-.236,y+.262,z],.011,steel,10)
 for(let k=0;k<36;k++){
 let q=(i,v)=>[x-.236+r*v*cos(i*PI/18),y+.24*(1-v*v)-.019*cos(i*PI*2/3)*v*v,z+r*v*sin(i*PI/18)]
 for(let a=0;a<5;a++)paint([q(k,a/5),q(k+1,a/5),q(k+1,(a+1)/5),q(k,(a+1)/5)],j===0?0x86331d:0x151827,17)
 if(k%3===0)rod(q(k,1),q(k+1,1),.003,steel,5)
 }
 }
 rod([x,.704,z],[x,h,z],.234,coat,3,.196)
 orb(x,h+.148,z,.128,.16,.127,black)
 for(let k of [-1,1]){
 let foot=[x+k*.105,.086+max(0,k*cos(a))*.086,z+k*s]
 rod([x+.12*k,.86,z],foot,.109,black,3,.068)
 orb(...foot,.081,.064,.148,black)
 rod([x+k*.18,h-.061,z],[x+k*.254,h-.638,z-k*s*.6],.094,coat,3,.063)
 }}}
 }
 if(motion&&id<3){
 seed=924
 for(let j=0;j<3200;j++){
   let x=((rand()*15+t*.61)%15)-7.5,z=rand()*21-(id==2?7:2),y=(rand()*7+560-t*(4.7+rand()*1.5))%7
   if(z<0&&id===0||z>-1.9&&id===2)continue
   let dy=.064+.085*rand(),w=.0007+.0013*rand()
   paint([[x,y,z],[x+w,y,z],[x-.016+w,y+dy,z],[x-.016,y+dy,z]],j%5===0?0x827d70:0x48536c,-.8)
 }
 for(let j=0;j<62;j++){
  let a=rand()*20+t*4,x=rand()*8-4+.72*sin(a*.33),z=rand()*18-1,y=(rand()*6+30-t*.811)%6
  if(id===2)z=-2-z*.21
  let c=.042*sin(a),d=.046*cos(a)
  paint([[x-c,y-d,z],[x,y+.023,z-.038],[x+c,y+d,z],[x,y-.021,z+.034]],j%2?0xa64a14:0xc88125)
 }
}
 if(id===2)entry(t)
 if(motion&&id===4)people(11.25+u*2.249)
 if(motion&&id===5)people(13.5+u*1.499)
 if(motion&&id===6)lyrics(15+u*1.499)
 if(motion&&(id===8||id===9))people(16.875+(t-21)*.81)
 if(!motion&&id===10)logo(0,1.687,1.2,.53,cyan)
 if(A.length)fs.writeFileSync('site/'+(motion?'m'+frame:'base'+id)+'.bin',new Float32Array(A))
}
const starts=[0,90,180,234,288,360,414,468,504,576,648,720]
function prepare(id,proof){
 if(!proof&&(!Number.isInteger(id)||id<0||id>=starts.length-1||Number(process.env.PART||0)>=Number(process.env.PARTS||1)))throw Error("Invalid frame interval")
 let start=starts[id],end=starts[id+1]
 scene(id,start,false)
 for(let i=start;i<end;i++)if(proof?i===Math.floor((start+end)/2):i>=start+Math.floor((end-start)*Number(process.env.PART||0)/Number(process.env.PARTS||1))&&i<start+Math.floor((end-start)*(Number(process.env.PART||0)+1)/Number(process.env.PARTS||1)))scene(id,i,true)
}

function audio(){
const rate=48000,frames=rate*30,out=new Float32Array(frames),fs=require("fs"),buff=Buffer.alloc(frames*4+44),tau=2*Math.PI
let seed=13845
function noise(){return (seed=(1664525*seed+1013904223)>>>0)/2147483648-1}
function event(a,d,fn){let s=Math.floor(a*rate);for(let i=0;i<d*rate&&s+i<frames;i++)out[s+i]+=fn(i/rate,i/(rate*d))}
function note(midi,a,len,level,attack=.04){let hz=440*2**((midi-69)/12);event(a,len,(t,x)=>level*Math.min(1,t/attack)*Math.exp(-5*x)*(Math.sin(tau*hz*t)+.18*Math.sin(tau*hz*2.002*t)))}
function hiss(a,len,l,ratio,attack=.001){let p=0;event(a,len,(t,x)=>{p+=ratio*(noise()-p);return p*l*Math.min(1,t/attack)*Math.exp(-6*x)})}
function hit(a,l,f=42){event(a,.82,(t,x)=>l*Math.sin(tau*(f*t+.86*(1-Math.exp(-94*t))))*Math.exp(-12*x));hiss(a,.073,.12,.43)}
function rush(a,len,lev){let p=0,q=0;event(a,len,(t,x)=>{p+=.041*(noise()-p);q+=.002*(p-q);return lev*(p-q)*Math.sin(Math.PI*x)**3})}
rush(.04,3.54,.59);rush(4.6,2.95,.49);rush(23.86,3,.54)
event(0,3.88,(t,x)=>.065*Math.sin(tau*(80*t-3.74*t*t))*Math.sin(Math.PI*x)**2)
event(0,3.4,(t,x)=>.027*Math.sin(tau*(1026*t-34*t*t))*Math.sin(Math.PI*x)**3)
let p=0;event(0,10,(t,x)=>{p+=.085*(noise()-p);return (p*.125+noise()*.023+.01*Math.sin(tau*(483*t-7*t*t))*Math.exp(-.6*t))*Math.min(1,t*3,10-t)})
for(let i=0;i<20;i++){let a=.25+i*.474;hit(a,.145,85);hiss(a,.28,.1,.61);hiss(a+.077,.31,.06,.36)}
for(let a of [3.75,7.5,9.75,12,15,17.25,19.5,21,24,27])rush(a-.61,1.04,.45)
hit(8.43,.2,148);hit(8.5,.18,271);hit(9.74,.44);hit(14.087,.18,125);hiss(14.087,.18,.27,.87);hit(16.16,.3,65)
for(let i=0;i<7;i++)hiss(17.25+i*.237,.24,.055,.9,.03)
// Door latch, jacket, soft bag impact, graphite, headphone cups, tally switch.
for(let [a,l] of [[8.39,.16],[8.46,.13],[9.706,.07],[14.354,.075],[14.444,.09],[21.28,.071],[23.923,.15]]){
 hiss(a,.07,l,.81);hit(a,l*.37,192);hiss(a+.024,.045,l*.7,.35)
}
for(let a of [12.87,13.87,14.95,21.21,23.72])rush(a,.53,.31)
hit(14.36,.274,67);hiss(14.364,.44,.28,.144)
hit(16.284,.315,83);hiss(16.281,.48,.21,.23)
for(let i=0;i<3;i++){for(let j=0;j<5;j++)hiss(17.25+.75*i+j*.125,.173,.048,.8,.013)}
for(let i=0;i<10;i++){let a=i*3,root=[38,33,41,36,38,33,41,36,38,33][i],ch=[0,7,10,15,19]
for(let j of [1,2,3])note(root+ch[j],a+.04*j,4.76,.082,.44)
for(let j=0;j<8;j++){
let q=a+.375*j,m=root+ch[[1,2,3,4,2,3,1,3][j]]+12
if(q>=27.0)continue
if(j===0||j===3||j===6){note(m,q,2.38,.085,.016);note(m+12,q,.43,.018);note(m,q+.57,1.5,.023)}
if(q>=3.75){
if(j===0||j===5||q===3.75||q===11.25||q===18.75){hit(q,.52);note(root-3,q,1.61,.24,.014)}
if(j===2||j===6){hiss(q,.26,.24,.7);hiss(q+.017,.16,.18,.8);note(52,q,.18,.14,.003)}
if(j%2)hiss(q,.071,.104,.98)
if(q>=15&&j===7)for(let k=1;k<4;k++)hiss(q+k*.09375,.067,.078,.99)
}}}
hit(26.99,.81,40);note(26,27.0,2.23,.28,.02);note(81,27.0,1.7,.09);note(74,27.09,2.03,.076)
buff.write('RIFF');buff.writeUInt32LE(buff.length-8,4);buff.write('WAVEfmt ',8);buff.writeUInt32LE(16,16);buff.writeUInt16LE(1,20);buff.writeUInt16LE(2,22);buff.writeUInt32LE(rate,24);buff.writeUInt32LE(rate*4,28);buff.writeUInt16LE(4,32);buff.writeUInt16LE(16,34);buff.write('data',36);buff.writeUInt32LE(frames*4,40)
for(let i=0;i<frames;i++)for(let j=0;j<2;j++){let v=out[i]+(out[i-(j?10561:8441)]||0)*.099+(out[i-(j?17511:20839)]||0)*.056;buff.writeInt16LE(Math.floor(30600*Math.min(1,i/8800,(frames-i)/20300)*Math.tanh(1.69*v)),44+4*i+2*j)}
fs.writeFileSync("sound.wav",buff)
}



let mode=process.argv[2]
if(mode==='extract')renderSite().catch(e=>{console.error(e);process.exit(1)})
if(mode==='sound')audio()
if(mode==='proof')for(let i=0;i<11;i++)prepare(i,true)
if(mode==='sequence')prepare(Number(process.argv[3]),false)
