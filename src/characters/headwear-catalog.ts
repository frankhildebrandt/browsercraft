// Append entries to keep the existing headwear IDs in character codes.
export const headwearCatalog = [
  { kind: 'linen', name: 'Leinenkappe', material: 'Stoff' },
  { kind: 'brim', name: 'Krempenhut', material: 'Leder' },
  { kind: 'scale', name: 'Schuppenhaube', material: 'Lamellen' },
  { kind: 'brow', name: 'Stirnhelm', material: 'Platte' },
  { kind: 'fur', name: 'Fellkapuze', material: 'Fell' },
  { kind: 'reed', name: 'Schilfkranz', material: 'Geflecht' },
  { kind: 'storm', name: 'Wetterkapuze', material: 'Stoff' },
  { kind: 'leather', name: 'Lederhaube', material: 'Leder' },
  { kind: 'lamellar', name: 'Lamellenkappe', material: 'Lamellen' },
  { kind: 'spangen', name: 'Spangenhelm', material: 'Platte' },
  { kind: 'visor', name: 'Visierhelm', material: 'Platte' },
  { kind: 'crest', name: 'Kammhelm', material: 'Platte' },
  { kind: 'visorOpen', name: 'Visierhelm (offen)', material: 'Platte' },
] as const

export type HeadwearKind = typeof headwearCatalog[number]['kind']

export function headwearPiece(kind: HeadwearKind) {
  return headwearCatalog.findIndex(headwear => headwear.kind === kind) + 1
}
