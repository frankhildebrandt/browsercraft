import { Block, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType } from '../block-type'
import { NamedStateBlock } from './named-state-block'
import { safeSymbols } from './purser-safe'

const wheels = ['Erstes', 'Zweites', 'Drittes'] as const

/** Engraved texts in state order. Extend the list at the end so placed plaques keep their wording. */
export const plaqueTexts = [
  'Messingtafel · White Star Line',
  ...wheels.flatMap(wheel => safeSymbols.map(symbol => `Messingtafel · ${wheel} Tresorrad: ${symbol}`)),
  ...[1, 2, 3, 4, 5].map(boiler => `Messingtafel · Hafenbetrieb: Kessel ${boiler} von Backbord unter Dampf`),
  'Wegweiser · Kommandobrücke und Ruderhaus', 'Wegweiser · Marconi-Funkraum', 'Wegweiser · Turnsaal',
  'Wegweiser · Große Treppe', 'Wegweiser · Gesellschaftssalon', 'Wegweiser · Lese- und Schreibzimmer',
  'Wegweiser · Rauchsalon Erster Klasse', 'Wegweiser · Verandacafé und Palmenhof', 'Wegweiser · Café Parisien',
  'Wegweiser · À-la-carte-Restaurant', 'Wegweiser · Büro des Zahlmeisters', 'Wegweiser · Empfangssalon',
  'Wegweiser · Speisesaal Erster Klasse', 'Wegweiser · Speisesaal Zweiter Klasse', 'Wegweiser · Bibliothek Zweiter Klasse',
  'Wegweiser · Hauptküche', 'Wegweiser · Scotland Road', 'Wegweiser · Speisesaal Dritter Klasse',
  'Wegweiser · Türkisches Bad', 'Wegweiser · Schwimmbad', 'Wegweiser · Squashhalle', 'Wegweiser · Postraum',
  'Wegweiser · Laderaum', 'Wegweiser · Kesselraum 1', 'Wegweiser · Kesselraum 2', 'Wegweiser · Kesselraum 3',
  'Wegweiser · Kesselraum 4', 'Wegweiser · Kesselraum 5', 'Wegweiser · Kesselraum 6',
  'Wegweiser · Kolbenmaschinenraum', 'Wegweiser · Turbinenraum', 'Wegweiser · Dynamoraum', 'Wegweiser · Wellentunnel',
  'Wegweiser · Aufenthaltsraum Dritter Klasse', 'Wegweiser · Mannschaftslogis', 'Wegweiser · Krähennest',
  'Wegweiser · Achterbrücke', 'Wegweiser · Kapitänskajüte', 'Wegweiser · Lazarett',
] as const
export type PlaqueText = typeof plaqueTexts[number]

export const plaqueId = (text: PlaqueText) => Block.BrassPlaque + plaqueTexts.indexOf(text)
export const safeCluePlaque = (wheel: number, symbol: number) => Block.BrassPlaque + 1 + wheel * safeSymbols.length + symbol
export const harbourBoilerPlaque = (boiler: number) => Block.BrassPlaque + 1 + wheels.length * safeSymbols.length + boiler

const stand: BoxParts = [[[.44, 0, .44], [.56, .6, .56]], [[.16, .58, .16], [.84, .72, .84]], [[.34, 0, .34], [.66, .06, .66]]]

/** A reading stand whose engraving shows in the target display. It never blocks a passage. */
export class BrassPlaque extends NamedStateBlock {
  constructor() {
    super(Block.BrassPlaque, plaqueTexts[0], '#c9a14e', {
      category: 'metal', pattern: 'polished', build: false, drop: Item.CopperIngot, shape: stand, solid: false,
    })
  }

  override get stateCount() { return plaqueTexts.length }

  override stateAt(offset: number): BlockType {
    return offset ? this.namedState(offset, plaqueTexts[offset]) : this
  }
}
