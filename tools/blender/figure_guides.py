import json

import bpy
from mathutils import Vector

from figure_material_guides import render_labels
from wardrobe import aim

WIDTH, HEIGHT = 1024, 1536
# Metres covered by the image's longer side, and the height the cameras look at.
SPAN, MIDDLE = 2.1, .98


def flat(name, rgb):
    material = bpy.data.materials.get(f'Vorlage {name}') or bpy.data.materials.new(f'Vorlage {name}')
    bsdf = material.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = .8
    return material


def colour(objects, spec):
    """Give every part the flat base colour of its material."""
    for obj in objects:
        name = spec.material(obj)
        obj.data.materials.clear()
        obj.data.materials.append(flat(name, spec.colours[name]))


def studio(scene):
    scene.world = bpy.data.worlds.new('Himmel')
    scene.world.color = (.9, .9, .9)
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 5))
    sun = bpy.context.object
    sun.data.energy, sun.data.angle = 2.5, .6
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT


def camera(scene, direction):
    """An orthographic camera looking along -`direction` at the figure; returns its projection data."""
    bpy.ops.object.camera_add(location=Vector(direction) * 6 + Vector((0, 0, MIDDLE)))
    cam = bpy.context.object
    aim(cam, (0, 0, MIDDLE))
    cam.data.type, cam.data.ortho_scale = 'ORTHO', SPAN
    scene.camera = cam
    bpy.context.view_layer.update()
    matrix = cam.matrix_world
    return {'origin': list(cam.location), 'right': list(matrix.col[0].xyz), 'up': list(matrix.col[1].xyz),
            'forward': list(-matrix.col[2].xyz)}


def render_guides(objects, folder, spec):
    """Render one guide per view into `folder` and write the cameras to ansichten.json."""
    folder.mkdir(parents=True, exist_ok=True)
    colour(objects, spec)
    objects = [*objects, *spec.mounted_parts()]
    scene = bpy.context.scene
    studio(scene)
    cameras = {}
    for name, direction in spec.views.items():
        cameras[name] = camera(scene, direction)
        scene.render.filepath = str(folder / f'{name}.png')
        bpy.ops.render.render(write_still=True)
    data = {'width': WIDTH, 'height': HEIGHT, 'span': SPAN, 'views': cameras}
    (folder / 'ansichten.json').write_text(json.dumps(data, indent=2))
    if spec.material_guides:
        render_labels(objects, folder, spec, camera)
