"""Build, bake and export the heroic Wegmensch figures.

npm run blender -- tools/blender/hero_figures.py [--preview]

Writes public/characters/wegmensch-{0,1}.glb (skinned mesh with the game rig's joint names) and the
textures wegmensch-{0,1}-schatten.png and wegmensch-{0,1}-bereiche.png next to them. With --preview it also
renders a study with the default editor colors to .blender/hero/vorschau.png.
"""

from math import radians
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hero_bake import SIZE, bake, face_images, linear
from hero_body import RIGS, body
from hero_head import HEADS, head
from hero_parts import clothes, hair, hands
from hero_rig import rig
from wardrobe import aim

LIFT = -.035
REGIONS = ('skin', 'hair', 'primary', 'secondary', 'leather')
# Default editor colors used only for the preview render.
PREVIEW = {'skin': (.79, .56, .4), 'hair': (.44, .25, .22), 'primary': (.27, .52, .45), 'secondary': (.42, .35, .3)}


def figure(presentation):
    materials = {region: bpy.data.materials.new(f'{region} {presentation}') for region in REGIONS}
    torso = body(presentation)
    torso.data.materials.append(materials['skin'])
    for polygon in torso.data.polygons:
        polygon.use_smooth = True
    face = head(presentation, materials['skin'], LIFT)
    face.location.z = RIGS[presentation]['Kopf'][1]
    bpy.context.view_layer.objects.active = face
    face.select_set(True)
    bpy.ops.object.transform_apply(location=True)
    parts = [torso, face, *hands(presentation, materials['skin']), *clothes(torso, presentation, materials),
             hair(presentation, HEADS[presentation]['size'], materials['hair'], LIFT)]
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    torso.name = f'Wegmensch {presentation}'
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    return torso, materials


def save_png(pixels, path):
    picture = bpy.data.images.new(path.stem, SIZE, SIZE, alpha=True)
    picture.colorspace_settings.name = 'Non-Color'
    picture.pixels = np.flipud(pixels).astype(np.float32).ravel()
    picture.filepath_raw = str(path)
    picture.file_format = 'PNG'
    picture.save()
    return picture


def runtime_material(name, shade, regions):
    """Reproduce the game's color formula in Blender for the preview and the GLB's base color."""
    material = bpy.data.materials.new(name)
    tree = material.node_tree
    nodes, links = tree.nodes, tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = .85
    textures = []
    for picture in (shade, regions):
        node = nodes.new('ShaderNodeTexImage')
        node.image = picture
        textures.append(node)
    split = nodes.new('ShaderNodeSeparateColor')
    links.new(textures[1].outputs['Color'], split.inputs[0])
    weights = [split.outputs['Red'], split.outputs['Green'], split.outputs['Blue'], textures[1].outputs['Alpha']]
    total = None
    color = None
    for weight, region in zip(weights, ('skin', 'hair', 'primary', 'secondary')):
        scaled = nodes.new('ShaderNodeVectorMath')
        scaled.operation = 'SCALE'
        scaled.inputs[0].default_value = linear(PREVIEW[region])
        links.new(weight, scaled.inputs['Scale'])
        if color is None:
            color, total = scaled.outputs[0], weight
            continue
        add = nodes.new('ShaderNodeVectorMath')
        links.new(color, add.inputs[0])
        links.new(scaled.outputs[0], add.inputs[1])
        color = add.outputs[0]
        plus = nodes.new('ShaderNodeMath')
        links.new(total, plus.inputs[0])
        links.new(weight, plus.inputs[1])
        total = plus.outputs[0]
    rest = nodes.new('ShaderNodeMath')
    rest.operation = 'SUBTRACT'
    rest.use_clamp = True
    rest.inputs[0].default_value = 1
    links.new(total, rest.inputs[1])
    base = nodes.new('ShaderNodeVectorMath')
    links.new(color, base.inputs[0])
    links.new(rest.outputs[0], base.inputs[1])
    combined = nodes.new('ShaderNodeVectorMath')
    combined.operation = 'MULTIPLY'
    links.new(base.outputs[0], combined.inputs[0])
    links.new(textures[0].outputs['Color'], combined.inputs[1])
    doubled = nodes.new('ShaderNodeVectorMath')
    doubled.operation = 'SCALE'
    doubled.inputs['Scale'].default_value = 2
    links.new(combined.outputs[0], doubled.inputs[0])
    links.new(doubled.outputs[0], bsdf.inputs['Base Color'])
    return material


def preview(figures, output):
    scene = bpy.context.scene
    for index, obj in enumerate(figures):
        obj.location.x = (index - .5) * .9
        turned = obj.copy()
        bpy.context.collection.objects.link(turned)
        turned.location.x += 1.7
        turned.rotation_euler.z = radians(-145)
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.35, .36, .4)
    bpy.ops.object.camera_add(location=(.85, -7, 1.05))
    scene.camera = bpy.context.object
    aim(scene.camera, (.85, 0, .88))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 3.7
    for location, energy in [((-3, -4, 4), 450), ((3, -2, 3), 200), ((0, 4, 3), 200)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, 3
        aim(lamp, (.85, 0, 1))
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 1000
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    project = Path.cwd()
    characters = project / 'public' / 'characters'
    study = project / '.blender' / 'hero'
    study.mkdir(parents=True, exist_ok=True)
    figures, armatures = [], []
    for presentation in (0, 1):
        obj, materials = figure(presentation)
        width, height, _ = HEADS[presentation]['size']
        base = RIGS[presentation]['Kopf'][1] + LIFT
        paint, masks = face_images(presentation)
        shade_pixels, region_pixels = bake(obj, presentation, (paint, masks, width, base, height), materials,
                                             RIGS[presentation]['Arm'][0])
        shade = save_png(shade_pixels, characters / f'wegmensch-{presentation}-schatten.png')
        regions = save_png(region_pixels, characters / f'wegmensch-{presentation}-bereiche.png')
        armatures.append(rig(obj, presentation))
        obj.data.materials.clear()
        obj.data.materials.append(runtime_material(f'Wegmensch {presentation}', shade, regions))
        figures.append(obj)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'wegmenschen.blend'))
    if '--preview' in args:
        preview(figures, study / 'vorschau.png')
        return
    for presentation, (obj, armature) in enumerate(zip(figures, armatures)):
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        armature.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(characters / f'wegmensch-{presentation}.glb'), use_selection=True,
                                  export_format='GLB', export_image_format='NONE', export_animations=False,
                                  export_skins=True, export_yup=True)


if __name__ == '__main__':
    main()
