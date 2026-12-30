"""Blender 4.x. blender -b -t 6 -P pipeline/build_cinema.py -- web/studio [--render]"""
import bpy, math, sys, os, json
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=os.path.abspath(args[0] if args else 'web/studio')
os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Studio')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.034,.046,.078,1)
def mat(name,col,metal=0,glow=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1)
 p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*col,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.39
 if glow:
  p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=glow
 return m
coal=mat('Charcoal',(.05,.066,.109));walnut=mat('Walnut',(.28,.107,.049));black=mat('Frame',(.011,.016,.028),.33)
velvet=mat('Burgundy velvet',(.49,.018,.052));gold=mat('Honey leather',(.72,.285,.062))
metal=mat('Metal',(.29,.35,.47),.82);silver=mat('Silver screen',(.72,.78,.88),.25,.6)
ice=mat('UV',(.016,.43,1),.12,3.4);red=mat('Cinema red',(.8,.03,.05),.04,1.3)
warm=mat('Warm LED 3000K',(1,.44,.156),0,3.6)
white=mat('Porcelain',(.9,.86,.73))
def finish(name,material,bevel):
 o=bpy.context.object;o.name=name;o.data.materials.append(material)
 if bevel:
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=2;mod.harden_normals=True
 return o
def box(name,loc,dim,m=coal,b=.012):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 bpy.context.object.scale=dim
 return finish(name,m,b)
def cyl(name,loc,r,h,m,rot=(0,0,0),n=16):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=loc,rotation=rot)
 return finish(name,m,.005)
def combine(name,fn):
 before=set(bpy.data.objects);fn()
 obs=[o for o in set(bpy.data.objects)-before if o.type=='MESH']
 scene.cursor.location=(0,0,0)
 bpy.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 bpy.context.view_layer.objects.active=obs[0]
 bpy.ops.object.convert(target='MESH');bpy.ops.object.join()
 o=bpy.context.object;o.name=name
 bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 return o
def seat():
 box('Base',(0,0,.18),(.9,.79,.36),black,.04)
 box('Cushion',(0,.08,.435),(.731,.69,.202),gold,.082)
 box('Back',(0,-.275,.837),(.77,.248,.971),gold,.094).rotation_euler.x=.12
 box('Lumbar',(0,-.153,.823),(.64,.17,.53),gold,.065)
 box('Pillow',(0,-.2,1.256),(.65,.24,.251),gold,.075)
 box('Footrest',(0,.47,.249),(.692,.183,.292),walnut,.038).rotation_euler.x=-.24
 for s in [-1,1]:
  box('Armrest',(.407*s,0,.445),(.153,.82,.49),walnut,.045)
  box('Trim',(.407*s,0,.692),(.156,.828,.033),gold)
 cyl('Cup rim',(.405,.253,.714),.07,.02,metal)
 cyl('Cup holder',(.405,.253,.729),.059,.015,black)
def rack():
 box('UV body',(0,0,.79),(1.52,.6,1.58),coal,.045)
 box('Cabinet',(0,-.312,.755),(1.37,.068,1.30),black)
 for z in [.23,.57,.91,1.25]:
  box('Shelf',(0,-.381,z),(1.33,.118,.038),metal)
  box('UV lamp',(0,-.445,z+.032),(1.29,.016,.017),ice)
  for i in [-.46,-.156,.156,.46]:
   box('Bridge',(i,-.393,z+.121),(.19,.032,.016),metal)
   for a in [-1,1]:box('Lens',(i+.063*a,-.407,z+.116),(.109,.058,.08),coal,.019)
 box('Indicator',(.368,-.318,1.479),(.48,.04,.047),ice)
def projector():
 box('Body',(0,0,.308),(1,.98,.616),coal,.074)
 box('Face',(0,.48,.302),(.92,.04,.5),black)
 for i in range(8):box('Vent',(-.25,.512,.152+i*.041),(.31,.032,.017),metal,.003)
 for y,r,m in [(.527,.22,metal),(.637,.18,black),(.732,.155,ice)]:
  cyl('Lens',(.161,y,.32),r,.133,m,(math.pi/2,0,0),24)
