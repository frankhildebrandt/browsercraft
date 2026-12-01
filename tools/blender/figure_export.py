from pathlib import Path
import bpy
import numpy as np

from hero_rig import bind as bind_part, segments
from figure_binding import bind
from figure_bake_layers import mark_bake_layer, separate_bake_layer, unshifted_position
from figure_guides import render_guides
from sculpt_bake import bake_maps, cavity, constant, direction, join, pixels, position, reduce, unwrap, write

SIZE = 2048


def smooth_copy(obj, levels=2):
    """A subdivided copy of `obj`, used as the high-resolution version of a low mesh."""
    high = obj.copy()
    high.data = obj.data.copy()
    bpy.context.collection.objects.link(high)
    modifier = high.modifiers.new('Glatt', 'SUBSURF')
    modifier.levels = levels
    bpy.context.view_layer.objects.active = high
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    return high


def copies(objects):
    result = []
    for obj in objects:
        copy = obj.copy()
        copy.data = obj.data.copy()
        bpy.context.collection.objects.link(copy)
        result.append(copy)
    return result


def decimated(obj, ratio):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new('Budget', 'DECIMATE')
    modifier.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj


def game_mesh(high, low_hands, spec):
    """A remeshed hull around body, fur and clothes, decimated horns and tail, and the hands; unwrapped."""
    hull = join(copies([obj for obj in high if obj.name.split('.')[0] not in spec.thin]), 'Huelle')
    low = reduce(hull, spec.name, .007, spec.triangles)
    bpy.data.objects.remove(hull)
    thin = [decimated(obj, spec.thin_ratio) for obj in copies([obj for obj in high if obj.name.split('.')[0] in spec.thin])]
    for obj in thin:
        mark_bake_layer(obj, spec.bake_apart)
    for hand in low_hands:
        hand.data.materials.clear()
    low = join([low, *thin, *low_hands], spec.name)
    low.data.materials.clear()
    for polygon in low.data.polygons:
        polygon.use_smooth = True
    unwrap(low, spec.detailed, 1.7, unique_uvs=spec.unique_uvs)
    return low


def bake_figure(high, low, spec):
    codes = {name: index for index, name in enumerate(spec.colours)}
    with separate_bake_layer(high, low, spec.bake_apart) as moved:
        setups = {
            'normal': ('NORMAL', None), 'ao': ('AO', None), 'kavitaet': ('EMIT', lambda o: cavity),
            'zonen': ('EMIT', lambda obj: constant((codes[spec.material(obj)] / 16, 0, 0))),
            'position': ('EMIT', lambda obj: unshifted_position if obj in moved else position),
            'richtung': ('EMIT', lambda o: direction),
        }
        baked = bake_maps(high, low, setups, SIZE, extrusion=.02, distance=.06)
    return {name: pixels(picture) for name, picture in baked.items()}


def add_shapes(low, keys):
    """Store each brush as a relative Blender shape key on the final UV-mapped topology."""
    if not keys:
        return
    basis = low.shape_key_add(name='Basis')
    for name, offset in keys.items():
        target = low.shape_key_add(name=name)
        for point, original in zip(target.data, basis.data):
            point.co = original.co + offset(original.co.copy())


def export(low, armature, path, variants):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (low, armature, *variants):
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_materials='NONE', export_tangents=True, export_animations=False,
                              export_skins=True, export_yup=True)


def main(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / 'public' / 'characters'
    study = Path.cwd() / '.blender' / spec.key
    study.mkdir(parents=True, exist_ok=True)
    parts, low_hands = spec.sculpt()
    high = [*parts, *(smooth_copy(hand) for hand in low_hands)]
    low = game_mesh(parts if spec.separate_hands else high, low_hands, spec)
    maps = bake_figure(high, low, spec)
    np.savez_compressed(study / 'karten.npz', **maps)
    if not spec.regions:
        write(maps['normal'], output / f'{spec.file}-normal.png')
    variants = spec.variants(low, high) if spec.variants else []
    add_shapes(low, spec.shape_keys)
    armature = bind(low, spec)
    if spec.refine_weights:
        spec.refine_weights(low, high, spec)
    for obj in variants:
        bind_part(obj, armature, segments(spec.rig), beard=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'export.blend'))
    export(low, armature, output / f'{spec.file}.glb', variants)
    print('DREIECKE', spec.name, sum(len(p.vertices) - 2 for p in low.data.polygons))
    for obj in (low, armature, *variants):
        obj.hide_render = True
    render_guides(high, study / 'vorlagen', spec)
