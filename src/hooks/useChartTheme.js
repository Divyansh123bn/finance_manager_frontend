import { useSettings } from '../settings/SettingsContext'

// Recharts takes plain colour strings, so chart colours that differ per theme come from here.
const CHART_THEMES = {
  light: { grid: '#e4eaf4', cursor: '#f3f6fb', secondary: '#1e2b45' },
  dark: { grid: '#2a3b5c', cursor: '#1c2a45', secondary: '#9fb1d1' },
}

export const useChartTheme = () => CHART_THEMES[useSettings().resolvedTheme] ?? CHART_THEMES.light
