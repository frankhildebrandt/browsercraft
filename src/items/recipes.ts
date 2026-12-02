import { Block, Item } from '../world/block-ids'
import { basicBlocks } from '../blocks/definitions/basic/catalog'
import { architectureBlocks } from '../blocks/definitions/architecture/catalog'
import { decorativeBlocks } from '../blocks/definitions/decoration/catalog'
import { doorKinds } from '../blocks/definitions/doors/catalog'
import { WoodenBlock } from '../blocks/families/wooden-block'
import type { CraftStation } from '../blocks/block-type'
import { otherWoods, woodenItemBases, woodIngredient, woodVariant } from '../world/wood-species'
import { ingots, metalTools } from '../world/metalworking'
import { publishedRecipeSlots } from './published-recipe-slots'
import { RecipeRegistry } from './recipe-registry'
import type { Recipe } from './recipe-registry'

export type { Recipe } from './recipe-registry'

function recipe(id: number, count: number, ingredients: ReadonlyArray<readonly [number, number]>, station?: CraftStation): Recipe {
  return { result: { id, count }, ingredients: ingredients.map(([id, count]) => ({ id, count })), station }
}

const decorationRecipes = ({ id, output, ingredients, recipeStation }: typeof decorativeBlocks[number]) =>
  ingredients ? [recipe(id, output, ingredients, recipeStation)] : []
const architectureRecipe = (block: typeof architectureBlocks[number]) => recipe(block.id, block.output, block.ingredients, 'bench')

// Append loom patterns after the existing wire slots, including the latest unpinned recipes.
const furnishings = decorativeBlocks.flatMap(decorationRecipes)

const materialRecipes = [
  recipe(Block.Boards, 3, [[Block.Log, 1]]),
  recipe(Item.Rod, 2, [[Block.Boards, 1]]),
  recipe(Block.Bench, 1, [[Block.Boards, 5]]),
  recipe(Item.WoodPick, 1, [[Block.Boards, 2], [Item.Rod, 2]], 'bench'),
  recipe(Item.StonePick, 1, [[Block.Stone, 3], [Item.Rod, 2]], 'bench'),
  recipe(Block.Slabs, 2, [[Block.Stone, 3]], 'bench'),
  recipe(Block.Glow, 1, [[Item.Crystal, 1], [Block.Boards, 2]], 'bench'),
  recipe(Item.Shovel, 1, [[Block.Stone, 1], [Item.Rod, 2]], 'bench'),
  recipe(Item.Hoe, 1, [[Block.Stone, 2], [Item.Rod, 2]], 'bench'),
  recipe(Item.Axe, 1, [[Block.Stone, 3], [Item.Rod, 2]], 'bench'),
  recipe(Block.Campfire, 1, [[Block.Log, 3], [Block.Stone, 4]]),
  recipe(Item.Firestarter, 1, [[Block.Stone, 1], [Item.Rod, 1]], 'bench'),
  recipe(Block.Torch, 2, [[Item.Rod, 1], [Block.Boards, 1]]),
  ...otherWoods.map(wood => recipe(wood.boards, 3, [[wood.log, 1]])),
  recipe(Block.Campfire, 1, [[Block.Boards, 5], [Block.Stone, 4]]),
  recipe(Block.Furnace, 1, [[Block.Stone, 8]], 'bench'),
  ...ingots.map(({ id, ore, fuel }) => recipe(id, 1, [[ore, 1], [Block.Coal, fuel]], 'furnace')),
  ...metalTools.map(({ id, ingot, bars }) => recipe(id, 1, [[ingot, bars], [Item.Rod, 2]], 'bench')),
  recipe(Block.Chest, 1, [[Block.Boards, 6]], 'bench'),
  ...doorKinds.map(kind => recipe(kind.id, 2, [[kind.timber.boards, 4]], 'bench')),
  ...furnishings.filter(entry => entry.station !== 'loom'),
  ...[Block.Sand, Block.DuneSand, Block.RedSand, Block.WhiteSand, Block.CoralSand].map(sand =>
    recipe(Item.Glass, 3, [[sand, 3], [Block.Coal, 1]], 'furnace')),
  ...architectureBlocks.map(architectureRecipe),
]

const woodenBlockBases = basicBlocks.filter(block => block instanceof WoodenBlock).map(block => block.id)
const woodRecipeBases = new Set([...woodenBlockBases, ...woodenItemBases].filter(id => id !== Block.Boards))
const lanterns = new Set<number>([Block.CopperLantern, Block.QuartzLantern])
const timberRecipes = materialRecipes.filter(({ result }) => woodRecipeBases.has(result.id) || lanterns.has(result.id))
const woodVariants = otherWoods.flatMap(wood => timberRecipes.map(({ result, ingredients, station }) => recipe(
  lanterns.has(result.id) ? result.id : woodVariant(result.id, wood), result.count,
  ingredients.map(item => [woodIngredient(item.id, wood), item.count]), station)))

export const recipes = new RecipeRegistry([...materialRecipes, ...woodVariants,
  recipe(Item.Firestarter, 1, [[Block.Flint, 1], [Item.Rod, 1]], 'bench'),
  recipe(Item.WindgrainFlour, 2, [[Item.Windgrain, 3]], 'mill'),
  recipe(Block.CanvasOchre, 6, [[Item.CopperIngot, 2]], 'market'),
  recipe(Block.CopperBasaltWindow, 4, [[Item.CopperIngot, 2], [Item.Glass, 1]], 'market'),
  recipe(Block.CopperLantern, 3, [[Item.CopperIngot, 3]], 'market'),
  recipe(Block.Brick, 3, [[Block.RedClay, 3], [Block.Coal, 1]], 'furnace'),
  recipe(Block.Terracotta, 4, [[Block.RedClay, 4], [Block.Coal, 1]], 'furnace'),
  recipe(Block.Tnt, 1, [[Block.Sulfur, 2], [Block.Coal, 2], [Block.Sand, 2]], 'bench'),
  ...furnishings.filter(entry => entry.station === 'loom'),
  recipe(Block.BarleyMeasure, 1, [[Item.GreyBarley, 3]], 'stamp'),
], publishedRecipeSlots).entries
