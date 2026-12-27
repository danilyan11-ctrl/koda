function cinema(W,H){
const {sin,cos,abs,min,max,sqrt,pow,PI,floor,atan2,hypot,exp}=Math,cl=x=>max(0,min(1,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=x=>cl(x)**2*(3-2*cl(x)),rgb=n=>[n>>16,n>>8&255,n&255],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,f)=>a.map(v=>v*f),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
let mirror=false,refl=new Float32Array(W*H*3);let seed=71,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),N=W*H,Z=new Float32Array(N),A=new Float32Array(N*3),out=new Uint8ClampedArray(N*3),G=new Float32Array(N*3),sky,ambient,F,O,U,V,D,lights,halos,time,bg,weather,wet,exposure;
const noise=Float32Array.from({length:65536},()=>rand()-.5)
function setup(pos,target,fov,amb,fog,bottom,top){
if(mirror){pos[1]*=-1;target[1]*=-1}O=pos;D=unit(sub(target,pos));U=unit(cross([0,1,0],D));V=cross(D,U);F=W*.5/Math.tan(fov*PI/360);lights=[];halos=[];sky=rgb(bottom);ambient=amb;bg=fog;Z.fill(0);wet=0;weather=0;exposure=1;let c=rgb(top)
for(let y=0,k=0;y<H;y++){let d=cl(.95-1.6*y/H-D[1]*2);for(let x=0;x<W;x++)for(let j=0;j<3;j++)A[k++]=lerp(sky[j],c[j],d)}
}
function lamp(x,y,z,c,p,glow=0,size=.5){let v=[x,y,z];lights.push([...v,...mul(rgb(c),p/255)]);if(glow)halo(v,c,glow,size)}
function halo(v,c,p,size){halos.push([v,rgb(c),p,size])}
function proj(p){let a=sub(p,O);return [dot(a,U)*F,-dot(a,V)*F,dot(a,D)]}
function paint(points,c,mat=0,norm){
if(mirror&&points.every(v=>v[1]<.04))return;let P=points.map(proj),near=.044;if(P.every(v=>v[2]<near))return
if(P.some(v=>v[2]<near)){let q=[];for(let i=0;i<P.length;i++){let p=P[i],r=P[(i+1)%P.length];if(p[2]>=near)q.push(p);if((p[2]<near)!=(r[2]<near))q.push(add(p,mul(sub(r,p),(near-p[2])/(r[2]-p[2]))))}P=q}
let ymin=H,ymax=0,xmin=W,xmax=0;
for(let v of P){let iz=v[2]=1/v[2];v[0]=W*.5+v[0]*iz;v[1]=H*.5+v[1]*iz;ymin=min(ymin,v[1]);ymax=max(ymax,v[1]);xmin=min(xmin,v[0]);xmax=max(xmax,v[0])}
if(xmax<0||xmin>W||ymin>H||ymax<0)return
let base=rgb(c),normal=norm||unit(cross(sub(points[1],points[0]),sub(points[2],points[0]))),nn=dot(normal,sub(O,points[0]))<0?-1:1,nx=normal[0]*nn,ny=normal[1]*nn,nz=normal[2]*nn;
let ls=[];if(mat>=0)for(let l of lights){let u=(l[0]-points[0][0])*nx+(l[1]-points[0][1])*ny+(l[2]-points[0][2])*nz;if(u>0)ls.push([...l,u])}
for(let y=max(0,Math.ceil(ymin));y<min(H,ymax);y++){
let a=1e9,b=-1e9,q=0,r=0;for(let i=0;i<P.length;i++){let m=P[i],n=P[(i+1)%P.length];if((m[1]<=y)!=(n[1]<=y)){let t=(y-m[1])/(n[1]-m[1]),x=m[0]+t*(n[0]-m[0]),z=m[2]+t*(n[2]-m[2]);if(x<a){a=x;q=z}if(x>b){b=x;r=z}}}
let step=(r-q)/(b-a||1),xl=max(0,Math.ceil(a)),xr=min(W,b),dx=(xl-W*.5)/F,dy=(H*.5-y)/F,j=y*W+xl;
for(let x=xl;x<xr;x++,j++,dx+=1/F){
let iz=q+(x-a)*step;if(iz<=Z[j])continue;Z[j]=iz;
let d=1/iz,f=bg*d;f=f*f/(1+f*f);let g=j*3
if(mat<0){for(let h=0;h<3;h++)A[g+h]=base[h]*(-mat)*(1-f)+sky[h]*f;continue}
let wx=O[0]+(D[0]+dx*U[0]+dy*V[0])*d,wy=O[1]+(D[1]+dy*V[1])*d,wz=O[2]+(D[2]+dx*U[2]+dy*V[2])*d;
let s=wx+wz*.73,t=ny*ny>.5?wz:wy;
let grit=noise[(floor(s*79)&255)+((floor(t*79)&255)<<8)],mottle=noise[(floor(s*9)&255)+((floor(t*9)&255)<<8)];
let factor=1+grit*.13+mottle*.055;
if(mat===1){factor+=grit*.29+mottle*.1;if(abs(wx*1.25-Math.round(wx*1.25))<.007||abs(wz*1.25-Math.round(wz*1.25))<.007)factor*=.52}
if(mat===2){let row=floor(wy*11);factor+=.19*noise[((row*103+floor(s*3+(row&1)*.5))&65535)];if(wy*11-row<.06||abs(s*3+(row&1)*.5-Math.round(s*3+(row&1)*.5))<.014)factor*=.67}
if(mat===3)factor+=grit*.44+.23*mottle;
if(mat===4)factor+=.088*sin(s*45+sin(t*3)*2)+.08*sin(s*86+t*2)
let am=(.85+.22*ny-.15*nx)*factor,R=ambient[0]*am,B=ambient[2]*am,J=ambient[1]*am,rr=0,gg=0,bb=0
for(let h=0;h<ls.length;h++){let l=ls[h],lx=l[0]-wx,ly=l[1]-wy,lz=l[2]-wz,dd=lx*lx+ly*ly+lz*lz+.12,il=1/sqrt(dd),v=(.26+.74*l[6]*il)/(dd*.56+.29)*factor;R+=v*l[3];J+=v*l[4];B+=v*l[5];
if((mat===1&&wet)||mat===5){let spec=2*l[6]*((O[0]-wx)*nx+(O[1]-wy)*ny+(O[2]-wz)*nz)-lx*(O[0]-wx)-ly*(O[1]-wy)-lz*(O[2]-wz);let k=max(0,spec*il/(d*sqrt(1+dx*dx+dy*dy)));k*=k;k*=k;k*=k;k*=k;k*=k;let gl=(mat===5?105:45*wet)*k*il*(1.15+grit*.52+mottle*.44);rr+=gl*l[3];gg+=gl*l[4];bb+=gl*l[5]}}
A[g]=(base[0]*R+rr)*(1-f)+sky[0]*f;A[g+1]=(base[1]*J+gg)*(1-f)+sky[1]*f;A[g+2]=(base[2]*B+bb)*(1-f)+sky[2]*f;
if(!mirror&&mat===1&&time>=3.75&&time<7.5&&ny>.9&&wy<.01){
let rip=sin(wx*26+wz*93)*sin(wz*37+wx*11),rain=grit*.9+mottle*.5+rip*.18;
let ii=3*(min(H-1,max(0,H-y+floor(rain*H*.058)))*W+min(W-1,max(0,x+floor(H*rain*.011))))
let pool=sm(.63+.27*sin(wx*7+wz*3)+.21*cos(wx*3.1+wz*5)+rain*.5);
let k=(.22+pool*.44)*(1-.32*abs(dy))
for(let l=0;l<3;l++)A[g+l]=A[g+l]*(1-k*.63)+refl[ii+l]*k
}
}
}}
function box(x,y,z,w,h,d,c,mat=0,a=0){
let co=cos(a),si=sin(a),rx=x-O[0],ry=y-O[1],rz=z-O[2],u=co*rx-si*rz,v=si*rx+co*rz;
if(rx*D[0]+ry*D[1]+rz*D[2]+(w+h+d)*.5<.04)return
let p=[];for(let i=0;i<8;i++){let l=(i&1?.5:-.5)*w,r=(i&4?.5:-.5)*d;p.push([x+l*co+r*si,y+(i&2?.5:-.5)*h,z-l*si+r*co])}
if(abs(u)>w*.499){let i=u>0?0:1;paint([p[i],p[i+2],p[i+6],p[i+4]],c,mat,[co,0,-si])}
if(abs(v)>d*.499){let i=v>0?0:4;paint([p[i],p[i+1],p[i+3],p[i+2]],c,mat,[si,0,co])}
if(abs(ry)>h*.499){let i=ry>0?0:2;paint([p[i],p[i+1],p[i+5],p[i+4]],c,mat,[0,1,0])}}
function rod(a,b,r,c,mat=0,r2=r,n=8){
let d=unit(sub(a,b)),u=unit(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(d,u),l=[],k=[]
for(let i=0;i<n;i++){let q=i*2*PI/n,t=add(mul(u,sin(q)),mul(v,cos(q)));l.push(add(a,mul(t,r)));k.push(add(b,mul(t,r2)))}
for(let i=0;i<n;i++){let j=(i+1)%n;paint([l[i],l[j],k[j],k[i]],c,mat)}paint(l,c,mat);paint(k,c,mat)}
function orb(x,y,z,w,h,d,c,m=0,n=9){
let prev;for(let t=0;t<=6;t++){let a=t*PI/6-PI/2,b=max(.001,cos(a)),p=[];for(let j=0;j<n;j++){let q=j*2*PI/n;p.push([x+sin(q)*w*b,y+sin(a)*h,z+cos(q)*d*b])}if(prev)for(let j=0;j<n;j++){let k=(j+1)%n;paint([prev[j],prev[k],p[k],p[j]],c,m)}prev=p}}

function shine(x,y,r,c,a){
let r2=r*r,s=1/(r2||1)
for(let j=max(0,floor(y-r));j<=min(H-1,y+r);j++)for(let i=max(0,floor(x-r)),k=(j*W+i)*3;i<=min(W-1,x+r);i++,k+=3){let v=((j-y)**2+(i-x)**2)*s;if(v>=1)continue;let w=a*(1-v)*(1-v)/(1+v*15);A[k]+=w*c[0];A[k+1]+=w*c[1];A[k+2]+=w*c[2]}}
function screen(){
for(let [pos,c,p,size] of halos){
let [a,b,z]=proj(pos);if(z<.1)continue;let x=W/2+a/z,y=H/2+b/z;if(x>=0&&x<W&&y>=0&&y<H&&Z[floor(y)*W+floor(x)]>1/(z-.12))continue;
let r=min(F*.66,F*size/z);shine(x,y,r,c,p);shine(x,y,r*.2,c,p*2)
}
if(mirror){refl.set(A);return}if(weather){seed=928;for(let i=0;i<870;i++){let z=rand(),x=((rand()+time*.068*(1+z))%1)*W,y=((rand()+time*(.65+z*.92))%1)*H,L=floor((.008+z*.028)*H),l=4+rand()*13;for(let j=0;j<L;j++){let k=(floor(y+j)*W+floor(x+j*.18))*3;if(k>=N*3)break;A[k]+=l*.6;A[k+1]+=l*.77;A[k+2]+=l}}}
let w=W>>2,h=H>>2,T=w*h*3;G.fill(0,0,T)
for(let i=0;i<N;i++){let k=i*3,l=(((i/W|0)>>2)*w+((i%W)>>2))*3;for(let j=0;j<3;j++)G[l+j]+=max(0,A[k+j]-152)*.0625}
for(let s of [3,w*3,3,w*3]){for(let i=s;i<T;i++)G[i]+=(G[i-s]-G[i])*.81;for(let i=T-s-1;i>=0;i--)G[i]+=(G[i+s]-G[i])*.81}
let f=cl(4*time)*cl((24-time)*2.1)
for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=3){let r=x/W-.5,t=y/H-.5,vi=f*(1-.74*(r*r+t*t)),l=((y>>2)*w+(x>>2))*3,gr=rand()*3-1.5,ao=1,iz=Z[k/3]
if(iz>0&&iz<4){for(let q of [-3,4,-W*4,W*5,-W*10-5,W*10+5,-12,12]){let diff=(Z[k/3+q]-iz)/iz;if(diff>.017&&diff<.31)ao-=.065*(1-diff/.31)}}
for(let i=0;i<3;i++){let u=max(0,(A[k+i]*ao+G[l+i]*.83)*exposure);u=u<142?u:142+119*(1-119/(u-23));out[k+i]=vi*(u+gr+3)}
}
return out}
const alphabet={
A:'0f99f99',B:'0e9e99e',C:'0f8888f',D:'0e9999e',E:'0f8e88f',F:'0f8e888',G:'0f88b9f',H:'099f999',I:'0e4444e',J:'0711196',K:'09acaa9',L:'088888f',M:'09ff999',N:'09ddbb9',O:'0f9999f',P:'0f99f88',Q:'0f999bf',R:'0f99fa9',S:'0f88f1f',T:'0e44444',U:'099999f',V:'0999966',W:'0999ff9',X:'0996699',Y:'0aa4444',Z:'0f1248f','0':'0f9999f','1':'064444e','2':'0f11f8f','3':'0f17a1f','4':'0999f11','5':'0f88f1f','6':'0f88f9f','7':'0f11244','8':'0f9f99f','9':'0f99f1f','/':'0112244','П':'0f99999','Е':'0f8e88f','Р':'0f99f88','О':'0f9999f','В':'0e9e99e','Ы':'088daae','Х':'0996699','Д':'076669f','М':'09ff999','Т':'0e44444','А':'0699f99','Л':'0799999','У':'0999f1f','Г':'0f88888','З':'0f1711f','К':'09aca99','И':'099bbd9','Ч':'0999f11','С':'0f8888f','Н':'0999f99','Ь':'088f99f','Я':'0799f59'}
function label(str,x,y,z,h,c,m=-1.38,angle=0,space=5.3){
let u=h/6;for(let i=0;i<str.length;i++){let gl=alphabet[str[i]];if(!gl)continue;for(let j=1;j<=6;j++){let a=parseInt(gl[j],16);for(let b=0;b<4;b++)if(a&(8>>b)){let dx=((i-(str.length-1)/2)*space+b-1.5)*u;box(x+dx*cos(angle),y+(3.5-j)*u,z-dx*sin(angle),u*1.01,u*1.01,u*.09,c,m,angle)}}}}
function logo(x,y,z,s,c){
let p=(u,v)=>[x+u*s,y+v*s,z],line=(a,b)=>rod(p(...a),p(...b),s*.022,c,-3,s*.022,5)
for(let a of [-1,1]){let v=[0,.85];for(let q of [[.105*a,.27],[.58*a,.15],[.105*a,.045],[0,-.93]]){line(v,q);v=q}
v=[a*.28,.56];for(let i=0;i<=18;i++){let t=.94-2.45*i/18,q=[a*.47*cos(t),sin(t)*.77-.055];line(v,q);v=q}}
halo([x,y,z-.07],c,.36,s*1.58)}
function shade(x,y,z,w,d,k=.4){
let [a,b,h]=proj([x,y,z]);if(h<.05)return;let r=F*w/h+2,u=F*d/h*(abs(D[1])+.18)+3,X=a/h+W/2,Y=b/h+H/2;for(let j=max(0,Y-u|0);j<min(H,Y+u);j++)for(let i=max(0,X-r|0);i<min(W,X+r);i++){let l=j*W+i;if(abs(Z[l]*h-1)>.55)continue;let t=max(0,1-((X-i)/r)**2-((Y-j)/u)**2);for(let q=0;q<3;q++)A[l*3+q]*=1-t*k}}

const black=0x20232b,steel=0x8e99a5,white=0xe6e1d7,gold=0xffa451,red=0xff2616,blue=0x468dff,cyan=0x83efff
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
for(let i=0;i<14;i++){let a=rand()*6.28,y=h*(.37+rand()*.6),t=rand()*2.2+.65,p=[x+.18,y,z],q=add(p,[sin(a)*t,t*.9,cos(a)*t]);rod(p,q,.055,b,0,.012,4);for(let j=0;j<4;j++){let v=add(q,[rand()*1.8-.9,rand()*1.8,rand()*1.8-.9]);rod(q,v,.019,b,0,.006,3)}}
}
function auto(x,z,c,dir=1){
box(x,.59,z,1.88,.65,4.35,c,5);let p=(i,j,h)=>[x+i*(h?.711:.909),h?1.39:.877,z+(h?1.03:1.55)*j]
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
for(let i of [-1,1]){rod([x+i*.913,.876,z],[x+i*.713,1.396,z],.05,c,5);for(let j of [-1,1]){let q=z+j*1.37;rod([x+.76*i,.34,q],[x+.98*i,.34,q],.35,0x101018,0,.35,12);rod([x+.988*i,.34,q],[x+.995*i,.34,q],.215,steel,5,.215,10)}
let ch=dir>0?red:0xffe6bd;box(x+i*.64,.7,z-2.19,.47,.142,.06,ch,-2);halo([x+i*.64,.7,z-2.25],ch,1.05,1.28)}
box(x,.57,z-2.19,.48,.12,.02,white)}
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
for(let i of [-1,1]){box(i*1.86,-1.7,-3.66,.32,5.2,7.42,0x957e68,2);box(i*1.86,.94,-3.65,.39,.09,7.45,0x5c5246,5)
rod([i*1.52,-2.62,-7],[i*1.52,1,0],.045,steel,5)
for(let j=0;j<7;j++)box(i*1.61,.91-.51*j,-j,.2,.044,.042,steel,5)}
box(0,1.1,-4.76,4,.31,3.2,0x625746);box(0,.927,-3.47,1.3,.03,.19,white,-2)
box(1.47,1.03,1.5,.114,3.4,.114,black);box(1.47,1.8,1.43,.5,.49,.1,black);label('6',1.47,1.8,1.36,.3,gold,-2)
let p=[[-.62,0],[-.35,.67],[0,.21],[.35,.67],[.62,0]]
for(let i=1;i<5;i++){let q=j=>[1.47+p[j][0],2.42+p[j][1],1.45];rod(q(i-1),q(i),.106,red,-2.15,.106,6)}
for(let i of [-1,1])box(1.47+i*.57,2.42,1.45,.42,.12,.18,red,-1.9)
box(-.41,2.18,5,2.18,.5,.09,0x12141c);box(-1.4,1.1,5,.068,2.14,.095,black);label('ПЕРОВО',-.4,2.18,4.935,.27,white,-1.35)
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
let vz=39-time*3.8;auto(-8.13,vz,0xb7bdca,-1)
seed=682;city(11,0,18,1,5);city(-20,0,18,-1,9);city(11,0,64,1,9)
}

