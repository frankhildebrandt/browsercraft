import { Fires } from '../src/game/fire'
import { IslandSimulation } from '../src/game/island-simulation'
import { COAL_HEAT, craftRecipe, furnaceCost, recipes, stationActivity } from '../src/game/crafting'
import { FurnaceHeat } from '../src/game/furnace-heat'
import { sortBackpack } from '../src/game/inventory-sort'
import { InteractionSystem } from '../src/game/interaction'
import { bodyClear, bodyInLava, bodyIntersects, bodyIntersectsBlock } from '../src/game/player'
import type { Pose } from '../src/game/player'
import { stepPlayer } from '../src/game/player-step'
import { FALL_ASLEEP, bedtimeNotice, isNight, restSpot, staysAt } from '../src/game/rest'
import type { PlayerPickup } from '../src/game/player-step'
import { Session, startPose } from '../src/game/session'
import type { Mode } from '../src/game/session'
import type { Hazard } from '../src/game/offshore'
import type {
  CharacterProgress, ChestCommand, Command, FlowChange, Input, Peer, PlayerCue, PlayerProgress, Profile, RoomRecord, ServerMessage, StoredPlayer,
  Welcome,
} from '../src/multiplayer/protocol'
import { ROOM_SIZE } from '../src/multiplayer/protocol'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, SIZE, cellIndex, chunkOf, sameCell } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { transitObstacle } from '../src/game/transit-obstacle'
import { metroDoor, metroDoorOffset, metroExitSides, metroPathClear } from '../src/game/metro-collisions'
import { cablewayBoarding } from './cableway-boarding'
import { cablewayFrame, cablewaySeat, isCablewayRide, type CablewayAction, type TransitRide } from '../src/world/cableway/service'
import { atMetroAccess } from '../src/world/metro/network'
import type { MetroAction } from '../src/world/metro/network'
import { metroWagons } from '../src/world/metro/network'
import { METRO_SEATS, metroSeat, metroTimetable } from '../src/world/metro/timetable'
import { World } from '../src/world/world'
import { prepareIsland } from './prepare-island'
import { islandName } from './island-name'
import { inheritInventory, isCharacter } from './character-progress'
import { accountKey, MAX_ISLAND_ADMINS } from './room-record'
import { teleportLanding } from '../src/game/teleport-landing'
import { LINER_ID, linerAtHelm, linerHelm } from '../src/world/liner-port'
import { hasRocketPort, ROCKET_PORT_SUFFIX } from '../src/world/expedition-density'
import { atmosphereEdit, creativeStatus, dockArrival, validIslandSeed } from '../src/world/island-admin'
import type { IslandAdminCommand, IslandResetSettings } from '../src/world/island-admin'
import { AchievementProgress } from '../src/game/achievements/journal'
import { AchievementTracker } from '../src/game/achievements/tracker'
import { ADMIN_TALER_GRANT, rewardFor } from '../src/game/wallet/rewards'
import { Wallet } from '../src/game/wallet/wallet'
import { MemberWallet } from './member-wallet'
import type { QuestJournal } from '../src/game/quests/quest-log'
import type { NpcQuester } from './npc-quests'
import { MemberMeal } from './member-meal'
import { SATED_NOTICE } from '../src/game/food/meal'
import { HUNGRY } from '../src/game/food/satiation'
import { RoomNpcs } from './room-npcs'
import { COMBAT_RECOVERY } from '../src/game/combat/combat-wire'
import { RoomMobs } from './room-mobs'
import type { MobFoe } from './room-mobs'
import { RoomUnicorns } from './room-unicorns'
import type { NpcListener } from './room-npcs'
import type { NpcCustomer } from './npc-market'
import type { TradeDeal } from '../src/game/trade/trade-deal'
import type { FlightAir } from '../src/game/glider'
import type { WeatherFrame } from '../src/world/weather'
import type { TntBlast } from '../src/game/tnt/explosives'
import { BLAST_REACH, blastImpact } from '../src/game/tnt/blast-damage'
import type { BlastImpact } from '../src/game/tnt/blast-damage'

interface Member {
  view: Peer
  send: (message: ServerMessage) => void
  session: Session
  interaction: InteractionSystem
  input?: Input
  column?: string
  boardedAt?: number
  account?: string
  wallet: MemberWallet
  /** The member's quest logs, whose log of this island follows its revision; absent while building freely. */
  quests?: QuestJournal
  meal: MemberMeal
  /** Server-wide admin rights from the environment, unlike island ownership. */
  serverAdmin: boolean
  movementRevision: number
  positionKey?: string
  revision: number
  menu: boolean
  held?: Input
  holdTime: number
  progress: number
  progressTarget: Vec3 | null
  progressSlot: number
}

const QUIET = { mine: false, place: false, force: false }
interface ArrivalProgress { current?: CharacterProgress; legacyPending?: true }
interface Arrival {
  dock?: true
  rocket?: true
  /** Step off in the wheelhouse of the liner moored here instead of at the dock. */
  liner?: true
  resume?: Pose
  islandRevision?: number
  admin?: boolean
  rememberPosition?: boolean
  progress?: () => ArrivalProgress
  achievementGlobal?: AchievementProgress
  wallet?: Wallet
  quests?: QuestJournal
}

export class Room {
  private readonly members = new Map<string, Member>()
  private island: IslandSimulation
  private preparation?: Promise<void>
  private resetting = false
  private get world() { return this.island.world }
  private get fire() { return this.island.fire }
  private readonly furnaces: FurnaceHeat
  private readonly waterChanges = new Map<number, FlowChange>()
  readonly code: string
  readonly name: string
  readonly mode: Mode
  private location: RoomRecord['location']
  private readonly owner: RoomRecord['owner']
  private readonly administrators: Set<string>
  private islandRevision: number
  private readonly players: Map<string, StoredPlayer>
  private readonly positions: Map<string, Pose>
  private readonly achievementIslands = new Map<string, AchievementProgress>()
  private npcs: RoomNpcs
  private mobs: RoomMobs
  private unicorns: RoomUnicorns
  dirty = true
  /** Seconds for which every member has been lying in bed at night. */
  private slumber = 0

  constructor(record: RoomRecord, private recovered = false, private readonly sharedSnapshots = false) {
    this.code = record.code
    this.name = islandName(record)
    this.mode = record.mode ?? 'free'
    this.location = record.location
    this.owner = record.owner
    this.administrators = new Set(record.administrators)
    this.islandRevision = record.islandRevision ?? 0
    this.players = new Map(Object.entries(record.players ?? {}))
    this.positions = new Map(Object.entries(record.positions ?? {}))
    for (const [key, progress] of Object.entries(record.achievements ?? {})) {
      if (accountKey(key)) this.achievementIslands.set(key, new AchievementProgress(progress))
    }
    const world = new World(record.code, record.seed, record.deltas, record.generator, true, record.chests, record.width, record.shape, record.biome, record.depth)
    this.island = new IslandSimulation(world, new Fires(world, record.fires), record)
    this.furnaces = new FurnaceHeat(world.width, world.depth, record.furnaces)
    this.mobs = this.wildlife()
    this.npcs = this.populate()
    this.unicorns = new RoomUnicorns(world, (x, z) => this.loadColumns(x, z, x, z))
    this.bindWorld()
  }

