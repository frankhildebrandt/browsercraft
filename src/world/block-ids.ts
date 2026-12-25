export const WOOD_ID_STRIDE = 1024
// 832–835 are placed torch states per wood species, encoded separately from inventory materials.
export const WALL_TORCH_BASE = 832

export const Block = {
  Air: 0, Meadow: 1, Earth: 2, Stone: 3, Sand: 4, Log: 5, Leaves: 6,
  Boards: 7, Slabs: 8, Bench: 9, Ore: 10, Glow: 11, Water: 12, Base: 13, TilledEarth: 14, Campfire: 15, Dock: 16,
  // 17–80 are reserved for water levels.
  Torch: 81, DockTorch: 82, DockTimber: 83, DockStone: 84,
  Limestone: 85, Terracotta: 86, OliveLeaves: 87, Peat: 88, Reeds: 89, WillowLeaves: 90,
  DuneSand: 91, Sandstone: 92, Cactus: 93, DryGrass: 94, RedClay: 95,
  Basalt: 96, Cinder: 97, Emberstone: 98, Asphalt: 99, Brick: 100, Concrete: 101,
  JungleSoil: 102, JungleLeaves: 103, Bamboo: 104, PineDuff: 105, Needles: 106,
  Mud: 107, Silt: 108, Snow: 109, Ice: 110, AlpineTurf: 111, Granite: 112,
  Chalk: 113, Shale: 114, CoralSand: 115, Coral: 116, PalmLeaves: 117,
  Lava: 174, Obsidian: 175, Tuff: 176, Pumice: 177, Ruststone: 178, Gypsum: 179, SaltCrust: 180,
  Marble: 181, Moss: 182, DarkSoil: 183, AmberClay: 184, Travertine: 185, Serpentine: 186,
  BlueSlate: 187, RedSand: 188, WhiteSand: 189,
  IronOre: 190, CopperOre: 191, TitaniumOre: 192, Quartz: 193, DiamondOre: 194, TinOre: 195,
  SilverOre: 196, GoldOre: 197, Coal: 198, Sulfur: 199, RubyOre: 200, SapphireOre: 201,
  Amethyst: 202, EmeraldOre: 203, OpalOre: 204, Jade: 205, GarnetOre: 206,
  BirchLog: 207, LarchLog: 208, RedwoodLog: 209, MangroveLog: 210, AcaciaLog: 211, CedarLog: 212,
  MapleLog: 213, EbonyLog: 214, BirchLeaves: 215, AutumnLeaves: 216, MangroveLeaves: 217,
  AcaciaLeaves: 218, CedarLeaves: 219, MapleLeaves: 220, RedwoodLeaves: 221, EbonyLeaves: 222,
  Furnace: 223, Tnt: 224,
  Chest: 256, CutStone: 257, MarbleTiles: 258, BasaltBricks: 259, SandstoneCarving: 260,
  GlazedTerracotta: 261, SlateMosaic: 262, CopperPanel: 263, QuartzPillar: 264,
  DockSandstone: 300, DockGranite: 301, DockRedwood: 302, DockBasalt: 303,
  DockCopper: 304, DockMarble: 305, DockMosaic: 306, DockBrass: 307,
  // 320–463 are reserved for door states.
  OakParquet: 480, BirchParquet: 481, LarchParquet: 482, RedwoodParquet: 483, MangroveParquet: 484,
  AcaciaParquet: 485, CedarParquet: 486, MapleParquet: 487, EbonyParquet: 488,
  WoodPaneling: 489, BambooSlats: 490, WickerBlock: 491,
  GraniteAshlar: 492, LimestoneAshlar: 493, TuffBricks: 494, FlemishBrick: 495,
  TravertineTile: 496, PlasterMolding: 497, PolishedObsidian: 498, JadeInlay: 499,
  MarbleFrieze: 500, MossCobble: 501, GraniteColumn: 502, BasaltColumn: 503,
  BlueCeramic: 504, CoralCeramic: 505, GreenCeramic: 506, IvoryTile: 507,
  DelftTile: 508, OchreTile: 509, ClayRoofTile: 510, Terrazzo: 511,
  IronCasement: 512, TinPlate: 513, SilverRelief: 514, BrassPanel: 515, GoldFiligree: 516, OxidizedCopper: 517,
  RedCarpet: 518, BlueCarpet: 519, MossCarpet: 520, WickerStool: 521, WoodenSeat: 522,
  StonePlanter: 523, ClayPlanter: 524, GardenPaving: 525, BasaltEdging: 526, MossTrellis: 527,
  CopperLantern: 528, PaperLantern: 529, QuartzLantern: 530, CopperGrille: 531,
  FanCoral: 536, TubeCoral: 537, PearlShell: 538, SurveyStone: 539, SeaBeacon: 540,
  RopeCoil: 541, Driftwood: 542, ShelfFungus: 543, RootTotem: 544, CompassMosaic: 545, ShellRelief: 546,
  Lanternweed: 547, Starwort: 548, RibbonKelp: 549, Eelgrass: 550,
  Moonbell: 551, VeilMushroom: 552, GlowMoss: 553, BogFern: 554,
  Bookcase: 555, DiningTable: 556, FreightCrate: 557, CeramicJug: 558, UpholsteredBench: 559,
  // Windows reserve two states each, stairs four.
  OakWindow: 560, BirchWindow: 562, StoneWindow: 564, CopperWindow: 566, IronWindow: 568,
  HoneyClinker: 570, GraphiteClinker: 571, SandstoneAshlar: 572, SlateAshlar: 573,
  StuccoCornice: 574, StuccoRosette: 575, CarvedKeystone: 576, HayBale: 577, CanvasLinen: 578, CanvasOchre: 579,
  OakStairs: 580, BirchStairs: 584, StoneStairs: 588, SandstoneStairs: 592,
  BasaltStairs: 596, BrickStairs: 600, MarbleStairs: 604,
  OakFence: 620, BirchFence: 621, LarchFence: 622, RedwoodFence: 623,
  StoneFence: 624, IronFence: 625, CopperFence: 626, RidgeRope: 627, RidgeHandrail: 628, TrailSign: 629,
  // Masonry stairs reserve four directions and matching halves three fill states.
  HoneyStairs: 632, GraphiteStairs: 636, SandstoneAshlarStairs: 640, SlateAshlarStairs: 644,
  FlemishStairs: 648, LimestoneStairs: 652,
  HoneyHalf: 656, GraphiteHalf: 659, SandstoneAshlarHalf: 662, SlateAshlarHalf: 665,
  FlemishHalf: 668, LimestoneHalf: 671,
  BronzeMedallion: 674, MemorialFinial: 675,
  CanvasRoof: 680, OchreCanvasRoof: 684,
  // Ladders reserve four wall directions, gates two axes in two states each.
  OakLadder: 704, BirchLadder: 708, LarchLadder: 712, RedwoodLadder: 716, IronLadder: 720, CopperLadder: 724,
  OakGate: 736, BirchGate: 740, LarchGate: 744, RedwoodGate: 748, StoneGate: 752, IronGate: 756, CopperGate: 760,
  // Roofs reserve four directions, half blocks three fill states.
  ClayRoof: 768, SlateRoof: 772, OakRoof: 776, LarchRoof: 780,
  CedarRoof: 784, BasaltRoof: 788, CopperRoof: 792, SandstoneRoof: 796,
  OakHalf: 800, BirchHalf: 803, LarchHalf: 806, RedwoodHalf: 809, StoneHalf: 812,
  SandstoneHalf: 815, BasaltHalf: 818, BrickHalf: 821, MarbleHalf: 824, QuartzHalf: 827,
  BrownCoal: 900, Flint: 901, SnowyGranite: 902,
  // 903–910 are the eight volume levels of moving lava.
  HeatherTurf: 920, SporeLoam: 921, RimeShale: 922, TideLimestone: 923, VioletTuff: 924, RootLoam: 925,
  SunstoneBrick: 926, TideMosaic: 927, StormCopper: 928, RimeveinPillar: 929, RootWicker: 930,
  ChartPlinth: 931, Sunlens: 932, DriftPearl: 933, GroundSpore: 934, TideBlossom: 935, CobaltVane: 936,
  SaltbeanBramble: 940, DewcapPatch: 941, FrostSloeBush: 942, WindgrainPatch: 943, GlowfigBough: 944,
  HarborOatPatch: 960, BrinefruitBush: 961, SlopePlumBush: 962, CliffCaperPatch: 963,
  AmberApricotBush: 964, DuskberryBush: 965, SunpodPatch: 966, SnowLichen: 967,
  FjordTurf: 980, FjordGneiss: 981, FjordShingle: 982, FjordStonework: 983, TarredTimber: 984,
  KnotworkStone: 985, FjordBeacon: 986, CloudHawthorn: 987,
  RedDust: 990, ScarRock: 991, GlassScree: 992, SlagBrick: 993, ScorchedKeystone: 994,
  SulfurGlass: 995, FossilRib: 996, CinderThorn: 997,
  AshenMoor: 999, GraveShale: 1000, PaleScree: 1001, CryptMasonry: 1002, OssuaryRelief: 1003,
  Witchglass: 1004, ArcadePier: 1005, RunePavement: 1006, MourningBell: 1007, MistBerryBramble: 1008, CryptStairs: 1012,
  SteppeDust: 1170, WindLimestone: 1171, ShellGravel: 1172, SpringLoam: 1173,
  WindAshlar: 1174, LimeRib: 1175, BasinMosaic: 1176, WindCloth: 1177, SaltLantern: 1178,
  WaveCarving: 1179, ThornPearBush: 1180,
  FallowTurf: 1182, GloomClay: 1183, CrownLimestone: 1184, CrownMarl: 1185,
  CrownAshlar: 1186, MossedAshlar: 1187, CrownPaving: 1188, BrambleRelief: 1189, WardLantern: 1190,
  ThronePlinth: 1191, GreyBarleyPatch: 1192, PilgrimWindow: 1194, CrownStairs: 1196,
  AmberAbbeyWindow: 1200, VioletAbbeyWindow: 1202, TealAbbeyWindow: 1204,
  FossilImprint: 1206,
  TidePrism: 1207, LitTidePrism: 1208,
  SluiceSeal: 1209,
  SporeLantern: 1210,
  CoastLens: 1211, LitCoastLens: 1212,
  BrambleSeal: 1213,
  SpringValve: 1214,
  ArchiveShelf: 1216,
  SolarLock: 1232, LitSolarLock: 1233,
  WindCollector: 1234,
  PearlClam: 1235, OpenPearlClam: 1236,
  Millstone: 1237, WindgrainLoaf: 1238,
  GlassworksFlue: 1240, LitGlassworksFlue: 1241,
  ClearBasaltWindow: 1242, CopperBasaltWindow: 1244,
  MarketScale: 1246,
  BathStone: 1247, SteamingBathStone: 1248,
  WeatherGlass: 1249,
  // Spore guides reserve four bearings in each of two light states.
  GroveGuide: 1250,
  // Covered mosaics reserve one state for each underlying pigment.
  CoveredMosaic: 1258,
  SalternValve: 1262, OpenSalternValve: 1263,
  // Cliff winches reserve four bearings and two deployment states for each span length.
  CliffWinch: 11200,
  LinenCurtain: 11224, OchreCurtain: 11226,
  LinenAwning: 11228, OchreAwning: 11229,
  // Shade reels reserve four bearings in each combination of fabric, width and deployment state.
  ShadeReel: 11230,
  // Dome cranks pair four shutter bearings with each diameter and two states.
  DomeCrank: 11262,
  TelescopeTube: 11286,
  // The hospice wick has four bearings towards its guest's place at the table.
  PilgrimBowl: 17700, ServedPilgrimBowl: 17701, GuestWick: 17702, LitGuestWick: 17706,
  // Resonance bowls reserve a muted and tuned state for each pitch.
  ResonanceBowl: 11288,
  // Resonance seals pair three chords with four bearings and two states.
  ResonanceSeal: 11294,
  RimeLens: 11342, LitRimeLens: 11343, FilledIceMold: 11344,
  // Each spring-loaded organ key has two playable positions.
  OrganBassKey: 11360, OrganThirdKey: 11362, OrganFifthKey: 11364, OrganFlue: 11366,
  // The bell has eight sections around the bore in each of four bearings.
  OrganBell: 11368,
  HourDial: 11480,
  // The cistern mirror tilts between two positions in four bearings.
  CisternMirror: 11500, RoseMarble: 11508,
  FerryLetter: 11600, ArrivedFerryLetter: 11601, ScrollCase: 11602,
  // The seed capsule has three sorting positions in each of four bearings.
  ForkSheaf: 17000, ArchSheaf: 17001, ForkTally: 17002, ArchTally: 17003, StaddleStone: 17004,
  SeedCapsule: 11700, SeedDrawer: 11712, PoppySeedPacket: 11713, AshPoppy: 11714, BeatenCopper: 11715,
  PoppyHem: 11716, HemSieve: 11717,
  // Three reel positions and the raised buoy cleat each reserve four shore bearings.
  RescueReel: 11800, BuoyCleat: 11812, RayCopper: 11816, SignalBall: 11817,
  // Two mill sluices each reserve four bearings in both states. Wheels keep the inlet bearing; workshop tools keep their axis.
  GrindingSluice: 17400, StampingSluice: 17408,
  StrauberAxle: 17416, MillRunner: 17424, BarleyStamp: 17428, MillJet: 17432, BarleyMeasure: 17433,
  GlacierDamper: 17600, OpenGlacierDamper: 17601, FrozenArrivalBell: 17602, ArrivalBell: 17603,
  // The three bridge cables reserve 104 oriented slope states each.
  HempBridgeCable: 16000, IronBridgeCable: 16112, CopperBridgeCable: 16224,
  HempBridgeHanger: 16336, IronBridgeHanger: 16337, CopperBridgeHanger: 16338,
  BridgeSaddle: 16339, HempBridgeGuard: 16340, IronBridgeGuard: 16341, CopperBridgeGuard: 16342,
  StoneBridgeParapet: 16343, SandstoneBridgeParapet: 16344, SlateBridgeParapet: 16345,
  // The hanger tips reserve twenty possible attachment heights each.
  HempBridgeTip: 16400, IronBridgeTip: 16424, CopperBridgeTip: 16448,
  MilkChurn: 17300, ChilledMilkChurn: 17301,
  AlpineTrailMarker: 16472, SandstoneTrailMarker: 16473, SlateTrailMarker: 16474,
  BathQuartzite: 17800, FoldedBathLinen: 17801,
  // Mine tracks reserve two horizontal orientations.
  MineTrack: 16476,
  // Drying nets reserve one state for each horizontal axis.
  DryingNet: 16500,
  // Deadwood reserves one state for each horizontal axis.
  Deadwood: 16502,
  // Leaded glass reserves two orientations per color.
  RootAmberGlass: 16504, RootGreenGlass: 16506, RootVioletGlass: 16508,
  // Climbing ivy reserves four backing wall directions.
  WallIvy: 16510,
  // The crypt lantern has an unlit and a lit state.
  CryptLantern: 16514, LitCryptLantern: 16515,
  SulfurVent: 16516, MetroRailX: 16517, MetroRailZ: 16518, MetroCeilingLight: 16519,
  // Layered courses reserve three states for a half and four bands for a quarter.
  DockCourseHalf: 16520, DockCourseQuarter: 16523,
  CedarShingleHalf: 16527, CedarShingleQuarter: 16530,
  SlateShingleHalf: 16534, SlateShingleQuarter: 16537,
  CopperShingleHalf: 16541, CopperShingleQuarter: 16544,
  TimberCourseHalf: 16548, TimberCourseQuarter: 16551,
  Rawhide: 16556, RussetHide: 16557, TealHide: 16558, HideFringe: 16559, TotemEye: 16560, BluffTrail: 16561, PaintedCedar: 16562,
  // Hide roof panels reserve four orientations per pigment.
  RawhideRoof: 16564, RussetHideRoof: 16568, TealHideRoof: 16572,
  RussetHideToe: 16576, RussetHideHeel: 16580, TealHideToe: 16584, TealHideHeel: 16588,
  RawhideToe: 16592, RawhideHeel: 16596,
  GraveBrine: 16600, MortuarySilk: 16601, SkullKeystone: 16602, AmethystVault: 16603, MoonIvory: 16604,
  BlackfrostIron: 16605, Rimeglass: 16606, FrostBeacon: 16607, MageRoofTile: 16608, LeyLight: 16609,
  LeyRune: 16610, LitLeyRune: 16611, LeyGate: 16612,
  // Loom warps and guide bands reserve one state per horizontal axis.
  WeightedWarp: 16640, AuroraBand: 16642,
  // Four orientations per toolkit ridge or pitch.
  ThatchRidge: 16720,
  ThatchPitch: 16724,
  TileRidge: 16728,
  SlateRidge: 16736,
  CedarRidge: 16744,
  FlagstoneRidge: 16752,
  FlagstonePitch: 16756,
  EarthRidge: 16760,
  EarthPitch: 16764,
  SheetRidge: 16768,
  SheetPitch: 16772,
  CopperRidge: 16776,
  PatinaRidge: 16784,
  CopperPitch: 16788,
  HideRidge: 16792,
  ArcaneRidge: 16800,
  ArcanePitch: 16804,
  CanvasRidge: 16808, MarbleRoofPitch: 16812, MarbleRidge: 16816, SlateHipToe: 16820, RoofSkylight: 16824,
  // The moth-house wick pull has two wall axes in each shutter state.
  MothWickPull: 16848, SilkCocoons: 16852,
  Limewash: 17100, SgraffitoBraid: 17101, PlasterWing: 17102, PlasterSun: 17104, PlasterComb: 17106,
  ParlorStencil: 17108, PassageStencil: 17116, BarnStencil: 17124, PlasterSeal: 17132,
  // Three measured grades per instrument, nine possible letters and one press.
  WindRecorder: 17900, CloudMirror: 17904, WeatherDispatch: 17908, WeatherPress: 17917,
  Bed: 16616, PotionBottles: 16624, HangingLantern: 16625, PlaceSetting: 16626, RoyalBrocade: 16627,
  BirchBoards: 1031, LarchBoards: 2055, RedwoodBoards: 3079, MangroveBoards: 4103,
  AcaciaBoards: 5127, CedarBoards: 6151, MapleBoards: 7175, EbonyBoards: 8199,
  DepotCart: 17500, DepotPoints: 17501, SlewedTrack: 17509, DepotTurnout: 17517,
  OchrePanel: 18000, OxbloodPanel: 18001, SagePanel: 18002, OchreBarnBoards: 18003,
  AlpineShutterWindow: 18004, SplitFirewood: 18006, WeatheredBarnBoards: 18008,
  WeatheredShingles: 18009, ShinglePitch: 18012, ShingleRidge: 18016,
  LarchShingles: 18020, LarchShinglePitch: 18024, LarchShingleRidge: 18028,
  WhiteCasement: 18100,
  // Ocean liner: plating, decks and fittings.
  HullPlate: 18200, SheerStrake: 18201, AntifoulingPlate: 18202, WhiteStrake: 18203, FunnelPlate: 18204,
  PineDeck: 18205, PineDeckAthwart: 18206, BoilerShell: 18207, EngineCasting: 18208, SteelGrating: 18209,
  Linoleum: 18210, StaircaseClock: 18211, SteamerTrunk: 18212, LifeboatPlanking: 18213, AnchorChain: 18214,
  ElectricLamp: 18215, GymApparatus: 18216, Binnacle: 18217, BoilerFurnace: 18218, LitBoilerFurnace: 18219,
  // Two states each: the glazing axis, a swung bell, a keyed transmitter, a smoking funnel and a sounding whistle.
  Porthole: 18220, WhitePorthole: 18222, PromenadeWindow: 18224, ShipBell: 18226, MarconiSet: 18228,
  FunnelCrown: 18230, SteamWhistle: 18232,
  // Four bearings each. The whistle pull and the cranks double them for their second position.
  MooringBollard: 18236, WickerChair: 18240, DeckChair: 18244, Washstand: 18248, ShipWheel: 18252, Davit: 18256,
  WhistlePull: 18260, EngineCrank: 18268, WatertightDoor: 18272,
  // Five engine-room orders followed by four bridge orders.
  EngineTelegraph: 18280,
  // Five harbour boilers in four bearings, then the open valve.
  StopValve: 18290,
  // Four ordered speeds in four bearings, then four open bearings.
  Throttle: 18312,
  SafeDial: 18332,
  // Sixty-four combinations in four bearings, then the open door on either axis.
  SafeDoor: 18336,
  BrassPlaque: 18600,
  Rocket: 18900, SolarPanel: 18901,
  // Dripstone grows as a standing tip and foot, a hanging tip and root, or a full shaft.
  Dripstone: 18910,
  // The turning wall reserves sixteen door states, the carpeted hatch four ladder walls in two states.
  TurningWall: 18920, CarpetHatch: 18940,
} as const