function entry(t){
if(t<9.75){
let u=(t-7.5)/2.25,v=sm((u-.38)/.58),z=-4.5+4.39*u,y=1.57+.025*sin(13*t)
setup([lerp(-1.32,-.02,sm(u)),y,z],[.36-.4*u,1.77-.55*u,.38+u*.88],75,[.25,.31,.42],.031,0x15192a,0x0b0c1a)
lamp(0,2.52,-.72,0xff983b,2.25,.56,.67);lamp(0,2.19,1.64,0xffa155,1.44,.72,1.12);lamp(-3,1.5,-4,blue,3)
weather=u<.8;wet=1
box(0,-.06,-2,18,.12,18,0x928074,1)
for(let i of [-1,1]){
box(i*5.73,2,0,10,8,.35,0x96836f,2);box(i*.732,1.15,-.04,.12,2.3,.44,0x49403b,5)
box(i*.81,1.2,2,.15,3,4,0xa5825f);box(i*.81,.38,2,.18,.76,4,0x376151)
box(i*2.85,1.82,-.24,1.83,1.58,.22,white);box(i*2.85,1.82,-.38,1.69,1.43,.06,0x1e2a35)
for(let j=-4;j<=4;j++)box(i*2.85+j*.18,1.82,-.45,.035,1.57,.05,black)}
box(0,3.72,0,3,2.96,.4,0x9d8c6f,2)
box(0,2.75,-.78,3.85,.22,1.9,0x65594e)
box(0,2.605,-.73,.54,.07,.29,white,-2)
box(0,1.52,4.1,2.36,3.1,.23,0xba9e80,2);box(0,2.44,2,1.6,.1,4,white)
box(0,.35,4,1.8,.7,.14,0x375143);box(.32,.435,3.55,.112,.87,.104,black);rod([.32,.87,3.55],[.32,.87,1.45],.04,black);box(.32,.435,1.45,.112,.87,.104,black);for(let j=0;j<7;j++)box(.32,.406,1.55+j*.3,.03,.812,.03,black);box(.02,1.51,3.916,.914,.319,.1,black);label("KODA",.02,1.52,3.848,.163,white,-1.62)
box(1.48,2.24,-.21,1.18,.54,.12,0x143368);label('МЕТАЛЛУРГОВ',1.48,2.34,-.279,.104,white,-1.34);label('5',1.48,2.13,-.279,.201,white,-1.3)
box(-1.096,1.28,-.24,.23,.44,.135,black);for(let i=0;i<12;i++)box(-1.14+.047*(i%3),1.31-.042*floor(i/3),-.319,.029,.028,.02,steel)
box(-1.096,1.423,-.32,.137,.05,.011,0x47ffb1,-1.1)
let a=-1.52*v,x=-.68+.663*cos(a),q=-.13-.663*sin(a)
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
for(let i=0;i<16;i++)box(0,.808,.13+i*.02,.021,.005,.004,steel,5)
seed=488;let a=.03+.149*((u*2.99)%1),b=.398-.035*floor(u*2.99)
for(let j=-1;j<2;j+=2)for(let k=0;k<(j<0?8:3);k++)for(let i=0;i<26;i++){
let x=j*.108-.077+i*.0057,z=.398-k*.035+.004*sin(i+rand()*2);if(j>0&&(z<b-.01||abs(z-b)<.01&&x>a))continue;box(x,.807,z,.006,.001,.003+rand()*.009,black,0,rand()-.5)}
let p=[a,.808,b+.004*sin(u*115)],q=add(p,[.093,.146,.028])
rod(p,q,.005,black);rod(p,add(p,[.008,.013,.003]),.001,steel,5,.005)
orb(a+.094,.852,b-.046,.076,.042,.063,0x9f5c43)
for(let j=0;j<4;j++)rod([a+.083,.87,b-.019*j],[a+.018,.841,b-.018*j],.014,0xaa6544)
rod([a+.09,.861,b-.038],[a+.312,.876,b-.189],.067,0x171820,3,.087)
rod([a+.055,.861,b-.037],[a+.043,.856,b-.037],.016,steel,5)
}

function endcard(t){
let u=(t-21.75)/2.25;setup([0,1.3,-2.58-.52*u],[0,1.3,1.3],64,[.055,.052,.09],0,0x1d152c,0)
lamp(.01,1.69,.75,0x6546ff,.72,.24,1.09);box(0,1.25,1.6,11,6,.22,0x342133,3)
logo(0,1.665,1.28,.562,0xabfeff);label('KODA VIBE',0,.86,1.23,.296,0xfbe7db,-2.18,0,5.6)
label('KODA MUSIC  /  ПЕРОВО',0,.463,1.21,.062,0xff9a62,-1.57,0,7.3)
}

return t=>{time=t;seed=777;if(t>=3.75&&t<7.5){mirror=true;outside(t);screen();seed=777;mirror=false}if(t<7.5)outside(t);else if(t<9.75)entry(t);else if(t<16)lyrics(t);else endcard(t);return screen()}}

