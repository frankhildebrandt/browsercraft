import { expect, test } from 'vitest'
import { decodeAppearance } from '../src/characters/appearance'
import { gearPairs, gearSlots, patterns, wardrobe } from '../src/characters/wardrobe'
import workshop from '../scenes/heldenausruestung'

test('the unarmoured reference shows the male courier and aurochs at the same camera as the outfitted pair', () => {
  const reference = workshop({ satz: 'ohne' }).views.find(view => view.name === 'vorne')!
  const dressed = workshop({ satz: 'reise' }).views.find(view => view.name === 'vorne')!
  expect(reference.eye).toEqual(dressed.eye)
  expect(reference.target).toEqual(dressed.target)
  expect(reference.weatherTime).toBe(dressed.weatherTime)
  const appearances = reference.figures!.map(figure => decodeAppearance(figure.avatar)!)
  expect(appearances.map(({ features }) => [features.folk, features.presentation])).toEqual([[0, 0], [5, 0]])
  expect(appearances.every(({ gear }) => gearSlots.every(slot => gear[slot].piece === 0))).toBe(true)
})

test('both bodies can wear two distinct items per slot with independent sides, dyes and patterns', () => {
  const sets = ['reise', 'platte'].map(satz => {
    const figures = workshop({ satz }).views[0].figures!
    const [courier, aurochs] = figures.map(figure => decodeAppearance(figure.avatar)!)
    expect(courier.gear).toEqual(aurochs.gear)
    for (const [left, right] of Object.values(gearPairs)) {
      expect(courier.gear[left].piece).not.toBe(courier.gear[right].piece)
      expect(courier.gear[left].primary).not.toBe(courier.gear[right].primary)
    }
    return courier.gear
  })
  for (const slot of gearSlots) {
    const names = sets.map(set => wardrobe[slot].pieces[set[slot].piece - 1])
    expect(names.every(Boolean), slot).toBe(true)
    expect(new Set(names).size, slot).toBe(2)
    expect(sets[0][slot].pattern, slot).not.toBe(sets[1][slot].pattern)
    for (const set of sets) {
      const { primary, secondary, trim, pattern } = set[slot]
      expect(new Set([primary, secondary, trim]).size).toBe(3)
      expect(patterns[pattern]).toBeTruthy()
    }
  }
})

test('a single selected slot is isolated on both bodies in the game and the editor close-up', () => {
  const { views } = workshop({ satz: 'reise', platz: 'rightHand' })
  const pair = views.find(view => view.name === 'vorne')!.figures!
  for (const figure of pair) {
    const { gear } = decodeAppearance(figure.avatar)!
    expect(gearSlots.filter(slot => gear[slot].piece)).toEqual(['rightHand'])
    expect(wardrobe.rightHand.pieces[gear.rightHand.piece - 1]).toBe('Kletterhandschuh')
  }
  const editor = views.find(view => view.name === 'editor')!
  expect(editor.figures?.map(figure => figure.avatar)).toEqual(pair.map(figure => figure.avatar))
  expect(editor.editor).toBe('rightHand')
  expect(() => workshop({ platz: 'Richtungslos' })).toThrow('platz')
})

test('stone and glacier plate keep the fastenings and different side patterns readable in daylight', () => {
  const { gear } = decodeAppearance(workshop({ satz: 'platte' }).views[0].figures![0].avatar)!
  expect(new Set(gearSlots.map(slot => wardrobe[slot].category)).size).toBe(9)
  expect(gear.chest).toMatchObject({ primary: 2, secondary: 13, trim: 9, pattern: 6 })
  expect(gear.rightHand).toMatchObject({ primary: 20, secondary: 19, trim: 8, pattern: 1 })
})

test('back, side, walk and run each keep both character codes, with fixed seconds into each stride', () => {
  const { views } = workshop({ satz: 'platte' })
  const avatars = views[0].figures!.map(figure => figure.avatar)
  for (const [name, motion, seconds] of [['gehen', 'Walk', .26], ['laufen', 'Run', .16]] as const) {
    const view = views.find(view => view.name === name)!
    expect(view.poseTime).toBe(seconds)
    expect(view.figures!.map(figure => figure.motion)).toEqual([motion, motion])
    expect(view.figures!.map(figure => figure.avatar)).toEqual(avatars)
  }
  expect(views.find(view => view.name === 'hinten')?.figures?.every(figure => figure.yaw === Math.PI)).toBe(true)
  expect(views.find(view => view.name === 'seiten')?.figures?.map(figure => figure.yaw)).toEqual([
    Math.PI / 2, -Math.PI / 2, Math.PI / 2, -Math.PI / 2,
  ])
})

test('the same fit comparison can be captured with the ferrywoman and aurochs surveyor', () => {
  const pair = workshop({ gestalt: 'frau', satz: 'platte' }).views[0].figures!.map(figure => decodeAppearance(figure.avatar)!)
  expect(pair.map(({ features }) => [features.folk, features.presentation])).toEqual([[0, 1], [5, 1]])
  expect(pair[0].features.hair).toBe(6)
  expect(pair[0].gear).toEqual(pair[1].gear)
})
