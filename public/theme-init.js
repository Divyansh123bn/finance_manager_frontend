// Applies the saved theme and density before the first paint, to avoid a flash of the wrong theme.
// Kept as an external same-origin file (not an inline script) so the Content-Security-Policy can use script-src 'self'.
try {
  var saved = JSON.parse(localStorage.getItem('finance-manager:v1:settings')) || {}
  var theme = saved.appearance && saved.appearance.theme
  var dark = theme === 'dark' || ((theme === 'system' || !theme) && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  if (saved.preferences && saved.preferences.density === 'compact') document.documentElement.dataset.density = 'compact'
} catch {}
