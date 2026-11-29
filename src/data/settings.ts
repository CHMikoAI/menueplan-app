import { useQuery } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import { isWeekday } from '../lib/week'
import type { SideType, Weekday } from '../lib/types'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type UserSettings = Omit<Tables<'user_settings'>, 'shopping_day' | 'cooking_days' | 'short_days'> & {
  shopping_day: Weekday
  cooking_days: Weekday[]
  short_days: Weekday[]
}

function normalizeSettings(row: Tables<'user_settings'>): UserSettings {
  const days = (values: number[]) => values.filter(isWeekday).sort((a, b) => a - b)
  return {
    ...row,
    shopping_day: isWeekday(row.shopping_day) ? row.shopping_day : 1,
    cooking_days: days(row.cooking_days),
    short_days: days(row.short_days),
  }
}

/**
 * Settings are created by a database trigger when the user is created.
 * As a fallback (first login without settings) they are created here with the
 * column defaults, together with the default pantry.
 */
async function fetchOrCreateSettings(userId: string): Promise<UserSettings> {
  const { data, error } = await supabase.from('user_settings').select('*').maybeSingle()
  if (error) throw error
  if (data) return normalizeSettings(data)

  const { error: upsertError } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (upsertError) throw upsertError

  const { data: pantryDefaults, error: pantryError } = await supabase
    .from('ingredients')
    .select('id')
    .eq('is_pantry_default', true)
  if (pantryError) throw pantryError
  if (pantryDefaults.length > 0) {
    const { error: insertError } = await supabase.from('user_pantry').upsert(
      pantryDefaults.map((i) => ({ user_id: userId, ingredient_id: i.id })),
      { onConflict: 'user_id,ingredient_id', ignoreDuplicates: true },
    )
    if (insertError) throw insertError
  }

  const { data: created, error: reloadError } = await supabase.from('user_settings').select('*').single()
  if (reloadError) throw reloadError
  return normalizeSettings(created)
}

export function useUserSettings() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['user_settings', userId],
    queryFn: () => fetchOrCreateSettings(userId),
  })
}

export type PantryEntry = { ingredient_id: string; name: string }

export function usePantry() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['user_pantry', userId],
    queryFn: async (): Promise<PantryEntry[]> => {
      const { data, error } = await supabase
        .from('user_pantry')
        .select('ingredient_id, ingredient:ingredients(name)')
      if (error) throw error
      return data
        .map((row) => ({ ingredient_id: row.ingredient_id, name: row.ingredient?.name ?? '' }))
        .sort((a, b) => a.name.localeCompare(b.name, 'de-CH'))
    },
  })
}

export type ReferenceAmounts = Partial<Record<SideType, number>>

export function useReferenceAmounts() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['user_reference_amounts', userId],
    queryFn: async (): Promise<ReferenceAmounts> => {
      const { data, error } = await supabase.from('user_reference_amounts').select('side_type, grams_per_portion')
      if (error) throw error
      return Object.fromEntries(data.map((r) => [r.side_type, r.grams_per_portion]))
    },
  })
}
