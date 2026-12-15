import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import type { ReferenceAmounts } from '../lib/references'
import type { ReferenceType, Weekday } from '../lib/types'
import { isWeekday } from '../lib/week'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type { ReferenceAmounts }

const SETTINGS_COLUMNS = 'user_id, default_portions, shopping_day, body_weight_kg, activity_level, protein_target_g'

type SettingsRow = Pick<
  Tables<'user_settings'>,
  'user_id' | 'default_portions' | 'shopping_day' | 'body_weight_kg' | 'activity_level' | 'protein_target_g'
>

/** `shopping_day` null: no fixed shopping day (optional, docs/SPEC.md «Einkaufstag»). */
export type UserSettings = Omit<SettingsRow, 'shopping_day'> & { shopping_day: Weekday | null }

function normalizeSettings(row: SettingsRow): UserSettings {
  const day = row.shopping_day
  return { ...row, shopping_day: day !== null && isWeekday(day) ? day : null }
}

/**
 * Settings are created by a database trigger when the user is created.
 * As a fallback (first login without settings) they are created here with the
 * column defaults, together with the default pantry.
 */
async function fetchOrCreateSettings(userId: string): Promise<UserSettings> {
  const { data, error } = await supabase.from('user_settings').select(SETTINGS_COLUMNS).maybeSingle()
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

  const { data: created, error: reloadError } = await supabase.from('user_settings').select(SETTINGS_COLUMNS).single()
  if (reloadError) throw reloadError
  return normalizeSettings(created)
}

const settingsKey = (userId: string) => ['user_settings', userId] as const
const pantryKey = (userId: string) => ['user_pantry', userId] as const
const referencesKey = (userId: string) => ['user_reference_amounts', userId] as const

export function useUserSettings() {
  const userId = useUserId()
  return useQuery({
    queryKey: settingsKey(userId),
    queryFn: () => fetchOrCreateSettings(userId),
  })
}

export type SettingsPatch = Partial<
  Pick<UserSettings, 'default_portions' | 'shopping_day' | 'body_weight_kg' | 'activity_level' | 'protein_target_g'>
>

/** Saves preference changes immediately (optimistic). */
export function useUpdateSettings() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = settingsKey(userId)

  return useMutation({
    mutationKey: ['update_settings'],
    mutationFn: async (patch: SettingsPatch) => {
      const { error } = await supabase.from('user_settings').update(patch).eq('user_id', userId)
      if (error) throw error
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<UserSettings>(key)
      queryClient.setQueryData<UserSettings>(key, (current) => (current ? { ...current, ...patch } : current))
      return { previous }
    },
    onError: (_error, _patch, context) => queryClient.setQueryData(key, context?.previous),
    // Refetch only after the last of several quick changes, so an older answer cannot overwrite a newer one.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: ['update_settings'] }) === 1) {
        return queryClient.invalidateQueries({ queryKey: key })
      }
    },
  })
}

export type PantryEntry = { ingredient_id: string; name: string }

export function usePantry() {
  const userId = useUserId()
  return useQuery({
    queryKey: pantryKey(userId),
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

/** The user's own reference amounts; types without a row use the standard (src/lib/references.ts). */
export function useReferenceAmounts() {
  const userId = useUserId()
  return useQuery({
    queryKey: referencesKey(userId),
    queryFn: async (): Promise<ReferenceAmounts> => {
      const { data, error } = await supabase.from('user_reference_amounts').select('reference_type, grams_per_portion')
      if (error) throw error
      return Object.fromEntries(data.map((r) => [r.reference_type, r.grams_per_portion]))
    },
  })
}

/** Sets the grams per portion for a reference type; null removes the own value (the standard applies again). */
export function useSetReferenceAmount() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = referencesKey(userId)

  return useMutation({
    mutationKey: ['set_reference_amount'],
    mutationFn: async ({ referenceType, grams }: { referenceType: ReferenceType; grams: number | null }) => {
      const { error } =
        grams === null
          ? await supabase
              .from('user_reference_amounts')
              .delete()
              .eq('user_id', userId)
              .eq('reference_type', referenceType)
          : await supabase
              .from('user_reference_amounts')
              .upsert(
                { user_id: userId, reference_type: referenceType, grams_per_portion: grams },
                { onConflict: 'user_id,reference_type' },
              )
      if (error) throw error
    },
    onMutate: async ({ referenceType, grams }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ReferenceAmounts>(key)
      queryClient.setQueryData<ReferenceAmounts>(key, (current = {}) => {
        const next = { ...current }
        if (grams === null) delete next[referenceType]
        else next[referenceType] = grams
        return next
      })
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: ['set_reference_amount'] }) === 1) {
        return queryClient.invalidateQueries({ queryKey: key })
      }
    },
  })
}