  private populate() {
    return new RoomNpcs(this.island, this.name, ([minX, , minZ], [maxX, , maxZ]) => this.loadColumns(minX, minZ, maxX, maxZ),
      (x, z) => this.mobs.wildlifeNear(x, z))
  }

  /** The mobs of the current island and the fights with them. */
  private wildlife() {
    return new RoomMobs(this.world, (fromX, fromZ, toX, toZ) => this.loadColumns(fromX, fromZ, toX, toZ))
  }

  private bindWorld() {
    this.world.onFlow = (x, y, z, level) => {
      this.dirty = true
      this.waterChanges.set(cellIndex(x, y, z), [x, y, z, level])
    }
    this.world.onBlockChange = change => {
      const { cell, block } = change
      this.dirty = true
      if (this.world.voxelAt(...cell) === block) this.waterChanges.delete(cellIndex(...cell))
      this.furnaces.set(cell, 0)
      this.island.explosives.watch(change)
      if (change.kind !== 'blast') this.broadcast({ type: 'block', ...change })
      for (const member of this.members.values()) {
        const station = member.session.station
        if (station && sameCell(station, cell) && !member.session.activeStation) {
          member.session.station = null
          this.syncPlayer(member)
        }
        if (member.session.chest && sameCell(member.session.chest, cell) && !member.session.activeChest) this.closeChest(member)
      }
    }
    this.island.explosives.events = {
      primed: fuse => this.broadcast({ type: 'tnt-primed', ...fuse }),
      exploded: blast => this.blasted(blast),
    }
  }

  /**
   * Tell every member about a blast, whose broken cells travel in this message instead of block messages, and push
   * them away; survival characters also lose health. NPCs nearby run home, and the igniter's journal counts it.
   */
  private blasted(blast: TntBlast) {
    const { id, cell, radius, removed, igniter, chainSize } = blast
    this.npcs.startle(cell, BLAST_REACH)
    for (const member of this.members.values()) {
      const impact: BlastImpact = member.view.ride ? { damage: 0 } :
        blastImpact(cell, member.view.pose.position, this.mode === 'collect' && !member.session.creative)
      member.send({ type: 'tnt-explode', id, cell, radius, removed, impulse: impact.impulse })
      if (impact.damage) this.hurt(member, impact.damage)
      if (igniter === member.view.id) this.countBlast(member, chainSize)
    }
  }

  /** Take sudden damage from a survival character, sending it back to the start point when nothing is left. */
  private hurt(member: Member, damage: number, cause: Hazard = 'blast') {
    if (!member.session.offshore.hurt(damage)) return this.returnPlayer(member, cause)
    this.sendHealth(member)
  }

  /** Save the changed health of a member and tell its client. */
  private sendHealth(member: Member) {
    this.checkpoint(member, member.session.character.snapshot())
    member.send({ type: 'health', offshore: member.session.offshore.snapshot(), satiation: member.session.character.satiation.value })
  }

  private countBlast({ session }: Member, chainSize: number) {
    session.achievementTracker?.add('blasts')
    session.achievementTracker?.best('chainBlast', chainSize)
    session.achievementTracker?.publish()
  }

  get size() { return this.members.size }
  get revision() { return this.islandRevision }
  get preparing() { return this.preparation !== undefined }

  connectedPlayers() {
    return Array.from(this.members.values(), ({ view: { id, name, adminRole, canReceiveAdmin } }) =>
      ({ id, name, adminRole, canReceiveAdmin }))
  }

  prepareArrival() {
    return this.preparation ??= prepareIsland(this.world.terrain).finally(() => { this.preparation = undefined })
  }

  join(id: string, profile: Profile, send: Member['send'], account?: string, options: Arrival = {}): Welcome {
    if (this.size >= ROOM_SIZE) throw new Error('Dieser Raum ist voll.')
    if (this.mode === 'collect' && !account) throw new Error('Lade die Seite neu, um dem Survival-Raum beizutreten.')
    if (account && [...this.members.values()].some(member => member.account === account)) {
      throw new Error('Dieser Spieler ist bereits im Raum.')
    }
    const session = new Session(this.code, this.name, this.world.seed, this.mode, undefined, this.island)
    const wallet = new MemberWallet(options.wallet ?? new Wallet(), send, () => { this.dirty = true })
    this.trackAchievements(session, send, wallet, account, options.achievementGlobal)
    if (options.dock) session.achievementTracker?.add('voyages')
    const arrival = this.mode === 'collect' ? options.progress?.() : undefined
    const saved = arrival ? arrival.current : this.mode === 'collect' && account ? this.players.get(account) : undefined
    if (saved) session.character.restore(saved)
    const positionKey = options.rememberPosition ? account : undefined
    const savedPose = positionKey ? this.positions.get(positionKey) : undefined
    const resume = (options.islandRevision ?? 0) === this.islandRevision ? options.resume : undefined
    const atDock = options.dock || options.rocket || (this.islandRevision > 0 && !resume && !savedPose)
    const pose = options.liner ? this.wheelhouse() ?? this.spawn(session) :
      atDock ? this.spawn(session, options.rocket) : this.arrivalPose(session, resume ?? savedPose)
    session.player.teleport(pose)
    const view: Peer = { ...profile, id, pose, motion: 'Idle', strike: 0 }
    if (account && accountKey(account)) view.canReceiveAdmin = true
    if (options.admin || (account !== undefined && account === this.owner)) view.adminRole = 'fixed'
    else if (account && this.administrators.has(account)) view.adminRole = 'delegated'
    const quests = this.mode === 'collect' && account ? options.quests : undefined
    const member = { view, send, session, account, wallet, quests, meal: new MemberMeal(), serverAdmin: options.admin === true, positionKey,
      revision: saved?.revision ?? 0, movementRevision: 0, menu: Boolean(atDock || resume || savedPose), holdTime: 0,
      progress: 0, progressTarget: null, progressSlot: 0 } satisfies Omit<Member, 'interaction'>
    const joined: Member = { ...member, interaction: this.interaction(member) }
    this.members.set(id, joined)
    this.rememberPosition(joined)
    return this.welcome(joined, arrival?.legacyPending)
  }

  /** Track a session's achievements and pay the Taler reward of every unlock. */
  private trackAchievements(session: Session, send: Member['send'], wallet: MemberWallet, account?: string, global?: AchievementProgress) {
    if (account) {
      session.islandAchievements = this.achievementIslands.get(account) ?? session.islandAchievements
      this.achievementIslands.set(account, session.islandAchievements)
    }
    session.achievementTracker = new AchievementTracker(session.world, global ?? new AchievementProgress(), session.islandAchievements,
      (view, unlocks) => {
        this.dirty = true
        send({ type: 'achievements', view, unlocks })
        const reward = rewardFor(unlocks.map(unlock => unlock.id))
        if (reward) wallet.credit(reward)
      })
  }

