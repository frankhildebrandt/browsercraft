import { Bone, Group, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import type { UnicornVariant } from '../world/unicorn-habitats'
import { unicornColors, unicornMaterial } from './unicorn-coat'
import { UnicornGeometry } from './unicorn-geometry'
import type { Ring } from './unicorn-geometry'

function leg(g: UnicornGeometry, kind: UnicornVariant, side: number, fore: boolean) {
  const p = unicornColors[kind], x = side * (fore ? .216 : .242), hipZ = fore ? -.49 : .55
  const jointZ = fore ? -.49 : .69, footZ = fore ? -.48 : .58
  const upper = g.joint(fore ? 'Schulter' : 'Hüfte', [x, 1.16, hipZ])
  const lower = g.joint(fore ? 'Vorderfußwurzel' : 'Sprunggelenk', [x, .53, jointZ], upper)
  const sock = kind === 'steppe' ? p.mane : kind === 'woodland' ? 0x49493b :
    kind === 'summit' ? 0x6a5753 : kind === 'snow' ? p.coat : p.marking
  g.tube('fur', p.coat, upper, 9, [
    [x * .80, 1.36, hipZ, .045, .078], [x * .94, 1.28, hipZ, .089, fore ? .121 : .158],
    [x, 1.14, hipZ, fore ? .105 : .148, fore ? .135 : .21],
    [x, .85, fore ? -.445 : .39, .084, fore ? .098 : .154],
    [x, .61, fore ? -.5 : .64, .057, .065],
    [x, .53, jointZ, .064, .073, undefined, lower, .5],
    [x, .43, jointZ, .044, .049, sock, lower, 1],
    [x, .235, footZ + .036, .041, .047, sock, lower, 1],
    [x, .165, footZ + .036, .059, .063, sock, lower, 1],
    [x, .088, footZ - .01, .054, .059, sock, lower, 1],
  ])
  g.tube('plain', p.hoof, lower, 9, [
    [x, .125, footZ - .005, .050, .057], [x, .088, footZ - .014, .062, .069],
    [x, .016, footZ - .038, .074, .089], [x, 0, footZ - .038, .071, .086],
  ])
  if (kind === 'alpine') {
    // Broad fetlock feathers interrupt the silhouette of the shaggy mountain coat.
    g.tube('mane', p.marking, lower, 8, [
      [x, .26, footZ + .04, .041, .048], [x, .162, footZ + .064, .068, .092],
      [x, .093, footZ + .115, .034, .032], [x, .076, footZ + .128, .006, .007],
    ])
  } else if (kind === 'snow') {
    // The soft winter pasterns spread into a bell over each hoof.
    g.tube('fur', p.lock, lower, 10, [
      [x, .36, footZ + .025, .049, .052], [x, .21, footZ + .029, .082, .098],
      [x, .12, footZ + .042, .087, .108], [x, .069, footZ + .047, .064, .097],
    ])
  }
  return { upper, lower }
}

function mane(g: UnicornGeometry, kind: UnicornVariant, neck: number, head: number) {
  const p = unicornColors[kind]
  // Overlapping tapered locks follow the crest from poll to withers.
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = 2.065 - .62 * t, z = -.87 + .52 * t
    const base = (i === 0 ? head : neck), tint = i % 3 === 1 ? p.lock : p.mane
    if (kind === 'steppe') {
      g.tube('mane', tint, base, 7, [
        [0, y - .045, z - .04, .065, .083], [0, y + .09, z + .02, .051, .098],
        [0, y + .15 - .03 * t, z + .15, .009, .013],
      ])
    } else if (kind === 'summit') {
      // Short, wind-combed locks sweep back like the fractured edge of a ridge.
      g.tube('mane', tint, base, 7, [
        [0, y - .035, z - .04, .072, .080], [0, y + .09, z + .02, .087, .078],
        [.047, y + .10, z + .16, .055, .061], [.086, y + .04, z + .30, .006, .009],
      ])
    } else if (kind === 'snow') {
      for (const side of [-1, 1]) g.tube('mane', tint, base, 7, [
        [0, y + .028, z, .077, .111], [side * .085, y + .055, z + .043, .087, .109],
        [side * .156, y - .11, z + .065, .065, .097], [side * .165, y - .26, z + .104, .047, .076],
        [side * .144, y - .35 + .038 * Math.sin(i), z + .144, .012, .015],
      ])
    } else {
      const length = kind === 'alpine' ? .31 : kind === 'woodland' ? .25 : .36
      g.tube('mane', tint, base, 8, [
        [0, y - .045, z - .036, .071, .104], [.02, y + .078, z + .026, .085, .111],
        [.123, y - .016, z + .09, .069, .103], [.153, y - length * .53, z + .12, .047, .089],
        [.112, y - length, z + .16 + .025 * Math.sin(i), .007, .01],
      ])
    }
  }
  // Forelock falls beside the horn.
  g.tube('mane', p.lock, head, 8, [
    [0, 2.11, -.94, .063, .056], [-.055, 2.166, -1.024, .077, .053],
    [-.09, 2.13, -1.13, .046, .044], [-.092, 2.046, -1.216, .008, .01],
  ])
}

