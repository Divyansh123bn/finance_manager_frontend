import { resolveTheme } from './settingsModel'

/**
 * Applies the theme to the document and, for "system", follows operating-system changes.
 * Returns a cleanup function. `root` and `matchMedia` are injectable for tests.
 */
export function watchTheme(theme, { root = document.documentElement, matchMedia = window.matchMedia.bind(window), onResolve } = {}) {
  const query = matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const resolved = resolveTheme(theme, query.matches)
    root.dataset.theme = resolved
    onResolve?.(resolved)
  }
  apply()
  if (theme !== 'system') return () => {}
  query.addEventListener('change', apply)
  return () => query.removeEventListener('change', apply)
}