def popcorn():
 box('Counter',(0,0,.525),(3.75,1.03,1.05),walnut,.04)
 for i in range(23):box('Flute',(-1.76+i*.16,-.53,.54),(.046,.055,.96),coal)
 box('Countertop',(0,0,1.121),(3.92,1.14,.156),white,.038)
 box('LED',(0,-.575,1.06),(3.68,.024,.03),warm)
 for j in [-1.3,-.55,.2]:
  cyl('Limited cup',(j,-.287,1.38),.13,.36,red)
  cyl('Cup band',(j,-.287,1.414),.136,.11,white)
  cyl('Lid',(j,-.287,1.57),.14,.036,white)
  cyl('Straw',(j,-.287,1.673),.014,.219,ice)
 for k in [-1,1]:
  box('Popper strut',(1.058+.48*k,.08,1.702),(.063,.6,1),red)
 box('Popper top',(1.058,.08,2.213),(1.11,.722,.17),red)
 for i in range(20):
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.12,location=(.715+i%5*.166,-.157+i//5*.121,1.323+.105*math.sin(i*2.735)))
  finish('Popcorn',white,0)
def export(name,obs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=os.path.join(out,name+'.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_extras=True,export_cameras=True,export_lights=False)
assets={}
for name,fn in [('recliner',seat),('uv',rack),('projector',projector),('counter',popcorn)]:
 o=combine(name,fn);assets[name]=o;export(name,[o]);o.hide_render=True
def structure():
 box('Deck',(0,0,-.197),(13,12.6,.394),coal,.05)
 box('West wall',(-6.383,0,2.58),(.212,12.42,5.26),walnut)
 box('Screen wall',(0,6,2.68),(12.94,.38,5.5),coal)
 for i in range(13):
  box('Acoustics',(-6.21,i*.917-5.5,2.71),(.15,.84,4.98),coal,.047)
  if i%2==0:box('Sconce',(-6.121,i*.917-5.5,3.14),(.04,.043,2.97),warm)
 for i in range(6):
  z=.18*(5-i)+.12;y=-4.28+i*1.51
  box('Tier',(0,y,z*.5),(12.44,1.508,z),walnut,.009)
  box('Carpet',(0,y,z+.014),(12.39,1.489,.028),coal,0)
  box('Runner',(0,y,z+.035),(1.347,1.48,.02),velvet,0)
  for s in [-1,1]:
   box('Step light',(.67*s,y,z+.058),(.044,1.395,.031),warm,.003)
   box('Nosing',(3.368*s,y+.748,z-.016),(5.335,.032,.04),warm,.004)
 box('Booth sill',(0,-5.797,1.851),(3.4,.527,3.707),coal)
 for s in [-1,1]:box('Booth jamb',(s*1.428,-5.797,4.25),(.551,.527,1.09),walnut)
 box('Booth lintel',(0,-5.797,4.913),(3.4,.527,.322),coal)
 for i in range(32):
  x=(i-15.5)*.34;y=5.472-.0202*x*x
  for z,h,m in [(2.984,3.865,silver),(.988,.085,warm),(4.99,.092,black)]:
   box('Curve',(x,y,z),(.345*math.sqrt(1+(.0404*x)**2),.068,h),m,0).rotation_euler.z=math.atan(-.0404*x)
hall=combine('Auditorium',structure)
def aim(o,point):
 o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()
def camera(name,point,ortho=False):
 bpy.ops.object.camera_add(location=point);c=bpy.context.object;c.name=name;c.data.lens=24
 if ortho:c.data.type='ORTHO';c.data.ortho_scale=20.1
 aim(c,(0,0,1.63));return c
iso=camera('Isometric',(13,-16,14),True);wide=camera('24mm',(0,-5.418,3.32))
scene.camera=iso
def light(kind,loc,power,color,target):
 bpy.ops.object.light_add(type=kind,location=loc);l=bpy.context.object;l.data.energy=power;l.data.color=color;aim(l,target);return l
spot=light('SPOT',(0,-4.831,4.187),830,(.63,.82,1),(0,5.47,2.89));spot.data.spot_size=1.14
light('AREA',(3,-3,11),1600,(1,.76,.56),(0,0,0)).data.size=8
light('AREA',(-3,4,6),880,(.57,.74,1),(0,0,1)).data.size=7
export('hall',[hall,iso,wide])
for i in range(6):
 for j in range(8):
  bpy.ops.object.empty_add(type='PLAIN_AXES',location=((j-3.5)*1.22+(-.69 if j<4 else .69),-4.28+i*1.51,.18*(5-i)+.15))
  a=bpy.context.object;a.name='Seat_'+chr(65+i)+str(j+1);a.empty_display_size=.17
  o=assets['recliner'].copy();bpy.context.collection.objects.link(o);o.hide_render=False;o.parent=a
for name,point in [('uv',(5.45,4.108,.02)),('projector',(-.161,-5.56,3.82)),('counter',(-3.97,-5.638,.27))]:
 o=assets[name];o.hide_render=False;o.location=point
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,'Cinema.blend'))
with open(os.path.join(out,'manifest.json'),'w') as file:
 json.dump(dict(units='metres',rows=6,columns=8,assets={n:{'file':n+'.glb','triangles':sum(len(p.vertices)-2 for p in o.data.polygons)} for n,o in {**assets,'hall':hall}.items()}),file,indent=2)
if '--render' in args:
 scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.max_bounces=3;scene.cycles.use_denoising=False
 scene.render.resolution_x=720;scene.render.resolution_y=720;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.use_file_extension=True
 saved=[(s,s.default_value[:]) for m in bpy.data.materials if m.use_nodes and m.node_tree.nodes.get('Principled BSDF') for s in [m.node_tree.nodes['Principled BSDF'].inputs[n] for n in ('Base Color','Emission Color')]]
 for mode in ('color','anaglyph','ao'):
  for socket,c in saved:
   v=sum(c[:3])/3
   socket.default_value=c if mode=='color' else (v,v,v,1)
  scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.04,.04,.04,1)
  if mode=='anaglyph':
   light('AREA',(-6,-5,5),3700,(1,.001,.001),(1,1,1)).data.size=4
   light('AREA',(6,4,7),2900,(.001,.98,1),(-1,-2,0)).data.size=4
  if mode=='ao':
   for l in bpy.data.lights:l.color=(1,1,1)
   scene.render.image_settings.color_mode='BW'
  scene.render.filepath=os.path.join(out,mode+'.png')
  bpy.ops.render.render(write_still=True)

