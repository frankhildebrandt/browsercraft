import math
import random
from pathlib import Path

import bpy
from mathutils import Vector


def wood_material(output):
    size = 128
    rng = random.Random(293)
    pixels = []
    for y in range(size):
        for x in range(size):
            ripple = math.sin(y * 0.075) + 0.5 * math.sin(y * 0.24 + x * 0.1)
            grain = 0.8 + 0.15 * math.sin(x * 1.4 + ripple) + rng.uniform(-0.045, 0.045)
            pixels.extend((0.47 * grain, 0.26 * grain, 0.13 * grain, 1.0))

    image = bpy.data.images.new('Zedernmaserung', width=size, height=size)
    image.pixels.foreach_set(pixels)
    image.filepath_raw = str(output / 'holz.png')
    image.file_format = 'PNG'
    image.save()
    image.pack()

    material = plain_material('Zedernholz', (0.47, 0.26, 0.13, 1.0))
    nodes = material.node_tree.nodes
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = image
    material.node_tree.links.new(texture.outputs['Color'], nodes.get('Principled BSDF').inputs['Base Color'])
    return material


def plain_material(name, color):
    material = bpy.data.materials.new(name)
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Roughness'].default_value = 0.72
    return material


def cuboid(name, location, dimensions, material, bevel):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    edges = obj.modifiers.new('Kanten', 'BEVEL')
    edges.width = bevel
    edges.segments = 2
    obj.data.materials.append(material)
    return obj


def aim_at(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def render_preview(output, scene):
    sand = plain_material('Sand', (0.32, 0.26, 0.18, 1.0))
    cuboid('Bühne', (0, 0, -0.05), (200, 200, 0.1), sand, 0.02)
    bpy.ops.object.camera_add(location=(3.6, -5, 2.8))
    scene.camera = bpy.context.object
    aim_at(scene.camera, (0, 0, 0.85))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 3.15

    bpy.ops.object.light_add(type='AREA', location=(1.5, -3, 4))
    light = bpy.context.object
    light.data.energy = 550
    light.data.size = 4
    aim_at(light, (0, 0, 0.6))
    scene.world.color = (0.32, 0.32, 0.32)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 384
    scene.render.resolution_y = 384
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = '//kuestenmarke-vorschau.png'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'kuestenmarke.blend'))
    bpy.ops.render.render(write_still=True)


def main():
    output = (Path.cwd() / '.blender' / 'smoke').resolve()
    output.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Vorschauhimmel')

    wood = wood_material(output)
    enamel = plain_material('Petrolfarbene Emaille', (0.018, 0.26, 0.27, 1.0))
    brass = plain_material('Messing', (0.65, 0.33, 0.08, 1.0))
    marker = [
        cuboid('Pfosten', (0, 0, 0.78), (0.19, 0.19, 1.56), wood, 0.022),
        cuboid('Schild', (0, -0.12, 1.35), (0.98, 0.14, 0.50), enamel, 0.045),
        cuboid('Leuchtstreifen', (0, -0.2, 1.35), (0.62, 0.035, 0.09), brass, 0.018),
    ]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in marker:
        obj.select_set(True)
    model = str(output / 'kuestenmarke.glb')
    bpy.ops.export_scene.gltf(filepath=model, export_format='GLB', use_selection=True)
    render_preview(output, scene)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=model)
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    if len(meshes) != len(marker) or not any(image.packed_file for image in bpy.data.images):
        raise RuntimeError('Im GLB fehlen Geometrie oder eingebettete Textur.')
    print(f'Blender-Export und GLB-Rückimport geprüft: {output}')


main()
