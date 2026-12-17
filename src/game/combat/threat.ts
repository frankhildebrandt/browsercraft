import { ThreatTable as Ranking } from 'slop3.js/simulation/threat'

/** A mob only turns to another attacker once that one leads its current target by this factor. */
const SWITCH_LEAD = 1.1

export class ThreatTable extends Ranking {
  constructor() { super(SWITCH_LEAD) }
}
