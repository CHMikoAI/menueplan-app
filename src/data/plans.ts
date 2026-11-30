import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import type { IsoDate, Weekday } from '../lib/types'
import { isWeekday } from '../lib/week'
import { supabase } from './supabase'

export type PlanItem = { id: string; recipe_id: string; day: Weekday; portions: number }
export type MealPlan = { id: string; week_start: IsoDate; items: PlanItem[] }
export type PlanItemInput = { recipe_id: string; day: Weekday; portions: number }

/** Id prefix of an item that is added but not saved yet. */
export const PENDING_PREFIX = 'pending-'

export const MIN_PORTIONS = 1
export const MAX_PORTIONS = 12

const planKey = (userId: string, weekStart: IsoDate) => ['meal_plan', userId, weekStart] as const

async function fetchPlan(userId: string, weekStart: IsoDate): Promise<MealPlan | null> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('id, week_start, meal_plan_items(id, recipe_id, day, portions)')
    .eq('user_id', userId)
    .eq('week_start', weekStart)
    .maybeSingle()
  if (error) throw error
  if (!data) return null

  const items = data.meal_plan_items
    .flatMap((item) => (isWeekday(item.day) ? [{ ...item, day: item.day }] : []))
    .sort((a, b) => a.day - b.day)
  return { id: data.id, week_start: data.week_start, items }
}

/** The user's plan for a week, or null if there is none yet (a plan without items counts as none). */
export function useMealPlan(weekStart: IsoDate) {
  const userId = useUserId()
  return useQuery({
    queryKey: planKey(userId, weekStart),
    queryFn: () => fetchPlan(userId, weekStart),
    select: (plan) => (plan && plan.items.length > 0 ? plan : null),
  })
}

/** Creates the plan or replaces its items (atomic, see save_meal_plan in the migration). */
export function useSaveMealPlan(weekStart: IsoDate) {
  const userId = useUserId()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (items: PlanItemInput[]) => {
      const { data, error } = await supabase.rpc('save_meal_plan', { p_week_start: weekStart, p_items: items })
      if (error) throw error
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: planKey(userId, weekStart) }),
  })
}

export function useUpdatePortions(weekStart: IsoDate) {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = planKey(userId, weekStart)

  return useMutation({
    mutationFn: async ({ itemId, portions }: { itemId: string; portions: number }) => {
      const { error } = await supabase.from('meal_plan_items').update({ portions }).eq('id', itemId)
      if (error) throw error
    },
    onMutate: async ({ itemId, portions }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<MealPlan | null>(key)
      queryClient.setQueryData<MealPlan | null>(key, (plan) =>
        plan ? { ...plan, items: plan.items.map((i) => (i.id === itemId ? { ...i, portions } : i)) } : plan,
      )
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

/** Adds a dish to a free day of an existing plan (the «+» in the week). */
export function useAddPlanItem(weekStart: IsoDate) {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = planKey(userId, weekStart)

  return useMutation({
    mutationFn: async ({ planId, item }: { planId: string; item: PlanItemInput }) => {
      const { error } = await supabase.from('meal_plan_items').insert({ plan_id: planId, ...item })
      if (error) throw error
    },
    onMutate: async ({ item }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<MealPlan | null>(key)
      queryClient.setQueryData<MealPlan | null>(key, (plan) =>
        plan
          ? { ...plan, items: [...plan.items, { id: `${PENDING_PREFIX}${item.day}`, ...item }].sort((a, b) => a.day - b.day) }
          : plan,
      )
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
