import type { FolkId } from '../../characters/catalog'

interface FolkMotion {
  cycle: number
  reach: number
  lift: number
  support: number
  crouch: number
  lean: number
  swing: number
  sway: number
  uneven?: number
  swim?: 'sweep' | 'paddle'
}

const motionByFolk: Record<FolkId, FolkMotion> = {
  human: { cycle: .76, reach: .34, lift: .12, support: .61, crouch: .065, lean: .04, swing: .52, sway: .055 },
  tusk: { cycle: .91, reach: .43, lift: .19, support: .64, crouch: .092, lean: .15, swing: .79, sway: .095 },
  gnome: { cycle: .60, reach: .29, lift: .16, support: .56, crouch: .065, lean: .06, swing: .67, sway: .061 },
  dwarf: { cycle: .85, reach: .29, lift: .084, support: .72, crouch: .043, lean: .065, swing: .42, sway: .083 },
  elf: { cycle: .79, reach: .43, lift: .081, support: .58, crouch: .067, lean: .005, swing: .45, sway: .031 },
  ox: { cycle: 1.04, reach: .40, lift: .18, support: .70, crouch: .075, lean: .11, swing: .42, sway: .109 },
  bone: { cycle: .91, reach: .35, lift: .075, support: .66, crouch: .088, lean: .21, swing: .31, sway: .072, uneven: .29 },
  star: { cycle: .86, reach: .38, lift: .112, support: .61, crouch: .061, lean: .015, swing: .39, sway: .036 },
  troll: { cycle: .88, reach: .46, lift: .17, support: .62, crouch: .126, lean: .27, swing: .86, sway: .087, uneven: .12 },
  kobold: { cycle: .57, reach: .27, lift: .15, support: .55, crouch: .092, lean: .17, swing: .39, sway: .046 },
  satyr: { cycle: .68, reach: .39, lift: .245, support: .52, crouch: .077, lean: .085, swing: .59, sway: .071 },
  reef: { cycle: .84, reach: .33, lift: .084, support: .65, crouch: .069, lean: .035, swing: .36, sway: .054, swim: 'sweep' },
  scale: { cycle: .73, reach: .42, lift: .113, support: .63, crouch: .092, lean: .18, swing: .47, sway: .098, swim: 'paddle' },
  spore: { cycle: .78, reach: .24, lift: .19, support: .59, crouch: .073, lean: .035, swing: .38, sway: .14 },
  stone: { cycle: 1.14, reach: .32, lift: .07, support: .75, crouch: .041, lean: .09, swing: .24, sway: .081 },
  lynx: { cycle: .63, reach: .43, lift: .092, support: .56, crouch: .147, lean: .16, swing: .42, sway: .028 },
}

const styles = [
  { cadence: 1.035, reach: 1.05, lift: .94, armSpace: .174, pitch: .026, roll: .83, twist: .90, elbow: .29 },
  { cadence: .963, reach: .95, lift: 1.10, armSpace: .089, pitch: -.010, roll: 1.17, twist: 1.21, elbow: .22 },
] as const

/** Layer a different stance and weight transfer on top of each folk's cadence. */
export function motionProfile(folk: FolkId, presentation: number) {
  const style = styles[presentation]
  const profile = motionByFolk[folk]
  return {
    ...profile,
    cycle: profile.cycle * style.cadence,
    reach: profile.reach * style.reach,
    lift: profile.lift * style.lift,
    lean: profile.lean + style.pitch,
    roll: profile.sway * style.roll,
    twist: profile.sway * style.twist,
    armSpace: style.armSpace,
    elbow: style.elbow,
    uneven: profile.uneven ?? 0,
  }
}

export type MotionProfile = ReturnType<typeof motionProfile>
