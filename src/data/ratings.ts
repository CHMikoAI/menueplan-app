import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import type { Rating } from '../lib/types'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type RatingEntry = Pick<Tables<'ratings'>, 'recipe_id' | 'rating' | 'cooked_at'>

const ratingsKey = (userId: string) => ['ratings', userId] as const

/** The user's rating per recipe. A rating also marks the recipe as cooked (cooked_at). */
export function useRatings() {
  const userId = useUserId()
  return useQuery({
    queryKey: ratingsKey(userId),
    queryFn: async (): Promise<RatingEntry[]> => {
      const { data, error } = await supabase.from('ratings').select('recipe_id, rating, cooked_at')
      if (error) throw error
      return data
    },
    select: (rows) => new Map(rows.map((r) => [r.recipe_id, r])),
  })
}

export function useRateRecipe() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = ratingsKey(userId)

  return useMutation({
    mutationFn: async ({ recipeId, rating }: { recipeId: string; rating: Rating }) => {
      const { error } = await supabase
        .from('ratings')
        .upsert(
          { user_id: userId, recipe_id: recipeId, rating, cooked_at: new Date().toISOString() },
          { onConflict: 'user_id,recipe_id' },
        )
      if (error) throw error
    },
    onMutate: async ({ recipeId, rating }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<RatingEntry[]>(key)
      const entry: RatingEntry = { recipe_id: recipeId, rating, cooked_at: new Date().toISOString() }
      queryClient.setQueryData<RatingEntry[]>(key, (rows = []) => [
        ...rows.filter((r) => r.recipe_id !== recipeId),
        entry,
      ])
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
