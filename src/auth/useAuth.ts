import { useContext } from 'react'
import { AuthContext, type AuthState } from './context'

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** For components that are only rendered for signed-in users. */
export function useUserId(): string {
  const { user } = useAuth()
  if (!user) throw new Error('useUserId requires a signed-in user')
  return user.id
}
