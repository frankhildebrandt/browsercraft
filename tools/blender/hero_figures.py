"""Rebuild the painted Wegmensch woman and optionally preview the fully mounted figure.

npm run blender -- tools/blender/hero_figures.py [--preview]
"""
from pathlib import Path
from shutil import copyfile
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from figure_check import main as check
from figure_export import main as export
from figure_paint import main as paint
from figure_guides import camera, studio
from wardrobe import aim
from wegmensch_1_spec import SPEC


def preview():
    """Render the current game mesh, its painted atlas and the figure's mounted head."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    files = Path.cwd() / 'public' / 'characters'
    bpy.ops.import_scene.gltf(filepath=str(files / f'{SPEC.file}.glb'))
    mesh = next(obj for obj in bpy.context.scene.objects if obj.type == 'MESH')
    material = bpy.data.materials.new('Bemalte Fährfrau')
    nodes = material.node_tree.nodes
    colour = nodes.new('ShaderNodeTexImage')
    colour.image = bpy.data.images.load(str(files / f'{SPEC.file}-schatten.webp'))
    normal = nodes.new('ShaderNodeTexImage')
    normal.image = bpy.data.images.load(str(files / f'{SPEC.file}-normal.webp'))
    normal.image.colorspace_settings.name = 'Non-Color'
    detail = nodes.new('ShaderNodeNormalMap')
    links = material.node_tree.links
    links.new(colour.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    links.new(normal.outputs['Color'], detail.inputs['Color'])
    links.new(detail.outputs['Normal'], nodes['Principled BSDF'].inputs['Normal'])
    mesh.data.materials.clear()
    mesh.data.materials.append(material)
    SPEC.mounted_parts()
    scene = bpy.context.scene
    studio(scene)
    bpy.ops.object.light_add(type='AREA', location=(-2, -3, 3))
    key = bpy.context.object
    key.data.energy, key.data.size = 410, 3
    aim(key, (0, 0, .95))
    bpy.ops.object.light_add(type='AREA', location=(2, 2, 2))
    fill = bpy.context.object
    fill.data.energy, fill.data.size = 200, 3
    aim(fill, (0, 0, .95))
    scene.render.resolution_x, scene.render.resolution_y = 900, 1000
    path = Path.cwd() / '.blender' / 'hero'
    path.mkdir(parents=True, exist_ok=True)
    for name, direction in [('vorschau', (0, -1, 0)), ('vorschau-hinten', (.574, .819, 0))]:
        camera(scene, direction)
        scene.render.filepath = str(path / f'{name}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    export(SPEC)
    check(SPEC)
    paint(SPEC)
    old_study = Path.cwd() / '.blender' / 'hero' / 'wegmenschen.blend'
    old_study.parent.mkdir(parents=True, exist_ok=True)
    copyfile(Path.cwd() / '.blender' / SPEC.key / 'export.blend', old_study)
    if '--preview' in sys.argv:
        preview()