  private interaction(member: Omit<Member, 'interaction'>) {
    const { session, view, send } = member
    return new InteractionSystem(session, {
      notice: message => send({ type: 'notice', message }),
      changed: (_cell, _face, block, placed) => {
        session.achievementTracker?.add(placed ? 'placed' : 'mined')
        if (!placed) session.achievementTracker?.mined(block, !session.creative)
        view.strike++
        this.syncFire()
        this.syncPlayer(this.members.get(view.id)!)
      },
      fireChanged: (cell, lit) => {
        if (lit) session.achievementTracker?.add('fires')
        view.strike++
        this.syncFire(lit ? cell : undefined)
      },
      useStation: cell => {
        session.station = cell
        this.stop(this.members.get(view.id)!)
        const heat = session.activeStation === 'furnace' ? this.furnaces.at(cell) : undefined
        send({ type: 'station', cell, ...(heat === undefined ? {} : { heat }) })
      },
      leyTravel: gate => this.teleportNear(this.members.get(view.id)!, gate, true),
      rest: (cell, block) => this.settle(this.members.get(view.id)!, cell, block),
      useChest: cell => this.openChest(this.members.get(view.id)!, cell),
      ignite: cell => {
        const reason = session.island.explosives.prime(cell, view.id)
        if (!reason) view.strike++
        return reason
      },
      occupied: (cell, box, block) => this.bodiesExcept(view.id).some(position =>
        block === undefined ? bodyIntersects(position, cell, box) : bodyIntersectsBlock(position, cell, block, this.world.read)),
    })
  }

  /** Feet positions of every body except the member `id`: other players, NPCs and mobs. */
  private bodiesExcept(id: string): Vec3[] {
    return [...[...this.members.values()].filter(other => other.view.id !== id).map(other => other.view.pose.position), ...this.npcs.bodies,
      ...this.mobs.bodies]
  }

  private welcome(member: Member, legacyPending?: true, reset?: true): Welcome {
    return { type: 'welcome', avatar: member.view.avatar, id: member.view.id, pose: member.view.pose, code: this.code, mode: this.mode, seed: this.world.seed,
      island: this.name, islandRevision: this.islandRevision, admin: member.view.adminRole ? true : undefined,
      reset, ...(this.recovered && { recovered: true }),
      generator: this.world.terrain.version, width: this.world.width, depth: this.world.depth, shape: this.world.terrain.shape,
      biome: this.world.terrain.biomeOverride, metro: this.world.terrain.metro?.network,
      ...this.island.environment, deltas: Array.from(this.world.snapshot()),
      fires: this.fire.snapshot(), primed: this.island.explosives.burning, player: this.mode === 'collect' ? member.session.character.snapshot() : undefined,
      legacyPending, achievements: member.session.achievementTracker?.view, ...this.questTracker(member),
      taler: member.wallet.balance, ...(member.serverAdmin && { serverAdmin: true }) }
  }

  /** The quests a member has under way and the quest givers, for the welcome; absent while building freely. */
  private questTracker(member: Member): Pick<Welcome, 'quests' | 'questOffers'> {
    const quester = this.quester(member)
    if (!quester) return {}
    const { quests, offers } = this.npcs.tracker(quester)
    return { quests, questOffers: offers }
  }

  /** Commit legacy removal with the replacement checkpoint so a retry cannot duplicate the items. */
  claimLegacy(account: string, current: CharacterProgress | undefined, legacyKey: string | undefined,
    commit: () => boolean): ArrivalProgress {
    if (!legacyKey || legacyKey === account) return { current }
    const legacy = this.players.get(legacyKey)
    if (!legacy || isCharacter(legacy)) return { current }
    const inherited = inheritInventory(current, legacy)
    if (!inherited) return { current, legacyPending: true }
    const previous = this.players.get(account)
    this.players.set(account, inherited)
    this.players.delete(legacyKey)
    if (commit()) return { current: inherited }
    if (previous) this.players.set(account, previous)
    else this.players.delete(account)
    this.players.set(legacyKey, legacy)
    throw new Error('Das frühere Inselinventar konnte nicht gespeichert werden.')
  }

  leave(id: string) {
    this.npcs.forget(id)
    this.mobs.forget(id)
    this.members.get(id)?.session.achievementTracker?.publish()
    return this.members.delete(id)
  }

  setAppearance(id: string, avatar: Profile['avatar']) {
    const member = this.members.get(id)
    if (member) member.view.avatar = avatar
  }

  departure(id: string): Profile {
    const member = this.members.get(id)
    if (!member || !this.world.dock.atLanding(member.view.pose.position)) throw new Error('Du kannst nur am Anleger ablegen.')
    const { name, avatar } = member.view
    return { name, avatar }
  }

  get lunar() { return Boolean(this.world.terrain.moon) }

  /** Commit the first binding before another client can pick a different destination. */
  linkMoon(moon: string, write: (record: RoomRecord) => void) {
    if (this.location?.moon === moon) return
    if (!this.location || this.location.moon || this.lunar || !this.world.dock.station) {
      throw new Error('Diese Station kann keine neue Verbindung öffnen.')
    }
    const location = { ...this.location, moon }
    write({ ...this.snapshot(), location })
    this.location = location
  }

  rocketDeparture(id: string): Profile {
    if (this.resetting) throw new Error('Die Raketenstation wird gerade neu aufgebaut.')
    const member = this.members.get(id)
    if (!member || member.view.ride || !this.world.dock.station?.atLanding(member.view.pose.position)) {
      throw new Error('Du kannst nur an der Raketenstation starten.')
    }
    const { name, avatar, pose } = member.view
    this.loadNear(pose.position)
    if (!this.standable(pose.position)) throw new Error('Stell dich zum Starten auf die Plattform.')
    return { name, avatar }
  }

  /** A liner passage starts at the wheel of the liner moored here. */
  linerDeparture(id: string): Profile {
    const position = this.members.get(id)?.view.pose.position
    if (!position || !linerAtHelm(this.world.prefabAt(position), position)) {
      throw new Error('Der Dampfer legt nur vom Ruderhaus auf der Kommandobrücke ab.')
    }
    const { name, avatar } = this.members.get(id)!.view
    return { name, avatar }
  }

  /** Chart this island as a liner port; the mark is saved with the next checkpoint. */
  openLinerPort() {
    if (!this.location || this.location.liner) return
    this.location = { ...this.location, liner: true }
    this.dirty = true
  }

  input(id: string, input: Input) {
    const member = this.members.get(id)
    if (!member || member.menu || member.view.ride || (input.movementRevision ?? 0) !== member.movementRevision) return
    const { session } = member
    if (!session.creative) {
      if (input.slot === undefined || input.motion === 'Fly') return
      session.select(input.slot)
      member.meal.hold(input.eat === true)
      member.held = input.held && input.mine ? input : undefined
      member.holdTime = .18
    } else if (!session.assign(0, input.item)) return
    if (transitObstacle(this.world.terrain.metro?.network, this.world.cableways, member.view.pose.position, this.island.moment.weatherTime)?.(input.pose.position)) return
    const pending = member.input
    if (!input.rest || !staysAt(input.pose.position, member.view.pose.position)) this.rouse(member)
    member.view.pose = input.pose
    member.view.motion = input.motion
    if (member.view.glide && !input.glide) session.achievementTracker?.rebase()
    member.view.glide = input.glide
    member.view.offhandTorch = session.canHoldTorch(input.offhandTorch) ? input.offhandTorch : undefined
    member.session.player.pose = input.pose
    this.rememberPosition(member)
    if (input.mine || input.place) {
      const sameUse = input.place && pending?.interact && pending.target && input.target &&
        input.slot === pending.slot && input.item === pending.item && input.force === pending.force && sameCell(input.target, pending.target)
      member.input = { ...input, interact: sameUse ? true : input.interact }
    }
    else if (pending && (pending.item !== input.item || pending.slot !== input.slot ||
      (!session.creative && !input.held && pending.held) ||
      pending.target?.some((value, axis) => value !== input.target?.[axis]))) {
      member.input = undefined
    }
  }

