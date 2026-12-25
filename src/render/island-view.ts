import { showsEquipment } from './equipment-visibility'
import type { RocketFrame } from '../game/rocket-flight'
import type { ActiveIsland } from '../game/active-island'
import type { Sound } from '../game/audio'
import { CaveSense } from '../game/sound/cave/cave-sense'
import { cameraClear, FollowCamera } from '../game/follow-camera'
import { CameraShake } from '../game/camera-shake'
import { ViewFeel } from '../game/view-feel'
import type { FrameStats } from 'slop3.js/render/pacing'
import type { IslandMoment } from '../game/island-clock'
import type { Pose } from '../game/player'
import type { Session } from '../game/session'
import type { Avatar } from '../characters/appearance'
import type { Motion } from '../multiplayer/protocol'
import type { Preferences } from '../save/preferences'
import type { GameHud } from '../ui/game-hud'
import { alpineRanges } from '../world/alpine-ranges'
import { biomeName } from '../world/biomes'
import { expeditionDensities } from '../world/expedition-density'
import type { Vec3 } from '../world/grid'
import { islandOutlines } from '../world/island-outlines'
import { REACH } from '../world/raycast'
import type { WeatherFrame } from '../world/weather'
import { WATERLINE } from '../world/ocean'
import { Block } from '../world/block-ids'
import type { World } from '../world/world'
import { prefabDetails } from './prefab-details'
import type { Renderer } from './renderer'

const COAST_PROBES = [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [14, 0], [-14, 0], [0, 14], [0, -14]] as const

/** Air speed at which the rushing air becomes audible, and the extra speed that makes it loudest. */
const QUIET_AIRSPEED = 8
const LOUD_AIRSPEED = 16

/** Seconds between two updates of the sounds around the player. */
const SOUND_INTERVAL = .12
/** Height of the roof above the player from which hardly any weather is heard. */
const DEEP = 10

type FrameSample = Pick<FrameStats, 'fps' | 'longestMs' | 'slowFrames'>

interface ViewFrame {
  now: number
  elapsed: number
  animation: number
  playing: boolean
  blend: number
  reducedMotion: boolean
  /** A photo capture: the world without hands, tools or block markers. */
  photo?: boolean
  frames?: FrameSample
  /** Progress of the current bite while the player eats, for the hand animation. */
  bite?: number
}

/** Present an active island from the player's camera, using the authoritative session state. */
export class IslandView {
  private readonly follow = new FollowCamera()
  private readonly tremble = new CameraShake()
  private readonly feel = new ViewFeel()
  private strikes = 0
  motion: Motion = 'Idle'
  private fireRefresh = 0
  private weatherAudioRefresh = 0
  private readonly caveSense = new CaveSense()
  private cloudRefresh = 0

  constructor(private readonly renderer: Renderer, private readonly hud: GameHud,
    private readonly audio: Sound, private readonly prefs: Preferences, private readonly localAvatar: () => Avatar) {}

  resetCamera() { this.follow.reset() }
  beginIsland() {
    this.resetCamera()
    this.feel.reset()
    this.strikes = 0
    this.weatherAudioRefresh = 0
    this.cloudRefresh = 0
  }
  /** Move the camera behind the figure back while it fights, so the figure does not hide its foe. */
  fight(fighting: boolean) { this.follow.fighting = fighting }
  invalidateLights() { this.fireRefresh = 0 }
  /** Shake the camera after a blast with the largest offset `amount` in blocks. */
  shake(amount: number) { this.tremble.kick(amount) }
  /** Let the view sink after a landing at `speed` blocks per second. */
  land(speed: number) { this.feel.land(speed) }

  /** Start a swing unless the last one is still under way; returns whether it started. */
  swing(animation: number) {
    const started = this.renderer.swingHeldItem(animation)
    if (started) this.strikes++
    return started
  }

  /** How much a frame at `speed` blocks per second zooms the view; reduced motion keeps its width. */
  speedZoom(elapsed: number, speed: number, reducedMotion: boolean) {
    this.feel.advance(elapsed, speed)
    return reducedMotion ? 1 : this.feel.zoom
  }