// Original offline arrangement using the game's note and hiss synthesis.
function audio(){
const rate=48000,frames=rate*24,out=new Float32Array(frames),fs=require("fs"),buff=Buffer.alloc(frames*4+44),tau=2*Math.PI
let seed=13845
function noise(){return (seed=(1664525*seed+1013904223)>>>0)/2147483648-1}
function event(a,d,fn){let s=Math.floor(a*rate);for(let i=0;i<d*rate&&s+i<frames;i++)out[s+i]+=fn(i/rate,i/(rate*d))}
function note(midi,a,len,level,attack=.04){let hz=440*2**((midi-69)/12);event(a,len,(t,x)=>level*Math.min(1,t/attack)*Math.exp(-5*x)*(Math.sin(tau*hz*t)+.18*Math.sin(tau*hz*2.002*t)))}
function hiss(a,len,l,ratio,attack=.001){let p=0;event(a,len,(t,x)=>{p+=ratio*(noise()-p);return p*l*Math.min(1,t/attack)*Math.exp(-6*x)})}
function hit(a,l,f=42){event(a,.82,(t,x)=>l*Math.sin(tau*(f*t+.86*(1-Math.exp(-94*t))))*Math.exp(-12*x));hiss(a,.073,.12,.43)}
function rush(a,len,lev){let p=0,q=0;event(a,len,(t,x)=>{p+=.041*(noise()-p);q+=.002*(p-q);return lev*(p-q)*Math.sin(Math.PI*x)**3})}
let p=0;event(0,10,(t,x)=>{p+=.085*(noise()-p);return (p*.125+noise()*.023+.01*Math.sin(tau*(483*t-7*t*t))*Math.exp(-.6*t))*Math.min(1,t*3,10-t)})
for(let i=0;i<20;i++){let a=.25+i*.474;hit(a,.145,85);hiss(a,.28,.1,.61);hiss(a+.077,.31,.06,.36)}
for(let a of [3.75,7.5,9.75,11.25,13.5,15,16.5,18.75,21.75])rush(a-.61,1.04,.45)
hit(8.43,.2,148);hit(8.5,.18,271);hit(9.74,.44);hit(12.88,.18,125);hiss(12.88,.18,.27,.87);hit(14.29,.3,65)
for(let i=0;i<7;i++)hiss(15+i*.195,.24,.055,.9,.03)
for(let i=0;i<8;i++){let a=i*3,root=[38,33,41,36,38,33,41,36][i],ch=[0,7,10,15,19]
for(let j of [1,2,3])note(root+ch[j],a+.04*j,4.76,.082,.44)
for(let j=0;j<8;j++){
let q=a+.375*j,m=root+ch[[1,2,3,4,2,3,1,3][j]]+12
if(q>=21.75)continue
if(j===0||j===3||j===6){note(m,q,2.38,.085,.016);note(m+12,q,.43,.018);note(m,q+.57,1.5,.023)}
if(q>=3.75){
if(j===0||j===5||q===3.75||q===11.25||q===18.75){hit(q,.52);note(root-3,q,1.61,.24,.014)}
if(j===2||j===6){hiss(q,.26,.24,.7);hiss(q+.017,.16,.18,.8);note(52,q,.18,.14,.003)}
if(j%2)hiss(q,.071,.104,.98)
if(q>=15&&j===7)for(let k=1;k<4;k++)hiss(q+k*.09375,.067,.078,.99)
}}}
hit(21.743,.81,40);note(26,21.75,2.23,.28,.02);note(81,21.75,1.7,.09);note(74,21.81,2.03,.076)
buff.write('RIFF');buff.writeUInt32LE(buff.length-8,4);buff.write('WAVEfmt ',8);buff.writeUInt32LE(16,16);buff.writeUInt16LE(1,20);buff.writeUInt16LE(2,22);buff.writeUInt32LE(rate,24);buff.writeUInt32LE(rate*4,28);buff.writeUInt16LE(4,32);buff.writeUInt16LE(16,34);buff.write('data',36);buff.writeUInt32LE(frames*4,40)
for(let i=0;i<frames;i++)for(let j=0;j<2;j++){let v=out[i]+(out[i-(j?10561:8441)]||0)*.099+(out[i-(j?17511:20839)]||0)*.056;buff.writeInt16LE(Math.floor(30600*Math.min(1,i/8800,(frames-i)/20300)*Math.tanh(1.69*v)),44+4*i+2*j)}
fs.writeFileSync("sound.wav",buff)
}