  command(id: string, command: Command) {
    const member = this.members.get(id)
    if (!member) return
    const { session } = member
    if (command.type === 'metro-lift' || command.type === 'metro-board' || command.type === 'metro-exit') this.metroCommand(member, command)
    else if (command.type === 'cableway-board' || command.type === 'cableway-exit') this.cablewayCommand(member, command)
    else if (command.type === 'stop') this.stop(member)
    else if (command.type === 'resume') {
      member.menu = false
      session.station = null
      session.closeChest()
    } else if (command.type === 'return') {
      if (member.menu) this.returnPlayer(member)
    } else if (command.type === 'chest-close') {
      if (session.chest) this.closeChest(member)
    } else if (command.type === 'chest-move' || command.type === 'chest-fill') {
      if (member.menu) this.manageChest(member, command)
    } else if (command.type === 'sort') {
      if (member.menu && !session.creative) this.sortBackpack(member)
    } else if (command.type === 'talk') {
      if (!member.menu && !member.view.ride) this.npcs.talk(this.visitor(member), command.npc)
    } else if (command.type === 'npc-ask') {
      if (!member.view.ride) this.npcs.ask(this.visitor(member), command)
    } else if (command.type === 'quest') {
      if (!member.view.ride) this.npcs.quest(this.visitor(member), command)
    } else if (command.type === 'trade') {
      if (!member.view.ride) this.npcs.trade(this.visitor(member), command)
    } else if (command.type === 'combat-class' || command.type === 'combat-target' || command.type === 'combat-use') {
      this.mobs.command(this.foe(member), command)
    } else if (member.menu && !session.creative && !session.chest) {
      let cue: 'craft' | undefined
      if (command.type === 'move') session.inventory.move(command.from, command.to)
      else if (command.type === 'furnace-light') {
        this.lightFurnace(member)
        return
      } else if (command.type === 'craft') {
        const recipe = recipes[command.recipe]
        const station = session.activeStation
        const furnace = station === 'furnace' ? session.station : null
        const heat = furnace ? this.furnaces.at(furnace) : 0
        const reason = recipe ? craftRecipe(session.inventory, recipe, command.amount, station, heat) : 'Unbekanntes Rezept.'
        if (reason) member.send({ type: 'notice', message: reason })
        else if (recipe) {
          const cost = furnaceCost(recipe)
          if (furnace && cost) {
            this.furnaces.set(furnace, heat - cost * command.amount)
            this.updateFurnaceViewers(member, furnace)
          }
          cue = 'craft'
          session.achievementTracker?.add('crafted', recipe.result.count * command.amount)
          session.achievementTracker?.publish()
        }
      }
      this.syncPlayer(member, cue)
    }
  }

  private lightFurnace(member: Member) {
    const { session } = member
    const cell = session.station
    if (!cell || session.activeStation !== 'furnace') {
      member.send({ type: 'notice', message: stationActivity.furnace.required })
      return
    }
    const heat = this.furnaces.at(cell)
    if (heat > 1 || !session.inventory.remove(Block.Coal, 1)) {
      member.send({ type: 'notice', message: heat > 1 ? 'Der Ofen ist noch heiß genug.' : 'Dir fehlt Kohle.' })
      return
    }
    this.furnaces.set(cell, heat + COAL_HEAT)
    this.updateFurnaceViewers(member, cell)
    this.syncPlayer(member)
  }

  private updateFurnaceViewers(actor: Member, cell: Vec3) {
    for (const other of this.members.values()) {
      if (other !== actor && other.session.station && sameCell(other.session.station, cell)) this.syncPlayer(other)
    }
  }

  async resetWhenReady(id: string, command: IslandResetSettings, write: (record: RoomRecord) => void, connected: () => boolean) {
    const member = this.members.get(id)
    if (!member) return
    const reject = (message: string) => member.send({ type: 'admin-result', success: false, message })
    if (!member.view.adminRole) return reject('Du hast keine Adminrechte für diese Insel.')
    if (this.lunar) return reject('Eine Raumstation kann nicht durch eine Insel ersetzt werden.')
    if (this.resetting) return reject('Die neue Insel wird bereits vorbereitet.')
    this.resetting = true
    try {
      const world = this.resetWorld(command)
      await prepareIsland(world.terrain)
      if (connected()) this.administer(id, { ...command, type: 'island-reset' }, write, world)
    } catch (error) {
      console.error(`Inselvorbereitung für ${this.code} fehlgeschlagen.`, error)
      reject('Die neue Insel konnte nicht vorbereitet werden.')
    } finally {
      this.resetting = false
    }
  }

  administer(id: string, command: IslandAdminCommand, write: (record: RoomRecord) => void, preparedWorld?: World) {
    const member = this.members.get(id)
    if (!member) return
    const reply = (success: boolean, message: string) => member.send({ type: 'admin-result', success, message })
    if (!member.view.adminRole) return reply(false, 'Du hast keine Adminrechte für diese Insel.')
    if (command.type === 'player-creative') {
      if (this.mode === 'free') return reply(false, 'Diese Insel ist bereits im freien Bauen.')
      if (member.session.setTemporaryCreative(command.enabled)) {
        this.stop(member)
        member.interaction.reset()
      }
      return member.send({ type: 'admin-result', success: true, message: creativeStatus(command.enabled), creative: command.enabled })
    }
    if (command.type === 'taler-grant') return this.grantTaler(member, reply)
    try {
      if (command.type === 'island-reset') {
        if (this.lunar) return reply(false, 'Eine Raumstation kann nicht durch eine Insel ersetzt werden.')
        this.resetIsland(command, write, preparedWorld ?? this.resetWorld(command))
      } else if (command.type === 'player-admin' || command.type === 'player-teleport') {
        const target = this.members.get(command.target)
        if (!target || target === member) return reply(false, 'Wähle einen anderen Spieler auf dieser Insel.')
        if (command.type === 'player-admin') {
          const error = this.setPlayerAdmin(target.view.id, command.enabled, write)
          if (error) return reply(false, error)
          reply(true, command.enabled ? `${target.view.name} hat jetzt Adminrechte auf dieser Insel.` :
            `Die Adminrechte von ${target.view.name} wurden entzogen.`)
        } else {
          const [mover, anchor] = command.direction === 'go' ? [member, target] : [target, member]
          if (!this.teleportNear(mover, anchor.view.pose.position)) return reply(false, 'Beim Zielspieler ist kein sicherer Landeplatz frei.')
          reply(true, command.direction === 'go' ? `Zu ${target.view.name} teleportiert.` : `${target.view.name} wurde zu dir teleportiert.`)
        }
      } else {
        if (this.lunar && command.type !== 'island-time') return reply(false, 'Auf dem Mond gibt es keine Atmosphäre.')
        const [changes, detail] = atmosphereEdit(command, this.island.moment.time)
        write({ ...this.snapshot(), ...changes })
        this.island.applyAtmosphere(changes)
        this.dirty = false
        reply(true, detail)
      }
    } catch (error) {
      console.error(`Inselverwaltung für ${this.code} konnte nicht gespeichert werden.`, error)
      reply(false, 'Die Änderung konnte nicht gespeichert werden.')
    }
  }

