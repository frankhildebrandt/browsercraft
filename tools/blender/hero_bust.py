"""Clay bust of the heroic Wegmensch man: the high-resolution sculpt that game textures are baked from.

npm run blender -- tools/blender/hero_bust.py

Coordinates are Blender's (+Z up, -Y forward) in head space: the head joint is the origin at the chin.
The anatomical Wegmensch head is the starting form; stylizing masses and brush strokes are added on top. Renders front, three-quarter and profile views to .blender/bust/lehm.png.
"""

from math import cos, pi, radians, sin
from pathlib import Path
import sys
from dataclasses import dataclass

import bmesh
import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hero_bust_hair import all_hair
from hero_head import head as anatomical_head
from sculpt_forms import Blob, Sculpt, ellipsoid, fuse
from wardrobe import aim

EYE = (.036, -.088, .158)
EYE_RADIUS = .018


@dataclass(frozen=True)
class Character:
    """How weathered and how grim the face is, each from 0 (young, neutral) to 1 (old, scowling)."""
    age: float = 0.0
    scowl: float = 0.0


def lid_arc(side, upper, scowl):
    """Points of a lid rim wrapped around the front of the eyeball, from the inner to the outer corner."""
    ex, ey, ez = EYE
    r = EYE_RADIUS * 1.12
    opening = (_lerp(.75, .4, scowl) if upper else -.62)
    points = []
    for t in np.linspace(0, 1, 9):
        a = pi * (1 - t)
        dx = cos(a) * r * .97
        # The upper lid rises slightly toward the outer corner; a scowl lowers it over the eye.
        dz = (sin(a) * opening + (.14 if upper else .05) * (t - .5)) * r
        dy = -np.sqrt(max(r * r - dx * dx - dz * dz, 1e-8))
        points.append((side * (ex + dx), ey + dy, ez + dz))
    return points


def lid_blob(traits):
    """Upper lids with a fold of skin up to the brow, and thin lower lids."""
    blob = Blob('Lider', .0012)
    for side in (1, -1):
        for upper, thickness in ((True, .0036), (False, .0024)):
            arc = lid_arc(side, upper, traits.scowl)
            for a, b in zip(arc, arc[1:]):
                blob.capsule(a, b, thickness, 3)
            if upper:
                for a, b in zip(arc[2:-2], arc[3:-1]):
                    blob.capsule(np.add(a, (0, .004, .007)), np.add(b, (0, .004, .007)), .0055, 3)
    return blob.mesh()


def _lerp(a, b, t):
    return a + (b - a) * t


def exaggerate(sculpt, traits):
    """Push the anatomical head into heroic proportions with broad grab and inflate strokes."""
    s = sculpt
    # A firm brow ridge; a scowl tilts it down toward the nose.
    inner = _lerp(.181, .174, traits.scowl)
    s.face_stroke([(.012, inner), (.035, .187), (.06, .189), (.078, .184)], .016, .007)
    if traits.scowl:
        s.face_grab([(.012, .176), (.025, .18)], .016, (0, -.004 * traits.scowl, -.006 * traits.scowl))
    s.refresh()
    # A rounded nose tip with flaring wings and a straight bridge.
    s.face_stroke([(0, .122)], .026, .008, mirror=False)
    s.face_stroke([(.022, .11)], .014, .004)
    s.face_stroke([(0, .145), (0, .165)], .012, .003, mirror=False)
    s.refresh()
    # Cheekbones, a square jaw with strong angles and a firm chin.
    s.face_stroke([(.058, .142), (.07, .136)], .022, .005)
    s.face_grab([(.075, .05), (.07, .03)], .04, (.004, 0, 0))
    s.face_grab([(0, .03), (.02, .03)], .035, (0, -.006, -.002))
    s.refresh()
    # Sockets under the brow for the eyes and lids to sit in.
    ex, ey, ez = EYE
    for side in (1, -1):
        s.stroke([(side * ex, ey - .016, ez)], .022, -.008)
    s.refresh()


def wrinkles(sculpt, traits):
    """Age and temper lines; a young, neutral face keeps only the soft cuts every face has."""
    s, age, scowl = sculpt, traits.age, traits.scowl
    if scowl:
        s.face_stroke([(.008, .172), (.011, .195)], .005, -.0028 * scowl, 'crease')
    if age:
        for z, span in ((.218, .048), (.236, .038)):
            s.face_stroke([(-span, z + .003), (-span * .4, z - .002), (0, z), (span * .4, z - .002), (span, z + .003)],
                          .006, -.0022 * age, 'crease', mirror=False)
        for angle in (-.4, 0, .4):
            s.face_stroke([(.06, .16), (.06 + .022 * cos(angle), .16 + .018 * sin(angle))], .0035, -.0018 * age, 'crease')
        s.face_stroke([(.022, .142), (.036, .138), (.052, .142)], .006, .0016 * age)
    # The nasolabial fold and the cut under the lower lip deepen with age.
    fold = [(.036, .112), (.044, .092), (.046, .072), (.044, .056)]
    s.face_stroke(fold, .009, -_lerp(.0012, .003, age))
    s.face_stroke([(x + .011, z + .004) for x, z in fold[:3]], .012, _lerp(.001, .003, age))
    s.face_stroke([(0, .05), (.016, .052)], .008, -.0015)
    s.commit()