function ornaments(g: UnicornGeometry, kind: UnicornVariant, neck: number) {
  const p = unicornColors[kind]
  for (let i = 0; i < 3; i++) {
    const side = i === 1 ? -1 : 1
    const y = 1.884 - i * .125, z = -.75 + i * .114
    const x = side * (side === 1 && kind !== 'steppe' ? .208 : .154)
    if (kind === 'grassland' || kind === 'alpine') {
      const petals = kind === 'alpine' ? 7 : 5
      for (let j = 0; j < petals; j++) {
        const a = 2 * Math.PI * j / petals, dy = Math.cos(a), dz = Math.sin(a)
        const tint = kind === 'alpine' ? 0xfff1d7 : i === 1 ? 0xffdc83 : 0xe9a5a0
        g.tube('plain', tint, neck, 5, [
          [x, y + dy * .006, z + dz * .006, .011, .009],
          [x + side * .007, y + dy * .031, z + dz * .031, .012, .015],
          [x + side * .01, y + dy * .048, z + dz * .048, .004, .006],
        ])
      }
      g.bead(0xe4ac52, neck, x + side * .014, y, z, .014, .017, .017)
    } else if (kind === 'steppe') {
      // Turquoise beads hung in pairs on sun-bronze cords.
      g.tube('plain', 0xebbb70, neck, 6, [
        [x, y + .055, z - .014, .016, .014], [x, y - .022, z, .009, .009],
      ])
      g.bead(p.gem, neck, x, y - .039, z, .022, .035, .023)
    } else if (kind === 'summit') {
      // Small, hexagonal rock crystals in hammered brass settings.
      g.bead(0xb38243, neck, x, y, z, .036, .044, .049)
      g.tube('plain', 0xe9d9bd, neck, 6, [
        [x, y - .022, z, .021, .023], [x + side * .030, y + .012, z, .028, .032],
        [x + side * .043, y + .052, z + .014, .023, .026], [x + side * .060, y + .082, z + .024, .002, .003],
      ])
    } else if (kind === 'snow') {
      // A silver loop carries a cobalt glass drop over the winter mane.
      const tip = side * .22
      g.tube('plain', 0xd5dfe6, neck, 6, [
        [side * .14, y + .10, z - .012, .011, .012], [tip, y + .052, z, .011, .012],
        [tip, y - .017, z, .009, .009],
      ])
      g.tube('plain', p.gem, neck, 8, [
        [tip, y, z, .009, .009], [tip, y - .052, z, .033, .031],
        [tip, y - .071, z, .027, .026], [tip, y - .085, z, .006, .006],
      ])
    } else {
      // Copper seedpods, each nested in a pair of pointed leaves.
      for (const dir of [-1, 1]) g.tube('mane', p.lock, neck, 6, [
        [x, y + .028, z, .011, .012], [x, y + .048, z + dir * .026, .014, .019],
        [x, y + .066, z + dir * .055, .004, .004],
      ])
      g.bead(p.gem, neck, x, y, z, .027, .048, .026)
    }
  }
}