  /** Let a server admin add test Taler to their own wallet; island owners are refused so they cannot mint money. */
  private grantTaler(member: Member, reply: (success: boolean, message: string) => void) {
    if (!member.serverAdmin) return reply(false, 'Nur Server-Admins können Taler vergeben.')
    if (!member.wallet.credit(ADMIN_TALER_GRANT)) return reply(false, 'In deine Börse passen keine weiteren Taler.')
    reply(true, `${ADMIN_TALER_GRANT} Taler gutgeschrieben.`)
  }

  /** Persist an island role for a currently connected player and notify their client. */
  setPlayerAdmin(id: string, enabled: boolean, write: (record: RoomRecord) => void) {
    const target = this.members.get(id)
    if (!target) return 'Dieser Spieler ist nicht mehr auf der Insel.'
    const { account, view } = target
    if (!account || !view.canReceiveAdmin) return 'Dieser Spieler hat kein speicherbares Konto.'
    if (view.adminRole === 'fixed') return 'Diese Adminrechte sind fest zugewiesen.'
    if (this.administrators.has(account) === enabled) return
    if (enabled && this.administrators.size >= MAX_ISLAND_ADMINS) return 'Diese Insel hat bereits die maximale Anzahl an Admins.'
    const next = new Set(this.administrators)
    if (enabled) next.add(account)
    else next.delete(account)
    write({ ...this.snapshot(), administrators: [...next] })
    if (enabled) this.administrators.add(account)
    else this.administrators.delete(account)
    view.adminRole = enabled ? 'delegated' : undefined
    if (!enabled && target.session.setTemporaryCreative(false)) this.clearActions(target)
    target.send({ type: 'admin-role', admin: enabled })
  }

  /** Seat or bed a member on the block at `cell`, unless somebody else already rests there. */
  private settle(member: Member, cell: Vec3, block: number) {
    const spot = restSpot(cell, block, member.view.pose)
    if (!spot) return
    const { pose, rest } = spot
    if (this.bodiesExcept(member.view.id).some(position => staysAt(position, pose.position))) {
      return member.send({ type: 'notice', message: 'Der Platz ist besetzt.' })
    }
    this.clearActions(member)
    member.session.player.teleport(pose)
    member.view.pose = pose
    member.view.rest = member.session.player.rest = rest
    member.send({ type: 'rest', pose, rest, cell, movementRevision: ++member.movementRevision })
    if (rest.kind === 'bed') member.send({ type: 'notice', message: bedtimeNotice(this.island.moment.time, !this.allAbed()) })
  }

  /** End a member's rest, so that it looks and reaches from standing height again. */
  private rouse(member: Member) {
    member.view.rest = member.session.player.rest = undefined
  }

  private allAbed() {
    return this.members.size > 0 && [...this.members.values()].every(member => member.view.rest?.kind === 'bed')
  }

  /** Let the night pass once every member on the island has lain in bed for a moment. */
  private sleepThroughNight(dt: number) {
    this.slumber = isNight(this.island.moment.time) && this.allAbed() ? this.slumber + dt : 0
    if (this.slumber < FALL_ASLEEP) return
    this.slumber = 0
    this.island.applyAtmosphere({ time: 0 })
    this.dirty = true
    this.broadcast({ type: 'notice', message: 'Guten Morgen. Die Nacht ist vorüber.' })
  }

  private teleportNear(mover: Member, center: Vec3, leyGate = false) {
    if (!this.world.contains(Math.floor(center[0]), Math.floor(center[2]))) return false
    this.loadNear(center)
    if (leyGate && this.world.read(...center) !== Block.LeyGate) return false
    const occupied = this.bodiesExcept(mover.view.id)
    const position = teleportLanding(this.world, center, occupied)
    if (!position) return false
    const pose = { ...mover.view.pose, position }
    mover.view.ride = undefined
    this.rouse(mover)
    this.mobs.release(mover.view.id)
    mover.boardedAt = undefined
    this.clearActions(mover)
    mover.session.station = null
    mover.session.closeChest()
    mover.session.player.teleport(pose)
    mover.view.pose = pose
    this.rememberPosition(mover)
    mover.send({ type: 'teleport', pose, movementRevision: ++mover.movementRevision })
    return true
  }

  private resetWorld({ seed, biome, width, depth = width, shape }: IslandResetSettings) {
    if (this.location?.moon && !hasRocketPort(seed, GENERATOR_VERSION)) {
      seed += ROCKET_PORT_SUFFIX
      if (!validIslandSeed(seed)) throw new Error('Für den Erhalt der Raketenstation ist der Seed zu lang.')
    }
    return new World(this.code, seed, [], GENERATOR_VERSION, true, undefined, width, shape, biome, depth)
  }

  private resetIsland({ biome, width, depth = width, shape, environment }: IslandResetSettings,
    write: (record: RoomRecord) => void, world: World) {
    const { seed } = world
    const island = new IslandSimulation(world, undefined, { ...this.island.environment, ...environment })
    this.island.explosives.clear()
    const positions = new Map([...this.positions.keys()].map(key => [key, dockArrival(world.dock.position)] as const))
    const next = Array.from(this.members.values(), (member, index) => {
      const before = member.session
      const session = new Session(this.code, this.name, seed, this.mode, undefined, island)
      session.character.restore(before.character.snapshot())
      session.bar.splice(0, session.bar.length, ...before.bar)
      session.select(before.savedSelection)
      const pose = dockArrival(world.dock.position, index)
      session.player.teleport(pose)
      if (member.positionKey) positions.set(member.positionKey, pose)
      return { member, session, pose }
    })
    const islandRevision = this.islandRevision + 1
    write({ ...this.snapshot(), seed, generator: GENERATOR_VERSION, width, depth, shape, biome, islandRevision,
      ...island.environment,
      deltas: [], chests: world.chests.snapshot(), furnaces: [], fires: [], positions: Object.fromEntries(positions), achievements: undefined })
    this.island = island
    this.furnaces.clear()
    this.mobs = this.wildlife()
    this.npcs = this.populate()
    this.unicorns = new RoomUnicorns(world, (x, z) => this.loadColumns(x, z, x, z))
    this.recovered = false
    this.islandRevision = islandRevision
    this.positions.clear()
    this.achievementIslands.clear()
    for (const [key, pose] of positions) this.positions.set(key, pose)
    this.waterChanges.clear()
    this.bindWorld()
    for (const { member, session, pose } of next) {
      const global = member.session.achievementTracker?.global
      member.session.achievementTracker?.publish()
      this.trackAchievements(session, member.send, member.wallet, member.account, global)
      member.session = session
      member.interaction = this.interaction(member)
      member.view.pose = pose
      member.view.motion = 'Idle'
      member.view.glide = undefined
      member.view.offhandTorch = undefined
      member.view.strike = member.progress = member.holdTime = 0
      member.progressTarget = null
      member.column = member.input = member.held = undefined
      member.meal.stop()
      member.movementRevision = 0
      member.view.ride = undefined
      member.boardedAt = undefined
      member.menu = true
    }
    this.dirty = false
    for (const { member } of next) member.send(this.welcome(member, undefined, true))
  }

