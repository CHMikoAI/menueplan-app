import { useQuery } from '@tanstack/react-query'
import type { IsoDate } from '../lib/types'
import { supabase } from './supabase'

export type WeeklySuggestions = {
  /** Week the suggestions belong to. Differs from the requested week when falling back. */
  weekStart: IsoDate | null
  recipeIds: string[]
  isFallback: boolean
}

async function fetchWeek(weekStart: IsoDate): Promise<string[]> {
  const { data, error } = await supabase
    .from('weekly_suggestions')
    .select('recipe_id, position')
    .eq('week_start', weekStart)
    .order('position')
  if (error) throw error
  return data.map((row) => row.recipe_id)
}

async function latestWeek(upTo: IsoDate | null): Promise<IsoDate | null> {
  let query = supabase.from('weekly_suggestions').select('week_start')
  if (upTo) query = query.lte('week_start', upTo)
  const { data, error } = await query.order('week_start', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  return data?.week_start ?? null
}

/**
 * Suggestions for the planning week. Until the Sunday import exists (M5), the newest
 * available suggestions are used when the week has none (docs/SPEC.md).
 */
async function fetchSuggestions(weekStart: IsoDate): Promise<WeeklySuggestions> {
  const own = await fetchWeek(weekStart)
  if (own.length > 0) return { weekStart, recipeIds: own, isFallback: false }

  const fallbackWeek = (await latestWeek(weekStart)) ?? (await latestWeek(null))
  if (!fallbackWeek) return { weekStart: null, recipeIds: [], isFallback: false }
  return { weekStart: fallbackWeek, recipeIds: await fetchWeek(fallbackWeek), isFallback: true }
}

export function useWeeklySuggestions(weekStart: IsoDate) {
  return useQuery({
    queryKey: ['weekly_suggestions', weekStart],
    queryFn: () => fetchSuggestions(weekStart),
    staleTime: 10 * 60_000,
  })
}
