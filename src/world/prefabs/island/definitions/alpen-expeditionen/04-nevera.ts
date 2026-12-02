import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { cellarStair, snowDrum } from '../../parts/nevera/well'
import { toolshed } from '../../parts/nevera/shed'
import { landwardSteps } from '../../parts/signal-station/quarters'

export default definePrefab({
  id: 'alpen-nevera', name: 'Nevèra vom letzten Schnee', family: 'snow-cellar', site: 'field',
  landmark: true, infill: 'afterTrails', trimOffset: 0,
  profile: { width: 15, length: 10, height: 11, groundProbeReach: 12, maxGroundRelief: 7, requiresAccess: true },
  lore: { stories: [
    'Als der Föhn im Mai den letzten Hang blank fraß, schaufelte Nela den Schneerest der Nordrinne in diesen Schacht. Ihr Bruder hielt die Milch für verloren. Beim nächsten Alpabzug trugen sie gemeinsam acht Laibe hinunter.',
    'Die Kanne für die Abendmilch steht in der Truhe im Geräteanbau. Auf den rauen Steinen unten bleibt die Milch warm. Setze die Kanne auf das blanke Eis neben den Krügen und kühle sie dort. Am Henkel kannst du sie wieder mitnehmen.',
  ] },
}, p => {
  const high = p.appearance('Hofgestalt', ['Spitzkappe mit kurzer Laube', 'Flachkappe mit langer Remise']) === 'Spitzkappe mit kurzer Laube'
  const shedX = high ? -10 : 10
  snowDrum(p, high)
  cellarStair(p)
  p.place(toolshed, [shedX, 0, 1], !high)
  const left = Math.min(-2, shedX - 2), right = Math.max(2, shedX + 2)
  for (let x = left; x <= right; x++) for (let z = 7; z <= 9; z++) p.post(x, -1, z, B.Granite)
  p.box(left, 0, 7, right, 0, 9, B.LimestoneAshlar)
  p.box(Math.min(-1, shedX - 1), 1, 7, Math.max(1, shedX + 1), 3, 9, B.Air)
  p.box(shedX - 1, -3, 4, shedX + 1, 0, 7, B.LarchParquet)
  p.box(shedX - 1, 1, 4, shedX + 1, 3, 7, B.Air)
  for (const x of [shedX - 2, shedX + 2]) {
    p.cell(x, 1, 9, B.StonePlanter)
    p.cell(x, 2, 9, B.SnowLichen)
  }
  p.place(landwardSteps, [0, 0, 9], { run: 1, stair: B.LimestoneStairs, footing: B.Limestone })
})