  tick(dt: number) {
    if (!this.size) return
    this.dirty = true
    for (const member of this.members.values()) {
      if (member.view.ride) continue
      const [x, , z] = member.view.pose.position
      const column = `${chunkOf(x)},${chunkOf(z)}`
      if (column !== member.column) {
        this.loadNear(member.view.pose.position)
        member.column = column
      }
    }
    const { fireChanged } = this.island.advance(dt, cell => {
      for (const member of this.members.values()) if (bodyIntersects(member.view.pose.position, cell)) return true
      return false
    })
    if (fireChanged) this.syncFire()
    let airAt: ((position: Vec3) => FlightAir) | undefined
    let weather: WeatherFrame | undefined
    const { moment } = this.island
    for (const member of this.members.values()) {
      if (this.stepRide(member, dt)) continue
      if (!member.menu) {
        const gliding = Boolean(member.view.glide)
        if (gliding) airAt ??= position => this.island.flightAir.sample(position, moment,
          weather ??= this.island.weather.sample(moment.weatherTime, moment.time))
        member.session.achievementTracker?.step(member.session.player, dt, member.view.motion === 'Fly' || gliding, true,
          gliding ? airAt : undefined)
      }
      member.session.recovery = this.mobs.fighting(member.view.id) ? COMBAT_RECOVERY : 1
      const { healthChanged, hazard } = stepPlayer(member.session, dt, {
        collectLeaves: !member.menu, onPickup: pickup => this.sendPickup(member, pickup), exerting: this.exerting(member),
      })
      if (healthChanged) {
        if (hazard) {
          this.returnPlayer(member, hazard)
          continue
        }
        this.sendHealth(member)
      }
      member.holdTime -= dt
      const pending = member.input ?? (member.held && member.holdTime > 0 ? { ...member.held, place: false } : undefined)
      member.input = undefined
      if (pending?.target && (member.view.rest || bodyClear(member.view.pose.position, this.world.read))) {
        member.interaction.step(pending, dt, pending.target)
      } else member.interaction.step(QUIET, dt, null)
      this.stepMeal(member, dt)
      if (!member.session.canHoldTorch(member.view.offhandTorch)) member.view.offhandTorch = undefined
      this.sendProgress(member)
    }
    this.sleepThroughNight(dt)
    const listeners = [...this.members.values()].filter(member => !member.view.ride).map(member => this.listener(member))
    this.npcs.step(dt, listeners)
    this.mobs.step(dt, [...this.members.values()].map(member => this.foe(member)))
    const unicorns = this.unicorns.update(moment.weatherTime, listeners.map(listener => listener.position))
    if (this.waterChanges.size) {
      this.broadcast({ type: 'water', changes: Array.from(this.waterChanges.values()) })
      this.waterChanges.clear()
    }
    const state: ServerMessage = { type: 'state', ...this.island.environment, peers: [...this.members.values()].map(member => member.view),
      ...(unicorns.length && { unicorns }) }
    if (this.sharedSnapshots) this.members.values().next().value?.send(state)
    else this.broadcast(state)
  }

  /** How the NPCs perceive a member passing by; only survival characters can be hungry. */
  private listener(member: Member): NpcListener {
    const { view, send, session } = member
    return { id: view.id, name: view.name, position: view.pose.position, send, quester: this.quester(member),
      hungry: !session.creative && session.character.satiation.value < HUNGRY }
  }

  /** The questing side of a member with a saved character in collect mode; free builders get no quests. */
  private quester(member: Member): NpcQuester | undefined {
    const { quests, session, wallet } = member
    if (!quests || session.creative) return
    return { log: quests.island(this.code, this.islandRevision), inventory: session.inventory, purse: wallet,
      changed: () => this.syncPlayer(member), gainXp: amount => this.mobs.grantXp(this.foe(member), amount) }
  }

  /**
   * How the mobs perceive a member. Only survival characters on foot fight; a free builder, a passenger and anyone
   * in a menu or resting is left alone unless the fight is already on.
   */
  private foe(member: Member): MobFoe {
    const { view, send, session, wallet } = member
    const survival = !session.creative
    return {
      id: view.id, pose: view.pose, survival, fights: survival && !view.ride, away: member.menu || view.rest !== undefined,
      character: session.character, send, purse: wallet,
      hurt: points => this.hurt(member, points, 'foe'),
      heal: points => {
        session.offshore.heal(points)
        this.sendHealth(member)
      },
      changed: () => this.syncPlayer(member),
      slain: kind => this.npcs.slain(this.listener(member), kind),
    }
  }

  /** How the NPCs perceive a member who talks or trades with them. */
  private visitor(member: Member): NpcListener {
    return { ...this.listener(member), customer: this.customer(member) }
  }

  /** The trading side of a member with a saved character in collect mode; traders only talk to free builders. */
  private customer(member: Member): NpcCustomer | undefined {
    const { account, session, wallet } = member
    if (this.mode !== 'collect' || session.creative || !account) return
    return { id: account, inventory: session.inventory, purse: wallet, settled: deal => this.settleTrade(member, deal) }
  }

  /** Save the changed inventory and count a completed trade towards the trade achievements. */
  private settleTrade(member: Member, { side, taler }: TradeDeal) {
    const tracker = member.session.achievementTracker
    tracker?.add(side === 'buy' ? 'purchases' : 'sales')
    tracker?.add('traded', taler)
    tracker?.publish()
    this.syncPlayer(member)
  }

  /** Sprinting, swimming and mining make a character hungry twice as fast. */
  private exerting({ view, interaction }: Member) {
    return view.motion === 'Run' || view.motion === 'Swim' || interaction.progress > 0
  }

  /** Let a held eat action finish a meal, or tell a sated player once why nothing happens. */
  private stepMeal(member: Member, dt: number) {
    const outcome = member.meal.step(member.session, dt)
    if (outcome === 'eaten') this.syncPlayer(member, 'eat')
    else if (outcome === 'sated') member.send({ type: 'notice', message: SATED_NOTICE })
  }

