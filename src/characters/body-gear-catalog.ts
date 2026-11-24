// The first six pieces keep their original character-code IDs.
export const baseBodyGear = {
  chest: ['Wickeltunika', 'Reisewams', 'Lamellenweste', 'Brustharnisch', 'Winterjacke', 'Palmfasertop'],
  wrists: ['Leinenwickel', 'Ledermanschetten', 'Lamellenmanschetten', 'Unterarmplatten', 'Fellstulpen', 'Bastbänder'],
  hands: ['Fingerlose Stoffhandschuhe', 'Lederhandschuhe', 'Knöchelschuppen', 'Panzerhandschuhe', 'Fäustlinge', 'Bastgriffe'],
  waist: ['Schärpe', 'Taschenriemen', 'Lamellengürtel', 'Plattengurt', 'Pelzband', 'Knotengurt'],
  legs: ['Bundhose', 'Waldläuferhose', 'Lamellenbeine', 'Knieplatten', 'Gefütterte Hose', 'Wickelshorts'],
  feet: ['Stoffschuhe', 'Wanderstiefel', 'Schuppenschuhe', 'Panzerschuhe', 'Schneestiefel', 'Bastsandalen'],
  back: ['Reiseumhang', 'Lederranzen', 'Lamellenmantel', 'Plattenzeichen', 'Fellmantel', 'Schilftrage'],
} as const

export type BodyGearCategory = keyof typeof baseBodyGear

export const bodyGearVariants = {
  chest: [
    { id: 'wrapCoat', name: 'Wickelüberwurf', material: 'Stoff' },
    { id: 'huntingVest', name: 'Jagdweste', material: 'Leder' },
    { id: 'scaleCuirass', name: 'Schuppenpanzer', material: 'Lamellen' },
    { id: 'shellCuirass', name: 'Schalenharnisch', material: 'Platte' },
    { id: 'ribCuirass', name: 'Rippenpanzer', material: 'Platte' },
    { id: 'bastionCuirass', name: 'Bastionpanzer', material: 'Platte' },
  ],
  wrists: [
    { id: 'wristRibbon', name: 'Handgelenkband', material: 'Stoff' },
    { id: 'buckleCuff', name: 'Schnallenstulpe', material: 'Leder' },
    { id: 'scaleCuff', name: 'Schuppenstulpe', material: 'Lamellen' },
    { id: 'roundBracer', name: 'Rundmanschette', material: 'Platte' },
    { id: 'edgeBracer', name: 'Kantenschiene', material: 'Platte' },
    { id: 'splitBracer', name: 'Spangenschiene', material: 'Platte' },
  ],
  hands: [
    { id: 'handWrap', name: 'Handwickel', material: 'Stoff' },
    { id: 'gripGlove', name: 'Kletterhandschuh', material: 'Leder' },
    { id: 'scaleGlove', name: 'Segmenthandschuh', material: 'Lamellen' },
    { id: 'fistGlove', name: 'Faustpanzer', material: 'Platte' },
    { id: 'clawGlove', name: 'Krallenhandschuh', material: 'Platte' },
    { id: 'sealGlove', name: 'Siegelhandschuh', material: 'Platte' },
  ],
  waist: [
    { id: 'cordBelt', name: 'Kordelbund', material: 'Stoff' },
    { id: 'pouchBelt', name: 'Taschenschärpe', material: 'Leder' },
    { id: 'chainBelt', name: 'Kettengurt', material: 'Lamellen' },
    { id: 'shieldBelt', name: 'Schildgürtel', material: 'Platte' },
    { id: 'hipApron', name: 'Hüftschürze', material: 'Leder' },
    { id: 'braidBelt', name: 'Bastbund', material: 'Geflecht' },
    { id: 'workApron', name: 'Werkstattschürze', material: 'Stoff' },
  ],
  legs: [
    { id: 'tiedKnee', name: 'Kniebund', material: 'Stoff' },
    { id: 'trailPad', name: 'Wanderpolster', material: 'Leder' },
    { id: 'scaleLeg', name: 'Schuppenbeinschild', material: 'Lamellen' },
    { id: 'sideLeg', name: 'Seitenschild', material: 'Platte' },
    { id: 'ridgeKnee', name: 'Gratknie', material: 'Platte' },
    { id: 'blockKnee', name: 'Kniekachel', material: 'Platte' },
  ],
  feet: [
    { id: 'strapSandal', name: 'Riemensandale', material: 'Leder' },
    { id: 'spurBoot', name: 'Sporenstiefel', material: 'Leder' },
    { id: 'scaleBoot', name: 'Schuppenstiefel', material: 'Lamellen' },
    { id: 'jointBoot', name: 'Gelenk-Panzerschuh', material: 'Platte' },
    { id: 'ridgeBoot', name: 'Gratstiefel', material: 'Platte' },
    { id: 'blockBoot', name: 'Blockstiefel', material: 'Platte' },
  ],
  back: [
    { id: 'shortCape', name: 'Kurzmantel', material: 'Stoff' },
    { id: 'slingBag', name: 'Schultertasche', material: 'Leder' },
    { id: 'scaleCape', name: 'Schuppenüberwurf', material: 'Lamellen' },
    { id: 'backShield', name: 'Rückenschild', material: 'Platte' },
    { id: 'bannerFrame', name: 'Bannerrahmen', material: 'Stoff' },
    { id: 'wovenPack', name: 'Flechtrucksack', material: 'Geflecht' },
  ],
} as const satisfies Record<BodyGearCategory, readonly { id: string; name: string; material: string }[]>

type Variant<C extends BodyGearCategory> = typeof bodyGearVariants[C][number]['id']
export type BodyGearVariant = Variant<BodyGearCategory>

export function bodyGearVariant(category: BodyGearCategory, piece: number) {
  return bodyGearVariants[category][piece - 1 - baseBodyGear[category].length]
}

export function bodyGearPiece<C extends BodyGearCategory>(category: C, id: Variant<C>) {
  return baseBodyGear[category].length + bodyGearVariants[category].findIndex(item => item.id === id) + 1
}