function castFilm(t,eye,append){
const {sin,cos,abs,min,max,sqrt,pow,PI,floor,atan2,hypot,exp}=Math,cl=x=>max(0,min(1,x)),lerp=(a,b,t)=>a+(b-a)*t,sm=x=>cl(x)**2*(3-2*cl(x)),rgb=n=>[n>>16,n>>8&255,n&255],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,f)=>a.map(v=>v*f),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(hypot(...a)||1)),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const time=t,black=0x20232b,steel=0x8e99a5,white=0xe6e1d7,shade=()=>{}
let T=p=>p
function paint(points,c,mat=0,norm){
let f=points.map(T),k=unit(cross(sub(f[1],f[0]),sub(f[2],f[0]))),d=unit(sub(eye,f[0]))
if(dot(d,k)<0)k=mul(k,-1)
let taper=.82+.48*k[1]+.15*k[0],rim=(1-abs(dot(d,k)))**2
let C=rgb(c).map((q,i)=>mat<0?q/255:(q/255*taper+(.012+.27*rim)*[.75,.71,1][i]))
for(let j=1;j+1<f.length;j++)for(let r of [0,j,j+1])append(...f[r],0,0,mat<0?27:mat===5?26:mat===3?37:20,0,C)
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

function person(x,z,u){
let skin=0x7d492e,shirt=0x1e1a21,h=1.65+.022*sin(7*time)
for(let j of [-1,1]){
rod([x+.124*j,.91,z],[x+j*.16,.11,z-.04],.125,black,3,.094)
orb(x+.16*j,.099,z-.092,.133,.085,.216,0x848286)
}
rod([x,.83,z],[x,1.42,z],.234,shirt,3,.267,12)
orb(x,1.42,z+.05,.318,.118,.24,shirt,3)
rod([x,1.33,z],[x,h,z],.093,skin)
orb(x,h,z,.129,.166,.134,skin,0,14)
orb(x,h-.024,z-.126,.023,.04,.031,skin);orb(x,h-.087,z-.039,.108,.086,.102,0x36211c)
orb(x,h+.126,z,.152,.124,.156,black,3)
rod([x,h+.03,z],[x,h+.094,z],.159,black,3,.155,18)
for(let j of [-1,1]){
box(x+j*.052,h+.005,z-.122,.042,.009,.025,0x301b17)
let a=[x+j*.241,1.36,z],b=[x+j*(.34+.055*u),1.057,z-.14],q=j<0?[x-.27,1+.28*u,z-.34-.13*u]:[x+.27,.89,z-.26]
rod(a,b,.116,shirt,3,.096);orb(...b,.1,.11,.096,shirt);rod(b,q,.104,shirt,3,.066);orb(...q,.067,.097,.083,skin)
}
shade(x,0,z,.54,.42,.8)
}

if(t>=11.25&&t<13.5){
let u=(t-11.25)/2.25,g=sm((u-.49)*3.1)*sm((1-u)*7)
T=([x,y,z])=>[3.825+x*.92,y,1.614+z-.06]
person(0,0,g)
if(g>.01){let q=[-.245*g,.49+.76*g,-.44-.17*(1-g)]
rod([.16,.19,-1.34],q,.132,black,3,.077)
orb(...q,.072,.089,.092,0xb5774a)
orb(q[0]-.05,q[1]+.04,q[2],.035,.069,.046,0xb5774a)}
}
if(t>=13.5&&t<15){
T=([a,b,c])=>[19.565+c-1,b-.02,3.012-a]
let u=(t-13.5)/1.5,b=min(1,(u*1.77)**2),y=.85+.64*(1-b)+.057*max(0,sin((u-.565)*16))*+(u>.565)

let x=.11+.06*sin(b*3),lift=sm((u-.24)*3.3),palm=[x+.035+lift*.72,y+.566+.3*lift,1.005-.45*lift]
let wrist=add(palm,[.13,.061,-.133]);rod(wrist,[1.22,1.89+.44*lift,.066],.102,0x151521,3,.146);orb(...palm,.095,.064,.062,0xac6842)
rod(wrist,palm,.062,0xac6842);for(let i=0;i<4;i++){let p=add(palm,[.024*i-.054,-.032,-.032]);rod(p,add(p,[.002,-.046,.043]),.017,0x995230)}
orb(...add(palm,[.047,-.034,-.05]),.044,.032,.03,0xb16c41)
orb(x,y+.094,1.01,.315,.38,.188,0x1e1d23,3,14)
box(x,y-.05,.856,.481,.296,.135,0x21232a,3);box(x,y+.065,.783,.413,.022,.013,0x7d7568)
for(let j of [-1,1])rod([x+.09*j,y+.38,1.004],[x+.05*j,y+.54,1.029],.023,black)
rod([x-.05,y+.54,1.029],[x+.05,y+.54,1.029],.024,black)
box(x,y-.03,.782,.12,.061,.012,black);label('KODA',x,y-.03,.774,.025,white,-.88)
shade(x,.59,.9,.42,.19,.59)
}

if(t>=16.875&&t<21.75){
T=([a,b,c])=>[10.381+c-1.216,b,.969-(a-.61)]
let x=.61+.023*sin(8*t),z=.558+.033*sin(t*9),y=1.626+.028*sin(8.38*t)
let skin=0x7d442f
for(let j of [-1,1]){let m=x+.139*j;rod([m,.827,z-.07],[m+.054*j,.104,z-.12],.138,0x151321,3,.099);orb(m+.054*j,.092,z-.055,.125,.098,.212,0x24222a);shade(m,.002,z-.13,.31,.48,.8)}
rod([x,.69,z-.07],[x,1.386,z],.234,0x1c1926,3,.306)
orb(x,1.353,z-.071,.349,.153,.279,black,3)
rod([x,1.29,z],[x,y,z],.098,skin)
orb(x,y,z,.139,.174,.159,skin,0,19)
orb(x,y-.092,z+.061,.113,.09,.13,0x241622)
orb(x,y+.122,z-.018,.158,.157,.177,0x131221,3)
rod([x,y+.059,z],[x,y+.128,z],.177,0x241d2a,3,.169,24)
orb(x,y-.022,z+.151,.039,.037,.036,skin)
orb(x+.086,y+.005,z+.113,.019,.005,.021,black);rod([x+.065,y+.024,z+.148],[x+.106,y+.026,z+.107],.008,black)
orb(x+.06,y-.078,z+.156,.031,.004+.011*abs(sin(t*16)),.02,0x100d17)
for(let j of [-1,1]){
let a=[x+.205*j,1.321,z],b=[x+.454*j,1.148+.05*cos(t*5),z+.21],c=j>0?[x+.211,y-.037,z-.014]:[x-.39,1.17+.125*sin(t*9),z+.425]
rod(a,b,.12,black,3,.094);orb(...b,.096,.09,.09,black);rod(b,c,.096,0x1e1b28,3,.071);orb(...c,.073,.085,.066,skin)
rod([x+.124*j,y,z],[x+.209*j,y,z],.112,0x161320,5,.109,18)
rod([x+.186*j,y,z],[x+.203*j,y,z],.113,steel,5,.113,18)
for(let i=0;i<5;i++){let q=k=>[x+j*.187*cos(k*.316),y+.282*sin(k*.316),z];rod(q(i),q(i+1),.023,black)}
if(j>0)for(let i=0;i<4;i++){let r=[x+.232,y-.014,z+.038-i*.028];rod(r,add(r,[-.021,.096-.008*abs(2-i),.023]),.014,skin)}
}

for(let j=0;j<20;j++){
let q=a=>[10.381+.081*sin(a),1.472,.969+.076*cos(a)]
rod(q(j*.31416),q((j+1)*.31416),.004,steel,5)
if(j%4===0)rod(q(j*.31416),[10.38,1.414,.969],.004,black)
}
}
}
const hook="\n// Deterministic offscreen pass, one frame per request. No UI or game tick.\nlet castMesh=null\nfunction shootFrame(i){\n  t=i/24;track=1;work=.018;lift=0;lean=0\n  let wide=81,eye,target\n  const shot=(a,b,d,f,r)=>{eye=a.map((e,j)=>mix(e,b[j],r));target=d;wide=f}\n  if(t<11.25){\n    let u=(t-9.75)/1.5,q=mix(-3.76,-1.13,u)\n    shot([-1.61,1.42+stairHeight(q)+.025*sin(t*16),q],[-1.69,1.43+stairHeight(q),q],[-1.812,.988,.24],84,u)\n    work=.1\n  }else if(t<13.5){\n    let u=(t-11.25)/2.25,r=S(u)\n    shot([1.54,1.42,.545],[3.58,1.48,.584],[2.46+1.23*S(u*1.41),1.39,3.54-1.83*S(u*1.39)],83-10*r,u)\n    eye[1]+=.019*sin(13*t)\n  }else if(t<15){\n    let u=(t-13.5)/1.5,b=min(1,(u*1.77)**2)\n    shot([18.48,1.756-.508*b,2.795],[18.79,1.807-.437*b,2.565],[19.54,1.585-.847*b,2.92],69-6*u,u)\n  }else if(t<16.875){\n    let u=(t-15.95833333)/.91666667\n    shot([14.466,1.409,1.33],[14.892,1.265,1.796],[15.823,1.019,3.267],84,u)\n  }else if(t<19.83334){\n    let u=(t-16.875)/2.95834\n    shot([7.98,1.51,2.66],[9.389,1.634,2.428],[11.27,1.374,1.55-.17*u],86-16*u,u)\n    lean=.013*sin(u*PI)\n  }else{\n    let u=(t-19.833333)/1.91666667\n    shot([9.655,1.606,.125],[10.136,1.659,.171],[10.055+.144*u,1.582,.97],65-15*S(u),u)\n  }\n  ;[x,y,z]=eye;room=inRoom(x)\n  yaw=atan2(target[0]-x,target[2]-z)\n  pitch=atan2(target[1]-y,hypot(target[0]-x,target[2]-z))\n  let saved=A;A=[];castFilm(t,eye,v);castMesh=buf(new Float32Array(A),castMesh?.[0]);A=saved\n  F=aspect/Math.tan(wide*PI/360);render()\n}\nasync function shoot(){\n  studioBuild()\n  for(let tries=0;!root.dataset.textile&&tries<400;tries++)await new Promise(r=>setTimeout(r,25))\n  if(!root.dataset.textile)throw Error('Missing rooms.png')\n  view.style.cssText='display:block!important;position:fixed!important;inset:0!important;width:1600px!important;height:900px!important'\n  resize()\n  if(w!==1600||h!==900)throw Error('Bad viewport '+w+'x'+h)\n  const pixels=new Uint8Array(w*h*4)\n  for(let i=234;i<522;i++){\n    if(i>=360&&i<383)continue\n    shootFrame(i)\n    g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels)\n    if(g.getError()!==g.NO_ERROR)throw Error('GL error on frame '+i)\n    let reply=await fetch('/shot/'+i,{method:'POST',body:pixels})\n    if(!reply.ok)throw Error('Frame rejected')\n  }\n}\nshoot().catch(e=>fetch('/failure',{method:'POST',body:String(e.stack||e)}))\n"
function adapt(src){
  let script=src.match(/<script>([\s\S]*?)<\/script>/)[1]
  function edit(a,b){if(!script.includes(a))throw Error("Tour changed: "+a.slice(0,40));script=script.replace(a,()=>b)}
  edit("powerPreference:'low-power'","preserveDrawingBuffer:true,powerPreference:'high-performance'")
  edit("g.enable(g.BLEND);g.depthMask(false);","if(castMesh&&castMesh[1])draw(castMesh);g.enable(g.BLEND);g.depthMask(false);")
  edit("studioBuild();resize();render();requestAnimationFrame(frame);",castFilm.toString()+"\n"+hook)
  edit("if(k==27.)return a;",`if(k==27.)return a*1.14;`)
  edit("a*=lit*ao;",`
  if(k==21.||k==24.||k==30.){
    vec2 dA=(P.xz-vec2(9.71,.97))*vec2(2.4,2.52);
    vec2 dB=(P.xz-vec2(3.83,1.55))*vec2(2.08,2.72);
    ao*=1.-.77*exp(-dot(dA,dA))-.65*exp(-dot(dB,dB));
  }
  if(k==26.)a+=vec3(.18,.28,.46)*pow(abs(dot(D,normalize(vec3(.24,.21,1.)))),15.);
  if(k==37.)a*=.94+.08*sin(coord.y*420.);
  float rim=spot((P-vec3(9.8,1.57,.96))*vec3(2.4,2.8,2.3));
  lit+=rim*vec3(.39,.2,.29)+vec3(.19,.035,.07)*spot((P-vec3(3.88,1.48,1.12))*1.72);
  lit+=vec3(.29,.103,.015)*spot((P-vec3(19.43,1.63,3.043))*1.68);
  lit+=.38*vec3(.08,.27,.87)*spot((P-vec3(15.91,1.03,3.63))*1.58);
  lit+=vec3(.29,.055,.18)*cloud*(.7+.3*sin(4.18879*time))*spot((P-vec3(10.318,2.31,2.94))*2.7);
  a*=lit*ao;`)
  edit("return clamp(a+vec3(.009,.009,.021),0.,1.);",`
    float luma=dot(a,vec3(.25,.62,.13));
    a=mix(vec3(luma),a,1.095);
    a*=vec3(1.055,1.012,1.032);
    return clamp((a-.21)*1.084+.21+vec3(.003,.005,.021),0.,1.);`)
  edit("console.error(String(err));throw err","fetch('/failure',{method:'POST',body:String(err.stack||err)});throw err")
  return src.replace(/<script>[\s\S]*?<\/script>/,()=>'<script>'+script+'</script>')
}

