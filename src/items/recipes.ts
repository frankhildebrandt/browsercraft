import { Block, Item } from '../world/block-ids'
import { preparedFoods } from '../world/foods'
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
import type { Recipe, RecipePattern } from './recipe-registry'

export type { Recipe } from './recipe-registry'

function recipe(id: number, count: number, ingredients: ReadonlyArray<readonly [number, number]>, station?: CraftStation): Recipe {
  return { result: { id, count }, ingredients: ingredients.map(([id, count]) => ({ id, count })), station }
}

/** Every occupied field of a shaped recipe consumes one item. */
function shaped(id: number, count: number, pattern: RecipePattern, station?: CraftStation): Recipe {
  const inputs = new Map<number, number>()
  for (const item of pattern.flat()) {
    if (item !== null) inputs.set(item, (inputs.get(item) ?? 0) + 1)
  }
  return { ...recipe(id, count, [...inputs], station), pattern }
}

const boards = Block.Boards
const stone = Block.Stone
const rod = Item.Rod
const ring = (id: number) => [[id, id, id], [id, null, id], [id, id, id]]
const pick = (head: number) => [[head, head, head], [null, rod, null], [null, rod, null]]
const axe = (head: number) => [[head, head], [head, rod], [null, rod]]
const shovel = (head: number) => [[head], [rod], [rod]]
const toolPattern = { pick, axe, shovel }

const decorationRecipes = ({ id, output, ingredients, recipeStation }: typeof decorativeBlocks[number]) =>
  ingredients ? [recipe(id, output, ingredients, recipeStation)] : []
function architectureRecipe(block: typeof architectureBlocks[number]) {
  const { finish } = block
  const patterns: Partial<Record<typeof block.form, RecipePattern>> = {
    slab: [[finish, finish, finish]],
    stairs: [[finish, null], [finish, finish]],
    roof: [[null, finish, null], [finish, null, finish]],
    window: [[Item.Glass, finish], [finish, Item.Glass]],
  }
  const pattern = patterns[block.form]
  return pattern ? shaped(block.id, block.output, pattern, 'bench') : recipe(block.id, block.output, block.ingredients, 'bench')
}

const furnishings = decorativeBlocks.flatMap(decorationRecipes)

const materialRecipes = [
  shaped(Block.Boards, 4, [[Block.Log]]),
  shaped(Item.Rod, 4, [[boards], [boards]]),
  shaped(Block.Bench, 1, [[boards, boards], [boards, boards]]),
  shaped(Item.WoodPick, 1, pick(boards), 'bench'),
  shaped(Item.StonePick, 1, pick(stone), 'bench'),
  shaped(Block.Slabs, 2, [[stone, stone, stone]], 'bench'),
  recipe(Block.Glow, 1, [[Item.Crystal, 1], [Block.Boards, 2]], 'bench'),
  shaped(Item.Shovel, 1, shovel(stone), 'bench'),
  shaped(Item.Hoe, 1, [[stone, stone], [null, rod], [null, rod]], 'bench'),
  shaped(Item.Axe, 1, axe(stone), 'bench'),
  recipe(Block.Campfire, 1, [[Block.Log, 3], [Block.Stone, 4]]),
  recipe(Item.Firestarter, 1, [[Block.Stone, 1], [Item.Rod, 1]], 'bench'),
  recipe(Block.Torch, 2, [[Item.Rod, 1], [Block.Boards, 1]]),
  ...otherWoods.map(wood => shaped(wood.boards, 4, [[wood.log]])),
  recipe(Block.Campfire, 1, [[Block.Boards, 5], [Block.Stone, 4]]),
  shaped(Block.Furnace, 1, ring(stone), 'bench'),
  ...ingots.map(({ id, ore, heat }) => ({ ...recipe(id, 1, [[ore, 1]], 'furnace'), heat })),
  ...metalTools.map(({ id, ingot, kind }) => shaped(id, 1, toolPattern[kind](ingot), 'bench')),
  shaped(Block.Chest, 1, ring(boards), 'bench'),
  ...doorKinds.map(kind => shaped(kind.id, 3, Array.from({ length: 3 }, () => [kind.timber.boards, kind.timber.boards]), 'bench')),
  ...furnishings.filter(entry => entry.station !== 'loom' && entry.station !== 'stamp'),
  ...[Block.Sand, Block.DuneSand, Block.RedSand, Block.WhiteSand, Block.CoralSand].map(sand =>
    recipe(Item.Glass, 3, [[sand, 3]], 'furnace')),
  ...architectureBlocks.map(architectureRecipe),
]

const woodenBlockBases = basicBlocks.filter(block => block instanceof WoodenBlock).map(block => block.id)
const woodRecipeBases = new Set([...woodenBlockBases, ...woodenItemBases].filter(id => id !== Block.Boards))
const lanterns = new Set<number>([Block.CopperLantern, Block.QuartzLantern])
const timberRecipes = materialRecipes.filter(({ result }) => woodRecipeBases.has(result.id) || lanterns.has(result.id))
const woodVariants = otherWoods.flatMap(wood => timberRecipes.map(({ result, ingredients, station, pattern }) => {
  const id = lanterns.has(result.id) ? result.id : woodVariant(result.id, wood)
  if (pattern) {
    const timberPattern = pattern.map(row => row.map(item => item === null ? null : woodIngredient(item, wood)))
    return shaped(id, result.count, timberPattern, station)
  }
  return recipe(id, result.count, ingredients.map(item => [woodIngredient(item.id, wood), item.count]), station)
}))

export const recipes = new RecipeRegistry([...materialRecipes, ...woodVariants,
  recipe(Item.Firestarter, 1, [[Block.Flint, 1], [Item.Rod, 1]], 'bench'),
  recipe(Item.WindgrainFlour, 2, [[Item.Windgrain, 3]], 'mill'),
  recipe(Block.CanvasOchre, 6, [[Item.CopperIngot, 2]], 'market'),
  recipe(Block.CopperBasaltWindow, 4, [[Item.CopperIngot, 2], [Item.Glass, 1]], 'market'),
  recipe(Block.CopperLantern, 3, [[Item.CopperIngot, 3]], 'market'),
  recipe(Block.Brick, 3, [[Block.RedClay, 3]], 'furnace'),
  recipe(Block.Terracotta, 4, [[Block.RedClay, 4]], 'furnace'),
  recipe(Block.Tnt, 1, [[Block.Sulfur, 2], [Block.Coal, 2], [Block.Sand, 2]], 'bench'),
  ...furnishings.filter(entry => entry.station === 'loom'),
  ...furnishings.filter(entry => entry.station === 'stamp'),
  ...preparedFoods.map(({ item, ingredient, count }) => recipe(item, 1, [[ingredient, count]], 'furnace')),
], publishedRecipeSlots).entries
