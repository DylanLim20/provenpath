/* Theme menu: sets data-theme on <html> and remembers the choice in this browser.
   Professional (the default) uses no data-theme attribute. */
export const THEMES = [
  { id: 'default', label: 'Professional', swatch: '#315A7D' },
  { id: 'bright', label: 'Bright', swatch: '#6D5BD0' },
  { id: 'academia', label: 'Dark academia', swatch: '#B08D57' },
] as const
export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'provenpath-theme'

export function getTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(KEY)
    return THEMES.some((t) => t.id === saved) ? (saved as ThemeId) : 'default'
  } catch { return 'default' }
}

export function applyTheme(id: ThemeId) {
  if (id === 'default') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.dataset.theme = id
  try { localStorage.setItem(KEY, id) } catch { /* storage blocked: theme still applies for this visit */ }
}
