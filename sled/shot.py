import bpy as b, math, random, os
from math import *
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=6
s.cycles.max_bounces=0
s.cycles.use_denoising=True
s.render.resolution_x=360
s.render.resolution_y=640
s.render.resolution_percentage=100
s.render.fps=30
s.frame_end=150
s.render.use_persistent_data=True
s.world=b.data.worlds.new("Blue hour")
s.world.color=(.075,.115,.21)
random.seed(26)
R=random.uniform
def mat(name,c,p=0):
 m=b.data.materials.new(name)
 m.diffuse_color=(*c,1)
 if p:
  m.use_nodes=True
  n=m.node_tree
  e=n.nodes.new('ShaderNodeEmission')
  e.inputs[0].default_value=(*c,1)
  e.inputs[1].default_value=p
  n.links.new(e.outputs[0],n.nodes['Material Output'].inputs[0])
  if hasattr(m.cycles,'emission_sampling'):m.cycles.emission_sampling='NONE'
  elif hasattr(m.cycles,'sample_as_light'):m.cycles.sample_as_light=False
 return m
snow=mat('Powder',(.83,.91,1))
ice=mat('Tracks',(.52,.65,.82))
dark=mat('Rubber',(.013,.018,.026))
navy=mat('Wool',(.023,.055,.12))
red=mat('Down',(.94,.025,.014))
wood=mat('Birch',(.52,.19,.04))
steel=mat('Rails',(.13,.16,.22))
fir=mat('Fir',(.015,.092,.075))
gold=mat('Bulbs',(1,.43,.09),6)
glass=[mat('Light',c,p) for c,p in [((1,.52,.17),2),((1,.32,.08),1.3),((.65,.83,1),1.1),((1,.75,.43),3)]]
walls=[mat('Concrete',(v*.84,v*.91,v)) for v in [.12,.2,.29,.43]]
def link(name,d=None,parent=None):
 o=b.data.objects.new(name,d)
 s.collection.objects.link(o)
 o.parent=parent
 return o
def mesh(name,v,f,m):
 d=b.data.meshes.new(name)
 d.from_pydata(v,[],f)
 d.materials.append(m)
 d.update()
 return link(name,d)
b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10)
ball=b.context.object
for p in ball.data.polygons:p.use_smooth=True
b.ops.mesh.primitive_cube_add()
cube=b.context.object
cache={}
def shape(m,pos,scale,parent=None,round=True):
 k=(m,round)
 if k not in cache:
  d=(ball if round else cube).data.copy()
  d.materials.clear()
  d.materials.append(m)
  cache[k]=d
 o=link(m.name,cache[k],parent)
 o.location=pos
 o.scale=scale
 return o
ball.hide_render=cube.hide_render=True
def light(pos,p,c,r):
 d=b.data.lights.new('Light','POINT')
 d.energy=p
 d.color=c
 d.shadow_soft_size=r
 o=link('Light',d)
 o.location=pos
 return o
