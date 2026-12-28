# Keep the film project directory out of Blender's add-on search path.
import sys, os
sys.path[:] = [p for p in sys.path if os.path.abspath(p) != os.path.dirname(os.path.abspath(__file__))]
import bpy as b, sys, os, numpy as np, math, random, time
from math import sin,cos,pi,radians
from mathutils import Vector
from pathlib import Path
random.seed(719)
base=Path('site')
out=Path('out')
out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.device='CPU'
sc.cycles.samples=6
sc.cycles.use_denoising=True
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=1
sc.cycles.glossy_bounces=2
sc.cycles.transmission_bounces=2
sc.cycles.sample_clamp_indirect=3.0
sc.cycles.use_adaptive_sampling=False
sc.render.use_persistent_data=True
sc.render.resolution_percentage=100
proof=sys.argv[-1]=='proof'
sc.render.resolution_x,sc.render.resolution_y=(640,360) if proof else (1600,900)
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=96
sc.render.fps=24
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=b.data.worlds.new('Nightfall')
sc.world.use_nodes=True
sky=sc.world.node_tree.nodes.get('Background')
sc.use_nodes=True
tree=sc.node_tree
tree.nodes.clear()
rl=tree.nodes.new('CompositorNodeRLayers')
glare=tree.nodes.new('CompositorNodeGlare')
glare.glare_type='FOG_GLOW'
glare.quality='HIGH'
glare.threshold=1.28
glare.size=7 if proof else 8
glare.mix=-.57
tree.links.new(rl.outputs['Image'],glare.inputs['Image'])
tree.links.new(glare.outputs['Image'],tree.nodes.new('CompositorNodeComposite').inputs['Image'])
def cv(p):return Vector((p[0],p[2],p[1]))
def obj(name,data):
 o=b.data.objects.new(name,data)
 sc.collection.objects.link(o)
 return o
cam=obj('Lens',b.data.cameras.new('KODA'))
sc.camera=cam
cam.data.clip_start=.025
cam.data.clip_end=160
cam.data.dof.use_dof=True
cam.data.dof.aperture_blades=9
def lens(p,target,wide,ap=2.8,focus=None,roll=0):
 cam.location=cv(p)
 cam.rotation_euler=(cv(target)-cv(p)).to_track_quat('-Z','Y').to_euler()
 cam.rotation_euler.rotate_axis('Z',roll)
 cam.data.angle=radians(wide)
 cam.data.dof.focus_distance=focus or (cv(target)-cv(p)).length
 cam.data.dof.aperture_fstop=ap
def light(p,c,power,size=.25,target=None):
 L=b.data.lights.new('practical','POINT' if not target else 'AREA')
 L.energy=power
 L.color=c
 node=obj('practical',L)
 node.location=cv(p)
 if target:
  L.shape='DISK'
  L.size=size
  node.rotation_euler=(cv(target)-cv(p)).to_track_quat('-Z','Y').to_euler()
 else:L.shadow_soft_size=size
 return node
def plain(name,c,power=0,rough=.44,metal=.0):
 m=b.data.materials.new(name)
 m.use_nodes=True
 ps=m.node_tree.nodes['Principled BSDF']
 ps.inputs['Roughness'].default_value=rough
 ps.inputs['Metallic'].default_value=metal
 ps.inputs['Base Color'].default_value=(*c,1)
 if power:
  ps.inputs['Emission Color'].default_value=(*c,1)
  ps.inputs['Emission Strength'].default_value=power
  m.cycles.emission_sampling='NONE'
 return m
def text(s,p,height,c,rot=0,bold=True,power=2,spacing=1.06):
 f=b.data.curves.new('sign','FONT')
 font='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf'
 if os.path.isfile(font):f.font=b.data.fonts.load(font,check_existing=True)
 f.body=s
 f.size=height
 f.align_x='CENTER'
 f.align_y='CENTER'
 f.extrude=.002
 f.bevel_depth=.0007
 f.space_character=spacing
 f.materials.append(plain('letters',c,power))
 o=obj(s,f)
 o.location=cv(p)
 o.rotation_euler=(pi/2,0,rot)
 return o
def mix(a,c,u):return a+(c-a)*u
def lerp(a,c,u):return [mix(x,y,u) for x,y in zip(a,c)]
def smooth(x):
 x=min(1,max(x,0))
 return x*x*(3-2*x)
