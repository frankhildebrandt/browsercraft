import { AVATARS, changeFolk, characterCodeLength, decodeAppearance, defaultAppearance, encodeAppearance, isClassicAvatar, randomAppearance } from '../characters/appearance'
import type { Avatar, ClassicAvatar } from '../characters/appearance'
import { baseClothingOptions } from '../characters/base-clothing'
import { dyes, folk } from '../characters/catalog'
import type { Feature } from '../characters/catalog'
import { expressionIndex, expressions } from '../characters/expressions'
import { equippedFolkTier, equipFolkArmor, folkKitsFor, folkTierIds, folkTiers } from '../characters/folk-armory'
import type { FolkTier } from '../characters/folk-armory'
import { changePiece, equipOutfit, outfitForBiome, outfitIds, outfits } from '../characters/outfits'
import type { OutfitId } from '../characters/outfits'
import { emptyGear, gearSlots, patterns, wardrobe } from '../characters/wardrobe'
import type { GearField, GearSlot } from '../characters/wardrobe'
import { characterMotions, motionNames } from '../render/characters/character-motion'
import { CharacterPreview } from '../render/characters/character-preview'
import { mediaUrl } from '../update/version'
import { biomeName } from '../world/biomes'
import type { IslandBiome } from '../world/biomes'
import { field, featureField, fillSelect, pieceNames } from './character-fields'
import { button, by } from './elements'

const frontAngle = .34

export class CharacterEditor {
  private readonly screen = by('character-editor')
  private readonly canvas = by<HTMLCanvasElement>('character-canvas')
  private readonly portrait = by<HTMLImageElement>('character-portrait')
  private readonly preset = by<HTMLSelectElement>('character-preset')
  private readonly outfit = by<HTMLSelectElement>('character-outfit')
  private readonly homeKit = by<HTMLSelectElement>('character-folk-kit')
  private readonly motionSelect = by<HTMLSelectElement>('character-motion')
  private readonly baseClothingPreview = by<HTMLInputElement>('character-base-clothing-preview')
  private readonly gearFields = by('character-gear-fields')
  private readonly code = by<HTMLInputElement>('character-code')
  private readonly status = by('character-status')
  private readonly apply = by<HTMLButtonElement>('character-apply')
  private readonly bodyFields: ReturnType<typeof featureField>[]
  private readonly baseClothingFields: ReturnType<typeof field>[]
  private readonly slotButtons: HTMLButtonElement[]
  private gearControls: ReturnType<typeof field>[] = []
  private preview?: CharacterPreview
  private previewFailed = false
  private appearance = defaultAppearance()
  private classic?: ClassicAvatar
  private biome: IslandBiome = 'temperate'
  private tab: 'body' | 'gear' = 'body'
  private folkTier: FolkTier = 'heavy'
  private slot: GearSlot = 'chest'
  private angle = frontAngle
  private detail = false
  private motionFrame?: number
  private motionTime?: number
  private dragging?: { id: number; x: number }
  private opener?: HTMLElement

