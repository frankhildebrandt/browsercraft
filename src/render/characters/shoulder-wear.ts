import { shoulderCatalog } from '../../characters/shoulder-catalog'
import type { ShoulderKind } from '../../characters/shoulder-catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { ArmorFit } from './armor-fit'
import { folkShoulder } from './folk-armor'
import type { ArmorStyle } from './folk-plate'
import { shoulderBrooch, shoulderDrape, shoulderFur, shoulderMantle, shoulderPadding, shoulderReeds, shoulderThorns } from './shoulder-cloth'
import { shoulderBraces, shoulderCrest, shoulderLamellar, shoulderScales, shoulderShield } from './shoulder-plates'
import type { PixelMesh } from './pixel-mesh'
import { isSoftShoulder, wearSoftShoulder } from './fitted-shoulders'

const shoulderDesigns = {
  drape: shoulderDrape, padded: shoulderPadding, lamellar: shoulderLamellar, ridge: folkShoulder,
  fur: shoulderFur, reed: shoulderReeds, mantle: shoulderMantle, scales: shoulderScales, brace: shoulderBraces,
  crest: shoulderCrest, shield: shoulderShield, thorns: shoulderThorns, brooch: shoulderBrooch,
} satisfies Record<ShoulderKind, (fit: ArmorFit, style: ArmorStyle) => void>

/** Fit the selected shoulder cut to this folk and arm, including asymmetric options. */
export function wearShoulders(mesh: PixelMesh, gear: Gear, position: Vec3, dimensions: Vec3, style: ArmorStyle, side: number) {
  const shape = shoulderCatalog[gear.piece - 1]
  if (!shape) return
  if (isSoftShoulder(shape.kind)) return wearSoftShoulder(mesh, gear, shape.kind, position, dimensions)
  const finish = shape.material === 'Platte' || shape.material === 'Lamellen' ? style.finish : 'matte'
  const fit = new ArmorFit(mesh, gear, position, dimensions, { mirror: side, finish })
  shoulderDesigns[shape.kind](fit, style)
}
