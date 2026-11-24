import { features } from '../characters/catalog'
import type { Feature } from '../characters/catalog'
import { gearMaterial, wardrobe } from '../characters/wardrobe'
import type { GearSlot } from '../characters/wardrobe'
import { el } from './elements'

export const characterFeatureLabels: Record<Feature, string> = {
  folk: 'Volk', presentation: 'Geschlecht', body: 'Körperbau', height: 'Größe', head: 'Kopfform', hair: 'Frisur',
  beard: 'Bart', eyes: 'Augenform', brows: 'Augenbrauen', nose: 'Nase', mouth: 'Mund', markings: 'Gesichtszeichnung',
  traits: 'Volksmerkmale', skin: 'Hautfarbe', hairColor: 'Haarfarbe', beardColor: 'Bartfarbe', iris: 'Augenfarbe', paint: 'Abzeichenfarbe',
}

type ColorOption = readonly [label: string, color: number]
type Option = string | ColorOption | { name: string }
const colorHex = (value: number) => `#${value.toString(16).padStart(6, '0')}`

export function fillSelect(select: HTMLSelectElement, choices: readonly (readonly [value: string, label: string])[]) {
  select.replaceChildren(...choices.map(([value, name]) => {
    const option = el('option', '', name)
    option.value = value
    return option
  }))
}

export function field(label: string, options: readonly Option[], read: () => number, change: (index: number) => void) {
  const node = el('label')
  const control = el('span', 'character-field-control')
  const input = el('select')
  const isColor = (option: Option): option is ColorOption => Array.isArray(option)
  const chip = isColor(options[0]) ? el('span', 'character-swatch') : undefined
  const update = () => {
    const index = read()
    const option = options[index]
    input.value = String(index)
    if (chip && isColor(option)) chip.style.backgroundColor = colorHex(option[1])
  }
  fillSelect(input, options.map((option, index) => [String(index),
    typeof option === 'string' ? option : isColor(option) ? option[0] : option.name]))
  input.addEventListener('change', () => change(Number(input.value)))
  if (chip) control.append(chip)
  control.append(input)
  node.append(el('span', '', label), control)
  update()
  return { node, update }
}

export function featureField(key: Feature, read: () => number, change: (index: number) => void) {
  return field(characterFeatureLabels[key], features[key], read, change)
}

export const pieceNames = (slot: GearSlot) => ['Unbelegt', ...wardrobe[slot].pieces.map((piece, index) => `${piece} · ${gearMaterial(slot, index + 1)}`)]
