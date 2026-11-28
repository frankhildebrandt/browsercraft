"""Create the handheld tools and transparent inventory icons for Browsercraft."""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Quaternion, Vector


def material(name, color, roughness, metalness=0):
    mat = bpy.data.materials.new(name)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    for key, value in (
        ('Base Color', (*color, 1)), ('Roughness', roughness), ('Metallic', metalness),
    ):
        shader.inputs[key].default_value = value
    return mat


def prism(name, profile, depth, mat, bevel, y=0):
    """Extrude an XZ outline with the front facing the inventory camera."""
    count = len(profile)
    vertices = [(x, y + side * depth / 2, z) for side in (-1, 1) for x, z in profile]
    walls = [(i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], [tuple(range(count)), tuple(range(count, count * 2)), *walls])
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    edges = obj.modifiers.new('Gefaste Kanten', 'BEVEL')
    edges.width = bevel
    edges.segments = 2
    return obj


def band(z, width, thickness, height, mat):
    return prism('Bindung', [(-width, z), (width, z), (width, z + height), (-width, z + height)],
                 thickness, mat, .009)


def handle(top, mats, long=False):
    foot = -.34 if long else -.25
    shaft = [(-.045, foot), (.030, foot - .012), (.048, foot + .11),
             (.039, .10), (.052, top), (-.034, top + .026), (-.034, .19), (-.028, .04)]
    prism('Eschenstiel', shaft, .085, mats['wood'], .014)
    prism('Holzfaser', [(-.012, foot + .11), (.010, foot + .18), (.004, .07), (-.009, .28)],
          .006, mats['grain'], .001, y=-.042)
    band(foot + .018, .051, .103, .055, mats['leather'])
    band(top - .15, .056, .107, .044, mats['leather'])


def pick(mats, wooden):
    handle(.65, mats)
    profile = [(-.330, .45), (-.268, .595), (-.135, .668), (.020, .680),
               (.165, .654), (.282, .570), (.336, .445), (.252, .497),
               (.131, .556), (.018, .572), (-.141, .551), (-.256, .504)]
    prism('Geschwungener Spitzkopf', profile, .138, mats['hardwood' if wooden else 'stone'], .016)
    wedge = [(-.036, .567), (.059, .567), (.063, .684), (-.030, .698)]
    prism('Schaftkeil', wedge, .155, mats['grain' if wooden else 'copper'], .014)
    if not wooden:
        prism('Geschliffene Spitzen', [(.211, .570), (.286, .538), (.328, .453), (.255, .503)],
              .008, mats['edge'], .003, y=-.066)


def shovel(mats):
    handle(.48, mats, long=True)
    profile = [(-.181, .468), (-.070, .482), (.075, .483), (.183, .464),
               (.175, .633), (.114, .713), (0, .785), (-.106, .714), (-.172, .640)]
    prism('Spitzes Schaufelblatt', profile, .092, mats['stone'], .015)
    prism('Schneide', [(-.165, .632), (-.067, .698), (0, .738), (.067, .695),
                      (.168, .626), (.108, .703), (0, .770), (-.100, .704)],
          .013, mats['edge'], .003, y=-.045)
    prism('Verstärkte Tülle', [(-.060, .418), (.060, .418), (.032, .680), (0, .718), (-.035, .650)],
          .124, mats['edge'], .012)


def hoe(mats):
    handle(.66, mats, long=True)
    elbow = [(-.073, .564), (-.080, .671), (.158, .675), (.246, .622),
             (.275, .470), (.176, .465), (.149, .549), (.063, .570)]
    prism('Winkelkopf', elbow, .112, mats['stone'], .013)
    blade = [(.157, .510), (.295, .509), (.317, .383), (.312, .341), (.142, .341), (.135, .390)]
    prism('Rechteckiges Hackblatt', blade, .17, mats['stone'], .016)
    prism('Hackschneide', [(.145, .342), (.310, .342), (.316, .381), (.138, .381)],
          .174, mats['edge'], .006)
    band(.613, .071, .127, .031, mats['copper'])


def axe(mats):
    handle(.66, mats)
    head = [(-.119, .518), (-.139, .646), (-.084, .678), (.074, .669),
            (.260, .742), (.304, .687), (.326, .527), (.290, .433),
            (.101, .477), (-.062, .490)]
    prism('Bauchiges Axtblatt', head, .125, mats['stone'], .015)
    prism('Axtschneide', [(.235, .726), (.266, .728), (.301, .678), (.322, .530),
                        (.288, .447), (.244, .455), (.268, .550), (.255, .659)],
          .011, mats['edge'], .005, y=-.060)
    band(.493, .069, .148, .045, mats['copper'])


def firestarter(mats):
    grip = [(-.084, -.24), (.078, -.245), (.111, .08), (.093, .39), (-.069, .396), (-.097, .18)]
    prism('Griff aus Eschenholz', grip, .123, mats['wood'], .018)
    band(-.21, .090, .137, .05, mats['leather'])
    band(.31, .104, .148, .071, mats['copper'])
    stone = [(-.106, .377), (.100, .377), (.183, .578), (.076, .672), (-.078, .605), (-.133, .480)]
    prism('Feuerstein', stone, .118, mats['stone'], .020)
    prism('Schlagkante', [(.063, .638), (.135, .599), (.174, .576), (.095, .409), (.080, .483)],
          .014, mats['edge'], .004, y=-.053)


def studio(scene):
    scene.world = bpy.data.worlds.new('Studiolicht')
    scene.world.color = (.50, .50, .50)
    bpy.ops.object.camera_add(location=(1.2, -5.5, 1.35))
    camera = bpy.context.object
    scene.camera = camera
    camera.rotation_mode = 'QUATERNION'
    aim = (Vector((.020, 0, .23)) - camera.location).to_track_quat('-Z', 'Y')
    camera.rotation_quaternion = aim @ Quaternion((0, 0, 1), math.radians(31))
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 1.24
    for location, power, size in [((-2, -3, 4), 430, 3.2), ((2, 1, 2), 260, 2)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.data.energy, light.data.size = power, size
        light.rotation_euler = (Vector((0, 0, .2)) - light.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 128
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'


def main():
    output = Path.cwd() / 'public' / 'tools'
    sources = Path.cwd() / '.blender' / 'tools'
    output.mkdir(parents=True, exist_ok=True)
    sources.mkdir(parents=True, exist_ok=True)
    for name, build in [
        ('wood-pick', lambda m: pick(m, True)), ('stone-pick', lambda m: pick(m, False)),
        ('shovel', shovel), ('hoe', hoe), ('axe', axe), ('firestarter', firestarter),
    ]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        mats = {
            'wood': material('Esche', (.32, .135, .052), .63),
            'grain': material('Helle Holzfaser', (.53, .245, .092), .68),
            'hardwood': material('Dunkles Hartholz', (.24, .105, .044), .74),
            'leather': material('Dunkles Leder', (.060, .032, .016), .86),
            'stone': material('Blaugrauer Stein', (.18, .245, .275), .61, .10),
            'edge': material('Polierte Steinkante', (.45, .58, .62), .39, .20),
            'copper': material('Kupferbindung', (.45, .235, .084), .45, .51),
        }
        build(mats)
        bpy.ops.export_scene.gltf(filepath=str(output / f'{name}.glb'), export_format='GLB',
                                  export_apply=True, export_animations=False)
        scene = bpy.context.scene
        studio(scene)
        scene.render.filepath = str(output / f'{name}.png')
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(sources / f'{name}.blend'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
