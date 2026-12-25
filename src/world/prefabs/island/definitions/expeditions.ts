import type { IslandBiome } from '../../../biomes'
import type { PrefabDesign } from '../prefab-design'
import { appenzellFarms } from './field/appenzell'
import townHall from './expeditions/hamburger-rathaus'
import cathedral from './expeditions/koelner-dom'
import parliament from './expeditions/deutscher-bundestag'
import copperBazaar from './expeditions/copper-bazaar'
import crownPost from './expeditions/crown-post'
import duneIcehouse from './expeditions/dune-icehouse'
import gloamGrove from './expeditions/gloam-grove'
import marasSeedVault from './expeditions/maras-seed-vault'
import mirrorCistern from './expeditions/mirror-cistern'
import mothHouse from './expeditions/moth-house'
import northReservoir from './expeditions/north-reservoir'
import pearlCourt from './expeditions/pearl-court'
import rayHouse from './expeditions/ray-house'
import auroraWeavery from './expeditions/aurora-weavery'
import rimeSignal from './expeditions/rime-signal'
import rootPerches from './expeditions/root-perches'
import seedShipyard from './expeditions/seed-shipyard'
import shadowDial from './expeditions/shadow-dial'
import sporeBoardwalk from './expeditions/spore-boardwalk'
import stormBoatworks from './expeditions/storm-boatworks'
import sunlensGallery from './expeditions/sunlens-gallery'
import terraceVilla from './expeditions/terrace-villa'
import thunderRing from './expeditions/thunder-ring'
import waveOrgan from './expeditions/wave-organ'
import sharArena from './expeditions/shar-musikarena'
import wayfarerFarm from './expeditions/wayfarer-farm'
import windStation from './expeditions/wind-station'
import kettleInn from './expeditions/kettle-inn'
import griffinRoost from './expeditions/griffin-roost'
import rainTemple from './expeditions/rain-temple'
import clanDomes from './expeditions/clan-domes'
import moonStepwell from './expeditions/moon-stepwell'
import staveHall from './expeditions/stave-hall'
import reedHall from './expeditions/reed-hall'
import airshipMast from './expeditions/airship-mast'
import lavaBelfry from './expeditions/lava-belfry'
import corbelTowerHouse from './expeditions/corbel-tower-house'
import horseWhim from './expeditions/horse-whim'
import turfGables from './expeditions/turf-gables'
import notchTower from './expeditions/notch-tower'
import dragonKiln from './expeditions/dragon-kiln'
import callTower from './expeditions/call-tower'
import marshGasBell from './expeditions/marsh-gas-bell'
import starRoof from './expeditions/star-roof'
import windtowerCountingHouse from './expeditions/windtower-counting-house'
import sisterWarft from './expeditions/sister-warft'
import boltLane from './expeditions/bolt-lane'
import echoWall from './expeditions/echo-wall'
import glassBud from './expeditions/glass-bud'
import ziggurat from './expeditions/ziggurat'
import fireTemple from './expeditions/fire-temple'
import windbreakHall from './fjord/windbreak-hall'
import boatstead from './fjord/boatstead'
import windstoneTower from './fjord/windstone-tower'
import drownedMooring from './fjord/drowned-mooring'
import slagFort from './rift/slag-fort'
import greenKiln from './rift/green-kiln'
import fossilQuarry from './rift/fossil-quarry'
import splitNeedle from './rift/split-needle'

import suspendedAbbey from './nebelkrone/suspended-abbey'
import ossuary from './nebelkrone/ossuary'
import crypt from './nebelkrone/crypt'
import watch from './nebelkrone/watch'

import ribCrossing from './grauweite/rib-crossing'
import springGarden from './grauweite/spring-garden'
import windWatch from './grauweite/wind-watch'
import saltHut from './grauweite/salt-hut'
import waveCourt from './grauweite/wave-court'

import crownFort from './kronenfall/crown-fort'
import harvestChapel from './kronenfall/harvest-chapel'
import fallowFarm from './kronenfall/fallow-farm'
import marketCistern from './kronenfall/cistern'
import tollHouse from './kronenfall/toll-house'
import waysideShrine from './kronenfall/wayside-shrine'

export const expeditionLandmarks: Readonly<Partial<Record<IslandBiome, readonly PrefabDesign[]>>> = {
  mammutwald: [crownPost],
  winterlande: [auroraWeavery],
  hafermark: [wayfarerFarm, sharArena], sporendelta: [sporeBoardwalk], reifgrat: [rimeSignal], flutgarten: [pearlCourt],
  nebelterrassen: [terraceVilla], windnadeln: [windStation], kupferarkaden: [copperBazaar],
  sturmwerften: [stormBoatworks, townHall, waveOrgan],
  daemmerhain: [gloamGrove, mothHouse], donnerweiden: [thunderRing, sharArena], sonnengeoden: [sunlensGallery, shadowDial], wurzelwildnis: [rootPerches], nordwerk: [northReservoir],
  mangroven: [seedShipyard],
  alpen: [...Object.values(import.meta.glob<PrefabDesign>(['./alpen-expeditionen/*.ts'], { eager: true, import: 'default' })), ...appenzellFarms, sharArena],
  herbstwald: [kettleInn],
  klippen: [griffinRoost], koenigsgipfel: [griffinRoost], tafelkrone: [griffinRoost],
  regenwald: [rainTemple], ebenholzdschungel: [rainTemple],
  savanne: [clanDomes, ziggurat], kupfercanyon: [clanDomes, ziggurat],
  mondseen: [moonStepwell], frostfjord: [staveHall], sumpf: [reedHall, ziggurat],
  salzpfanne: [airshipMast, ziggurat, fireTemple],
  temperate: [sharArena, kettleInn], steppe: [sharArena, clanDomes, ziggurat], mediterran: [sharArena, fireTemple],
  marmorkarst: [mirrorCistern, fireTemple],
  urban: [parliament],
  wueste: [duneIcehouse, ziggurat, fireTemple],
  windklamm: [windbreakHall, boatstead, windstoneTower, drownedMooring],
  rotbruch: [slagFort, greenKiln, fossilQuarry, splitNeedle, fireTemple],
  nebelkrone: [suspendedAbbey, ossuary, crypt, watch],
  grauweite: [ribCrossing, springGarden, windWatch, saltHut, waveCourt],
  kronenfall: [crownFort, harvestChapel, fallowFarm, marketCistern, tollHouse, waysideShrine, cathedral],
  aschelande: [marasSeedVault, fireTemple],
  kelpkueste: [rayHouse],
  vulkan: [lavaBelfry, fireTemple],
  basaltwueste: [corbelTowerHouse, fireTemple],
  nadelwald: [horseWhim],
  birkenhain: [turfGables],
  zedernhochland: [notchTower, fireTemple],
  smaragdtal: [dragonKiln],
  nebelwald: [callTower],
  leuchtmoor: [marshGasBell],
  suedsee: [starRoof],
  perlenlagune: [windtowerCountingHouse],
  schlamm: [sisterWarft, ziggurat],
  kreidebruch: [boltLane],
  gipsduenen: [echoWall, ziggurat, fireTemple],
  kristallhochland: [glassBud],
}
