import { useCallback, useMemo, useSyncExternalStore } from 'react'
import * as authService from '../services/authService'
import { clearLocalSettings } from '../settings/settingsStore'
import { AuthContext } from './AuthContext'
import { endSession, getSession, setSession, subscribe } from './authStore'

// Makes the signed-in user and the sign-in / register / sign-out actions available everywhere.
export default function AuthProvider({ children }) {
  const session = useSyncExternalStore(subscribe, getSession)

  const login = useCallback(async (credentials) => setSession(await authService.login(credentials)), [])
  const register = useCallback(async (details) => setSession(await authService.register(details)), [])
  // The cached settings belong to the account that just left; the next sign-in loads its own from the server.
  const logout = useCallback(() => {
    endSession()
    clearLocalSettings()
  }, [])

  const value = useMemo(
    () => ({ user: session?.user ?? null, isAuthenticated: session !== null, login, register, logout }),
    [session, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
