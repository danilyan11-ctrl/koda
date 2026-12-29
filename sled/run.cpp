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
V snow{111,141,175},ink{12,18,30},gold{520,285,90},warm{285,148,55},fog{55,70,94},red{167,32,28};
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
 double dz=(a.z+b.z+c.z)/3,k=exp(-.00040/dz);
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
const double ground=-227;
double bank(double x){return 274+93*sin(.0026*x-.4);}
double hash2(int a,int b){unsigned k=(unsigned)a*747796405u+(unsigned)b*2891336453u;k=(k^(k>>16))*2246822519u;k=(k^(k>>13))*3266489917u;return (k^(k>>16))/4294967296.;}
double noise(double x,double y){
 int i=floor(x),j=floor(y);x-=i;y-=j;
 x=x*x*(3-2*x);y=y*y*(3-2*y);
 return (hash2(i,j)*(1-x)+hash2(i+1,j)*x)*(1-y)+(hash2(i,j+1)*(1-x)+hash2(i+1,j+1)*x)*y;
}
void panorama(){
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 V dir=F+R*((i-540)/f)+U*((960-j)/f);
 double e=-dir.z;
 V c={11,19,39};
 c=c+V{58,59,63}*exp(-abs(e)*7)+V{20,18,18}*(noise(dir.x*4+8*dir.y,e*18)*exp(-abs(e)*4));
 if(e>.001){
 double d=(cam.z-ground)/e;V p=cam+dir*d;
 double x=p.x,y=p.y,dy=abs(y-bank(x)),h=hash2(floor(x/12),floor(y/16)),n=hash2(floor(x),floor(y));
 double warp=260*noise(x/815,y/930)+50*noise(x/331,y/440);
 double u=abs(remainder(x*.95+y*.31+warp,159)),v=abs(remainder(y*.95-x*.31+warp*.74,221));
 c=V{18,22,32}*(.5+h)+V{32,20,11}*n;
 if(dy<76){
 double ref=0;
 for(double a:{-126.,-61.,0.,48.,104.}){
 double p0=(x-a)-(cam.x-a)*(y-505)/(cam.y-505);
 ref+=exp(-abs(p0+12*n-6)/11);}
 c=V{10,22,36}+V{208,137,69}*(ref*(.05+pow(n,6)*1.48))+V{19,26,38}*n;
 }else{
 double road=min(min(u,v),abs(dy-91));
 if(road<8)c=V{103,63,38}*(.31+.64*n);
 if(abs(road-6)<1.02)c=gold*(.08+.91*n);
 if(road<3&&n>.69)c=(h>.44?gold:V{590,66,21})*n;
 if(n>.96)c=gold*h;c=c*(.35+.82*noise(x/226,y/207));
 }
 double m=exp(-d*.00076);c=c*m+V{72,80,102}*(1-m);
 }
 buf[j][i]=c;
 }
}
void skyline(){
 rng.seed(733);
 for(int i=-24;i<=24;i++)for(int j=-7;j<=21;j++){
 double x=i*102+rr()*49,y=j*94+rr()*56;
 if(abs(y-bank(x))<121||(abs(x)<218&&y>335&&y<715))continue;
 double h=11+pow(rr(),3)*96;
 V p{x,y,ground},a=project(p+up*h);
 if(a.z<0||abs(a.x)*f>600*a.z+72*f||abs(a.y)*f>1100*a.z+170*f)continue;
 double l=19+hash2(i,j)*18;
 box(p+up*(h*.5),l,16,h*.5,V{24,31,42}*(.5+hash2(j,i)));
 box(p+up*h,l+1,17,1.3,{69,82,96});
 for(int a=0;a<6;a++){
 V w=p+up*(h+1.3)+ex*((hash2(j+a,i)-.5)*l*1.6)+ey*(hash2(i,a)*19-9);
 box(w,3.8,2.4,1.8,ink*1.8);if(a==0)dot3(w+up*2,1.14,V{332,19,3});}
 for(int k=0;k<h/4;k++)for(int u=-5;u<=5;u++){
 double value=hash2(i*500+k*13+u,j);
 if(value<.54)continue;
 V t=p+up*(2+k*3.89)+ex*(l*u*.17)-ey*16.1;
 V light=(value<.62?V{151,210,239}:V{391,225,108})*(.35+hash2(k+u,i+j)*.87);
 q(t-ex*1.35,t+ex*1.35,t+ex*1.35+up*2,t-ex*1.35+up*2,light);
 dot3(p+up*(2+k*3.89)+ey*(u*2.7)+ex*(cam.x>x?l+.2:-l-.2),1.6,light);
 }
 }
 for(int d:{-1,1})for(int i=-460;i<460;i++){
 double x=i*4,y=bank(x)+d*83;
 V p{x,y,ground+3},m{x+4,bank(x+4)+d*83,ground+3};
 tube(p,m,.77,{116,85,54});
 if(i%16==0){tube(p,p+up*8,.15,ink);dot3(p+up*8,1.62,gold*3);}
 for(int l:{-1,1}){
 double u=x+l*13*T;V v{u,bank(u)+d*95+l*3,ground+3};
 if(hash2(i,d+l)>.36)dot3(v,1.18,l==1?V{255,300,369}:V{634,44,12});}
 }
 for(int i:{-1,1}){
 V p{double(i*183),bank(i*183),ground+14};
 box(p,9,119,1.5,ink);
 for(int l=-29;l<=29;l++){
 V w=p+ey*(l*4);
 dot3(w+up*2+ex*(l%2?7:-7),1.1,gold*2);
 if(l%9==0)box(w-up*8,4,2,8,{57,55,58});
 for(int j:{-1,1})tube(w+ex*(j*8)+up*4,w+ey*4+ex*(j*8)+up*4,.31,warm);}
 }
}
void skyscraper(double x,double y,double h,double width,int style,double angle){
 V base{x,y,ground};
 int n=style==1?96:72,floors=round(h/3.95);
 auto point=[&](int i,double k){
 double t=2*pi*i/n, u=cos(t),v=sin(t),r=width;
 double a=angle;
 if(style==1){r*=1-.14*k-.24*pow(k,9);v*=.73;}
 else{
 r/=max(abs(u),abs(v));
 if(style==2){a+=k*2.48;r*=.9+.11*cos(k*pi*2);}
 if(style==3&&u<0)u*=k>.93?.38:k>.79?.68:1.;
 if(style==4){a+=.38*floor(k*4);r*=1.02-.09*floor(k*4);}
 }
 return base+V{r*(u*cos(a)-v*sin(a)),r*(u*sin(a)+v*cos(a)),k*h};
 };
 for(int k=0;k<floors;k++){
 double s=k*1./floors,b=(k+1.)/floors;
 double glow=hash2(k,x);
 for(int i=0;i<n;i++){
 V p=point(i,s),r=point(i+1,s),l=point(i,b),t=point(i+1,b);
 V N=(r-p).cross(l-p).unit();
 if(k==floors-1)q(l,t,base+up*h,base+up*h,{43,55,67});
 if(N.dot(cam-p)<0)continue;
 V D=(cam-p).unit(),ref=N*(2*N.dot(D))-D;
 double strip=.5+.5*sin(16*atan2(ref.x,ref.y)+.11*hash2(i,k));
 double g=hash2(k*7+i/4,x),a=hash2(i,k+int(y)),z=hash2(i,x);
 V glass=V{13,26,47}+V{34,54,77}*((.18+.82*strip)*(.41+.59*z)*(.43+s));
 if(style==3)glass=V{67,35,22}+V{123,64,16}*(.5*z+.3*s);
 if(style==1)glass=glass+V{0,14,22}*pow(s,3);
 V lamp=g>.76?V{161,217,255}:V{362,214+63*z,117};
 bool lit=(glow*.52+g*.39+a*.09>.556||k<6);
 V window=lit?glass*.42+lamp*((.28+.72*a)*(.48+g*.58)):glass;
 V row=(style==2||style==4)?V{138,202,234}:(style==3?V{233,124,39}:V{51,84,108});
 if(k==floors-1||k%22==0)row=row*2.15;
 auto panel=[&](double u,double v){return (p+(r-p)*u)*(1-v)+(l+(t-l)*u)*v;};
 q(p-N*.13,r-N*.13,t-N*.13,l-N*.13,glass*.51);
 q(panel(.065,.13),panel(.944,.13),panel(.944,.85),panel(.065,.85),window);
 q(panel(0,.88),panel(1,.88),t,l,row);
 if(lit)q(panel(.06,.68)+N*.023,panel(.95,.68)+N*.023,panel(.95,.82)+N*.023,panel(.06,.82)+N*.023,lamp*(.76+1.2*a));
 if((i+n/8)%(n/4)==0|| (style==1&&i%24==0))
 tube(p,l,style==2?.82:.27,style==3?gold:V{200,298,367});
 if(k==floors-1&&i%18==0)dot3(l+up*.9,1.7,{1290,25,11});
 }}
}
void city(){
 panorama();skyline();
 skyscraper(-142,587,231,32,4,.34);
 skyscraper(-66,574,372,45,1,.6);
 skyscraper(7,564,242,36,1,-.38);
 skyscraper(91,589,339,33,3,.32);
 skyscraper(162,509,292,31,4,.28);
 skyscraper(-121,458,253,26,0,.2);
 skyscraper(-26,430,246,29,2,.17);
 skyscraper(61,453,201,27,0,-.2);
 skyscraper(-317,256,274,33,4,.25);
 skyscraper(-361,122,326,38,1,.56);
 skyscraper(259,199,264,37,0,.49);
}
State lead;
void track(){
 for(int i=-96;i<2080;i++){
 double y=i*.125;
 auto P=[&](double u,double t){double b=max(0.,abs(u)-2.15);
 return V{X(t)+u,t,Z(t)+min(.68,b*b*.57)+(.014+.055*b)*(sin(2*t+u*5)+.46*cos(4*t-u*3))};};
 for(int j=-30;j<30;j++){
 double u=j*.125;V p=P(u,y),a=P(u+.125,y),b=P(u,y+.125),c=P(u+.125,y+.125);
 double k=.92+.044*sin(u*4+y)+.009*rr()-.14*exp(-pow(abs(u)-2.3,2)*2);
 V light{126,75,27};
 double shadow=exp(-pow(u/.69,2)-pow((y-lead.y+.12)/1.21,2))*exp(-.51*max(0.,lead.z-Z(lead.y)));
 k*=1-.56*shadow;k*=.89+.10*noise(y*.63,u*2.7)+.09*noise(y*4,u*6);
 q(p,a,c,b,snow*k+light*(exp(-.51*pow(abs(u)-3,2))*(.36+.24*cos(y*pi/3))));
 }
 if(i%4)continue;
 for(int d:{-1,1}){
 for(double t:{-.32,.32}){
 V p=P(t,y)+up*.021,b=P(t,y+.5)+up*.021;
 q(p,b,b+ex*.036,p+ex*.036,snow*.69);}
 V o=P(3.54*d,y),next=P(3.54*d,y+.5);
 for(int j=0;j<5;j++){
 double l=rr()*.15;V g=o+V{d*(rr()*.21-.06),rr()*.5,l*.25};
 ball(g,.28+l,.46+l,.08+l,snow*(.68+.36*rr()));}
 tube(o+up*.26,next+up*.26,.023,warm);
 if(i%16==0){
 tube(o-up*.36,o+up*.34,.032,ink);
 dot3(o+up*.30,.085,gold*3);}
 q(o,next,next-up*1.4,o-up*1.4,ink);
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
 if(me&&T<=8.1&&(T<4.8||T>=7.0))continue;
 V shoulder=P(.258*d,.051,.99),hand=P(.326*d,.211,.506);
 for(int j=0;j<6;j++)orb(shoulder+(hand-shoulder)*(j*.156),a*.105,b*.119,c*.125,(me?V{21,49,61}:V{181,19,8})*(.85+.09*(j%2)),18);
 E(.32*d,.214,.493,.094,.126,.118,ink);
 }
 if(!me||T>8.1||(T>=4.8&&T<7.0)){
 for(int i=0;i<6;i++)E(.04*sin(s.y*.1),-.061+i*.026,.57+i*.09,.313-.006*i,.22,.11,(me?V{21,49,61}:V{179,22,10})*(.89+.06*(i%2)));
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
 cam={-142+T*73,-91+67*T,235-T*70};
 target={-5,512,-87+22*T};
 f=1620;roll=-.048+.036*T;
 }else if(shot==2){
 double k=(T-4.8)/2.2;
 cam=p+V{8.8*cos(1.48*k),-6.8-4.9*sin(1.48*k),6.7-4.9*k};
 target=p+up*1.16;f=1540;roll=-.095+.14*k;
 }else{
 double bump=T<7?0:exp(-max(0.,T-7.45)*9)*sin(max(0.,T-7.45)*33)*.135;
 cam=place(m)+up*(1.13+.012*sin(t*34)-bump)-V{dx(m.y),1,0}.unit()*.22;
 target=p+up*(1.18+.16*sin(t*2)+max(0.,T-7.8)*.49);
 if(T>8.1){
 double r=(T-8.1)/1.9;r=.33+.67*r*(2-r);
 cam=cam+V{4*r,-8*r,6.6*r};
 target=p+up*(1.45+1.1*r);
 }
 f=shot==3?1070:1030;roll=.072*sin(.074*m.y)+.009*sin(t*15)+bump*.22;
 }
 F=(target-cam).unit();R=F.cross(up).unit();U=R.cross(F);
 R=R*cos(roll)+U*sin(roll);U=R.cross(F);
 lead=s;city();
 rng.seed(372);
 if(shot)track();
 if(shot!=0){sled(s,false);sled(m,true);}
 rng.seed(29);
 for(int i=0;i<24000;i++){
 V z={rr()*42-21,fmod(rr()*200+200-T*2,200.),fmod(rr()*72+72-T*2.35,72.)};
 z.x+=.6*sin(i+T);
 dot3(z,.01+.023*rr(),snow*(.21+.53*rr()));}
 for(int j=0;j<6;j++){
 double dt=T-(j*.37+7.82);
 if(!shot)continue;
 if(dt<0||dt>1.55)continue;
 rng.seed(99+j);
 V o{double((j%2?1:-1)*(9+j*2)),367.,double(37+19*(j%3))};
 if(!shot)o.z+=22;
 for(int k=0;k<144;k++){
 V dir=V{rr()-.5,rr()-.5,rr()-.5}.unit()*(17+rr()*17);
 for(int l=0;l<10;l++){double d=dt*(1-.017*l);
 dot3(o+dir*(1-exp(-1.6*d))-up*(5*d*d),.41,(j%2?gold:V{555,117,65})*((1-dt/1.6)*(1-l*.089)));}}}
 rng.seed(453);
 if(shot)for(int j=0;j<1300;j++){
 double l=fmod(rr()+t*2,1.),d=rr()>.5?1:-1;
 V pt=p+V{d*(.27+l*rr()*.8),-.42-l*2.7,l*(1-l)*rr()*2};
 if(!s.air)dot3(pt,.004+rr()*.018,snow*(1-l)*.27);
 }
 string cmd="/usr/bin/python3 sled/finish.py "+to_string(frame);
 FILE *out=popen(cmd.c_str(),"w");if(!out)return 2;
 for(int j=0;j<H;j++){
 unsigned short row[W*3];
 for(int i=0;i<W;i++){
 V c=buf[j][i];
 if(depth[j][i]>.06){
 double b=hash2(i,j)-.5;
 c=c*(1+.085*b);
 }
 row[3*i]=c.x;row[3*i+1]=c.y;row[3*i+2]=c.z;}
 fwrite(row,2,W*3,out);}
 return pclose(out)!=0;
}