  constructor(close: () => void, commit: (avatar: Avatar) => void) {
    fillSelect(this.preset, [['', 'Eigene Figur'], ...AVATARS.map(avatar => [avatar.id, avatar.name] as const)])
    this.preset.addEventListener('change', () => {
      const avatar = this.preset.value
      this.classic = isClassicAvatar(avatar) ? avatar : undefined
      if (this.classic) {
        this.appearance = defaultAppearance(this.classic)
        this.folkTier = equippedFolkTier(this.appearance)
      }
      this.refresh()
    })
    const fields = by('character-features')
    const orderedFeatures: Feature[] = ['folk', 'presentation', 'body', 'height', 'head', 'traits', 'skin', 'hair', 'hairColor',
      'beard', 'beardColor', 'eyes', 'brows', 'iris', 'nose', 'mouth', 'markings', 'paint']
    this.bodyFields = orderedFeatures.map(key => featureField(key, () => this.appearance.features[key], index => {
      if (key === 'folk') changeFolk(this.appearance, index)
      else this.appearance.features[key] = index
      if (key === 'brows' || key === 'eyes') this.focusFace()
      this.edited()
    }))
    const expression = field('Gesichtsausdruck', ['Individuell', ...expressions.map(style => style.name)],
      () => expressionIndex(this.appearance.features.eyes, this.appearance.features.mouth) + 1, index => {
        if (!index) return
        const { eyes, mouth } = expressions[index - 1]
        Object.assign(this.appearance.features, { eyes, mouth })
        this.focusFace()
        this.edited()
      })
    expression.node.querySelector('option')!.disabled = true
    this.bodyFields.unshift(expression)
    fields.append(...this.bodyFields.map(field => field.node))

    fillSelect(this.outfit, outfitIds.map(id => [id, outfits[id].name]))
    by('character-outfit-equip').addEventListener('click', () => {
      equipOutfit(this.appearance, this.outfit.value as OutfitId)
      this.edited()
    })
    this.homeKit.addEventListener('change', () => {
      this.folkTier = this.homeKit.value as FolkTier
      this.renderHomeKit()
    })
    by('character-folk-kit-equip').addEventListener('click', () => {
      equipFolkArmor(this.appearance, this.folkTier)
      this.edited()
    })
    this.baseClothingFields = ([['shirt', 'Unterhemd'], ['trousers', 'Hose']] as const).map(([key, label]) =>
      field(label, baseClothingOptions[key], () => this.appearance.baseClothing[key], index => {
        this.appearance.baseClothing[key] = index
        this.edited()
      }))
    by('character-base-clothing-fields').append(...this.baseClothingFields.map(control => control.node))
    this.baseClothingPreview.addEventListener('change', () => {
      this.detail = false
      this.refresh()
    })
    this.slotButtons = gearSlots.map(slot => button(wardrobe[slot].label, () => {
      this.slot = slot
      this.renderSlot()
      if (this.detail) this.focusGear()
    }))
    by('character-slots').append(...this.slotButtons)
    by('character-body-tab').addEventListener('click', () => this.section('body'))
    by('character-gear-tab').addEventListener('click', () => this.section('gear'))
    by('character-left').addEventListener('click', () => this.rotate(-Math.PI / 4))
    by('character-right').addEventListener('click', () => this.rotate(Math.PI / 4))
    by('character-back').addEventListener('click', () => {
      this.angle = this.backView() ? frontAngle : Math.PI + frontAngle
      this.detail = false
      this.draw()
    })
    by('character-zoom').addEventListener('click', () => {
      this.detail = !this.detail
      if (this.detail && this.tab === 'gear') this.focusGear()
      else {
        if (this.detail && this.backView()) this.angle = frontAngle
        this.draw()
      }
    })
    fillSelect(this.motionSelect, [['', 'Stillbild'], ...characterMotions.map(motion => [motion, motionNames[motion]] as const)])
    this.motionSelect.addEventListener('change', () => {
      if (this.motionSelect.value) this.detail = false
      this.updateMotion()
      this.draw()
    })
    this.enableDrag()
    by('character-random').addEventListener('click', () => {
      this.appearance = randomAppearance()
      this.edited()
    })
    this.code.maxLength = characterCodeLength * 2
    by('character-import').addEventListener('click', () => {
      const appearance = decodeAppearance(this.code.value.trim())
      if (!appearance) return this.message('Dieser Charaktercode ist ungültig.')
      this.appearance = appearance
      this.folkTier = equippedFolkTier(this.appearance)
      this.edited()
      this.message('Charaktercode geladen.')
    })
    by('character-copy').addEventListener('click', () => void this.copyCode())
    by('character-close').addEventListener('click', close)
    this.apply.addEventListener('click', () => commit(this.classic ?? encodeAppearance(this.appearance)))
  }

  open(avatar: Avatar, biome: IslandBiome) {
    this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    this.classic = undefined
    this.appearance = decodeAppearance(avatar) ?? defaultAppearance(isClassicAvatar(avatar) ? avatar : undefined)
    this.biome = biome
    this.folkTier = equippedFolkTier(this.appearance)
    this.outfit.value = outfitForBiome(biome)
    this.slot = 'chest'
    this.motionSelect.value = ''
    this.baseClothingPreview.checked = false
    this.angle = frontAngle
    this.detail = false
    this.message('')
    this.busy(false)
    this.section('body')
    this.screen.scrollTop = 0
    this.refresh()
  }

