import {
  clothFinish, hairFinish, leatherFinish, matteFinish, metalFinish, skinFinish, woodFinish,
} from 'slop3.js/materials/finishes'

export const finishes = {
  matte: matteFinish, cloth: clothFinish, leather: leatherFinish, wood: woodFinish,
  skin: skinFinish, hair: hairFinish, metal: metalFinish,
}

export type Finish = keyof typeof finishes