// In-memory tour adaptation, with the original website left untouched.
const W=1600,H=900
const fs=require('node:fs'),path=require('node:path')
function filmed(i){return i>=234&&i<522&&!(i>=360&&i<383)}
function grade(data,i){
 const N=W*H,b=Buffer.allocUnsafe(N*3),w=W/4,h=H/4,buf=new Float32Array(w*h*3)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let a=((H-1-y)*W+x)*4,k=((y>>2)*w+(x>>2))*3
  for(let j=0;j<3;j++)buf[k+j]+=Math.max(0,data[a+j]-139)*.0625
 }
 for(let s of [3,w*3,3,w*3]){
  for(let j=s;j<buf.length;j++)buf[j]=buf[j]*.137+buf[j-s]*.863
  for(let j=buf.length-1-s;j>=0;j--)buf[j]=buf[j]*.137+buf[j+s]*.863
 }
 let seed=127*i
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let a=((H-1-y)*W+x)*4,k=((y>>2)*w+(x>>2))*3,o=(y*W+x)*3
  let v=1.095-.62*((x/W-.5)**2+(y/H-.5)**2)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  let grain=seed/1073741824-2
  for(let j=0;j<3;j++){
   let c=data[a+j]*v+buf[k+j]*.66
   if(c>203)c=203+55*(1-55/(c-148))
   b[o+j]=Math.min(255,Math.max(0,c+grain+1))
  }
 }
 return b
}
async function renderSite(){
 const {spawn}=require('node:child_process'),http=require('node:http'),os=require('node:os')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'koda-chrome-'))
 const doc=adapt(fs.readFileSync('site/tour.html','utf8')),texture=fs.readFileSync('site/rooms.png')
 let next=234,chrome,done=false,server,timer
 await new Promise((ok,fail)=>{
   function finish(e){if(done)return;done=true;clearTimeout(timer);server.close();chrome?.kill();if(e)fail(e);else ok()}
   server=http.createServer(async(req,res)=>{
    try{
     if(req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403);return res.end()}
     if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'"});return res.end(doc)}
     if(req.url==='/rooms.png'){res.writeHead(200,{'Content-Type':'image/png'});return res.end(texture)}
     if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host){res.writeHead(404);return res.end()}
     let chunks=[],sum=0
     for await(let data of req){sum+=data.length;if(sum>W*H*4)throw Error('Excess frame data');chunks.push(data)}
     let bytes=Buffer.concat(chunks)
     if(req.url==='/failure')throw Error(bytes.toString().slice(0,500))
     if(req.url!=='/shot/'+next||sum!==W*H*4)throw Error('Incorrect frame '+next)
     fs.writeFileSync('frames/'+next+'.rgb',grade(bytes,next))
     if(next%24===0||next===234)console.error('Tour',next)
     next++;if(next===360)next=383;res.end("ok");if(next===522)finish()
    }catch(e){res.writeHead(500);res.end();finish(e)}
   })
   server.listen(0,'127.0.0.1',()=>{
    const args=['--headless=new','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-dev-shm-usage','--no-first-run','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--window-size=1600,900','--force-device-scale-factor=1','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port+'/']
    chrome=spawn("google-chrome",args,{stdio:['ignore','ignore','pipe']})
    let msg=''
    chrome.stderr.on('data',d=>{msg=(msg+String(d)).slice(-950)})
    chrome.on('error',finish);chrome.on('close',code=>{if(!done)finish(Error('Browser quit '+code+' '+msg))})
    timer=setTimeout(()=>finish(Error('Timeout frame '+next+' '+msg)),720000)
   })
 })
}
const {isMainThread,Worker,parentPort}=require('node:worker_threads')
if(!isMainThread){
 const draw=cinema(W,H)
 parentPort.on('message',i=>{let pixels=draw(i/24);fs.writeFileSync('frames/'+i+'.rgb',pixels);parentPort.postMessage(i)})
}else if(process.argv[2]==='sound')audio()
else if(process.argv[2]==='film'){
 fs.mkdirSync('frames',{recursive:true})
 let queue=Array.from({length:576},(_,i)=>i).filter(i=>!filmed(i))
 function task(){return new Promise((ok,fail)=>{
  let w=new Worker(__filename)
  w.on('error',fail)
  function step(){if(!queue.length){w.terminate();ok()}else w.postMessage(queue.shift())}
  w.on('message',n=>{if(n%24===0)console.error('Street / inserts',n);step()});step()
 })}
 Promise.all([renderSite(),task(),task()]).then(async()=>{
  for(let j=0;j<576;j++){
   let file='frames/'+j+'.rgb',b=fs.readFileSync(file)
   if(b.length!==W*H*3)throw Error('Frame size')
   if(!process.stdout.write(b))await new Promise(r=>process.stdout.once('drain',r))
   fs.unlinkSync(file)
  }
 }).catch(e=>{console.error(e);process.exit(1)})
}
