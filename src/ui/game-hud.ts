import { blocks, isCampfire, isChest } from '../blocks/catalog'
import type { Control } from '../game/input'
import type { InteractionSystem } from '../game/interaction'
import { OFFSHORE_GRACE } from '../game/offshore'
import type { Session } from '../game/session'
import { itemInfo } from '../items/catalog'
import { expeditionResources } from '../items/expedition-resources'
import { toolName } from '../items/tool'
import { Block } from '../world/block-ids'
import { biomeName } from '../world/biomes'
import { foodByItem } from '../world/foods'
import { architectureStates } from '../world/architecture-blocks'
import { doorStates } from '../world/construction'
import { isLava } from '../world/lava-level'
import { isLeafLitter, saplings } from '../world/tree-seeds'
import { isTrailSign, type TrailDirection } from '../world/trail-signs'
import type { ElementCache } from './element-cache'
import { slot } from './elements'
import { PlaceBanner } from './place-banner'
import { SatiationMeter } from './satiation-meter'

const directionArrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗']
function directionArrow(dx: number, dz: number, yaw: number) {
  const turn = Math.atan2(-dx, -dz) - yaw
  const eighth = Math.round(turn * 4 / Math.PI)
  return directionArrows[(eighth % 8 + 8) % 8]
}
function trailHint({ dx, dz, name, distance, pathType }: TrailDirection, yaw: number) {
  return `${directionArrow(dx, dz, yaw)} ${name} ${distance} m${pathType ? ` · ${pathType}` : ''}`
}

