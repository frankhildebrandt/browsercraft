"""Build, bake and export the heroic Wegmensch figures.

npm run blender -- tools/blender/hero_figures.py [--preview]

Writes public/characters/wegmensch-{0,1}.glb (the skinned body plus every hairstyle `Haar_n` and, for the
man, every beard `Bart_n`, all with the game rig's joint names) and the textures wegmensch-{0,1}-schatten.png,
-bereiche.png and -haar.png next to them. With --preview it also renders a study with the default editor
colors to .blender/hero/vorschau.png.
"""

from math import radians
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hero_bake import SIZE, bake, bake_hair, face_images, linear
from hero_hair import hairstyles
from hero_body import RIGS, body
from hero_head import HEADS, head
from hero_parts import clothes, hands
from hero_rig import rig
from wardrobe import aim

LIFT = -.035
# The head is seen up close in the game; it gets this many times the texel density of the body.
HEAD_TEXEL_SCALE = 3
REGIONS = ('skin', 'hair', 'primary', 'secondary', 'leather')
# Default editor colors used only for the preview render.
# Presentations whose head, hair and beards come from the sculpt (hero_head_export.py) instead of this body.
SCULPTED_HEADS = {0}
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
    sculpted = presentation in SCULPTED_HEADS
    styles = {} if sculpted else hairstyles(face, materials['hair'], presentation == 0)
    parts = [torso, *([] if sculpted else [face]), *hands(presentation, materials['skin']),
             *clothes(torso, presentation, materials)]
    if sculpted:
        bpy.data.objects.remove(face)
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    torso.name = f'Wegmensch {presentation}'
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=.004)
    enlarge_head_islands(torso, RIGS[presentation]['Kopf'][1] - .03, HEAD_TEXEL_SCALE)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.008)
    bpy.ops.object.mode_set(mode='OBJECT')
    if styles:
        unwrap_hair(list(styles.values()))
    return torso, materials, list(styles.values())


def enlarge_head_islands(obj, neck, scale):
    """Give the face more texels: scale the UVs of every face above the neck before the islands are packed."""
    mesh = bmesh.from_edit_mesh(obj.data)
    uv = mesh.loops.layers.uv.active
    for face in mesh.faces:
        if face.calc_center_median().z < neck:
            continue
        for loop in face.loops:
            loop[uv].uv *= scale
    bmesh.update_edit_mesh(obj.data)


def unwrap_hair(objects):
    """Pack every hairstyle into one atlas: each lock keeps its flow layout, the scalp caps get unwrapped.

    Islands are scaled to their surface area before packing, so long locks get more texels than short ones.
    """
    for obj in objects:
        mesh = obj.data
        flow = mesh.uv_layers['Straehnen']
        atlas = mesh.uv_layers.new(name='UVMap')
        mesh.uv_layers.active = atlas
        for target, source in zip(atlas.data, flow.data):
            target.uv = source.uv
        for polygon in mesh.polygons:
            # Scalp faces carry a single flow coordinate; they need a real unwrap.
            polygon.select = all(abs(flow.data[i].uv.x - .5) < 1e-4 and abs(flow.data[i].uv.y - .05) < 1e-4
                                 for i in polygon.loop_indices)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.smart_project(angle_limit=radians(70), island_margin=.003)
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(margin=.008)
    bpy.ops.object.mode_set(mode='OBJECT')


def hair_runtime_material(name, shade):
    """The hair color times twice the baked shade, as in the game."""
    material = bpy.data.materials.new(name)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = shade
    tint = nodes.new('ShaderNodeVectorMath')
    tint.operation = 'MULTIPLY'
    tint.inputs[1].default_value = tuple(2 * c for c in linear(PREVIEW['hair']))
    links.new(texture.outputs['Color'], tint.inputs[0])
    links.new(tint.outputs[0], nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value = .6
    return material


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
    trousers = nodes.new('ShaderNodeMath')
    trousers.operation = 'SUBTRACT'
    trousers.inputs[0].default_value = 1
    links.new(textures[1].outputs['Alpha'], trousers.inputs[1])
    weights = [split.outputs['Red'], split.outputs['Green'], split.outputs['Blue'], trousers.outputs[0]]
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


def preview(armatures, output):
    """Render both figures from the front and turned away, each with its children (body and hair)."""
    scene = bpy.context.scene
    for index, armature in enumerate(armatures):
        armature.location.x = (index - .5) * .9
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.35, .36, .4)
    bpy.ops.object.camera_add(location=(0, -7, 1.05))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .88))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.4
    for location, energy in [((-3, -4, 4), 450), ((3, -2, 3), 200), ((0, 4, 3), 200)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, 3
        aim(lamp, (.85, 0, 1))
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 900, 1000
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)
    for armature in armatures:
        armature.rotation_euler.z = radians(-145)
    scene.render.filepath = str(output.with_name(output.stem + '-hinten.png'))
    bpy.ops.render.render(write_still=True)


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    project = Path.cwd()
    characters = project / 'public' / 'characters'
    study = project / '.blender' / 'hero'
    study.mkdir(parents=True, exist_ok=True)
    figures, armatures, hair = [], [], []
    for presentation in (0, 1):
        obj, materials, styles = figure(presentation)
        width, height, _ = HEADS[presentation]['size']
        base = RIGS[presentation]['Kopf'][1] + LIFT
        paint, masks = face_images(presentation)
        shade_pixels, region_pixels = bake(obj, presentation, (paint, masks, width, base, height), materials,
                                             RIGS[presentation]['Arm'][0])
        shade = save_png(shade_pixels, characters / f'wegmensch-{presentation}-schatten.png')
        regions = save_png(region_pixels, characters / f'wegmensch-{presentation}-bereiche.png')
        armatures.append(rig(obj, presentation, styles))
        obj.data.materials.clear()
        obj.data.materials.append(runtime_material(f'Wegmensch {presentation}', shade, regions))
        if styles:
            hair_shade = save_png(bake_hair(styles, presentation, materials['hair']),
                                  characters / f'wegmensch-{presentation}-haar.png')
            hair_material = hair_runtime_material(f'Haar {presentation}', hair_shade)
        for style in styles:
            style.data.uv_layers.remove(style.data.uv_layers['Straehnen'])
            style.data.materials.clear()
            style.data.materials.append(hair_material)
        figures.append(obj)
        hair.append(styles)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'wegmenschen.blend'))
    if '--preview' in args:
        for styles, shown in zip(hair, (('Haar_2', 'Bart_4'), ('Haar_5',))):
            for style in styles:
                style.hide_render = style.name.split('.')[0] not in shown
        preview(armatures, study / 'vorschau.png')
        return
    for presentation, (obj, armature) in enumerate(zip(figures, armatures)):
        bpy.ops.object.select_all(action='DESELECT')
        for part in (obj, armature, *hair[presentation]):
            part.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(characters / f'wegmensch-{presentation}.glb'), use_selection=True,
                                  export_format='GLB', export_image_format='NONE', export_animations=False,
                                  export_skins=True, export_yup=True)


if __name__ == '__main__':
    main()