sun=light((0,0,45),4.2,(.66,.78,1),1)
sun.data.type='SUN'
sun.data.energy=2.7
fill=light((0,0,20),1,(.58,.74,1),1)
fill.data.type='SUN'
fill.data.use_shadow=False
fill.data.energy=1.65
fill.rotation_euler=(.65,0,0)
sun.data.angle=.13
sun.rotation_euler=(.32,-.45,.2)
def z(y):return -.36*y-9*(1+tanh((y-39)/10))
def x(y):return 4*sin(y*.085)+1.4*sin(y*.155)
# Batch architecture by material
batch={}
def box(m,X,Y,Z,a,w,h):
 v,f=batch.setdefault(m,([],[]))
 i=len(v)
 v.extend((X+A*a,Y+B*w,Z+C*h) for C in [-1,1] for A,B in [(-1,-1),(1,-1),(1,1),(-1,1)])
 f.extend(tuple(i+j for j in q) for q in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
for side in [-1,1]:
 for j in range(7):
  y=j*23+4
  X=side*R(12,18)
  top=R(5,37)
  box(random.choice(walls),X+side*7,y,(top-90)/2,7,10,(top+90)/2)
  for k in range(int((top+90)/3)):
   H=top-1.6-3*k
   box(steel,X-side*.05,y,H-1.36,.1,10,.065)
   for a in range(8):
    Y=y-8.75+a*2.5
    m=random.choice(glass) if R(0,1)<.47 else dark
    box(m,X-side*.12,Y,H,.04,.84,.89)
    box(steel,X-side*.18,Y,H,.035,.045,.91)
    if a%4==0:
     box(steel,X-side*.57,Y,H-.77,.58,1.19,.43)
     box(snow,X-side*.6,Y,H-.31,.62,1.21,.04)
   for a in range(5):
    box(random.choice(glass) if R(0,1)<.48 else dark,X+side*(1.6+a*2.65),y-10.04,H,.91,.05,.85)
for j in range(23):
 X=R(-85,85)
 Y=R(158,220)
 H=R(12,75)
 box(random.choice(walls),X,Y,H/2-50,7,7,H/2+50)
 for k in range(int((100+H)/3)):
  for a in range(5):
   if R(0,1)<.52:box(random.choice(glass),X+a*2.6-5,Y-7.1,H-2-3*k,.8,.1,.76)
# Snow ribbon
v=[];f=[]
for i in range(601):
 y=i*.25-5
 for j in range(65):
  u=(j-32)*.22
  h=max(0,abs(u)-2.15)
  v.append((x(y)+u,y,z(y)+min(1.7,h**1.6*.46)+R(-1,1)*(.012+.085*h)))
  a=len(v)-1
  if i*j:f.append((a-66,a-65,a,a-1))
road=mesh('Run',v,f,snow)
for p in road.data.polygons:p.use_smooth=True
for side in (-1,1):
 for j in range(100):
  y=j*1.35
  X=x(y)+side*R(3.2,4.2)
  H=z(y)
  shape(snow,(X,y,H+.25),(R(.65,1.25),1.25,R(.55,1.18)))
  shape(gold,(x(y)+side*2.94,y,H+.72),(.065,)*3)
  if j%7==2:
   light((x(y)+side*2.7,y,H+1.25),110,(1,.35,.075),.62)
   for k in range(5):
    r=1.36-.21*k
    for m,d in [(fir,0),(snow,.19)]:
     b.ops.mesh.primitive_cone_add(vertices=13,radius1=r*(.9 if d else 1),depth=1.9,location=(X,y,H+1.8+.65*k+d))
     b.context.object.data.materials.append(m)
    for l in range(8):
     t=l*pi/4+k
     shape(gold,(X+r*cos(t),y+r*sin(t),H+.89+.65*k),(.045,)*3)
for m,(v,f) in batch.items():mesh('Blocks',v,f,m)
friend=link('Rider')
rig=link('POV')
for body in (friend,rig):
 for side in (-1,1):
  shape(steel,(side*.24,.08,.07),(.022,.62,.028),body,False)
  for y in (-.31,.38):shape(red,(side*.24,y,.17),(.024,.024,.13),body,False)
  shape(red,(side*.24,.67,.16),(.025,.16,.025),body,False).rotation_euler.x=.85
 for i in range(6):shape(wood,(0,i*.145-.39,.31),(.28,.067,.033),body,False)
for side in [-1,1]:
 shape(navy,(side*.21,.19,.55),(.148,.32,.16),friend)
 shape(dark,(side*.25,.48,.33),(.12,.21,.143),friend)
 shape(red,(side*.302,.035,.765),(.112,.147,.31),friend).rotation_euler.x=.36
 shape(dark,(side*.318,.14,.49),(.09,.115,.115),friend)
 shape(navy,(side*.225,.54,.43),(.149,.51,.144),rig).rotation_euler.x=-.19
 shape(dark,(side*.23,.966,.36),(.134,.205,.135),rig).rotation_euler.x=.83
 shape(steel,(side*.23,1.02,.34),(.136,.205,.042),rig).rotation_euler.x=1.02
 for j in range(4):shape(steel,(side*.23,.848+j*.022,.366+j*.028),(.082,.01,.009),rig)
 for j in range(60):
  a=R(-.094,.094)
  shape(snow,(side*.23+a,R(.89,.99),.541-a*a*7),(.012,.017,.007),rig)
for j in range(5):shape(red,(0,-.045+j*.022,.54+j*.114),(.312+.023*sin(j*.8),.215,.107),friend)
shape(red,(0,-.095,1.053),(.263,.186,.121),friend)
shape(navy,(0,.053,1.21),(.163,.157,.206),friend)
shape(navy,(0,.053,1.225),(.179,.171,.071),friend)
shape(navy,(0,.05,1.428),(.062,)*3,friend)
cam=link('Eyes',b.data.cameras.new('Wide'),rig)
s.camera=cam
cam.data.lens=15
cam.data.clip_start=.025
cam.location=(0,-.16,1.08)
def place(o,y,offset):
 dx=(x(y+.2)-x(y-.2))/.4
 dz=(z(y+.2)-z(y-.2))/.4
 o.location=(x(y)+offset,y,z(y)+.045)
 o.rotation_euler=(atan2(dz,hypot(1,dx)),.09*sin(.085*y),-atan(dx))
# Integrate along the slope and normalize the timing
path=[0.]
for i in range(1400):
 y=path[-1]
 path.append(y+.005*sqrt(121-16*z(y))/sqrt(1+((x(y+.05)-x(y))/.05)**2+((z(y+.05)-z(y))/.05)**2))
end=next(i for i,v in enumerate(path) if v>=80)
for frame in range(1,151):
 t=(frame-1)/30
 i=round((frame-1)*end/149)
 y=path[i]
 place(rig,y,0)
 place(friend,path[i+29]+2.25,.32*sin(t*2.7))
 cam.rotation_euler=(radians(80)+.009*sin(t*14),.015*sin(t*4),.075*sin(y*.085))
 cam.location.z=1.08+.012*sin(t*21)
 s.render.filepath=os.path.abspath('frames/%04d.png'%frame)
 try:
  b.ops.render.render(write_still=True)
 except RuntimeError as err:
  if 'denois' not in str(err).lower():raise
  s.cycles.use_denoising=False
  b.ops.render.render(write_still=True)
 if frame in [1,80,149]:print('Frame',frame,flush=True)
