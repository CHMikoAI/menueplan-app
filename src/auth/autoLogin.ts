import type { Session } from '@supabase/supabase-js'
import { supabase } from '../data/supabase'

const email = (import.meta.env.VITE_AUTO_LOGIN_EMAIL as string | undefined)?.trim().toLowerCase()
const password = import.meta.env.VITE_AUTO_LOGIN_PASSWORD as string | undefined

/**
 * Test phase without login: with VITE_AUTO_LOGIN_EMAIL and VITE_AUTO_LOGIN_PASSWORD set, the app signs in
 * with that account by itself, on every device. Remove both variables (Vercel, .env.local) to turn the
 * login back on. The password ends up in the JavaScript bundle: only use a separate test account
 * without admin rights. Null when the login is on.
 */
export const AUTO_LOGIN_EMAIL = email && password ? email : null

let signingIn: Promise<Session | null> | null = null

/**
 * The session to start with: the current one if the login is on or it already belongs to the test
 * account, otherwise a fresh sign-in with the test account (once per page load).
 */
export function withAutoLogin(current: Session | null): Promise<Session | null> {
  if (!email || !password || current?.user.email?.toLowerCase() === email) return Promise.resolve(current)
  signingIn ??= supabase.auth.signInWithPassword({ email, password }).then(({ data, error }) => {
    if (error) {
      console.error('Automatische Anmeldung fehlgeschlagen:', error.message)
      return current
    }
    return data.session
  })
  return signingIn
}