atlas=b.data.images.load(str((base/'atlas.png').absolute()))
bank={}
def surface(k):
 if k in bank:return bank[k]
 m=plain('mat%02d'%k,(.18,.16,.17))
 bank[k]=m
 nd=m.node_tree.nodes
 link=m.node_tree.links.new
 def n(s):return nd.new('ShaderNode'+s)
 ps=nd['Principled BSDF']
 vc=n('VertexColor')
 vc.layer_name='Tint'
 color=vc.outputs[0]
 if k in [21,22,23,24,28,29,32]:
  image=n('TexImage')
  image.image=atlas
  link(n('TexCoord').outputs['UV'],image.inputs[0])
  mod=n('MixRGB')
  mod.blend_type='MULTIPLY'
  mod.inputs[0].default_value=1
  link(image.outputs[0],mod.inputs[1]);link(color,mod.inputs[2])
  color=mod.outputs[0]
 link(color,ps.inputs['Base Color'])
 if k in [27,29,32,48,49]:
  link(color,ps.inputs['Emission Color'])
  ps.inputs['Emission Strength'].default_value={27:4.7,29:2.05,32:1.55,48:1.62,49:7.8}[k]
  m.cycles.emission_sampling='NONE'
 if k in [26,45]:
  ps.inputs['Metallic'].default_value=.79
  ps.inputs['Roughness'].default_value=.225
 if k in [25,41,42,37,43,44,21,22,24,35,23]:
  coord=n('TexCoord').outputs['Object']
  noise=n('TexNoise')
  link(coord,noise.inputs[0])
  noise.inputs['Scale'].default_value={41:59,24:90,43:98,37:150,22:170,23:8}.get(k,39)
  noise.inputs['Detail'].default_value=3
  bump=n('Bump')
  bump.inputs['Strength'].default_value=.43 if k==41 else .30
  bump.inputs['Distance'].default_value=.006 if k==41 else .003
  link(noise.outputs[0],bump.inputs['Height'])
  link(bump.outputs[0],ps.inputs['Normal'])
  if k==41:
   puddle=n('TexNoise')
   link(coord,puddle.inputs[0])
   puddle.inputs['Scale'].default_value=1.8
   puddle.inputs['Detail'].default_value=6
   rough=n('MapRange')
   for j,a in enumerate((.33,.68,.054,.336),1):rough.inputs[j].default_value=a
   link(puddle.outputs[0],rough.inputs[0])
   link(rough.outputs[0],ps.inputs['Roughness'])
   ps.inputs['Coat Weight'].default_value=.64
   ps.inputs['Coat Roughness'].default_value=.122
   ps.inputs['Metallic'].default_value=.23
  if k==42:
   xyz=n('SeparateXYZ');link(coord,xyz.inputs[0])
   xy=n('CombineXYZ');link(xyz.outputs[0],xy.inputs[0]);link(xyz.outputs[2],xy.inputs[1])
   brick=n('TexBrick');link(xy.outputs[0],brick.inputs[0])
   brick.inputs['Scale'].default_value=2.1
   brick.inputs['Mortar Size'].default_value=.009
   brick.inputs['Row Height'].default_value=.197
   brick.inputs['Color1'].default_value=(.94,.88,.84,1)
   brick.inputs['Color2'].default_value=(.56,.55,.49,1)
   brick.inputs['Mortar'].default_value=(.36,.35,.33,1)
   shade=n('MixRGB');shade.blend_type='MULTIPLY';shade.inputs[0].default_value=1
   link(color,shade.inputs[1]);link(brick.outputs[0],shade.inputs[2])
   link(shade.outputs[0],ps.inputs['Base Color'])
   link(brick.outputs[0],bump.inputs['Height'])
   bump.inputs['Distance'].default_value=.022
 if k in [30,33]:
  ps.inputs['Transmission Weight'].default_value=.87
  ps.inputs['Roughness'].default_value=.1
 if 50<=k<=58:
  ps.inputs['Roughness'].default_value={50:.211,51:.48,52:.62,53:.32,54:.115,55:.61,56:.398,57:.481,58:.273}[k]
  if k in (50,54,58):
   ps.inputs['Metallic'].default_value=.92 if k==50 else .55
   ps.inputs['Coat Weight'].default_value=.66
   ps.inputs['Coat Roughness'].default_value=.084
  if k in (51,56):
   ps.inputs['Subsurface Weight'].default_value=.064
   ps.inputs['Subsurface Scale'].default_value=.004
  if k in (52,55,57):
   ps.inputs['Sheen Weight'].default_value=.24 if k!=57 else .07
   tex=n('TexNoise');link(n('TexCoord').outputs['Generated'],tex.inputs[0])
   tex.inputs['Scale'].default_value=475 if k!=57 else 324
   tex.inputs['Detail'].default_value=2
   bp=n('Bump')
   bp.inputs['Distance'].default_value=.001
   bp.inputs['Strength'].default_value=.48
   link(tex.outputs[0],bp.inputs['Height']);link(bp.outputs[0],ps.inputs['Normal'])
 if 40<=k<50:
  path=n('LightPath')
  depth=n('MapRange')
  for j,q in enumerate((6,66,0,.92),1):depth.inputs[j].default_value=q
  link(path.outputs['Ray Length'],depth.inputs[0])
  mist=n('Emission');mist.inputs[0].default_value=(.079,.145,.218,1)
  fog=n('MixShader')
  link(depth.outputs[0],fog.inputs[0]);link(ps.outputs[0],fog.inputs[1]);link(mist.outputs[0],fog.inputs[2])
  link(fog.outputs[0],nd['Material Output'].inputs[0])
 return m