  playerCamera({ player, world }: Session, elapsed: number, blend = 1, cabin = false): Pose & { third: boolean; avatarPose: Pose } {
    const { yaw, pitch } = player.pose
    const avatarPose = player.renderPose(blend)
    const actual = player.eye
    const eye = world.submerged(...actual) === world.submerged(...avatarPose.eye) &&
      cameraClear(avatarPose.eye, world.read) ? avatarPose.eye : actual
    const behind = !cabin && this.prefs.view === 'third' ?
      this.follow.position(eye, player.direction, yaw, world.read, elapsed, world.submerged) : null
    return { position: behind ?? eye, yaw, pitch, third: behind !== null, avatarPose }
  }

  lightSources(session: Session, now: number) {
    if (now < this.fireRefresh) return
    this.renderer.updateFireSources(session.world, session.fire)
    this.fireRefresh = now + 120
  }

  weatherSound(weather: WeatherFrame, session: Session, eye: Vec3, animation: number, atSea = false, rocket?: RocketFrame) {
    if (this.prefs.muted || animation < this.weatherAudioRefresh || document.hidden) return
    const elapsed = Math.min(1, animation - this.weatherAudioRefresh + SOUND_INTERVAL)
    this.weatherAudioRefresh = animation + SOUND_INTERVAL
    const { world, fire } = session
    const [x, y, z] = eye
    const submerged = !atSea && world.submerged(...eye)
    const roof = atSea ? 0 : world.precipitationCeiling(Math.floor(x), Math.floor(z)) - y
    this.audio.weather(weather, {
      submerged, covered: roof > .08, deep: roof > DEEP, cave: this.caveAround(world, eye, roof, elapsed),
      rush: atSea ? 0 : Math.min(1, Math.max(0, (session.player.airspeed - QUIET_AIRSPEED) / LOUD_AIRSPEED)),
      vacuum: Boolean(world.terrain.moon) || rocket?.space === 1, thrust: rocket?.thrust,
      shore: atSea ? 1 : this.shore(world, eye),
      fire: atSea ? 0 : (1 - fire.distanceTo(eye, 9) / 9) ** 2,
    }, world.id)
  }

  /** Listen for a cave below the natural ground. High rooms inside a building are none. */
  private caveAround({ terrain, read }: World, eye: Vec3, roof: number, elapsed: number) {
    const [x, y, z] = eye
    if (roof > DEEP && !terrain.moon && y < terrain.surface(Math.floor(x), Math.floor(z)) - 4) return this.caveSense.survey(read, eye, roof, elapsed)
    this.caveSense.reset()
  }

  /** The camera position moved by the current blast tremble and the last landing, unless the player prefers reduced motion. */
  private shaken(position: Vec3, elapsed: number, reducedMotion: boolean): Vec3 {
    const offset = this.tremble.offset(elapsed)
    return reducedMotion ? position : [position[0] + offset[0], position[1] + offset[1] - this.feel.dip, position[2] + offset[2]]
  }

  private shore(world: World, [x, y, z]: Vec3) {
    const elevation = Math.abs(y - WATERLINE)
    if (elevation > 18) return 0
    const shore = COAST_PROBES.findIndex(([dx, dz]) =>
      world.read(Math.floor(x + dx), WATERLINE, Math.floor(z + dz)) === Block.Water)
    return (shore < 0 ? 0 : shore === 0 ? 1 : shore < 5 ? .75 : .32) * (1 - elevation / 18)
  }

