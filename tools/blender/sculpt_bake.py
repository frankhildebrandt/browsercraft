"""Turn a high-resolution sculpt into a game mesh with baked maps.

The low-resolution mesh is a coarse remesh of the sculpt, reduced to a triangle budget and unwrapped.
Cycles then bakes from the sculpt onto it: a tangent-space normal map, ambient occlusion, cavities
(sharp creases and ridges) and colour zones.
"""

from math import radians

import bmesh
import bpy
import numpy as np
from mathutils import Vector


def _active(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def reduce(source, name, voxel, triangles):
    """A coarse, evenly meshed copy of `source` with about `triangles` triangles."""
    obj = source.copy()
    obj.data = source.data.copy()
    obj.name = name
    bpy.context.collection.objects.link(obj)
    _active(obj)
    remesh = obj.modifiers.new('Grob', 'REMESH')
    remesh.mode, remesh.voxel_size = 'VOXEL', voxel
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    obj.data.calc_loop_triangles()
    count = len(obj.data.loop_triangles)
    if count > triangles:
        decimate = obj.modifiers.new('Budget', 'DECIMATE')
        decimate.ratio = triangles / count
        bpy.ops.object.modifier_apply(modifier=decimate.name)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def join(objects, name):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    return obj


def isolate_overlaps(objects, margin=.006):
    """Split overlapping faces before repacking the meshes sharing the edited UV atlas."""
    settings = bpy.context.scene.tool_settings
    synced = settings.use_uv_select_sync
    settings.use_uv_select_sync = False
    try:
        bpy.ops.uv.select_all(action='DESELECT')
        bpy.ops.uv.select_overlap(extend=False)
        repack = False
        for obj in objects:
            mesh = bmesh.from_edit_mesh(obj.data)
            uv = mesh.loops.layers.uv.active
            overlaps = [face for face in mesh.faces if face.uv_select]
            if not overlaps:
                continue
            repack = True
            for face in overlaps:
                center = sum((loop[uv].uv for loop in face.loops), Vector((0, 0))) / len(face.loops)
                offset = Vector((.5, .5)) - center
                for loop in face.loops:
                    loop[uv].uv += offset
            bmesh.update_edit_mesh(obj.data)
        if repack:
            bpy.ops.uv.select_all(action='SELECT')
            bpy.ops.uv.pack_islands(margin=margin)
    finally:
        settings.use_uv_select_sync = synced


def unwrap(obj, detail, scale=2.0, unique_uvs=False):
    """Unwrap and pack; faces for which `detail(center)` holds get `scale` times the texel density."""
    _active(obj)
    if unique_uvs:
        obj.data.validate()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(66), island_margin=.004)
    mesh = bmesh.from_edit_mesh(obj.data)
    uv = mesh.loops.layers.uv.active
    for face in mesh.faces:
        if detail(face.calc_center_median()):
            for loop in face.loops:
                loop[uv].uv *= scale
    bmesh.update_edit_mesh(obj.data)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.006)
    if unique_uvs:
        isolate_overlaps([obj])
    bpy.ops.object.mode_set(mode='OBJECT')


def image(name, size, color=False):
    picture = bpy.data.images.new(name, size, size, alpha=False, float_buffer=not color)
    picture.colorspace_settings.name = 'sRGB' if color else 'Non-Color'
    return picture


def target(low, picture):
    """Give the low mesh a material whose active image node receives the bake."""
    material = low.data.materials[0] if low.data.materials else bpy.data.materials.new('Backziel')
    if not low.data.materials:
        low.data.materials.append(material)
    nodes = material.node_tree.nodes
    node = nodes.get('Backbild') or nodes.new('ShaderNodeTexImage')
    node.name = 'Backbild'
    node.image = picture
    nodes.active = node


def emission(obj, build):
    """Replace the material of a sculpt part with an emission shader built by `build(nodes, links)`."""
    material = bpy.data.materials.new(f'Back {obj.name}')
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    shader = nodes.new('ShaderNodeEmission')
    output = nodes.new('ShaderNodeOutputMaterial')
    links.new(shader.outputs[0], output.inputs['Surface'])
    links.new(build(nodes, links), shader.inputs['Color'])
    obj.data.materials.clear()
    obj.data.materials.append(material)


def constant(rgb):
    def build(nodes, _links):
        node = nodes.new('ShaderNodeRGB')
        node.outputs[0].default_value = (*rgb, 1)
        return node.outputs[0]
    return build


