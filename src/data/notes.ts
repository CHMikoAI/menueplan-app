import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useUserId } from '../auth/useAuth'
import { supabase } from './supabase'

export const NOTE_MAX_LENGTH = 2000

const notesKey = (userId: string) => ['recipe_notes', userId] as const

type NoteRow = { recipe_id: string; note: string }

/** The user's personal note per recipe. */
export function useRecipeNotes() {
  const userId = useUserId()
  return useQuery({
    queryKey: notesKey(userId),
    queryFn: async (): Promise<NoteRow[]> => {
      const { data, error } = await supabase.from('recipe_notes').select('recipe_id, note')
      if (error) throw error
      return data
    },
    select: (rows) => new Map(rows.map((r) => [r.recipe_id, r.note])),
  })
}

/** Saves a note; an empty note deletes it. */
export function useSaveRecipeNote() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const key = notesKey(userId)

  return useMutation({
    mutationFn: async ({ recipeId, note }: { recipeId: string; note: string }) => {
      const text = note.trim().slice(0, NOTE_MAX_LENGTH)
      const { error } = text
        ? await supabase
            .from('recipe_notes')
            .upsert({ user_id: userId, recipe_id: recipeId, note: text }, { onConflict: 'user_id,recipe_id' })
        : await supabase.from('recipe_notes').delete().eq('user_id', userId).eq('recipe_id', recipeId)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
