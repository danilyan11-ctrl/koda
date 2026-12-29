#include<bits/stdc++.h>
using namespace std;
constexpr int W=1080,H=1920;
const double pi=M_PI;
struct V{
 double x=0,y=0,z=0;
 V operator+(V a)const{return{x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return{x-a.x,y-a.y,z-a.z};}
 V operator*(double k)const{return{x*k,y*k,z*k};}
 double dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 V cross(V a)const{return{y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
 V unit()const{return *this*(1/sqrt(dot(*this)+1e-14));}
};
V up{0,0,1},ex{1,0,0},ey{0,1,0},cam,F,U,R;
V snow{175,199,225},ink{12,18,30},gold{520,285,90},warm{285,148,55},fog{64,96,132},red{167,32,28};
double f=920,T;
mt19937 rng(154);
double rr(){return rng()/4294967296.;}
V buf[H][W];float depth[H][W];
V project(V a){V p=a-cam;return {p.dot(R),p.dot(U),p.dot(F)};}
V screen(V p){return {W*.5+f*p.x/p.z,H*.5-f*p.y/p.z,1/p.z};}
void tri(V a,V b,V c,V col){
 a=screen(a);b=screen(b);c=screen(c);
 int x0=max(0,(int)min({a.x,b.x,c.x})),x1=min(W-1,(int)max({a.x,b.x,c.x}));
 int y0=max(0,(int)min({a.y,b.y,c.y})),y1=min(H-1,(int)max({a.y,b.y,c.y}));
 if(x1<x0||y1<y0)return;
 V u=b-a,v=c-a;
 double det=u.x*v.y-u.y*v.x;
 if(abs(det)<1e-6)return;
 double dz=(a.z+b.z+c.z)/3,k=exp(-.0065/dz);
 col=col*k+fog*(1-k);
 for(int j=y0;j<=y1;j++){
 double l=1e9,r=-1e9;
 auto edge=[&](V p,V q){if((p.y>j+.5)!=(q.y>j+.5)){double x=p.x+(q.x-p.x)*(j+.5-p.y)/(q.y-p.y);l=min(l,x);r=max(r,x);}};
 edge(a,b);edge(b,c);edge(c,a);
 if(l>r)continue;
 for(int i=max(x0,(int)ceil(l-.5));i<=min(x1,(int)floor(r-.5));i++){
 double z=a.z+((i+.5-a.x)*(u.z*v.y-v.z*u.y)+(j+.5-a.y)*(v.z*u.x-u.z*v.x))/det;
 if(z>depth[j][i]){depth[j][i]=z;buf[j][i]=col;}
 }
 }
}
void q(V a,V b,V c,V d,V co){
 V p[]={project(a),project(b),project(c),project(d)},w[8];int n=0;
 for(int i=0;i<4;i++){V m=p[i],k=p[(i+1)%4];if(m.z>=.06)w[n++]=m;if((m.z>=.06)!=(k.z>=.06))w[n++]=m+(k-m)*((.06-m.z)/(k.z-m.z));}
 for(int i=2;i<n;i++)tri(w[0],w[i-1],w[i],co);
}
void block(V p,V a,V b,V c,V col){
 for(int i=0;i<3;i++){for(int j:{-1,1}){V o=p+c*j;
 if((cam-o).dot(c)*j>0)q(o-a-b,o+a-b,o+a+b,o-a+b,col*(.78+.22*c.unit().dot(V{-.55,-.7,1})*j));}
 swap(a,b);swap(b,c);}
}
void box(V p,double a,double b,double c,V col){block(p,ex*a,ey*b,up*c,col);}
void orb(V p,V a,V b,V c,V co,int n=14){
 for(int i=0;i<n;i++){
 double t=i*2*pi/n,dt=2*pi/n;
 V l=a*cos(t)+b*sin(t),r=a*cos(t+dt)+b*sin(t+dt);
 auto at=[&](V u,double g){return p+u*cos(g)+c*sin(g);};
 for(int j=0;j<n/2;j++){
 double g=j*dt-pi/2;
 V N=(l.unit()*cos(g+dt*.5)+c.unit()*sin(g+dt*.5));
 double light=clamp(.69+.37*N.dot({-.5,-.35,.88}),.35,1.14);
 q(at(l,g),at(l,g+dt),at(r,g+dt),at(r,g),co*light+V{24,26,32}*pow(1-abs(N.dot((p-cam).unit())),3));
 }}
}
void ball(V p,double a,double b,double c,V col){orb(p,ex*a,ey*b,up*c,col);}
void tube(V a,V b,double r,V co){
 V d=(b-a).unit(),u=d.cross(abs(d.z)>.95?ex:up).unit()*r,v=d.cross(u);
 block((a+b)*.5,u,v,(b-a)*.5,co);
}
void dot3(V p,double r,V co){
 V a=project(p);if(a.z<.15)return;double s=clamp(f*r/a.z,.62,32.);a=screen(a);
 if(a.x<-s||a.x>W+s||a.y<-s||a.y>H+s)return;
 for(int y=max(0,int(a.y-s));y<=min(H-1,int(a.y+s));y++)
 for(int x=max(0,int(a.x-s));x<=min(W-1,int(a.x+s));x++){
 double k=1-((x-a.x)*(x-a.x)+(y-a.y)*(y-a.y))/(s*s);
 if(k>0&&a.z>=depth[y][x]){buf[y][x]=buf[y][x]+co*k;}}
}
double Z(double y){return 6+.53*(y<74?84-y:y<94?(94-y)*(94-y)/40:0)+ (y<64?0:y<72?.046*(y-64)*(y-64):max(0.,2.944-.10*(y-72)));}
double slope(double y){return (Z(y+.01)-Z(y-.01))*50;}
double X(double y){return 4*sin(.071*y)+1.2*sin(.125*y);}
double dx(double y){return (X(y+.01)-X(y-.01))*50;}
struct State{double y,z,v,h,p,air;};
State sim(double time){
 double y=0,z=Z(0),v=9,h=0,air=0;
 for(double t=0;t<time;t+=.001){
 double d=slope(y),l=sqrt(1+d*d+dx(y)*dx(y));
 if(!air){v+=.001*(-9.81*d/l-.32-.006*v*v);h=d*v/l;}
 else h-=.00981;
 double u=air? 20.0:v/l;
 y+=.001*u;z+=.001*h;
 if(!air && y>=72 && y<72.03){air=.001;h=2.8;z=Z(y)+.01;}
 if(air){air+=.001;v=sqrt(u*u*(1+dx(y)*dx(y))+h*h);if(z<=Z(y)){air=0;v*=.80;}}
 if(!air)z=Z(y);
 }
 double p=atan2(h,sqrt(max(1.,v*v-h*h)));return {y,z,v,h,p,air};
}
void kremlin(){
 V brick{164,65,41},cream{245,198,134},tile{29,99,85};
 V base{-6,197,0};
 auto B=[&](double x,double y,double z,double a,double b,double h,V c){box(base+V{x,y,z},a,b,h,c);};
 B(0,0,17,10,10,17,brick);
 for(int j=0;j<90;j++){
 double x=(j-45)*2.6;
 B(x,2,6,1.31,2,6,brick*.86);B(x,2,13,1,1.4,1.3,brick);
 B(x,2,14.4,1.04,1.48,.13,snow);
 }
 B(0,-10,5,3.8,.1,5,ink);
 for(int j=-4;j<=4;j++){
 B(j*2.15,-10,23,.18,.21,9,cream*.7);
 for(int k=0;k<3;k++)B(j*2.15+1,-10,17+k*5,.39,.2,1.3,ink);
 B(j*2.2,-10,33,.74,.5,1.5,cream);
 }
 for(double z:{13.,30.,32.,35.,47.,49.}){double a=z<36?10.6:8.;B(0,0,z,a,a,.38,cream);B(0,0,z+.46,a+.1,a+.1,.12,snow);}
 B(0,0,41,7.7,7.7,6,brick*1.25);
 for(int j:{-1,1})for(int k:{-1,1}){
 V p=base+V{j*8.9,k*8.9,34};
 box(p+up*2,1,1,3,cream);for(int i=0;i<15;i++)box(p+up*(5+i*.32),1.33-i*.086,1.33-i*.086,.18,tile);
 dot3(p+up*10,.26,gold);
 }
 for(int j=-3;j<=3;j++)B(j*1.8,-6.3,52,.51,.28,2.4,ink);
 B(0,0,52,6,6,3,cream);
 for(int i=0;i<60;i++){
 double a=6.9*(1-i/61.);B(0,0,55+i*.32,a,a,.18,i%5==0?tile*1.6:tile);}
 for(int j:{-1,1})for(int k:{-1,1})tube(base+V{7.*j,7.*k,55},base+up*74,.115,cream);
 V o=base+V{0,-7.95,41};
 for(int j=0;j<120;j++){
 double a=j*pi/60;V n=up*cos(a)+ex*sin(a),m=up*cos(a+pi/60)+ex*sin(a+pi/60);
 q(o,o+n*5.45,o+m*5.45,o,ink*.4);
 tube(o+n*5.48,o+m*5.48,.13,gold);
 if(j%2==0)tube(o+n*(j%10?4.94:4.15)-ey*.1,o+n*5.16-ey*.1,j%10?.038:.14,gold);
 }
 tube(o-ey*.24,o-ey*.24+V{-1.36,0,4.36},.135,gold);
 tube(o-ey*.24,o-ey*.24+V{-.17,0,3.1},.2,gold);
 tube(base+up*73,base+up*77,.12,gold);
 o=base+up*77;
 for(int i=0;i<5;i++){
 auto P=[&](int j){double a=j*pi/5;return o+(up*cos(a)+ex*sin(a))*(j%2?1.27:3.34);};
 q(o,P(i*2-1),P(i*2),P(i*2+1),{710,32,12});}
}
void flats(){
 for(int side:{-1,1})for(int j=-1;j<11;j++){
 double y=17*j, x=side*(j<7?12+rr()*6:24+rr()*7),h=46+rr()*52;
 V o{x,y,0},a=ex*side;
 V wall=V{62,68,82}*(.62+rr()*.85);
 block(o+a*6+up*(h/2),ex*6,ey*8,up*(h/2),wall);
 box(o+a*6+up*h,6.1,8.2,.23,snow);
 for(int i=0;i<h/3.2-1;i++){
 V w=o+up*(2+i*3.2);
 block(w+a*5.9-up*1.48,ex*6.05,ey*8.06,up*.052,wall*1.7);
 for(int k=0;k<10;k++){
 V dir=k<6?ey:a,N=k<6?a:ey;
 V p=w+(k<6?ey*(k*2.62-6.55):a*(1.55+(k-6)*2.85)-ey*8);
 V glow=rr()<.47?(rr()<.14?V{134,189,233}:V{389,220+rr()*80,102})*(.3+rr()*.84):ink;
 auto pane=[&](double u,double v,double z,double l,double d,double r,V col){block(p+dir*u-N*v+up*z,dir*l,N*d,up*r,col);};
 pane(0,.05,0,.99,.08,1.15,ink);
 for(int l=-1;l<=1;l++)pane(l*.59,.15,0,.267,.05,.97,glow*(.55+rr()*.65));
 pane(0,.23,.54,.93,.04,.035,wall);
 pane(0,.24,-1.06,1.03,.22,.059,snow*.8);
 if(k%3==0){
 pane(0,.57,-.97,1.22,.65,.46,wall*1.36);
 pane(0,.57,-.45,1.27,.7,.07,snow);
 for(int sign:{-1,1})pane(sign*1.14,1.16,.41,.035,.04,.87,ink);}
 }}}
}
void pine(V p,double h){
 for(int i=0;i<13;i++){
 double z=h*(.12+i*.061),r=h*.31*(1-i*.069);
 for(int k=0;k<22;k++){
 double a=k*pi/11+1.3*i,b=a+.24;
 V m=p+up*z,v=V{cos(a),sin(a),0}*(r*(.78+.22*rr())),u=V{cos(b),sin(b),0}*(r*.87);
 V l=m+v-up*(rr()*.14),j=m+u;
 q(l,j,m+up*(h*.25),m+up*(h*.25),V{12,48,48}*(.5+rr()));
 q(l+up*.056,j+up*.075,m+up*(h*.265),m+up*(h*.265),snow*(.44+.44*rr()));
 if(k%4==0)dot3(l+v*.09,.048,rr()<.8?gold*2:V{800,30,9});
 if(k%11==0)ball(l,.091,.091,.11,red);
 }}
}
State lead;
void track(){
 for(int i=-24;i<368;i++){
 double y=i*.5;
 auto P=[&](double u,double t){double b=max(0.,abs(u)-2.15);
 return V{X(t)+u,t,Z(t)+min(1.63,b*b*.52)+(.014+.055*b)*(sin(2*t+u*5)+.46*cos(4*t-u*3))};};
 for(int j=-24;j<24;j++){
 double u=j*.25;V p=P(u,y),a=P(u+.25,y),b=P(u,y+.5),c=P(u+.25,y+.5);
 double k=.92+.044*sin(u*4+y)+.026*rr()-.14*exp(-pow(abs(u)-2.3,2)*2);
 V light{87,37,8};
 double shadow=exp(-pow(u/.69,2)-pow((y-lead.y+.12)/1.21,2))*exp(-.51*max(0.,lead.z-Z(lead.y)));
 k*=1-.48*shadow;
 q(p,a,c,b,snow*k+light*(exp(-.51*pow(abs(u)-3,2))*(.5+.5*cos(y*pi/3))));
 }
 for(int d:{-1,1}){
 for(double t:{-.32,.32}){
 V p=P(t,y)+up*.021,b=P(t,y+.5)+up*.021;
 q(p,b,b+ex*.036,p+ex*.036,snow*.69);}
 V o=P(3.68*d,y)-up*.32;
 ball(o,.86+rr()*.65,1.21,.56+rr()*.71,snow*(.84+.16*rr()));
 if(i%12==0)pine(P(d*4.4,y)-up*.8,3+rr()*4);
 if(i%24==6){
 V m=P(d*3.1,y);
 tube(m,m+up*3,.069,ink);
 box(m+up*3,.19,.19,.32,gold*1.8);
 box(m+up*3.35,.27,.27,.05,ink);
 box(m+up*3.45,.29,.29,.064,snow);}
 }}
}
V place(State s){return {X(s.y),s.y,s.z+.065};}
void sled(State s,bool me){
 V p=place(s),a=V{1,-dx(s.y),0}.unit(),b=V{dx(s.y),1,0}.unit()*cos(s.p)+up*sin(s.p),c=a.cross(b);
 auto P=[&](double x,double y,double z){return p+a*x+b*y+c*z;};
 auto E=[&](double x,double y,double z,double w,double l,double h,V col){orb(P(x,y,z),a*w,b*l,c*h,col,24);};
 for(int j=0;j<7;j++)block(P(0,.12*j-.38,.28),a*.29,b*.055,c*.025,{174,93,42});
 for(int d:{-1,1}){
 tube(P(.25*d,-.61,.045),P(.25*d,.71,.045),.024,red);
 for(int j=0;j<14;j++){
 auto arc=[&](double t){return P(.25*d,.71+.158*sin(t),.203-.158*cos(t));};
 tube(arc(j*.22),arc((j+1)*.22),.021,red);}
 for(double y:{-.32,.29})tube(P(.25*d,y,.055),P(.25*d,y,.29),.021,red);
 double x=d*(me?.229:.202),l=me?1.06:.86;
 V boot=P(x,l,.41);
 orb(P(x,.36,.48),a*.16,b*.52,c*.176,{25,38,53},28);
 if(me){
 orb(P(x,.025,.51),a*.179,b*.62,c*.187,{25,37,48},32);
 for(int j=0;j<8;j++){
 double u=.27+.046*j;
 orb(P(x,u,.49-.009*j),a*(.159-.002*j),b*.107,c*(.179-.003*j),V{26,38,52}*(.96+.12*cos(j*4.3)),28);}
 }
 for(int i=0;i<9;i++)E(x,.58+i*.032,.46-.009*i,.147-.002*i,.056,.153-.003*i,ink*(1.9+.38*sin(i*3.)));
 orb(boot,a*.126,b*.17,c*.206,ink*1.6,26);
 orb(boot+b*.088,a*.135,b*.085,c*.23,ink*.57,26);
 E(x,l-.035,.576,.117,.144,.075,ink*2);
 for(int i=0;i<5;i++){
 double z=.38+i*.038;
 tube(P(x-.069,l-.139,z),P(x+.069,l-.143,z+.031),.008,{83,75,68});
 tube(P(x+.069,l-.139,z),P(x-.069,l-.143,z+.031),.008,{99,87,76});}
 for(int i=0;i<110;i++){
 double g=rr()*pi*2,k=sqrt(rr());
 dot3(boot+V{0,0,0}+c*(.251-.046*k*k)+a*(.113*k*cos(g))+b*(.129*k*sin(g)-.034),.006+rr()*.011,snow*.27);}
 if(me)continue;
 V shoulder=P(.258*d,.051,.99),hand=P(.326*d,.211,.506);
 for(int j=0;j<6;j++)orb(shoulder+(hand-shoulder)*(j*.156),a*.105,b*.119,c*.125,V{223,29,14}*(.85+.09*(j%2)),18);
 E(.32*d,.214,.493,.094,.126,.118,ink);
 }
 if(!me){
 for(int i=0;i<6;i++)E(.04*sin(s.y*.1),-.061+i*.026,.57+i*.09,.313-.006*i,.22,.11,V{227,28,12}*(.89+.06*(i%2)));
 E(0,-.077,1.055,.258,.2,.125,{197,18,8});
 E(0,.098,1.232,.155,.16,.194,{16,39,80});
 E(0,.09,1.195,.172,.173,.06,{22,56,110});
 E(0,.102,1.436,.055,.055,.056,{210,185,149});
 for(int j=0;j<46;j++){
 double t=2*pi*j/46;
 tube(P(.164*cos(t),.09+.164*sin(t),1.163),P(.164*cos(t),.09+.164*sin(t),1.228),.005,{31,63,100});}
 }
}
int main(int argc,char**argv){
 int frame=atoi(argv[1]);T=frame/30.;
 double t=T<4.8?T:T<7?4.8+(T-4.8)*.785:6.527+T-7;
 State s=sim(t),m=sim(max(.0,t-.27));
 V p=place(s),target;double roll=0;
 int shot=T<1.8?0:T<4.8?1:T<7?2:3;
 if(shot==0){
 cam={15-12*T,93+24*T,54-16*T};
 target={-6,195,38-6*T};
 f=1250;roll=.08-.045*T;
 }else if(shot==2){
 double k=(T-4.8)/2.2;
 cam=p+V{4.45-2.7*k,-1.2-3.1*k,.74+1.4*cos(k*pi)};
 target=p+up*.8;f=1430;roll=-.07+.14*k;
 }else{
 double bump=T<7?0:exp(-max(0.,T-7.45)*9)*sin(max(0.,T-7.45)*33)*.135;
 cam=place(m)+up*(1.13+.012*sin(t*34)-bump)-V{dx(m.y),1,0}.unit()*.22;
 target=p+up*(.68+.22*sin(t*2)+max(0.,T-7.8)*.97);
 f=890;roll=.072*sin(.074*m.y)+.009*sin(t*15)+bump*.22;
 }
 F=(target-cam).unit();R=F.cross(up).unit();U=R.cross(F);
 R=R*cos(roll)+U*sin(roll);U=R.cross(F);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 double v=clamp(.65-(F.z+(H*.5-y)/f),0.,1.);
 buf[y][x]=V{9,19,43}+V{78,93,109}*v;}
 lead=s;
 kremlin();flats();track();
 rng.seed(444);
 box({0,140,-1},180,150,1,snow*.62);
 for(int j=0;j<115;j++){
 double x=rr()*280-140,y=217+rr()*110,h=14+rr()*40;
 box({x,y,h/2},6,7,h/2,ink*(1+rr()));
 for(double z=3;z<h;z+=3)for(int k=-2;k<=2;k++)if(rr()<.45)box({x+k*2.15,y-7.1,z},.59,.1,.79,gold*rr());
 }
 for(int j=0;j<84;j++){
 double x=(j%2?1:-1)*(8+rr()*19),y=100+rr()*86;
 pine({x,y,0},4+rr()*7);
 }
 for(int j=0;j<17;j++){
 double y=110+j*4.5;
 for(double d:{-1.,1.}){
 V w{d*10,y,0};tube(w,w+up*5,.08,ink);
 box(w+up*5,.24,.24,.41,gold);
 box(w+up*5.45,.31,.31,.09,ink);
 }}
 
 if(shot!=0){sled(s,false);sled(m,true);}
 rng.seed(29);
 for(int i=0;i<13000;i++){
 V z={rr()*42-21,fmod(rr()*200+200-T*2,200.),fmod(rr()*72+72-T*2.35,72.)};
 z.x+=.6*sin(i+T);
 dot3(z,.01+.023*rr(),snow*(.24+.55*rr()));}
 for(int j=0;j<6;j++){
 double dt=T-(j*.37+7.82);
 if(shot==0)dt=T+.32-j*.42;
 if(dt<0||dt>1.55)continue;
 rng.seed(99+j);
 V o{double((j%2?1:-1)*(9+j*2)),206.,double(38+8*(j%3))};
 if(!shot)o.z+=22;
 for(int k=0;k<144;k++){
 V dir=V{rr()-.5,rr()-.5,rr()-.5}.unit()*(9+rr()*10);
 for(int l=0;l<10;l++){double d=dt*(1-.017*l);
 dot3(o+dir*(1-exp(-1.6*d))-up*(5*d*d),.14,(j%2?gold:V{555,117,65})*((1-dt/1.6)*(1-l*.089)));}}}
 rng.seed(453);
 if(shot)for(int j=0;j<1700;j++){
 double l=fmod(rr()+t*2,1.),d=rr()>.5?1:-1;
 V pt=p+V{d*(.27+l*rr()*.8),-.42-l*2.7,l*(1-l)*rr()*2};
 if(!s.air)dot3(pt,.004+rr()*.018,snow*(1-l)*.27);
 }
 string cmd="/usr/bin/python3 sled/finish.py "+to_string(frame);
 FILE *out=popen(cmd.c_str(),"w");if(!out)return 2;
 for(int j=0;j<H;j++){
 unsigned short row[W*3];
 for(int i=0;i<W;i++){
 V c=buf[j][i];row[3*i]=c.x;row[3*i+1]=c.y;row[3*i+2]=c.z;}
 fwrite(row,2,W*3,out);}
 return pclose(out)!=0;
}