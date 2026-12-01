import type { HeroGearRig } from './hero-gear-rig'
import { catalogue } from './hero-gear-body-catalogue'
import { finish, lining, mount, sections } from './hero-gear-body-fit'
import { PixelMesh } from './pixel-mesh'
import { attachHeroLegGear } from './hero-gear-body-legs'
import { tailoredWaist } from './hero-gear-body-waist'

const trunk = ['Koerper', 'Oberkoerper', 'Arm_left', 'Arm_right', 'Bein_left', 'Bein_right']

function dressTrunk(rig: HeroGearRig, slot: 'chest' | 'waist') {
  const gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const shoulder = Math.abs(rig.joints.getObjectByName('Arm_right')!.position.x)
  const chest = slot === 'chest'
  const heights = chest ? [.963, .974, 1.035, 1.12, 1.19, 1.25, 1.285, 1.305] : [.931, .94, .96, .987, 1.002]
  const rows = sections(rig, trunk, heights, chest ? .013 : .021,
    (x, y, z) => Math.abs(x) < shoulder * (y < 1.16 ? .78 : .84) && z > -.25 && z < .25)
  if (rows.length < 2) return
  if (!chest && tailoredWaist(rig, rows)) return
  const bone = chest ? 'Oberkoerper' : 'Koerper'
  const mesh = new PixelMesh()
  const liningRows = chest ? [...rows, { ...rows.at(-1)!, y: 1.327, width: .174, depth: .169, z: 0 }] : rows
  lining(mesh, liningRows, gear, finish(slot, gear), !chest, chest)
  mount(rig, slot, bone, mesh.mesh())
  mount(rig, slot, bone, catalogue(rig, slot, gear, rows))
  if (chest) rig.coverShirt(rows[1].y, 1.25, Math.min(...rows.map(row => row.width)) * .44)
}

/** Mount each selected torso or leg piece on the corresponding anatomical joint. */
export function attachHeroBodyGear(rig: HeroGearRig) {
  dressTrunk(rig, 'chest')
  dressTrunk(rig, 'waist')
  attachHeroLegGear(rig)
}