const flightSources = { thermal: 'Thermik', ridge: 'Hangaufwind', street: 'Wolkenstraße', lee: 'Lee' }
const climbRate = new Intl.NumberFormat('de', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' })
const altitude = new Intl.NumberFormat('de', { maximumFractionDigits: 0 })

export class GameHud {
  private previousBar = ''
  private aimPosition = '50% 50%'
  private readonly place = new PlaceBanner()
  private readonly satiation = new SatiationMeter()

  constructor(private readonly dom: ElementCache, private readonly icon: (id: number) => string) {}

  debug(text: string) {
    this.dom.text('debug-panel', text)
  }

  weather(label: string) { this.dom.text('hud-weather', label) }

  metroJourney(ride?: { line: number; from: string; atStation: boolean; upcoming: string[] }) {
    this.dom.get('metro-journey').hidden = !ride
    if (!ride) return
    this.dom.text('metro-line', `U${ride.line + 1}`)
    this.dom.text('metro-location', ride.atStation ? `Halt · ${ride.from}`
      : `Zwischen ${ride.from} und ${ride.upcoming[0]}`)
    this.dom.text('metro-upcoming', `Nächster Halt · ${ride.upcoming.join('  →  ')}`)
  }

  aimAt([x, y]: readonly [number, number] = [50, 50]) {
    const left = `${Math.round(x * 10) / 10}%`
    const top = `${Math.round(y * 10) / 10}%`
    const position = `${left} ${top}`
    if (position === this.aimPosition) return
    this.aimPosition = position
    const { style } = this.dom.get('hud')
    style.setProperty('--aim-x', left)
    style.setProperty('--aim-y', top)
  }

  render(session: Session, interaction: InteractionSystem, control: Control, tutorial: boolean, needsPointer = false, transit?: string, sighting?: string) {
    const free = session.creative
    const stacks = free ? session.bar.map(id => ({ id, count: 0 })) : session.inventory.slots.slice(0, 8)
    const signature = JSON.stringify([session.id, session.selected, stacks])
    if (signature !== this.previousBar) {
      this.previousBar = signature
      const hotbar = this.dom.get('hotbar')
      hotbar.replaceChildren(...stacks.map((stack, index) => {
        const cell = slot(index, stack?.id ?? 0, stack ? free ? '∞' : String(stack.count) : '', this.icon)
        cell.classList.toggle('chosen', session.selected === index)
        return cell
      }))
    }
    const [x, y, z] = session.player.pose.position
    const { world } = session
    const outside = !world.contains(x, z)
    const { player } = session
    const movement = player.gliding ? ' · Gleitschirm'
      : player.flying ? ' · Flug' : player.swimming ? ' · Schwimmen' : ''
    const flight = player.flightReadout
    this.dom.get('hud-flight').hidden = !flight
    if (flight) {
      const { groundSpeed, vertical, air: { east, south, source } } = flight
      const wind = Math.hypot(east, south)
      const bearing = wind < .5 ? 'Windstill' : `Wind ${directionArrow(east, south, player.pose.yaw)} ${Math.round(wind * 3.6)} km/h`
      this.dom.text('hud-flight', `${altitude.format(y)} m Höhe · ${Math.round(groundSpeed * 3.6)} km/h · ${climbRate.format(vertical)} m/s · ${bearing}${source ? ` · ${flightSources[source]}` : ''}`)
    }
    const mode = session.temporaryCreative ? ' · Creative' : ''
    const { terrain } = world
    const place = outside ? 'Offenes Meer' : biomeName(terrain.worldBiome)
    const landmark = outside ? undefined : world.prefabAt(session.player.pose.position)
    const landmarkName = landmark?.configuration.get('Gipfelname') ?? landmark?.configuration.get('Brückenname') ??
      (landmark?.design.landmark ? landmark.design.name : undefined)
    this.dom.text('hud-world', `${session.name} · ${place}${landmarkName ? ` · ${landmarkName}` : ''}${mode}${movement}${sighting ? ` · ${sighting}` : ''}`)
    if (landmarkName) this.place.enter(String(landmarkName), session.name)
    else if (!outside) this.place.enter(session.name, place)
    const selected = stacks[session.selected]
    const meal = selected && !free && foodByItem.has(selected.id) ? ` · ${control === 'lock' ? 'Rechts' : 'K'} halten zum Essen` : ''
    this.dom.text('selection-name', selected ? `${itemInfo(selected.id)!.name} · ${free ? '∞' : selected.count}${meal}` : 'Hand')
    const edge = !outside && world.terrain.edgeDistance(x, z) < .8
    const glider = terrain.airless ? '' : ' · F Gleitschirm'
    const hint = player.gliding ? 'W abtauchen · S bremsen · A/D lenken · F einklappen'
      : control === 'lock' ? `Links abbauen · Rechts bauen · E Inventar · Esc Pause${glider}`
      : `Ziehen zum Umsehen · J abbauen · K bauen · E Inventar · Esc Pause${glider}`
    this.dom.text('play-hint', needsPointer ? 'Klicke ins Spiel, um die Maus wieder zu fangen.'
      : transit ?? `${edge ? 'Baugrenze · ' : ''}${hint} · V Kamera${free ? '' : ' · C Klasse'}`)
    const { health, exposure } = session.offshore
    const hot = !free && session.inLava
    // Wounds that close on land show in the frame of the own figure; this warning is for what is wounding it right now.
    const exposeHealth = !free && (outside || hot)
    this.dom.get('offshore-warning').hidden = !exposeHealth
    if (exposeHealth) {
      this.dom.text('offshore-text', hot ? 'Lava · Verlasse das Becken'
        : exposure >= OFFSHORE_GRACE ? 'Offenes Meer · Du verlierst Leben' : 'Offenes Meer · Kehre zur Küste zurück')
      this.dom.get<HTMLProgressElement>('offshore-health').value = health
      this.dom.text('offshore-value', `${Math.ceil(health)} %`)
    }
    this.satiation.render(this.dom, session)
    const hit = interaction.hit
    this.dom.get('target-tag').hidden = !hit
    if (hit) {
      const block = blocks[hit.block]
      const relic = expeditionResources.get(block.drop)
      const door = doorStates[hit.block]
      const part = architectureStates.get(hit.block)
      this.dom.text('target-name', block.name)
      let detail = ''
      const use = control === 'lock' ? 'Rechtsklick' : 'K'
      const burning = session.fire.has(hit.cell)
      const directions = isTrailSign(hit.block) ? world.trailDirections(hit.cell) : undefined
      if (world.dock.station?.voxel(...hit.cell) !== undefined) detail = 'Geschützte Raketenstation'
      else if (directions) {
        const visible = directions.slice(0, 6).map(direction => trailHint(direction, session.player.pose.yaw))
        if (directions.length > visible.length) visible.push(`${directions.length - visible.length} weitere Ziele auf der Inselkarte (F6 / M)`)
        detail = visible.join('\n')
      }
      else if (hit.block === Block.Water) detail = control === 'lock' ? 'Links entfernen' : 'J zum Entfernen'
      else if (isLava(hit.block)) detail = !free ? 'Verbrennungsgefahr' : control === 'lock' ? 'Links entfernen' : 'J zum Entfernen'
      else if (!Number.isFinite(block.hardness)) detail = block.dock ? 'Unzerstörbar' : 'Fest'
      else if (!free && block.station) detail = control === 'lock' ? 'Rechtsklick zum Benutzen' : 'K zum Benutzen'
      else if (block.inspection === 'weather-record') {
        if (hit.block === Block.WeatherPress) detail = `${use} zum Drucken der Meldung`
        else if (hit.block >= Block.WeatherDispatch) detail = `${use} zum Lesen des Wolkenbriefs`
        else detail = `${use} zum Festhalten des Messwerts`
      }
      else if (block.inspection === 'sundial') detail = `${use} zum Ablesen der Inselzeit`
      else if (itemInfo(session.selectedId)?.tool?.kind === 'firestarter') {
        detail = isCampfire(hit.block) && burning ? `Strg + ${use} zum Löschen` : interaction.placement || `${use} zum Entzünden`
      }
      else if (isChest(hit.block)) detail = burning ? 'Brennt' : `${use} zum Öffnen`
      else if (hit.block === Block.RimeLens) detail = `${use} zum Gefrieren · Vier gefüllte Eisformen um den Sockel stellen`
      else if (hit.block === Block.LitRimeLens) detail = `${use} zum Entspannen · Eis mit der Spitzhacke ernten`
      else if (block.rest) detail = `${use} zum ${block.rest.kind === 'bed' ? 'Hinlegen' : 'Hinsetzen'}`
      else if (door) detail = burning ? 'Brennt' : `${use} zum ${door.open ? 'Schließen' : 'Öffnen'}`
      else if (part?.block.form === 'gate') detail = burning ? 'Brennt' : `${use} zum ${part.open ? 'Schließen' : 'Öffnen'}`
      else if (part?.block.form === 'ladder' && !burning) detail = 'W zum Hochklettern · S oder Q zum Absteigen'
      else if (isCampfire(hit.block) && !selected) detail = burning ? `${use} zum Löschen` : 'Mit Feueranzünder entzünden'
      else if (!free && !block.acceptsTool(itemInfo(session.selectedId)?.tool)) detail = `Braucht ${toolName(block.tier)}`
      else if (itemInfo(session.selectedId)?.tool?.kind === 'hoe') detail = interaction.placement || `${use} zum Hacken`
      else if (burning) detail = 'Brennt'
      else if (block.render === 'forage' && !free) detail = control === 'lock' ? 'Links zum Ernten' : 'J zum Ernten'
      else if (relic && !free) detail = `${relic.name} bergen · ${control === 'lock' ? 'Links halten' : 'J halten'}`
      else if (isLeafLitter(hit.block) && !free) detail = 'Beim Drüberlaufen einsammeln'
      else if (selected && saplings.has(selected.id)) detail = interaction.placement || `${use} zum Pflanzen`
      else if (interaction.placement && selected && itemInfo(selected.id)?.block !== undefined) detail = interaction.placement
      this.dom.text('target-extra', detail)
      const progress = this.dom.get<HTMLProgressElement>('mine-progress')
      progress.hidden = interaction.progress <= 0
      progress.value = interaction.progress
    }
    this.tutorial(session, control, tutorial)
  }

  private tutorial(session: Session, control: Control, enabled: boolean) {
    const visible = enabled && !session.temporaryCreative && session.tutorial < 5
    this.dom.get('tutorial-card').hidden = !visible
    if (!visible) return
    const mine = control === 'lock' ? 'die linke Maustaste' : 'J'
    const place = control === 'lock' ? 'Rechtsklick' : 'K'
    const steps = [
      ['Erkunde die Lichtung', 'Lauf mit W, A, S und D ein paar Schritte.'],
      ['Baue einen Block ab', `Visiere einen Block an und halte ${mine}.`],
      ['Setze einen Block', `Wähle einen Baublock mit 1–8 und platziere ihn mit ${place}.`],
      ['Öffne dein Inventar', 'Drücke E, um Materialien und Rezepte zu sehen.'],
      session.mode === 'collect' ? ['Stelle Bretter her', 'Sammle mit der Hand einen Holzstamm. Wähle im Inventar das Bretter-Rezept.']
        : ['Wähle dein Material', 'Weise im Materialkatalog einen neuen Baublock der Leiste zu.'],
    ]
    const [title, body] = steps[session.tutorial]
    this.dom.text('tutorial-counter', `Einführung · ${session.tutorial + 1} / 5`)
    this.dom.text('tutorial-title', title)
    this.dom.text('tutorial-body', body)
  }
}