  hide() {
    this.stopMotion()
    this.preview?.clear()
    this.dragging = undefined
  }

  restoreFocus() {
    this.opener?.focus({ preventScroll: true })
    this.opener = undefined
  }

  message(text: string) { this.status.textContent = text }

  busy(value: boolean) {
    this.apply.disabled = value
    by<HTMLButtonElement>('character-close').disabled = value
    this.screen.querySelector<HTMLElement>('.character-workbench')!.inert = value
    this.screen.querySelector<HTMLElement>('.character-sharing')!.inert = value
    if (value) this.message('Figur wird übernommen …')
  }

  private section(section: 'body' | 'gear') {
    if (this.tab !== section) this.detail = false
    this.tab = section
    by('character-body').hidden = section !== 'body'
    by('character-gear').hidden = section !== 'gear'
    by('character-body-tab').setAttribute('aria-pressed', String(section === 'body'))
    by('character-gear-tab').setAttribute('aria-pressed', String(section === 'gear'))
    if (section === 'body' && this.baseClothingPreview.checked) {
      this.baseClothingPreview.checked = false
      this.refresh()
      return
    }
    this.draw()
  }

  private edited() {
    this.classic = undefined
    this.message('')
    this.refresh()
  }

  private refresh() {
    const classic = this.classic
    const portrait = this.baseClothingPreview.checked ? undefined : classic
    this.preset.value = classic ?? ''
    for (const control of this.bodyFields) control.update()
    for (const control of this.baseClothingFields) control.update()
    this.renderSlot()
    this.renderHomeKit()
    this.code.placeholder = classic ? 'Wähle eine eigene Figur für einen Code' : ''
    this.code.value = classic ? '' : encodeAppearance(this.appearance)
    by<HTMLButtonElement>('character-copy').disabled = Boolean(classic)
    this.portrait.hidden = !portrait
    this.canvas.hidden = Boolean(portrait)
    by('character-camera').hidden = Boolean(portrait) || this.previewFailed
    by('character-motion-control').hidden = Boolean(portrait) || this.previewFailed
    by('character-preview-error').hidden = Boolean(portrait) || !this.previewFailed
    if (portrait) {
      this.stopMotion()
      this.preview?.clear()
      this.portrait.src = mediaUrl(`characters/${portrait}.png`)
      this.portrait.alt = AVATARS.find(avatar => avatar.id === portrait)!.name
    } else {
      this.renderPreview()
    }
    by('character-origin').textContent = folk[this.appearance.features.folk].description
  }

  private renderHomeKit() {
    const origin = String(this.appearance.features.folk)
    const kits = folkKitsFor(this.appearance)
    if (this.homeKit.dataset.folk !== origin) {
      fillSelect(this.homeKit, folkTierIds.map(tier => [tier, `${folkTiers[tier]} · ${kits[tier].name}`]))
      this.homeKit.dataset.folk = origin
    }
    this.homeKit.value = this.folkTier
    const kit = kits[this.folkTier]
    by('character-folk-kit-biomes').textContent = kit.biomes.map(biome =>
      biomeName(biome) + (this.biome === biome ? ' (aktuelle Insel)' : '')).join(' · ')
    by('character-folk-kit-design').textContent = kit.design
  }

  private renderSlot() {
    for (const [index, slot] of gearSlots.entries()) {
      const item = this.appearance.gear[slot].piece
      const control = this.slotButtons[index]
      control.setAttribute('aria-pressed', String(this.slot === slot))
      control.setAttribute('aria-label', `${wardrobe[slot].label} · ${item ? wardrobe[slot].pieces[item - 1] : 'Unbelegt'}`)
      control.toggleAttribute('data-equipped', Boolean(item))
    }
    const slot = this.slot
    const current = this.appearance.gear[slot]
    const active = this.gearFields.dataset.slot === slot && this.gearControls.length === (current.piece ? 5 : 1)
    if (!active) {
      this.gearFields.dataset.slot = slot
      const piece = field('Stück', pieceNames(slot), () => this.appearance.gear[slot].piece, index => {
        changePiece(this.appearance, slot, index, this.outfit.value as OutfitId)
        this.edited()
        this.gearFields.querySelector('select')?.focus({ preventScroll: true })
      })
      this.gearControls = [piece]
      if (current.piece) {
        const decorations = [
          ['pattern', 'Muster', patterns], ['primary', 'Grundfarbe', dyes], ['secondary', 'Musterfarbe', dyes], ['trim', 'Saum & Beschläge', dyes],
        ] as const satisfies readonly [GearField, string, readonly unknown[]][]
        this.gearControls.push(...decorations.map(([key, label, options]) =>
          field(label, options, () => this.appearance.gear[slot][key], index => {
            this.appearance.gear[slot][key] = index
            this.edited()
          })))
      }
      this.gearFields.replaceChildren(...this.gearControls.map(control => control.node))
    }
    this.gearControls.forEach(control => control.update())
  }