  private metroCommand(member: Member, command: MetroAction) {
    const network = this.world.terrain.metro?.network
    if (!network || member.menu) return
    const { position } = member.view.pose
    const time = this.island.moment.weatherTime
    const notice = (message: string) => member.send({ type: 'notice', message })
    if (command.type === 'metro-exit') {
      const { ride } = member.view
      if (!ride || isCablewayRide(ride)) return
      const frame = metroTimetable(network.lines[ride.line]).frame(ride.car, time, ride.wagon)
      if (frame.stop === undefined) return notice('Aussteigen ist an der nächsten Haltestelle möglich.')
      const stop = network.stops[frame.stop]
      const { yaw, pitch } = command.look ?? member.view.pose
      for (const across of metroExitSides(stop, frame, yaw)) {
        const doorway = metroDoor(frame, stop, across)
        this.loadNear(doorway)
        for (const along of [0, .85, -.85]) {
          const landing = metroDoor(frame, stop, across, along)
          if (this.clearTransitLanding(member, landing) &&
            metroPathClear(this.world.read, metroSeat(frame, ride), metroDoor(frame, stop, 0), doorway, landing)) {
            const boardedAt = member.boardedAt
            member.view.pose = { position, yaw, pitch }
            this.moveByTransit(member, landing, stop.name)
            member.session.achievementTracker?.metroStop(stop, this.islandRevision, boardedAt !== undefined && boardedAt !== stop.id)
            return
          }
        }
      }
      return notice('Der Ausstieg ist versperrt.')
    }
    if (member.view.ride) return
    const stop = network.stops[command.stop]
    if (!stop) return
    if (command.type === 'metro-lift') {
      if (stop.oppositeRail || !atMetroAccess(position, command.exit ? stop.platform : stop.entrance, 2.3)) return
      const target = command.exit ? stop.entrance : stop.platform
      this.loadNear(target)
      if (this.clearTransitLanding(member, target)) this.moveByTransit(member, target, stop.name)
      else notice('Der Zugang ist versperrt.')
      return
    }
    const line = network.lines[stop.line]
    const timetable = metroTimetable(line)
    for (let car = 0; car < timetable.cars; car++) for (const wagon of metroWagons(line)) {
      const frame = timetable.frame(car, time, wagon)
      if (frame.stop !== stop.id) continue
      const across = metroDoorOffset(position, stop, frame.returning, frame.position)
      if (across === undefined) continue
      const occupied = new Set([...this.members.values()].flatMap(({ view: { ride } }) =>
        ride && !isCablewayRide(ride) && ride.line === stop.line && ride.car === car && (ride.wagon ?? 0) === wagon ? [ride.seat] : []))
      const seat = Array.from({ length: METRO_SEATS }, (_, i) => i).find(i => !occupied.has(i))
      if (seat === undefined) return notice('Dieser Wagen ist voll.')
      const ride = { car, seat, line: stop.line, ...(wagon && { wagon }) }
      const destination = metroSeat(frame, ride)
      this.loadNear(position)
      if (!metroPathClear(this.world.read, position, metroDoor(frame, stop, across), metroDoor(frame, stop, 0), destination)) {
        return notice('Der Einstieg ist versperrt.')
      }
      this.moveByTransit(member, destination, `U${stop.line + 1} · Eingestiegen`, ride)
      member.boardedAt = stop.id
      member.session.achievementTracker?.metroStop(stop, this.islandRevision)
      return
    }
    notice('Zum Einsteigen an die offene Tür gehen.')
  }

  private cablewayCommand(member: Member, command: CablewayAction) {
    if (member.menu) return
    const { ride } = member.view
    const id = command.type === 'cableway-board' ? command.line : isCablewayRide(ride) ? ride.line : undefined
    if (id === undefined) return
    const route = this.world.cableways.find(route => route.id === id)
    if (!route) return
    this.loadNear(member.view.pose.position)
    const move = cablewayBoarding({ route, command, peer: member.view, time: this.island.moment.weatherTime,
      peers: Array.from(this.members.values(), entry => entry.view), read: this.world.read,
      clearLanding: position => this.clearTransitLanding(member, position) })
    if (typeof move === 'string') member.send({ type: 'notice', message: move })
    else if (move) this.moveByTransit(member, move.position, move.label, move.ride)
  }

  private stepRide(member: Member, dt: number) {
    const { ride } = member.view
    if (!ride) return false
    const time = this.island.moment.weatherTime
    let position: Vec3
    if (isCablewayRide(ride)) {
      const route = this.world.cableways.find(route => route.id === ride.line)!
      position = cablewaySeat(cablewayFrame(route, time, ride.car), ride.seat)
    } else {
      const line = this.world.terrain.metro!.network.lines[ride.line]
      position = metroSeat(metroTimetable(line).frame(ride.car, time, ride.wagon), ride)
      const [x, y, z] = member.view.pose.position
      member.session.achievementTracker?.metroTravel(Math.hypot(position[0] - x, position[1] - y, position[2] - z), dt)
    }
    member.view.pose = { ...member.view.pose, position }
    member.session.player.pose = member.view.pose
    return true
  }

  private clearTransitLanding(member: Member, position: Vec3) {
    const [x, y, z] = position
    return bodyClear(position, this.world.read) && !bodyClear([x, y - .025, z], this.world.read) &&
      !bodyInLava(position, this.world.read) && !this.world.submerged(...position) &&
      ![...this.members.values()].some(other => {
        if (other === member) return false
        const [px, py, pz] = other.view.pose.position
        return Math.abs(px - x) < .6 && Math.abs(pz - z) < .6 && Math.abs(py - y) < 1.78
      })
  }

  private moveByTransit(member: Member, position: Vec3, label: string, ride?: TransitRide) {
    const pose = { ...member.view.pose, position }
    this.mobs.release(member.view.id)
    this.clearActions(member)
    const wasCableway = isCablewayRide(member.view.ride)
    member.view.ride = ride
    this.rouse(member)
    if (!ride) member.boardedAt = undefined
    member.session.player.teleport(pose)
    member.view.pose = pose
    if (!ride) this.rememberPosition(member)
    const move = { pose, movementRevision: ++member.movementRevision, label }
    if (isCablewayRide(ride) || (!ride && wasCableway)) member.send({ ...move, type: 'cableway-move', ride })
    else member.send({ ...move, type: 'metro-move', ride })
  }

  snapshot(): RoomRecord {
    return {
      code: this.code, island: this.name, seed: this.world.seed, generator: this.world.terrain.version, width: this.world.width, depth: this.world.depth,
      shape: this.world.terrain.shape,
      biome: this.world.terrain.biomeOverride,
      ...this.island.environment,
      islandRevision: this.islandRevision, owner: this.owner,
      administrators: this.administrators.size ? [...this.administrators] : undefined,
      deltas: Array.from(this.world.snapshot()), fires: this.fire.snapshot(),
      chests: this.world.chests.snapshot(), furnaces: this.furnaces.snapshot(),
      mode: this.mode, location: this.location, players: this.mode === 'collect' ? Object.fromEntries(this.players) : undefined,
      positions: this.positions.size ? Object.fromEntries(this.positions) : undefined,
      achievements: this.achievementIslands.size ? Object.fromEntries(Array.from(this.achievementIslands,
        ([account, progress]) => [account, progress.snapshot()])) : undefined,
    }
  }

  private stop(member: Member) {
    member.menu = true
    this.clearActions(member)
  }

  private clearActions(member: Member) {
    member.session.achievementTracker?.rebase()
    member.session.achievementTracker?.publish()
    member.view.motion = 'Idle'
    member.view.glide = undefined
    member.input = member.held = undefined
    member.interaction.stopMining()
    member.meal.stop()
    this.sendProgress(member)
  }

  /** Merge and order the backpack behind the hotbar, then confirm the new layout to the player. */
  private sortBackpack(member: Member) {
    const { inventory } = member.session
    inventory.restore(sortBackpack(inventory.slots))
    this.syncPlayer(member)
  }