export const Item = {
  Rod: 32, Crystal: 33, WoodPick: 34, StonePick: 35, Shovel: 36, Hoe: 37, Axe: 38, Firestarter: 39,
  Blackberries: 160,
  Diamond: 242, Ruby: 243, Sapphire: 244, Emerald: 245, Opal: 246, Garnet: 247,
  CopperIngot: 248, IronIngot: 249, TinIngot: 250, SilverIngot: 251, GoldIngot: 252, TitaniumIngot: 253,
  CopperPick: 40, CopperAxe: 41, CopperShovel: 42,
  IronPick: 43, IronAxe: 44, IronShovel: 45,
  TitaniumPick: 46, TitaniumAxe: 47, TitaniumShovel: 48,
  Glass: 690,
  Sunprism: 950, BrinePearl: 951, StormRivet: 952, Saltbeans: 953, Dewcaps: 954, FrostSloes: 955, Windgrain: 956, Glowfigs: 957,
  HarborOats: 970, Brinefruit: 971, SlopePlums: 972, CliffCapers: 973,
  AmberApricots: 974, Duskberries: 975, Sunpods: 976, SnowLichen: 977,
  CloudHaws: 988,
  CinderPods: 998, MistBerries: 1009, ThornPear: 1181, GreyBarley: 1193,
  WindgrainFlour: 1239, RoastedSaltbeans: 1264,
  BerryLeather: 18700, OatCakes: 18701, BakedPear: 18702, DriedPlums: 18703, SloePreserve: 18704,
  BakedDewcaps: 18705, BrineChips: 18706, RoastedPods: 18707, ApricotSlices: 18708,
} as const
