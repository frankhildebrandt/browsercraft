import { expect, test } from 'vitest'
import { NpcConversation } from '../src/game/npcs/npc-dialogue'
import type { DialogueContext } from '../src/game/npcs/npc-dialogue'
import { TRADER_ROLES } from '../src/game/trade/trader-roles'
import { patterns } from '../src/world/weather-patterns'

const day: DialogueContext = {
  npc: 3, role: 'harbormaster', name: 'Greta', title: 'Hafenmeisterin', island: 'Kiesel', climate: 'trail',
  weather: { ...patterns.clear, rainbow: 0 }, time: 100, hungry: false, player: 'Runa', freeBuild: false,
}

/** Topics of `count` consecutive lines one player hears from one NPC. */
function topics(context: DialogueContext, count = 60) {
  const conversation = new NpcConversation(7)
  return Array.from({ length: count }, () => conversation.next(context))
}

test('the first talk introduces the NPC with name, job and island', () => {
  const [first] = topics(day, 1)
  expect(first.topic).toBe('intro')
  expect(first.text).toContain('Greta')
  expect(first.text).toContain('Hafenmeisterin')
  expect(first.text).toContain('Kiesel')
})

test('no line repeats immediately and the choice is deterministic', () => {
  const lines = topics(day, 100)
  for (let index = 1; index < lines.length; index++) expect(lines[index].text).not.toBe(lines[index - 1].text)
  expect(topics(day, 30)).toEqual(topics(day, 30))
  expect(new Set(lines.map(line => line.text)).size).toBeGreaterThan(12)
})

test('a hungry player hears about food often, a fed one never', () => {
  const hungry = topics({ ...day, hungry: true }).filter(line => line.topic === 'hunger')
  expect(hungry.length).toBeGreaterThan(15)
  expect(topics(day).some(line => line.topic === 'hunger')).toBe(false)
})

test.each([
  ['hail', { ...patterns.hail, rainbow: 0 }],
  ['glimmer', { ...patterns.glimmerRain, rainbow: 0 }],
  ['diamond', { ...patterns.diamondDust, rainbow: 0 }],
  ['sheet', { ...patterns.heatLightning, rainbow: 0 }],
  ['cloudburst', { ...patterns.cloudburst, rainbow: 0 }],
  ['rainbow', { ...patterns.sunShower, rainbow: .6 }],
  ['snow', { ...patterns.snow, rainbow: 0 }],
  ['storm', { ...patterns.thunder, rainbow: 0 }],
] as const)('%s weather comes up in conversation, and only while it lasts', (topic, weather) => {
  expect(topics({ ...day, weather }).filter(line => line.topic === topic).length).toBeGreaterThan(5)
  expect(topics(day).some(line => line.topic === topic)).toBe(false)
})

test('night and morning lines follow the island clock', () => {
  expect(topics({ ...day, time: 300 }).some(line => line.topic === 'night')).toBe(true)
  expect(topics(day).some(line => line.topic === 'night')).toBe(false)
  expect(topics({ ...day, time: 10 }).some(line => line.topic === 'morning')).toBe(true)
})

test('each role speaks about its own work and the island it lives on', () => {
  const baker = topics({ ...day, role: 'baker', title: 'Bäcker', climate: 'desert' })
  expect(baker.some(line => line.topic === 'baker')).toBe(true)
  expect(baker.some(line => line.topic === 'harbormaster')).toBe(false)
  expect(baker.some(line => line.topic === 'desert')).toBe(true)
  expect(topics(day).some(line => line.topic === 'desert')).toBe(false)
})

test('every line is filled in without leftover placeholders', () => {
  for (const line of topics({ ...day, hungry: true, time: 300, weather: { ...patterns.hail, rainbow: 0 } }, 200)) {
    expect(line.text).not.toMatch(/[{}]/)
  }
})

test.each(TRADER_ROLES)('the %s greets with its wares and talks about trade', role => {
  const lines = topics({ ...day, role, title: 'Händlerin' })
  expect(lines[0].text).toMatch(/Taler|Ware|kauf|anbiete|Fackel|Stein|Saat|Beeren|Werkzeug/iu)
  expect(lines.some(line => line.topic === role)).toBe(true)
  expect(lines.some(line => line.topic === 'free-trade')).toBe(false)
})

test('in free building a trader explains that no trade is needed', () => {
  const lines = topics({ ...day, role: 'merchant', title: 'Krämerin', freeBuild: true })
  expect(lines.filter(line => line.topic === 'free-trade').length).toBeGreaterThan(10)
  for (const line of lines.filter(line => line.topic === 'free-trade')) expect(line.text).toMatch(/frei/iu)
  expect(topics({ ...day, freeBuild: true }).some(line => line.topic === 'free-trade')).toBe(false)
})

test('residents can recall their own biome and workplace between other topics', () => {
  const placeLore = ['Hier wartete die erste Lotsin.', 'Die zweite brachte ein Licht mit.']
  const lines = topics({ ...day, biome: 'perlenlagune', placeLore }, 100)
  expect(lines.find(line => line.topic === 'biome-lore')?.text).toContain('schiefe Perle')
  expect(new Set(lines.filter(line => line.topic === 'place-lore').map(line => line.text))).toEqual(new Set(placeLore))
})
