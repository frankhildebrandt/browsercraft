"""Scripted sculpting: simple solids fused by voxel remeshing, then shaped with brush strokes.

Coordinates are Blender's (+Z up, -Y forward). Strokes move vertices along their normals with a falloff
around a 3D polyline, like a crease or inflate brush dragged over a high-resolution sculpt.
"""

from math import cos, pi, sin

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


def _link(bm, name):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def ellipsoid(center, radius, name='Ellipsoid', rotation=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
    bmesh.ops.scale(bm, vec=Vector(radius), verts=bm.verts)
    if rotation:
        bmesh.ops.rotate(bm, matrix=Matrix.Rotation(rotation[1], 3, rotation[0]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return _link(bm, name)


def capsule(a, b, ra, rb, name='Kapsel', sides=24):
    """A tapered capsule from a to b with hemispherical ends of radius ra and rb."""
    a, b = Vector(a), Vector(b)
    axis = b - a
    length = axis.length
    profile = [(-ra * cos(t * pi / 2), ra * sin(t * pi / 2)) for t in np.linspace(0, 1, 7)]
    profile += [(length * t, ra + (rb - ra) * t) for t in np.linspace(.2, .8, 4)]
    profile += [(length + rb * sin(t * pi / 2), rb * cos(t * pi / 2)) for t in np.linspace(0, 1, 7)]
    bm = bmesh.new()
    rings = []
    for s, r in profile:
        ring = [bm.verts.new((cos(k * 2 * pi / sides) * r, sin(k * 2 * pi / sides) * r, s)) for k in range(sides)]
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for k in range(sides):
            n = (k + 1) % sides
            bm.faces.new((lower[k], lower[n], upper[n], upper[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    rotation = Vector((0, 0, 1)).rotation_difference(axis.normalized()).to_matrix()
    bmesh.ops.rotate(bm, matrix=rotation, verts=bm.verts)
    bmesh.ops.translate(bm, vec=a, verts=bm.verts)
    return _link(bm, name)


def rounded_box(center, half, bevel, name='Block'):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.scale(bm, vec=Vector(half), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=5, profile=.5, affect='EDGES')
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    return _link(bm, name)


def _reach(stiffness, threshold):
    """Fraction of a metaball's radius where its field alone reaches the threshold."""
    return (1 - (threshold / stiffness) ** (1 / 3)) ** .5


class Blob:
    """Smoothly blended solids, like clay masses pressed together; negative ones press dents in."""

    THRESHOLD = .6

    def __init__(self, name, resolution=.0025):
        self.data = bpy.data.metaballs.new(name)
        self.data.resolution = resolution
        self.data.threshold = self.THRESHOLD
        self.name = name

    def _element(self, kind, center, radius, stiffness, negative):
        element = self.data.elements.new()
        element.type = kind
        element.co = center
        element.stiffness = stiffness
        element.use_negative = negative
        element.radius = radius / _reach(stiffness, self.THRESHOLD)
        return element

    def ellipsoid(self, center, half, stiffness=4.0, rotation=None, negative=False):
        largest = max(half)
        element = self._element('ELLIPSOID', center, largest, stiffness, negative)
        element.size_x, element.size_y, element.size_z = (h / largest for h in half)
        if rotation:
            element.rotation = Matrix.Rotation(rotation[1], 4, rotation[0]).to_quaternion()
        return self

    def box(self, center, half, stiffness=4.0, rounding=.6, negative=False):
        """A rounded block; `rounding` is the share of the smallest half size spent on the corner radius."""
        radius = min(half) * rounding
        element = self._element('CUBE', center, radius, stiffness, negative)
        element.size_x, element.size_y, element.size_z = (max(h - radius, 1e-4) for h in half)
        return self

    def capsule(self, a, b, radius, stiffness=4.0, negative=False):
        a, b = Vector(a), Vector(b)
        element = self._element('CAPSULE', (a + b) / 2, radius, stiffness, negative)
        element.size_x = (b - a).length / 2
        element.rotation = Vector((1, 0, 0)).rotation_difference((b - a).normalized())
        return self

    def mesh(self):
        obj = bpy.data.objects.new(self.name, self.data)
        bpy.context.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target='MESH')
        return bpy.context.view_layer.objects.active


def fuse(objects, name, voxel=.0012, smooth=3, subdivide=0):
    """Join solids and voxel-remesh them into one watertight sculpt with softened intersections.

    `subdivide` smooths coarse, faceted inputs first so their facets do not print into the sculpt.
    """
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    if subdivide:
        surface = obj.modifiers.new('Glatt', 'SUBSURF')
        surface.levels = subdivide
        bpy.ops.object.modifier_apply(modifier=surface.name)
    obj.name = name
    remesh = obj.modifiers.new('Voxel', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    if smooth:
        soften = obj.modifiers.new('Weich', 'SMOOTH')
        soften.factor, soften.iterations = .5, smooth
        bpy.ops.object.modifier_apply(modifier=soften.name)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


class Sculpt:
    """Brush strokes on a dense mesh. Call `commit()` to write the vertex positions back."""

    def __init__(self, obj):
        self.obj = obj
        mesh = obj.data
        self.co = np.zeros(len(mesh.vertices) * 3, np.float64)
        mesh.vertices.foreach_get('co', self.co)
        self.co = self.co.reshape(-1, 3)
        self.refresh()

    def refresh(self):
        mesh = self.obj.data
        self.commit()
        normals = np.zeros(len(mesh.vertices) * 3, np.float64)
        mesh.vertices.foreach_get('normal', normals)
        self.normal = normals.reshape(-1, 3)
        self.tree = BVHTree.FromObject(self.obj, bpy.context.evaluated_depsgraph_get())

    def commit(self):
        self.obj.data.vertices.foreach_set('co', self.co.ravel())
        self.obj.data.update()

    def on_face(self, x, z, front=-1.0):
        """The surface point seen from the front at (x, z)."""
        hit = self.tree.ray_cast(Vector((x, front, z)), Vector((0, 1, 0)))[0]
        return np.array(hit if hit else (x, 0, z))

    def distance(self, points):
        """Distance of every vertex to a 3D polyline (or a single point)."""
        points = np.asarray(points, np.float64)
        if len(points) == 1:
            return np.linalg.norm(self.co - points[0], axis=1)
        best = np.full(len(self.co), np.inf)
        for a, b in zip(points, points[1:]):
            ab = b - a
            t = np.clip(((self.co - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
            best = np.minimum(best, np.linalg.norm(self.co - (a + t[:, None] * ab), axis=1))
        return best

    def stroke(self, points, radius, depth, kind='soft', mask=None):
        """Move vertices along their normals: `soft` inflates or hollows, `crease` cuts a sharp V."""
        d = self.distance(points) / radius
        if kind == 'crease':
            weight = np.clip(1 - d, 0, 1) ** 2.4
        else:
            weight = np.exp(-d * d * 2.2) * (d < 1.6)
        if mask is not None:
            weight *= mask
        self.co += self.normal * (depth * weight)[:, None]

    def grab(self, points, radius, offset, mask=None):
        """Move a soft region around a polyline by a fixed offset, like a grab brush."""
        d = self.distance(points) / radius
        weight = np.exp(-d * d * 2.2) * (d < 1.6)
        if mask is not None:
            weight *= mask
        self.co += np.asarray(offset)[None, :] * weight[:, None]

    def face_grab(self, xz, radius, offset, mirror=True):
        """A grab drawn on the face from the front; the x offset mirrors with the side."""
        for side in ((1, -1) if mirror else (1,)):
            points = [self.on_face(side * x, z) for x, z in xz]
            self.grab(points, radius, (side * offset[0], offset[1], offset[2]), self.front_mask(.6))

    def face_stroke(self, xz, radius, depth, kind='soft', mirror=True, lift=0.0):
        """A stroke drawn on the face as seen from the front, optionally mirrored to the other side."""
        for side in ((1, -1) if mirror else (1,)):
            points = [self.on_face(side * x, z) + np.array((0, -lift, 0)) for x, z in xz]
            self.stroke(points, radius, depth, kind, self.front_mask())

    def front_mask(self, softness=.35):
        return np.clip((-self.normal[:, 1] + .05) / softness, 0, 1)
