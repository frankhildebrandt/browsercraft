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
  Furnace: 223,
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
  // Windows reserve two states each, stairs four.
  OakWindow: 560, BirchWindow: 562, StoneWindow: 564, CopperWindow: 566, IronWindow: 568,
  OakStairs: 580, BirchStairs: 584, StoneStairs: 588, SandstoneStairs: 592,
  BasaltStairs: 596, BrickStairs: 600, MarbleStairs: 604,
  OakFence: 620, BirchFence: 621, LarchFence: 622, RedwoodFence: 623,
  StoneFence: 624, IronFence: 625, CopperFence: 626,
  // Ladders reserve four wall directions, gates two axes in two states each.
  OakLadder: 704, BirchLadder: 708, LarchLadder: 712, RedwoodLadder: 716, IronLadder: 720, CopperLadder: 724,
  OakGate: 736, BirchGate: 740, LarchGate: 744, RedwoodGate: 748, StoneGate: 752, IronGate: 756, CopperGate: 760,
  // Roofs reserve four directions, half blocks three fill states.
  ClayRoof: 768, SlateRoof: 772, OakRoof: 776, LarchRoof: 780,
  CedarRoof: 784, BasaltRoof: 788, CopperRoof: 792, SandstoneRoof: 796,
  OakHalf: 800, BirchHalf: 803, LarchHalf: 806, RedwoodHalf: 809, StoneHalf: 812,
  SandstoneHalf: 815, BasaltHalf: 818, BrickHalf: 821, MarbleHalf: 824, QuartzHalf: 827,
  BrownCoal: 900, Flint: 901, SnowyGranite: 902,
  BirchBoards: 1031, LarchBoards: 2055, RedwoodBoards: 3079, MangroveBoards: 4103,
  AcaciaBoards: 5127, CedarBoards: 6151, MapleBoards: 7175, EbonyBoards: 8199,
} as const

export const Item = {
  Rod: 32, Crystal: 33, WoodPick: 34, StonePick: 35, Shovel: 36, Hoe: 37, Axe: 38, Firestarter: 39,
  Diamond: 242, Ruby: 243, Sapphire: 244, Emerald: 245, Opal: 246, Garnet: 247,
  CopperIngot: 248, IronIngot: 249, TinIngot: 250, SilverIngot: 251, GoldIngot: 252, TitaniumIngot: 253,
  CopperPick: 40, CopperAxe: 41, CopperShovel: 42,
  IronPick: 43, IronAxe: 44, IronShovel: 45,
  TitaniumPick: 46, TitaniumAxe: 47, TitaniumShovel: 48,
  Glass: 690,
} as const