function headDetails(g: UnicornGeometry, kind: UnicornVariant, head: number) {
  const p = unicornColors[kind]
  for (const side of [-1, 1]) {
    const x = side * .101
    g.tube('fur', p.coat, head, 8, [
      [x, 2.08, -.948, .06, .061], [x * 1.10, 2.164, -.922, .062, .049],
      [x * 1.32, 2.271, -.903, .038, .029], [x * 1.42, 2.323, -.89, .008, .008],
    ])
    g.tube('plain', kind === 'alpine' ? 0x8c7378 : 0x9c6e60, head, 7, [
      [x, 2.145, -.963, .039, .017], [x * 1.18, 2.205, -.948, .037, .017],
      [x * 1.35, 2.285, -.919, .006, .006],
    ])
    g.bead(0x302a31, head, side * .163, 2.006, -1.102, .027, .043, .055)
    g.bead(kind === 'alpine' || kind === 'snow' ? 0x7abcd3 : 0xbd9058, head, side * .185, 2.003, -1.112, .009, .029, .028)
    g.bead(0x242229, head, side * .192, 2.002, -1.117, .005, .022, .018)
    g.bead(0xfff7dd, head, side * .195, 2.016, -1.121, .005, .008, .008, 6)
    g.bead(0x453b3a, head, side * .098, 1.756, -1.467, .023, .027, .039)
  }
  const horn = horns[kind]
  const rings: Ring[] = [], segments = 10
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const sweep = horn.forward * t + horn.curve * t * t
    const radius = horn.width * (1 - t) ** .8 + .001
    const tip = kind === 'summit' && t >= .7 ? p.gem : kind === 'snow' && t > .6 ? 0xede8f1 : p.horn
    rings.push([0, 2.109 + horn.height * t, -1.126 - sweep, radius, radius, tip])
  }
  g.tube('horn', p.horn, head, horn.sides, rings)
  g.tube('plain', kind === 'alpine' || kind === 'snow' ? 0xc3eeec : 0xcc9559, head, 10, [
    [0, 2.136, -1.139, horn.width + .004, horn.width + .004],
    [0, 2.157, -1.146, horn.width + .003, horn.width + .003],
    [0, 2.161, -1.147, horn.width - .003, horn.width - .003],
  ])
}

const horns = {
  alpine:    { height: .47, width: .074, forward: .17, curve: 0,    sides: 6 },
  steppe:    { height: .56, width: .074, forward: .28, curve: -.18, sides: 9 },
  grassland: { height: .53, width: .074, forward: .17, curve: 0,    sides: 9 },
  woodland:  { height: .53, width: .074, forward: 0,   curve: .18,  sides: 9 },
  summit:    { height: .56, width: .096, forward: .11, curve: -.44, sides: 5 },
  snow:      { height: .68, width: .065, forward: .20, curve: .04,  sides: 9 },
}

function build(kind: UnicornVariant) {
  const p = unicornColors[kind], g = new UnicornGeometry()
  const body = g.joint('Rumpf', [0, 0, 0])
  const neck = g.joint('Hals', [0, 1.22, -.44])
  const head = g.joint('Kopf', [0, 2.015, -.942], neck)
  const tail = g.joint('Schweif', [0, 1.36, .77])
  g.tube('barrel', 0xffffff, body, 16, [
    [0, 1.22, .89, .115, .14], [0, 1.20, .774, .275, .27],
    [0, 1.17, .50, .329, .329], [0, 1.125, .236, .311, .295], [0, 1.13, -.09, .327, .319],
    [0, 1.16, -.355, .322, .347], [0, 1.19, -.542, .275, .336], [0, 1.19, -.68, .191, .246],
    [0, 1.22, -.731, .1, .146],
  ])
  g.tube('fur', p.coat, neck, 14, [
    [0, 1.16, -.395, .265, .281, undefined, body, .9],
    [0, 1.36, -.508, .236, .293, undefined, body, .4],
    [0, 1.55, -.639, .198, .245], [0, 1.763, -.76, .163, .191],
    [0, 1.936, -.853, .144, .154], [0, 2.019, -.938, .114, .124, undefined, head, .55],
  ])
  g.tube('fur', p.coat, head, 14, [
    [0, 2.015, -.876, .10, .117], [0, 2.009, -.976, .158, .175],
    [0, 1.973, -1.082, .171, .18], [0, 1.898, -1.195, .137, .142],
    [0, 1.826, -1.313, .101, .107], [0, 1.77, -1.409, .102, .092, p.hoof],
    [0, 1.733, -1.467, .108, .088, p.hoof], [0, 1.709, -1.503, .082, .065, p.hoof],
  ])
  headDetails(g, kind, head)
  mane(g, kind, neck, head)
  ornaments(g, kind, neck)
  g.tube('mane', p.mane, tail, 10, [
    [0, 1.368, .77, .098, .097], [0, 1.372, .928, .109, .114],
    [0, 1.213, 1.025, .121, .128], [.018, .927, 1.089, .125, .127],
    [.03, .598, 1.148, .106, .11], [.038, .383, 1.276, .074, .071], [.049, .313, 1.382, .009, .009],
  ])
  g.tube('mane', p.lock, tail, 7, [
    [.045, 1.369, .893, .045, .052], [.085, 1.242, 1.059, .052, .063],
    [.108, .956, 1.099, .049, .054], [.104, .641, 1.173, .037, .047], [.08, .441, 1.271, .007, .009],
  ])
  const legs = [-1, 1].flatMap(side => [leg(g, kind, side, true), leg(g, kind, side, false)])
  return { geometry: g.finish(), material: unicornMaterial(kind), joints: g.joints, body, neck, head, tail, legs, users: 0 }
}