def _cut_below(obj, height):
    """Cut a solid flat at `height` and close the cut so the voxel remesher still sees a solid."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, height),
                           plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.holes_fill(bm, edges=[edge for edge in bm.edges if edge.is_boundary])
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def torso():
    """A thick neck on broad, sloping shoulders, cut off below the chest like a bust."""
    blob = Blob('Oberkoerper', .004)
    blob.capsule((0, .018, -.1), (0, .008, .04), .072)
    # The nape and trapezius rise high behind the skull: no long, thin neck in profile.
    blob.capsule((0, .055, -.07), (0, .05, .07), .055, 3)
    blob.ellipsoid((0, .025, -.19), (.17, .115, .11))
    for side in (1, -1):
        blob.capsule((side * .03, .035, -.035), (side * .17, .025, -.085), .05, 3)
        blob.ellipsoid((side * .2, .02, -.13), (.065, .06, .07), 3)
        blob.ellipsoid((side * .075, -.045, -.17), (.08, .035, .06), 3)
    return _cut_below(blob.mesh(), -.3)


def neck():
    """Only the neck of the bust, a little wider than the body's neck so it covers the join under the collar."""
    blob = Blob('Hals', .004)
    blob.capsule((0, .016, -.06), (0, .008, .04), .077)
    blob.capsule((0, .05, -.04), (0, .05, .07), .055, 3)
    return _cut_below(blob.mesh(), -.03)


def sculpt_head(traits=Character(), bust=True):
    """The sculpted head on a bust (for the clay study) or on a neck only (for the game), and its eyes."""
    material = bpy.data.materials.new('Vorform')
    base = torso() if bust else neck()
    head = fuse([anatomical_head(0, material, lift=0), base], 'Kopf', voxel=.0011, smooth=4, subdivide=2)
    exaggerate(Sculpt(head), traits)
    # Re-fusing with the lids also evens out the skin between the strokes.
    head = fuse([head, lid_blob(traits)], 'Kopf', voxel=.0009, smooth=4)
    wrinkles(Sculpt(head), traits)
    eyes = [ellipsoid((side * EYE[0], EYE[1], EYE[2]), (EYE_RADIUS,) * 3, 'Auge') for side in (1, -1)]
    return head, eyes


def head(traits=Character()):
    head, eyes = sculpt_head(traits)
    return [head, *eyes, *all_hair(head)]


def clay(objects):
    material = bpy.data.materials.new('Lehm')
    bsdf = material.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (.62, .56, .5, 1)
    bsdf.inputs['Roughness'].default_value = .55
    for obj in objects:
        obj.data.materials.clear()
        obj.data.materials.append(material)
        for polygon in obj.data.polygons:
            polygon.use_smooth = True


def render(objects, output):
    """Front, three-quarter and profile in one image, like a turntable sheet."""
    collection = bpy.data.collections.new('Bueste')
    for obj in objects:
        for user in obj.users_collection:
            user.objects.unlink(obj)
        collection.objects.link(obj)
    scene = bpy.context.scene
    spacing = .55
    for index, angle in enumerate((0, -35, -90)):
        instance = bpy.data.objects.new(f'Ansicht {index}', None)
        instance.instance_type = 'COLLECTION'
        instance.instance_collection = collection
        instance.location.x = (index - 1) * spacing
        instance.rotation_euler.z = radians(angle)
        scene.collection.objects.link(instance)
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.035, .035, .04)
    bpy.ops.object.camera_add(location=(0, -3, .03))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .03))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.75
    for location, energy, size in [((-1.2, -2, 2), 260, 1.2), ((1.8, -1, .6), 70, 2), ((0, 2.5, 1.5), 180, 1.5)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, .13))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.render.resolution_x, scene.render.resolution_y = 1500, 560
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / '.blender' / 'bust'
    output.mkdir(parents=True, exist_ok=True)
    parts = head()
    clay(parts)
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'bueste.blend'))
    render(parts, output / 'lehm.png')


if __name__ == '__main__':
    main()