  private async renderPreview() {
    if (this.previewFailed) return
    try {
      this.preview ??= new CharacterPreview(this.canvas)
      let appearance = this.appearance
      if (this.baseClothingPreview.checked) {
        const gear = { ...appearance.gear }
        for (const slot of gearSlots) gear[slot] = emptyGear()
        appearance = { ...appearance, gear }
      }
      if (!await this.preview.show(appearance)) return
      this.updateMotion()
      this.draw()
    } catch {
      this.stopMotion()
      this.previewFailed = true
      by('character-preview-error').hidden = false
      by('character-camera').hidden = true
      by('character-motion-control').hidden = true
    }
  }

  private updateMotion() {
    const motion = characterMotions.find(option => option === this.motionSelect.value)
    this.preview?.setMotion(motion)
    if (!motion) this.stopMotion()
    else if (this.motionFrame === undefined) this.motionFrame = requestAnimationFrame(this.animateMotion)
  }

  private readonly animateMotion = (time: number) => {
    this.motionFrame = undefined
    if (this.screen.hidden) return this.stopMotion()
    this.preview?.advance(Math.min(.05, (time - (this.motionTime ?? time)) / 1000))
    this.motionTime = time
    this.drawPreview()
    this.motionFrame = requestAnimationFrame(this.animateMotion)
  }

  private stopMotion() {
    if (this.motionFrame !== undefined) cancelAnimationFrame(this.motionFrame)
    this.motionFrame = this.motionTime = undefined
  }

  private enableDrag() {
    this.canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return
      this.dragging = { id: event.pointerId, x: event.clientX }
      this.canvas.setPointerCapture(event.pointerId)
    })
    this.canvas.addEventListener('pointermove', event => {
      if (this.dragging?.id !== event.pointerId) return
      this.rotate((this.dragging.x - event.clientX) * .015)
      this.dragging.x = event.clientX
    })
    this.canvas.addEventListener('lostpointercapture', () => { this.dragging = undefined })
  }

  private backView() { return Math.cos(this.angle) < 0 }
  private rotate(angle: number) {
    this.angle = (this.angle + angle) % (Math.PI * 2)
    this.draw()
  }

  private focusGear() {
    if (this.slot === 'back') this.angle = Math.PI + frontAngle
    else if (this.slot.startsWith('right')) this.angle = -frontAngle
    else this.angle = frontAngle
    this.draw()
  }

  private focusFace() {
    if (Math.cos(this.angle) < .83) this.angle = frontAngle
    this.detail = true
  }

  private draw() {
    by('character-back').textContent = this.backView() ? 'Vorne' : 'Rücken'
    by('character-zoom').setAttribute('aria-pressed', String(this.detail))
    by('character-zoom').textContent = this.detail ? 'Ganzfigur' : this.tab === 'gear' ? 'Detail' : 'Gesicht'
    this.drawPreview()
  }

  private drawPreview() {
    this.preview?.draw(this.angle, this.detail && this.tab === 'gear' ? this.slot : this.detail)
  }

  private async copyCode() {
    this.code.value = encodeAppearance(this.appearance)
    try {
      await navigator.clipboard.writeText(this.code.value)
      this.message('Charaktercode kopiert.')
    } catch {
      this.code.select()
      this.message('Der Code ist markiert. Kopiere ihn mit deiner Tastatur.')
    }
  }
}
