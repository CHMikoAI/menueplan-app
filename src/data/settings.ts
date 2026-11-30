import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import { isWeekday } from '../lib/week'
import type { Category, SideType, Weekday } from '../lib/types'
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
  Pick<UserSettings, 'default_portions' | 'protein_target_g' | 'shopping_day' | 'cooking_days' | 'short_days'>
>

/** Saves preference changes immediately (optimistic). */
export function useUpdateSettings() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = settingsKey(userId)

  return useMutation({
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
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

export type ReferenceAmounts = Partial<Record<SideType, number>>

export function useReferenceAmounts() {
  const userId = useUserId()
  return useQuery({
    queryKey: referencesKey(userId),
    queryFn: async (): Promise<ReferenceAmounts> => {
      const { data, error } = await supabase.from('user_reference_amounts').select('side_type, grams_per_portion')
      if (error) throw error
      return Object.fromEntries(data.map((r) => [r.side_type, r.grams_per_portion]))
    },
  })
}

export type IngredientOption = { id: string; name: string; category: Category }

/** All ingredients, e.g. to add items to the pantry. */
export function useIngredients() {
  return useQuery({
    queryKey: ['ingredients'],
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<IngredientOption[]> => {
      const { data, error } = await supabase.from('ingredients').select('id, name, category').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useTogglePantryItem() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = pantryKey(userId)

  return useMutation({
    mutationFn: async ({ ingredient, inPantry }: { ingredient: IngredientOption; inPantry: boolean }) => {
      const { error } = inPantry
        ? await supabase
            .from('user_pantry')
            .upsert({ user_id: userId, ingredient_id: ingredient.id }, { onConflict: 'user_id,ingredient_id', ignoreDuplicates: true })
        : await supabase.from('user_pantry').delete().eq('user_id', userId).eq('ingredient_id', ingredient.id)
      if (error) throw error
    },
    onMutate: async ({ ingredient, inPantry }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<PantryEntry[]>(key)
      queryClient.setQueryData<PantryEntry[]>(key, (entries = []) => {
        const rest = entries.filter((e) => e.ingredient_id !== ingredient.id)
        const next = inPantry ? [...rest, { ingredient_id: ingredient.id, name: ingredient.name }] : rest
        return next.sort((a, b) => a.name.localeCompare(b.name, 'de-CH'))
      })
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

/** Sets the grams per portion for a side dish; null removes it (recipe value applies again). */
export function useSetReferenceAmount() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = referencesKey(userId)

  return useMutation({
    mutationFn: async ({ sideType, grams }: { sideType: SideType; grams: number | null }) => {
      const { error } =
        grams === null
          ? await supabase.from('user_reference_amounts').delete().eq('user_id', userId).eq('side_type', sideType)
          : await supabase
              .from('user_reference_amounts')
              .upsert({ user_id: userId, side_type: sideType, grams_per_portion: grams }, { onConflict: 'user_id,side_type' })
      if (error) throw error
    },
    onMutate: async ({ sideType, grams }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ReferenceAmounts>(key)
      queryClient.setQueryData<ReferenceAmounts>(key, (current = {}) => {
        const next = { ...current }
        if (grams === null) delete next[sideType]
        else next[sideType] = grams
        return next
      })
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
