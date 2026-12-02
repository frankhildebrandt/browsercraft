import { Block as B } from '../../world/block-ids'
import { DecorativeBlock } from './decorative-block'

/** A bail handle, rolled rim and foot rings keep the churn legible against the snow. */
export function milkChurn(cold: boolean) {
  return new DecorativeBlock(cold ? B.ChilledMilkChurn : B.MilkChurn,
    cold ? 'Milchkanne mit Reifbeschlag' : 'Warme Milchkanne · auf Eis kühlen', cold ? '#9ed3d3' : '#c69063', {
      category: 'metal', pattern: cold ? 'rimeveins' : 'beatenCopper', top: 'metal', harvestByHand: true,
      shape: [[[.23, 0, .23], [.77, .08, .77]], [[.20, .08, .20], [.80, .50, .80]],
        [[.26, .50, .26], [.74, .59, .74]], [[.34, .59, .34], [.66, .72, .66]],
        [[.29, .72, .29], [.71, .76, .71]], [[.17, .45, .46], [.22, .89, .54]],
        [[.78, .45, .46], [.83, .89, .54]], [[.17, .88, .46], [.83, .94, .54]]],
      useReplacement: cold ? undefined : B.ChilledMilkChurn,
      useLinks: cold ? undefined : [{ offset: [0, -1, 0], from: B.Ice, to: B.Ice }],
      useBlockedNotice: 'Die Kanne bleibt warm. Unten am Schnee glänzt blankes Eis.',
    })
}
