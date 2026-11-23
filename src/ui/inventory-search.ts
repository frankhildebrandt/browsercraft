import { el } from './elements'

export function searchText(text: string) {
  return text.trim().toLocaleLowerCase('de').normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ß', 'ss')
}

export function searchField(label: string, key: string, value: string, onChange: (value: string) => void) {
  const field = el('label', 'inventory-search')
  const input = el('input')
  input.type = 'search'
  input.value = value
  input.dataset.focus = key
  input.autocomplete = 'off'
  input.addEventListener('input', () => onChange(input.value))
  field.append(el('span', '', label), input)
  return field
}
