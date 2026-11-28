"""Colour guides for painting over the aurochs-folk man: flat base colours under soft sky light, rendered
orthographically from four sides. A painter (or an image model) paints over each guide; auerochse_paint.py
projects the paintings back onto the texture with the camera data written next to the guides.

Blender coordinates (+Z up, -Y forward).
"""

import json

import bpy
from mathutils import Vector

from auerochse_parts import material_of
from wardrobe import aim

WIDTH, HEIGHT = 1024, 1536
# Metres covered by the image's longer side, and the height the cameras look at.
SPAN, MIDDLE = 2.1, .98
# Camera direction per view; the character's left side is +X.
VIEWS = {'vorne': (0, -1, 0), 'links': (1, 0, 0), 'hinten': (0, 1, 0), 'rechts': (-1, 0, 0)}
# Base colours in linear light, taken from the concept's colour chart.
COLOURS = {
    'fell': (.16, .06, .03), 'maehne': (.07, .025, .018), 'horn': (.55, .45, .3), 'huf': (.04, .03, .025),
    'auge': (.02, .012, .01), 'rock': (.1, .12, .035), 'leder': (.12, .05, .022), 'knochen': (.6, .55, .42),
    'schaerpe': (.3, .035, .025), 'leinen': (.55, .5, .38),
}


def flat(name, rgb):
    material = bpy.data.materials.get(f'Vorlage {name}') or bpy.data.materials.new(f'Vorlage {name}')
    bsdf = material.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = .8
    return material


def colour(objects):
    """Give every part the flat base colour of its material."""
    for obj in objects:
        name = material_of(obj)
        obj.data.materials.clear()
        obj.data.materials.append(flat(name, COLOURS[name]))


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


def render_guides(objects, folder):
    """Render one guide per view into `folder` and write the cameras to ansichten.json."""
    folder.mkdir(parents=True, exist_ok=True)
    colour(objects)
    scene = bpy.context.scene
    studio(scene)
    cameras = {}
    for name, direction in VIEWS.items():
        cameras[name] = camera(scene, direction)
        scene.render.filepath = str(folder / f'{name}.png')
        bpy.ops.render.render(write_still=True)
    data = {'width': WIDTH, 'height': HEIGHT, 'span': SPAN, 'views': cameras}
    (folder / 'ansichten.json').write_text(json.dumps(data, indent=2))
