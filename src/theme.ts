/* Theme switch: sets data-theme on <html> and remembers the choice in this browser. */
export const THEMES = [
  { id: 'default', label: 'Default' },
  { id: 'academia', label: 'Dark academia' },
] as const
export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'skillproof-theme'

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
