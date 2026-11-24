import type { FolkId } from './catalog'
import type { GearPreset } from './outfits'
import { bodyGearPiece } from './body-gear-catalog'
import { headwearPiece } from './headwear-catalog'
import { shoulderPiece } from './shoulder-catalog'

interface LocalLoadout extends GearPreset {
  name: string
  home: 0 | 1
  design: string
}

function kit(name: string, home: LocalLoadout['home'], design: string,
  colors: GearPreset['colors'], pattern: number, pieces: GearPreset['pieces']): LocalLoadout {
  return { name, home, design, colors, pattern, pieces }
}

const stormHood = headwearPiece('storm')
const leatherCap = headwearPiece('leather')
const lamellarCap = headwearPiece('lamellar')
const spangenHelm = headwearPiece('spangen')
const crestHelm = headwearPiece('crest')

const mantle = shoulderPiece('mantle')
const scales = shoulderPiece('scales')
const brace = shoulderPiece('brace')
const crest = shoulderPiece('crest')
const shield = shoulderPiece('shield')
const thorns = shoulderPiece('thorns')

// The third outfit is the armor class that the folk's signature set does not cover.
export const folkLoadouts: Record<FolkId, readonly [casual: LocalLoadout, light: LocalLoadout, armor: LocalLoadout]> = {
  human: [
    kit('Erntezeug', 0, 'Leinen, kurze Ärmel und ein Seitentuch für die Arbeit auf den Feldern.',
      [0, 26, 6], 0, [2, 1, 1, 1, 0,
      bodyGearPiece('waist', 'hipApron'), 1, 1, 2]),
    kit('Birkenpfad', 1, 'Reiseleder mit Schulterwurf und einem Ranzen für die langen Waldwege.',
      [31, 25, 0], 5, [leatherCap, mantle, bodyGearPiece('chest', 'huntingVest'), 2, 0,
      2, 2, 2, bodyGearPiece('back', 'slingBag')]),
    kit('Haferschild', 0, 'Lamellen für die Feldwache mit flachen Eisenspangen.',
      [3, 28, 9], 1, [lamellarCap, brace, 3, bodyGearPiece('wrists', 'scaleCuff'), 2,
      bodyGearPiece('waist', 'chainBelt'), 3, 2, 1]),
  ],
  tusk: [
    kit('Aschewickel', 1, 'Lockerer Stoff und ein einseitiger Wurf, den man bei Aschewind hochziehen kann.',
      [17, 5, 12], 1, [1, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      1, 1, 2, 1]),
    kit('Schlackengänger', 0, 'Kurzes Lederwams mit Polstern für Geröllfelder und heiße Felsspalten.',
      [6, 12, 8], 0, [leatherCap, 2, 2, bodyGearPiece('wrists', 'buckleCuff'), 2,
      2, bodyGearPiece('legs', 'trailPad'), 2, 2]),
    kit('Kohlenschuppen', 1, 'Überlappende, nach unten offene Schuppen und breite Schultersegel.',
      [3, 12, 7], 4, [lamellarCap, scales, bodyGearPiece('chest', 'scaleCuirass'), 3, 3,
      3, bodyGearPiece('legs', 'scaleLeg'), 4, 3]),
  ],
  gnome: [
    kit('Marktschürze', 0, 'Kupferrote Schürze mit kurzer Schulterbahn für Werkstatt und Markt.',
      [0, 8, 23], 2, [1, 1, 1, 1, 0,
      bodyGearPiece('waist', 'hipApron'), 1, 1, 2]),
    kit('Kanyonbesatz', 1, 'Staubfarbenes Wams mit genieteten Lederpolstern und tiefem Krempenhut.',
      [5, 7, 22], 6, [2, 2, 2, bodyGearPiece('wrists', 'buckleCuff'), 1,
      2, 2, 2, 2]),
    kit('Kupferklammer', 0, 'Kleine Lamellen, eng gefasst mit Kupferspangen für schmale Werkstattgänge.',
      [7, 23, 1], 2, [lamellarCap, brace, 3, 3, bodyGearPiece('hands', 'scaleGlove'),
      bodyGearPiece('waist', 'chainBelt'), 3, 2, 4]),
  ],
  dwarf: [
    kit('Reiffell', 0, 'Dicke Winterkleidung mit hochgezogenem Fellkragen und gefütterten Stiefeln.',
      [17, 2, 1], 2, [5, 5, 5, 5, 5,
      bodyGearPiece('waist', 'pouchBelt'), 5, 5, 5]),
    kit('Nordwerkleder', 1, 'Kurzes Werkleder über warmen Stulpen und mit freien Fingerspitzen.',
      [6, 19, 0], 0, [leatherCap, 2, 2, 5, bodyGearPiece('hands', 'gripGlove'),
      2, 5, 5, 2]),
    kit('Nordwerkschuppen', 1, 'Kompakte Eisenschuppen und enger Schulterbeschlag für das Nordwerk.',
      [3, 20, 7], 1, [lamellarCap, brace, 3, bodyGearPiece('wrists', 'scaleCuff'), bodyGearPiece('hands', 'scaleGlove'),
      3, 5, 5, 5]),
  ],
  elf: [
    kit('Terrassenleinen', 1, 'Luftige Wickeltunika mit einer einseitigen Schulterbahn gegen Niesel.',
      [0, 27, 24], 6, [stormHood, mantle, bodyGearPiece('chest', 'wrapCoat'), bodyGearPiece('wrists', 'wristRibbon'), 0,
      1, 1, 1, 1]),
    kit('Rankenpfad', 0, 'Weiches Waldleder und durchbrochene Rankengeflechte für Kletterpfade.',
      [24, 26, 28], 5, [leatherCap, thorns, bodyGearPiece('chest', 'huntingVest'), 2, bodyGearPiece('hands', 'gripGlove'),
      2, 2, 2, 1]),
    kit('Wurzelharnisch', 0, 'Harte Blattplatten und hohe, nach außen gerichtete Blattrippen.',
      [25, 24, 9], 3, [crestHelm, crest, bodyGearPiece('chest', 'ribCuirass'), 4, 3,
      4, bodyGearPiece('legs', 'ridgeKnee'), 2, 4]),
  ],
  ox: [
    kit('Weidenleinen', 0, 'Leinen und Flechtgurt mit freien Hufen und Kopfschmuck zwischen den Hörnern.',
      [0, 28, 7], 1, [6, 1, 1, 1, 0,
      bodyGearPiece('waist', 'braidBelt'), 6, 0, 1]),
    kit('Weidegang', 1, 'Gewachstes Treiberleder mit weich gepolsterten Schultern.',
      [31, 26, 5], 0, [leatherCap, 2, 2, 2, 2,
      bodyGearPiece('waist', 'pouchBelt'), 2, 0, 2]),
    kit('Donnerschuppen', 0, 'Bronzelamellen mit einer einzelnen breiten Schulter für die offenen Weiden.',
      [7, 25, 9], 6, [lamellarCap, shield, 3, 3, 3,
      bodyGearPiece('waist', 'chainBelt'), 3, 0, bodyGearPiece('back', 'scaleCape')]),
  ],
  bone: [
    kit('Kryptenleinen', 0, 'Staubfarbene Stoffbahnen und ein langer Tuchwurf für die Grabgänge.',
      [0, 17, 22], 1, [0, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      1, 1, 1, bodyGearPiece('back', 'shortCape')]),
    kit('Torläufer', 1, 'Schlankes Wams mit geschichteten Polstern und kurzem Mantel.',
      [4, 14, 0], 3, [leatherCap, 2, bodyGearPiece('chest', 'huntingVest'), 2, 2,
      2, 2, 2, bodyGearPiece('back', 'shortCape')]),
    kit('Kronenschuppen', 1, 'Kurze Knochenschuppen mit gebundenem Schultersegel.',
      [17, 22, 1], 3, [lamellarCap, scales, 3, bodyGearPiece('wrists', 'scaleCuff'), 3,
      3, 3, bodyGearPiece('feet', 'scaleBoot'), 3]),
  ],
  star: [
    kit('Geodenleinen', 1, 'Helles Stoffgewand mit einer freien Schulter und gefasstem Splitter.',
      [1, 16, 9], 3, [0, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      bodyGearPiece('waist', 'cordBelt'), 1, 1, 1]),
    kit('Hochlandreif', 0, 'Warmer Reisemantel mit kurzen Lederpolstern und gefütterten Stiefeln.',
      [19, 21, 15], 6, [stormHood, 2, 2, 5, 5,
      bodyGearPiece('waist', 'pouchBelt'), 5, 5, 5]),
    kit('Sternsplitter', 1, 'Eng liegende Kristalllamellen mit zwei flachen Prismenspangen.',
      [16, 18, 20], 3, [lamellarCap, brace, 3, bodyGearPiece('wrists', 'scaleCuff'), 3,
      3, 3, bodyGearPiece('feet', 'scaleBoot'), 3]),
  ],
  troll: [
    kit('Mangrovenbast', 1, 'Leichtes Bastgeflecht und freie Hände für nasse Stege und flache Kanäle.',
      [28, 24, 0], 5, [6, 6, 6, 6, 0,
      bodyGearPiece('waist', 'braidBelt'), 6, bodyGearPiece('feet', 'strapSandal'), 6]),
    kit('Moorläufer', 0, 'Gewachstes Leder, hoher Reetbund und widerstandsfähige Wanderstiefel.',
      [24, 27, 6], 5, [leatherCap, thorns, 2, 2, 0,
      2, 2, bodyGearPiece('feet', 'spurBoot'), bodyGearPiece('back', 'wovenPack')]),
    kit('Torfwall', 0, 'Dicht gepresste Schilfplatten mit einem breiten Schulterschild.',
      [25, 4, 29], 5, [spangenHelm, shield, 4, 4, 2,
      4, bodyGearPiece('legs', 'sideLeg'), 2, 3]),
  ],
  kobold: [
    kit('Kreideleinen', 1, 'Staubheller Stoff, Wickelsaum und kurzer Krempenhut für die Kreideklippen.',
      [1, 5, 6], 0, [2, 1, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      1, bodyGearPiece('legs', 'tiedKnee'), 1, 2]),
    kit('Dünenstollen', 0, 'Lederriemen und niedrige Polster, die im engen Stollen Platz lassen.',
      [5, 31, 10], 2, [leatherCap, 2, 2, 2, 1,
      bodyGearPiece('waist', 'pouchBelt'), bodyGearPiece('legs', 'trailPad'), 2, 2]),
    kit('Kreidekeil', 1, 'Kurze Schlagplatten und flache Spangen für die Arbeit unter Felsvorsprüngen.',
      [3, 6, 10], 2, [spangenHelm, brace, bodyGearPiece('chest', 'bastionCuirass'), bodyGearPiece('wrists', 'splitBracer'), 3,
      4, 4, 4, 4]),
  ],
  satyr: [
    kit('Hainwickel', 0, 'Lockeres Tuch, freie Hufe und eine Schulterbahn für den lichten Waldboden.',
      [31, 25, 5], 6, [stormHood, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      bodyGearPiece('waist', 'cordBelt'), 6, 0, 1]),
    kit('Wurzelflecht', 1, 'Rindenleder mit durchbrochenen Dornfächern und geflochtenen Armschienen.',
      [6, 26, 7], 5, [6, thorns, bodyGearPiece('chest', 'huntingVest'), 6, 0,
      6, 2, 0, bodyGearPiece('back', 'wovenPack')]),
    kit('Dornenwall', 0, 'Übereinanderliegende Rindenplatten mit zwei hochgezogenen Dornschultern.',
      [6, 24, 8], 6, [crestHelm, crest, bodyGearPiece('chest', 'ribCuirass'), 4, bodyGearPiece('hands', 'clawGlove'),
      4, 4, 0, 4]),
  ],
  reef: [
    kit('Lagunenbast', 1, 'Leichtes Geflecht mit freien Armen und flachen Sandalen für die Lagune.',
      [21, 11, 22], 1, [6, 6, 6, 6, 0,
      6, 6, bodyGearPiece('feet', 'strapSandal'), 6]),
    kit('Küstensucher', 0, 'Kurzes Wasserleder mit einem flexiblen Fächer aus Pflanzenfasern.',
      [22, 11, 0], 5, [leatherCap, thorns, bodyGearPiece('chest', 'huntingVest'), 6, 0,
      6, 6, bodyGearPiece('feet', 'strapSandal'), 2]),
    kit('Perlenschuppen', 1, 'Flache Schuppen mit breiten Segeln aus polierten Muschelschichten.',
      [23, 20, 11], 4, [lamellarCap, scales, bodyGearPiece('chest', 'scaleCuirass'), 3, 0,
      3, 3, 6, bodyGearPiece('back', 'scaleCape')]),
  ],
  scale: [
    kit('Vulkanleinen', 0, 'Kurze Leinenwickel unter einer einseitigen Bahn für trockene Hitze.',
      [5, 12, 6], 1, [1, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, bodyGearPiece('hands', 'handWrap'),
      1, 6, 2, 1]),
    kit('Basaltläufer', 1, 'Zähes Leder mit enger Polsterung für scharfkantige Basalttrümmer.',
      [4, 7, 10], 4, [leatherCap, 2, 2, bodyGearPiece('wrists', 'buckleCuff'), 2,
      2, bodyGearPiece('legs', 'trailPad'), 2, 2]),
    kit('Lavapanzer', 0, 'Massive Basaltplatten und aufragende Schulterkämme mit glutroten Kanten.',
      [4, 12, 10], 4, [crestHelm, crest, bodyGearPiece('chest', 'bastionCuirass'), 4, 4,
      4, 4, bodyGearPiece('feet', 'ridgeBoot'), 4]),
  ],
  spore: [
    kit('Mondseide', 1, 'Weiche Stofflagen und freie Schirmkrone für die Ufer der Mondseen.',
      [15, 23, 30], 7, [0, 1, bodyGearPiece('chest', 'wrapCoat'), bodyGearPiece('wrists', 'wristRibbon'), 0,
      1, 6, 1, 1]),
    kit('Sporensteig', 0, 'Nässefestes Wams mit leichtem Flechtfächer für die Pfahlwege im Delta.',
      [14, 24, 30], 7, [stormHood, thorns, bodyGearPiece('chest', 'huntingVest'), 6, 0,
      6, 2, 2, bodyGearPiece('back', 'wovenPack')]),
    kit('Mondlamellen', 1, 'Kleine Schirmplatten mit einem breiten Segel aus überlappenden Lagen.',
      [17, 16, 21], 7, [lamellarCap, scales, bodyGearPiece('chest', 'scaleCuirass'), 3, 2,
      3, 3, 2, bodyGearPiece('back', 'scaleCape')]),
  ],
  stone: [
    kit('Karsttuch', 1, 'Hell gewebter Stoff und kurzer Schulterwurf für den trockenen Kalkfels.',
      [1, 2, 7], 0, [0, mantle, 1, 1, 0,
      bodyGearPiece('waist', 'cordBelt'), bodyGearPiece('legs', 'tiedKnee'), 2, 1]),
    kit('Gipfelfell', 0, 'Gefüttertes Leder mit Fellkragen für die windigen Geröllhänge.',
      [31, 3, 0], 2, [stormHood, 5, 2, 5, 5,
      bodyGearPiece('waist', 'pouchBelt'), 5, 5, 5]),
    kit('Karstschichtung', 1, 'Dünne Steinlamellen zwischen zwei niedrigen Steinschienen.',
      [2, 6, 1], 1, [lamellarCap, brace, bodyGearPiece('chest', 'scaleCuirass'), 3, 3,
      3, bodyGearPiece('legs', 'scaleLeg'), 3, 3]),
  ],
  lynx: [
    kit('Nebelstoff', 0, 'Gedämpftes Leinen mit freier Sicht und einer leisen Schulterbahn.',
      [17, 18, 31], 0, [stormHood, mantle, bodyGearPiece('chest', 'wrapCoat'), 1, 0,
      1, 1, 1, bodyGearPiece('back', 'shortCape')]),
    kit('Dämmerpfad', 1, 'Enges Waldleder mit rundem Polster für die Bewegung im Dickicht.',
      [4, 25, 17], 3, [leatherCap, 2, bodyGearPiece('chest', 'huntingVest'), 2, bodyGearPiece('hands', 'gripGlove'),
      2, 2, 2, 1]),
    kit('Nachtwacht', 1, 'Dunkle Brustplatte und einseitiger Sichelpanzer für die Randwache.',
      [18, 14, 20], 3, [spangenHelm, shield, 4, bodyGearPiece('wrists', 'edgeBracer'), 3,
      4, 4, bodyGearPiece('feet', 'spurBoot'), 4]),
  ],
}