  private returnPlayer(member: Member, cause?: Hazard) {
    member.view.ride = undefined
    this.rouse(member)
    this.mobs.release(member.view.id)
    member.boardedAt = undefined
    const pose = this.spawn(member.session)
    this.stop(member)
    member.session.station = null
    member.session.closeChest()
    member.session.player.teleport(pose)
    member.view.pose = pose
    this.rememberPosition(member)
    if (cause) member.session.offshore.reset()
    member.send({ type: 'return', pose, cause })
    this.syncPlayer(member)
  }

  private sendProgress(member: Member) {
    const { progress, hit } = member.interaction
    const target = progress > 0 ? hit?.cell ?? null : null
    const slot = member.session.selected
    if (progress === member.progress && (!progress || (slot === member.progressSlot && target?.every(
      (coordinate, axis) => coordinate === member.progressTarget?.[axis],
    )))) return
    member.progress = progress
    member.progressTarget = target
    member.progressSlot = slot
    member.send({ type: 'mining', target, slot, progress })
  }

  private openChest(member: Member, cell: Vec3) {
    const occupied = [...this.members.values()].some(other => other !== member && other.session.chest &&
      sameCell(other.session.chest, cell))
    if (occupied) return member.send({ type: 'notice', message: 'Die Kiste wird gerade benutzt.' })
    member.session.station = null
    member.session.chest = cell
    this.stop(member)
    member.send({ type: 'chest', chest: member.session.chestView, open: true })
  }

  private closeChest(member: Member) {
    member.session.closeChest()
    member.send({ type: 'chest', chest: null })
  }

  private manageChest(member: Member, command: ChestCommand) {
    const { session } = member
    if (!session.activeChest) return this.closeChest(member)
    const changed = command.type === 'chest-move' ? session.moveChest(command.from, command.to)
      : session.fillChest(command.slot, command.id)
    const player = changed && this.mode === 'collect' ? member.session.character.snapshot() : undefined
    if (changed) {
      this.dirty = true
      if (player) this.checkpoint(member, player)
    } else {
      member.send({ type: 'notice', message: 'Der Stapel konnte nicht verschoben werden.' })
    }
    member.send({ type: 'chest', chest: session.chestView, player })
  }

  private sendPickup(member: Member, pickup: PlayerPickup) {
    if (pickup === 'full') {
      member.send({ type: 'notice', message: 'Inventar voll. Das Laub bleibt liegen.' })
      return
    }
    if (pickup.fireChanged) this.syncFire()
    member.session.achievementTracker?.saw(pickup.bundle.seed.leaves)
    this.syncPlayer(member, 'pickup')
    if (pickup.bundle.seeds) member.send({ type: 'notice', message: `${pickup.bundle.seed.name} eingesammelt.` })
  }

  private syncPlayer(member: Member, cue?: PlayerCue) {
    if (this.mode !== 'collect' || !member.account) return
    const player = member.session.character.snapshot()
    this.checkpoint(member, player)
    const active = member.session.activeStation
    const station = active ? member.session.station : null
    const heat = active === 'furnace' && station ? this.furnaces.at(station) : undefined
    member.send({ type: 'player', player, station, ...(heat === undefined ? {} : { heat }), cue })
  }

  private checkpoint(member: Member, progress: PlayerProgress) {
    if (!member.account) return
    this.players.set(member.account, { ...progress, revision: ++member.revision })
    this.dirty = true
  }

  private rememberPosition({ positionKey, view: { pose } }: Member) {
    if (!positionKey) return
    const previous = this.positions.get(positionKey)
    if (previous?.yaw === pose.yaw && previous.pitch === pose.pitch &&
      previous.position.every((value, axis) => value === pose.position[axis])) return
    this.positions.set(positionKey, pose)
    this.dirty = true
  }

  trim() {
    const positions = [...[...this.members.values()].map(member => member.view.pose.position), ...this.npcs.activeHomes,
      ...this.mobs.activeHomes]
    for (const column of this.world.columns.values()) {
      if (positions.some(([x, , z]) => Math.max(Math.abs(chunkOf(x) - column.x), Math.abs(chunkOf(z) - column.z)) <= 2)) continue
      this.world.remove(column.x, column.z)
    }
  }

  /**
   * Spawn at the island start point on the dock, beside players already standing there, on solid footing and clear
   * of anything built over it. Without such a place, fall back to a dry spot near the island center.
   */
  private spawn(session: Session, rocket?: true): Pose {
    const start = startPose(this.world, rocket)
    this.loadNear(start.position)
    const [x, y, z] = start.position
    for (const dz of [0, -1, 1]) {
      for (const dx of [0, 1, -1, 2, -2]) {
        const position: Vec3 = [x + dx, y, z + dz]
        if (!this.standable(position) || this.occupied(position)) continue
        return { ...start, position }
      }
    }
    return session.findReturn() ?? start
  }

  /** Standing room beside the wheel of the moored liner, clear of the other players on the bridge. */
  private wheelhouse(): Pose | undefined {
    const liner = this.world.terrain.prefabs.find(prefab => prefab.design.id === LINER_ID)
    if (!liner) return
    const helm = linerHelm(liner)
    this.loadNear(helm.position)
    const bodies = [...this.members.values()].map(member => member.view.pose.position)
    const position = teleportLanding(this.world, helm.position, bodies)
    return position && { position, yaw: helm.yaw, pitch: 0 }
  }

  private standable(position: Vec3) {
    const [x, y, z] = position.map(Math.floor)
    return Boolean(blocks[this.world.read(x, y - 1, z)]?.solid) && bodyClear(position, this.world.read)
  }

  private occupied([x, y, z]: Vec3) {
    return [...this.members.values()].some(({ view: { pose: { position } } }) =>
      Math.hypot(position[0] - x, position[1] - y, position[2] - z) < .8)
  }

  private arrivalPose(session: Session, resume?: Pose): Pose {
    if (resume) {
      this.loadNear(resume.position)
      if (bodyClear(resume.position, this.world.read)) return resume
    }
    return this.spawn(session)
  }

  private loadNear([x, , z]: Vec3) {
    this.loadColumns(x - SIZE, z - SIZE, x + SIZE, z + SIZE)
  }

  /** Generate every missing column of the island that overlaps the area between the two corners. */
  private loadColumns(fromX: number, fromZ: number, toX: number, toZ: number) {
    const { minX, minZ, maxX, maxZ } = this.world.terrain
    for (let cz = Math.max(chunkOf(minZ), chunkOf(fromZ)); cz <= Math.min(chunkOf(maxZ), chunkOf(toZ)); cz++) {
      for (let cx = Math.max(chunkOf(minX), chunkOf(fromX)); cx <= Math.min(chunkOf(maxX), chunkOf(toX)); cx++) {
        const column = this.world.request(cx, cz)
        if (!column.data) {
          const { data, oceanFloor, sections } = this.world.terrain.generateColumn(cx, cz)
          this.world.acceptData(cx, cz, column.revision, data, oceanFloor, sections)
        }
      }
    }
  }

  private syncFire(ignition?: Vec3) {
    this.dirty = true
    this.broadcast({ type: 'fire', fires: this.fire.snapshot(), ignition })
    for (const member of this.members.values()) {
      if (member.session.chest && !member.session.activeChest) this.closeChest(member)
    }
  }

  private broadcast(message: ServerMessage) {
    for (const member of this.members.values()) member.send(message)
  }
}