def geometry(name):
 p=base/(str(name)+'.bin')
 if not p.exists():return None
 a=np.fromfile(p,dtype=np.float32).reshape(-1,3,10)
 a=a[np.isfinite(a).all((1,2))]
 k=a[:,0,5].astype(np.int32)
 a=a[(k!=31)&(k!=33)]
 if not len(a):return None
 a=a.reshape(-1,10)
 v=a[:,[0,2,1]].copy()
 mid=a[:,5].astype(np.int32)
 uv=a[:,3:5].copy()
 col=np.clip(a[:,7:10],0,1.35)
 for j in (21,22,23,24):
  flag=mid==j
  if not np.any(flag):continue
  # The atlas contains four repeating surfaces in the top left quadrant.
  coords=v[flag,:2] if j in [21,24] else uv[flag]
  uv[flag]=(.25*((j-21)%2),.75-.25*((j-21)//2))+.25*(.023+.954*np.clip(coords/([3.5,4.2] if j==21 else [7,6]) if j in [21,24] else coords,0,1))
  if j==21:uv[flag]=(.006,.756)+.236*(coords-[13.79,0])/[3.31,4.04]
  if j==24:
   section=np.where(coords[:,0]<6.3,0,np.where(coords[:,0]<13.5,7.14,17.582))
   uv[flag]=(.256,.506)+.236*np.clip((coords-np.stack([section,np.zeros_like(section)],axis=1))/[6.28,5.7],0,1)
  if j==22:col[flag]=np.minimum(1.35,col[flag]*1.61)
 rgba=np.ones((len(a),4),dtype='f')
 rgba[:,:3]=np.power(col,1.86)
 m=b.data.meshes.new('room')
 size=len(v)
 m.vertices.add(size);m.vertices.foreach_set('co',v.ravel())
 corners=np.arange(size,dtype='i')
 smooth_mask=(mid>=51)&(mid<=58)
 if smooth_mask.any():
  take=np.flatnonzero(smooth_mask)
  _,ix,inv=np.unique(np.column_stack((v[take],mid[take])),axis=0,return_index=True,return_inverse=True)
  corners[take]=take[ix[inv]]
 m.loops.add(size);m.loops.foreach_set('vertex_index',corners)
 m.polygons.add(size//3);m.polygons.foreach_set('loop_start',np.arange(0,size,3,dtype='i'))
 m.update()
 tint=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
 tint.data.foreach_set('color',rgba.ravel())
 uvs=m.uv_layers.new(name='UVMap')
 uvs.data.foreach_set('uv',uv.ravel())
 kinds,indices=np.unique(mid[::3],return_inverse=True)
 for j in kinds:m.materials.append(surface(int(j)))
 m.polygons.foreach_set('material_index',indices.astype('i').ravel())
 m.polygons.foreach_set('use_smooth',smooth_mask[::3].copy())
 m.update()
 return obj('set '+str(name),m)

warm=(1,.335,.078)
cream=(1,.677,.392)
ice=(.14,.48,1)
cyan=(.175,.89,1)
pink=(1,.012,.287)
red=(1,.022,.005)
violet=(.43,.052,1)
def build(id):
 for o in list(sc.objects):
  if o!=cam:b.data.objects.remove(o,do_unlink=True)
 geometry('base'+str(id))
 for j in {3:[0,4],4:[0,1,4],5:[3,4],7:[2,4],8:[1,4],9:[1,4]}.get(id,[]):geometry(j)
 sky.inputs[0].default_value=(.046,.098,.198,1) if id<3 else (.028,.02,.046,1)
 sky.inputs[1].default_value=.55 if id<3 else .22
 sc.view_settings.exposure=[.38,.49,.09,.06,.02,.15,.23,.05,.27,.25,-.2][id]
 if id<2:
  global headlamp
  headlamp=light((-7.3,.81,26),cream,306,.39)
  light((-5,15,12),(.25,.55,1),1900,10,(0,0,9))
  for j in range(5):light((-1.87,3.911,4.96+j*12),cream,310,.27)
  for j in range(4):light((-3.5,.57,3.01+j*7.4),red,23,.32)
  light((-6,.85,12),red,70,.36)
  light((4,2.1,14.4),warm,170,.62)
  if id==0:
   light((1.42,2.49,1.15),red,74,.45)
   light((-.4,.73,-3.39),cream,62,.44)
   light((-.27,2.46,4.72),cyan,28,.32)
   text('ПЕРОВО',(-.41,2.18,4.938),.397,(.97,.944,.85),power=3)
  else:
   light((-2.3,.24,7.61),warm,46,.4)
   light((3.83,6.1,7.5),ice,195,3,(1,0,9))
 if id==0:
  text('6',(1.47,1.805,1.36),.476,(1,.55,.09),power=4)
 if id==2:
  text('МЕТАЛЛУРГОВ',(1.48,2.339,-.28),.162,(.95,.968,1),power=1.48)
  text('5',(1.48,2.14,-.28),.321,(.95,.97,1),power=1.7)
  text('KODA',(.02,1.52,3.848),.274,(1,.9,.72),power=2,spacing=1.21)
  light((0,2.502,-.741),warm,104,.24)
  light((-.3,2.174,1.936),cream,92,.3)
  light((-2,2.81,-3),ice,100,2.7,(0,1,0))
 if id==3:
  light((-1.49,3.6,-2.62),cream,85,.48)
  light((-1.95,2.26,.09),cream,69,.31)
  light((-1.21,.69,.65),violet,32,.31)
 if id==4:
  light((4.41,1.72,1.89),(.19,.62,1),19,.47,(3.82,1.6,1.54))
  light((3.45,1.939,.839),cream,7,.54,(3.81,1.57,1.51))
  light((2.44,1.68,3.583),cyan,36,.48)
  light((.437,1.923,2.315),warm,71,.34)
  light((2.981,2.33,1.668),cream,62,1.83,(1.6,.68,2.53))
  light((5.538,1.52,2.742),warm,37,.58)
  light((3.82,1.94,.274),violet,21,.58)
  light((4.25,1.483,2.36),warm,55,.45)
 if id==5:
  light((19.24,1.76,2.22),warm,40,.44)
  light((19.16,1.211,4.027),red,24,.4)
  light((18.442,1.24,1.58),violet,36,.58)
 if id==6:
  for i,s in enumerate(['ПЕРОВО    /    02:17','Город стих.','Только бит и ливень.','Я спускаюсь ниже,','чтобы стать слышнее.','','KODA    •    TAKE  01']):
   if not s:continue
   page=text(s,(-.109,.807,.387-.034*i),.0165 if i!=0 else .019,(.028,.018,.014),power=0,bold=i in (0,6))
   page.rotation_euler=(0,0,.023*sin(i*6.92))
   page.data.extrude=.00003
   page.data.bevel_depth=.00001
   page.data.shear=.21
  light((.612,1.39,.773),violet,28,.43)
  light((-.464,1.367,.11),warm,21,.36)
 if id==7:
  light((15.223,2.28,1.893),cream,47,.65)
  light((16.712,1.571,.55),red,60,.34)
  light((14.526,1.359,3.614),ice,48,.5)
  light((16.66,1.21,3.28),warm,43,.52)
 if id in (8,9):
  light((9.633,1.86,1.578),(.06,.43,1),17,.38,(9.86,1.58,.95))
  light((10.226,1.919,.621),(1,.361,.182),4.8,.427,(9.83,1.56,.95))
  light((10.493,1.457,1.178),(.74,.058,1),3,.25,(10,1.6,.956))
  light((9.51,1.251,.569),(.118,.23,1),4.7,.3,(9.88,1.5,.96))
  for x in [8.14,10.94,12.27]:
   light((x,2.304,.356),ice,32,.52)
   light((x,2.272,3.71),violet,37,.58)
  light((11.263,.491,2.394),pink,48,.28)
  light((10.721,1.517,.718),(.024,.215,1),43,.29)
  light((8.69,1.913,3.38),warm,42,.37)
  light((9.128,2.238,2.306),pink,50,.72)
  light((10.62,1.963,1.584),(.75,.032,1),39,.27)
  light((9.64,1.995,.735),(.827,.453,1),8,.28)
  light((8,.98,1.27),violet,22,.55)
 if id==10:
  text('KODA VIBE',(0,.893,1.19),.556,(1,.939,.804),power=3,spacing=1.19)
  text('KODA MUSIC    /    ПЕРОВО    /    МЕТАЛЛУРГОВ 5',(0,.455,1.19),.107,(1,.34,.087),power=2,spacing=1.4)
def camera(id,t,u):
 s=smooth(u)
 bob=.028*sin(t*12)
 if id<2:headlamp.location=cv((-7.3,.746,42.71-t*5.68))
 if id==0:
  z=-4.475+u*5.774
  y=1.447+min(0,.51*z)+bob
  lens((.044*sin(6*t),y,z),(.332+u*.88,y+2.64-2.148*s+.31*sin(u*pi),z+5.1),86-8*s,1.7,5-2*u,.009*sin(t*6))
 if id==1:
  lens((.093*sin(t*5.8),1.515+bob,1.64+u*7.151),(-.58+1.57*s,1.13+.42*s,8.35+u*7.151),75,1.3,4.7+4*s,.013*sin(t*5.8))
 if id==2:
  lens(lerp((-1.46,1.67,-4.76),(-.08,1.41,-.19),u),(.19,1.782-.61*u,.32+u*.61),74,1.94,max(.66,4.56-4.1*u))
 if id==3:
  z=-3.78+u*3.743
  lens((-1.642,1.43+max(0,-z-1.7)*.742+bob,z),(-1.718+.847*s,1.02,.656),84,2,2.08)
 if id==4:
  v=smooth((u-.22)*1.58)
  lens(lerp((1.38,1.349,.653),(3.723,1.477,.567),s),(2.39+1.438*v,1.392+.057*v,3.575-2.037*v),79-13*v,1.64,3.025-2.112*v,.009*sin(u*6))
 if id==5:
  k=smooth(min(1,u*1.65))
  lens(lerp((18.433,1.794,2.395),(18.661,1.197,2.421),k),(19.54,1.599-.7*k,2.827),61,1.68,.862)
 if id==6:
  lens((-.235+.228*u,1.233,-.098),(-.079+.158*u,.805,.303),45,2.7,.609-.039*u,-.052)
 if id==7:
  lens(lerp((14.57,1.59,1.092),(14.987,1.311,1.738),s),(15.701,1.141,3.414),78-9*u,2,2.17)
 if id==8:
  lens(lerp((8.15,1.327,2.623),(9.196,1.515,2.37),u),(10.953-.837*s,1.344+.187*s,1.38-.24*s),77-18*s,1.83,3.19-1.642*s,-.013*sin(pi*u))
 if id==9:
  lens(lerp((9.698,1.464,.162),(10.178,1.68,.271),u),(10.079-.061*s,1.578+.033*s,.967),60-4*s,1.82,.978-.232*s,.018-.031*u)
 if id==10:lens((0,1.272,-2.547-.572*u),(0,1.272,1.23),63,3.2,4)
starts=[0,90,180,234,288,360,414,468,504,576,648,720]
for shot in (range(11) if proof else [int(sys.argv[-1])]):
 build(shot)
 a,z=starts[shot:shot+2]
 cam.animation_data_clear()
 if not proof:
  if hasattr(sc.render,"use_motion_blur"):sc.render.use_motion_blur=True
  if hasattr(sc.render,"motion_blur_shutter"):sc.render.motion_blur_shutter=.29
  for key in range(a,z):
   camera(shot,key/24,(key-a)/(z-a))
   cam.keyframe_insert(data_path='location',frame=key+1)
   cam.keyframe_insert(data_path='rotation_euler',frame=key+1)
 part,count=int(os.environ.get("PART","0")),int(os.environ.get("PARTS","1"))
 assert 0<=part<count
 first,last=a+(z-a)*part//count,a+(z-a)*(part+1)//count
 for fr in ([(a+z)//2] if proof else range(first,last)):
  sc.frame_set(fr+1)
  item=geometry('m'+str(fr))
  camera(shot,fr/24,(fr-a)/(z-a))
  sc.render.filepath=str((out/('%04d.jpg'%fr)).absolute())
  b.ops.render.render(write_still=True)
  if item:b.data.meshes.remove(item.data,do_unlink=True)
  if fr%12==0 or proof:print('FRAME',fr,time.time(),flush=True)