  draw(active: ActiveIsland, environment: IslandMoment, weather: WeatherFrame, frame: ViewFrame) {
    const { session, interaction, online } = active
    const { player, world } = session
    const { elapsed, animation, playing } = frame
    const { position: steady, yaw, pitch, third, avatarPose } = this.playerCamera(session, elapsed, frame.blend, !!active.ride)
    const position = this.shaken(steady, elapsed, frame.reducedMotion)
    const submerged = world.submerged(...position)
    if (submerged || world.terrain.moon) {
      this.renderer.clouds.clearStreets()
      this.cloudRefresh = 0
    } else if (frame.now >= this.cloudRefresh) {
      this.renderer.clouds.setStreets(session.island.flightAir.streets(position, environment, weather), position)
      this.cloudRefresh = frame.now + 210
    }
    const avatar = online?.avatar ?? this.localAvatar()
    const glide = player.glidePose
    const offhandTorch = session.offhandTorch
    this.renderer.setLocalAvatar(third || glide ? {
      avatar, pose: avatarPose, glide, rest: player.rest, offhandTorch, motion: this.motion, strike: this.strikes,
    } : undefined, !third)
    this.lightSources(session, frame.now)
    if (playing) {
      this.weatherSound(weather, session, player.eye, animation)
    }
    else if (!online) weather.flash = 0
    const equipment = showsEquipment({ third, playing, riding: !!active.ride, photo: !!frame.photo }) ? () => this.renderer.renderHeldItem(session.selectedId, avatar, animation,
      elapsed, frame.reducedMotion ? 0 : player.walkingSpeed, offhandTorch, frame.bite) : undefined
    this.renderer.render(position, yaw, pitch, environment.time, animation, submerged, elapsed, weather, world, environment,
      third ? player.eye : position, equipment, offhandTorch === undefined ? undefined : avatarPose)
    if (playing && (third || interaction.hit)) {
      const distance = interaction.hit?.distance ?? REACH
      const eye = player.eye
      const direction = player.direction
      const target: Vec3 = [eye[0] + direction[0] * distance, eye[1] + direction[1] * distance, eye[2] + direction[2] * distance]
      this.hud.aimAt(this.renderer.project(target))
    } else this.hud.aimAt()
    if (this.prefs.debug && frame.frames) this.debug(active, frame.frames)
  }

  private debug({ session, chunks, online }: ActiveIsland, { fps, longestMs, slowFrames }: FrameSample) {
    const stats = this.renderer.stats
    const player = session.player.pose.position
    const position = player.map(value => value.toFixed(1)).join(' / ')
    const { terrain } = session.world
    const { width, depth, version, shape, worldBiome: biome, harborProfile, alpineRange, urban } = terrain
    const prefab = session.world.prefabAt(player)
    const town = urban?.districtAt(player[0], player[2])
    const detail = stats.detailTextureResolution ? ` + ${stats.detailTextureResolution} px nah` : ''
    this.hud.debug([
      `${fps} FPS · ${stats.width} × ${stats.height}`,
      stats.engine === 'webgpu' ? 'WebGPU (Prototyp) · TSL' :
        `WebGL 2 · Shader ${stats.shader === 'pbr' ? 'PBR' : 'Klassisch'} · Geländestrahlen ${stats.rayShadows ? 'aktiv' : 'inaktiv'}`,
      `Bildlook ${stats.imageLook} · ${stats.antialiasing ? 'FXAA' : 'Kantenglättung aus'} · Texturen ${stats.textureResolution} px${detail}`,
      `Wetterqualität ${stats.weatherQuality} · ${stats.weatherParticles} Wetterpartikel`,
      `Max. ${longestMs} ms · ${slowFrames} Frames über 33 ms`,
      online.networkDiagnostics,
      `${chunks.loaded} Chunkspalten · ${chunks.pending} ausstehend`,
      `${stats.triangles} Dreiecke · ${stats.calls} Draw Calls`,
      `${stats.geometries} GPU-Geometrien · X / Y / Z ${position}`,
      `${biomeName(biome)} · ${islandOutlines[shape]}`,
      ...(alpineRange ? [alpineRanges[alpineRange].name] : []),
      `${width} × ${depth} Blöcke · Generator v${version}`,
      `Seed ${session.seed}`,
      `${expeditionDensities[terrain.discoveryDensity]} · ${session.world.prefabCount} Fundorte`,
      ...(harborProfile ? [`Steglandschaft ${harborProfile}`] : []),
      ...(terrain.fjord ? [`${terrain.fjord.name} · ${Math.round(terrain.fjord.reach - terrain.fjord.head)} m Meeresarm`] : []),
      ...(terrain.rift ? [`${terrain.rift.name} · Lava auf Y ${terrain.rift.lavaY}`] : []),
      ...(urban ? [`${urban.districts.length} Orte · ${urban.roads.paths.length} Landstraßen${town ? ` · ${town.title}` : ''}`] : []),
      ...(prefab ? prefabDetails(prefab) : []),
    ].join('\n'))
  }
}