def vertex_tint(obj, tint):
    """Store `tint(co)` (an N×3 array of colour multipliers) as the sculpt's colour attribute 'Toenung'."""
    mesh = obj.data
    co = np.zeros(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get('co', co)
    rgb = tint(co.reshape(-1, 3))
    if 'Toenung' in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes['Toenung'])
    attribute = mesh.color_attributes.new('Toenung', 'FLOAT_COLOR', 'POINT')
    attribute.data.foreach_set('color', np.hstack([rgb, np.ones((len(rgb), 1))]).ravel().astype(np.float32))


def tint_colour(nodes, _links):
    node = nodes.new('ShaderNodeVertexColor')
    node.layer_name = 'Toenung'
    return node.outputs['Color']


def position(nodes, _links):
    """The sculpt's object-space position, for painting by place after the bake."""
    return nodes.new('ShaderNodeNewGeometry').outputs['Position']


def direction(nodes, links):
    """The sculpt's object-space normal, mapped from -1..1 to 0..1."""
    geometry = nodes.new('ShaderNodeNewGeometry')
    remap = nodes.new('ShaderNodeVectorMath')
    remap.operation = 'MULTIPLY_ADD'
    links.new(geometry.outputs['Normal'], remap.inputs[0])
    remap.inputs[1].default_value = remap.inputs[2].default_value = (.5, .5, .5)
    return remap.outputs[0]


def cavity(nodes, links):
    """Creases dark, flat surfaces mid grey, ridges light, from the sculpt's pointiness."""
    geometry = nodes.new('ShaderNodeNewGeometry')
    remap = nodes.new('ShaderNodeMapRange')
    remap.inputs[1].default_value, remap.inputs[2].default_value = .44, .56
    links.new(geometry.outputs['Pointiness'], remap.inputs[0])
    gray = nodes.new('ShaderNodeCombineColor')
    for channel in ('Red', 'Green', 'Blue'):
        links.new(remap.outputs[0], gray.inputs[channel])
    return gray.outputs[0]


def bake(high, low, kind, picture, extrusion=.008, distance=.03, samples=16):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    settings = scene.render.bake
    settings.use_selected_to_active = True
    settings.cage_extrusion, settings.max_ray_distance = extrusion, distance
    settings.margin, settings.margin_type = 16, 'EXTEND'
    target(low, picture)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in high:
        obj.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.bake(type=kind, normal_space='TANGENT')


def pixels(picture):
    size = picture.size[0]
    return np.flipud(np.array(picture.pixels[:], np.float32).reshape(size, size, 4))


def save(picture, path):
    picture.filepath_raw = str(path)
    picture.file_format = 'PNG'
    picture.save()


def only(visible):
    """Render only `visible`, so ambient occlusion is not darkened by hairstyles worn one at a time."""
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.hide_render = obj not in visible


def bake_maps(high, low, setups, size, clear=True, **reach):
    """Bake each named map from `high` onto `low`; `setups` maps a name to (kind, emission builder or None).

    `reach` may set the cage `extrusion` and the ray `distance` for low meshes far from their sculpt.
    """
    only([*high, low])
    bpy.context.scene.render.bake.use_clear = clear
    maps = {}
    for name, (kind, setup) in setups.items():
        if setup:
            for obj in high:
                emission(obj, setup(obj))
        picture = bpy.data.images.get(name) or image(name, size)
        bake(high, low, kind, picture, samples=48 if kind == 'AO' else 8, **reach)
        maps[name] = picture
    return maps


def write(array, path, *, compression=None):
    """Write an RGBA data image, optionally selecting lossless PNG compression for delivery."""
    size = array.shape[0]
    picture = bpy.data.images.new(path.stem, size, size, alpha=True)
    picture.colorspace_settings.name = 'Non-Color'
    picture.pixels = np.flipud(array).astype(np.float32).ravel()
    if compression is None:
        save(picture, path)
        return
    settings = bpy.data.scenes.new('Daten-PNG')
    try:
        settings.view_settings.view_transform = 'Raw'
        settings.render.image_settings.compression = compression
        picture.save_render(str(path), scene=settings)
    finally:
        bpy.data.scenes.remove(settings)


def load(path, channels=1):
    """A PNG as a float array (rows top to bottom) with its first `channels` channels; greyscale is in red."""
    picture = bpy.data.images.load(str(path))
    picture.colorspace_settings.name = 'Non-Color'
    width, height = picture.size
    array = np.flipud(np.array(picture.pixels[:], np.float32).reshape(height, width, 4))
    if channels == 1:
        return array[..., 0].copy()
    return np.dstack([array[..., 0], array[..., 3]])