const shared = new Map<UnicornVariant, ReturnType<typeof build>>()
// Offset from diagonal trot for the left fore, left hind, right fore and right hind legs.
const canterShift = [0, 1.2 - Math.PI, 1.2 - Math.PI, 2.4]

/** Feet on Y=0, facing -Z. Instances share one skinned surface per species. */
export function createUnicornModel(kind: UnicornVariant) {
  const shape = shared.get(kind) ?? build(kind)
  if (shape.users++ === 0) shared.set(kind, shape)
  const mesh = new SkinnedMesh(shape.geometry, shape.material)
  const bones = shape.joints.map(({ name }) => { const bone = new Bone(); bone.name = name; return bone })
  for (const [i, joint] of shape.joints.entries()) {
    bones[i].position.set(...joint.center)
    if (i === 0) mesh.add(bones[i])
    else {
      const parent = shape.joints[joint.parent].center
      bones[i].position.sub(new Vector3(...parent))
      bones[joint.parent].add(bones[i])
    }
  }
  mesh.bind(new Skeleton(bones))
  mesh.boundingSphere = new Sphere(new Vector3(0, 1.25, -.18), 2.2)
  mesh.castShadow = true
  mesh.receiveShadow = true
  const object = new Group()
  object.name = `Einhorn ${kind}`
  if (kind === 'alpine') mesh.scale.set(1.11, .97, .97)
  if (kind === 'steppe') mesh.scale.set(.91, 1.045, 1.025)
  if (kind === 'summit') mesh.scale.set(.95, 1.035, 1)
  if (kind === 'snow') mesh.scale.set(1.14, .98, 1.035)
  object.add(mesh)
  let disposed = false
  return {
    object,
    pose(time: number, walk: number, graze: number, stride = time * 4.5, gait = 0, lookYaw = 0) {
      const breath = Math.sin(time * 1.53)
      const look = lookYaw * (1 - graze)
      const trot = Math.min(1, gait), canter = Math.max(0, gait - 1)
      const diagonalLift = (.018 + .026 * trot) * (1 - Math.cos(2 * stride))
      const suspension = .13 * Math.max(0, -Math.cos(stride))
      bones[shape.body].position.y = walk * ((1 - canter) * diagonalLift + canter * suspension)
      bones[shape.body].rotation.x = -.025 * canter * walk * Math.sin(stride)
      bones[shape.neck].rotation.x = -1.54 * graze + .026 * breath + walk * .044 * Math.sin(stride * 2)
      bones[shape.neck].rotation.y = .45 * look
      bones[shape.neck].rotation.z = .035 * Math.sin(time * .62) * (1 - walk)
      bones[shape.head].rotation.x = .55 * graze + .015 * Math.sin(time * (graze > .5 ? 4.1 : 1.53))
      bones[shape.head].rotation.y = .55 * look + .071 * Math.sin(time * .68) * (1 - graze)
      bones[shape.tail].rotation.x = .056 * Math.cos(time * 1.4) + .09 * walk
      bones[shape.tail].rotation.z = .16 * Math.sin(time * 1.69) + .078 * Math.sin(time * 2.24)
      // In canter the trailing hind foot lands first, then the diagonal pair, then the leading forefoot.
      for (let i = 0; i < shape.legs.length; i++) {
        const { upper, lower } = shape.legs[i], fore = i % 2 === 0
        const sidePhase = i >= 2 ? Math.PI : 0
        const hindPhase = fore ? 0 : 1.68 + (Math.PI - 1.68) * trot
        const phase = stride + sidePhase + hindPhase + canterShift[i] * canter
        bones[upper].rotation.x = Math.sin(phase) * (.27 + .15 * trot + .06 * canter) * walk
        bones[lower].rotation.x = -Math.max(0, Math.cos(phase)) * ((fore ? .38 : .27) + .18 * trot) * walk
      }
    },
    /** Three caches bone matrices per skeleton and animation frame. A new occupant needs its own first pose. */
    park() {
      object.removeFromParent()
      const previous = mesh.skeleton
      mesh.skeleton = previous.clone()
      previous.dispose()
    },
    dispose() {
      if (disposed) return
      disposed = true
      object.removeFromParent()
      mesh.skeleton.dispose()
      if (--shape.users === 0) {
        shape.geometry.dispose()
        shape.material.map?.dispose()
        shape.material.normalMap?.dispose()
        shape.material.dispose()
        shared.delete(kind)
      }
    },
  }
}
