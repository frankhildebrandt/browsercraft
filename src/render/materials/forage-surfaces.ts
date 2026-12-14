import { hexColor, shade } from 'slop3.js/materials/patterns'
import type { RGB } from 'slop3.js/materials/patterns'
import { foods } from '../../world/foods'
import { forageTile } from '../../world/tiles'
import { paint } from './surface'
import type { Surface } from './surface'

const sprites = {
  brush: [
    '............', '............', '....gg......', '..gggggg....', '.ggfgggfgg..', 'ggFggfgFggg.', 'gfgllggggggg',
    'gggggflFgfgg', '.ggfggggggg.', '..gggsggg...', '....ss.s....', '.....ss.....',
  ],
  cactus: [
    '............', '.....F......', '....ff......', '....gl......', '.F..gl..f...',
    'ff..gl..Ff..', 'lg..gl..lg..', 'lgg.gl.glg..', '.lggglglg...', '...gglgg....', '....gl......', '....gl......',
  ],
  grain: [
    '............', '............', '..F.....F...', '.Ff..F..ff..', '..F.Ff..Ff..', '..sf.F.Fff..',
    '...s.s..s...', '.g.s.s..s.g.', '..gsgs.gs.g.', '..ssgsgsss..', '...s.s.ss...', '....sssss...',
  ],
  pod: [
    '............', '............', '...ggg......', '..ggll.ggg..', '..gglgsgllg.', '.....sggll..',
    '.gllggs.F...', 'ggllggsfFf..', '.ggg..sfFf..', '......sff...', '.....ss.....', '.....s......',
  ],
  mushroom: [
    '............', '............', '.....FF.....', '....FFFF....', '...Ffffff...', '...ffffff...',
    '....sss..F..', '.FF.sss.Fff.', 'Ffffsss.fff.', '.ss..ss..ss.', '.ss..ss..ss.', '.ss..ss..ss.',
  ],
  rosette: [
    '............', '............', '.....gl.....', '....lggl....', '....lFFl....', '...gFfFfg...',
    'l..lFfff..lg', 'gg..ffff.ggl', 'lgg.fffg.ggl', '.lggggggggl.', '..lggggggl..', '....lggl....',
  ],
} as const

const leaves: RGB = [50, 106, 57]
const highlight: RGB = [102, 152, 64]

export function forageSurfaces(): Record<number, Surface> {
  return Object.fromEntries(foods.map(food => {
    const sprite = sprites[food.shape]
    const fruit = hexColor(food.color)
    const stem: RGB = food.shape === 'mushroom' ? [219, 194, 147] : [112, 91, 54]
    const palette: Record<string, RGB> = { g: leaves, l: highlight, s: stem, f: fruit, F: shade(fruit, 39) }
    return [forageTile(food.block), paint((u, v) => {
      const color = palette[sprite[Math.floor(v * sprite.length)][Math.floor(u * 12)]]
      return { color: color ?? leaves, alpha: Number(Boolean(color)), height: .52, roughness: .82 }
    })]
  }))
}
