import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Category } from '../lib/types'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type ManualItem = Tables<'manual_items'>

const checksKey = (planId: string | undefined) => ['shopping_checks', planId] as const
const manualKey = (planId: string | undefined) => ['manual_items', planId] as const

/** Checked item keys of a plan. Stored in the database, so they survive reloads and devices. */
export function useShoppingChecks(planId: string | undefined) {
  return useQuery({
    queryKey: checksKey(planId),
    enabled: !!planId,
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from('shopping_checks').select('item_key').eq('plan_id', planId ?? '')
      if (error) throw error
      return data.map((row) => row.item_key)
    },
  })
}

export function useToggleCheck(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = checksKey(planId)

  return useMutation({
    mutationFn: async ({ itemKey, checked }: { itemKey: string; checked: boolean }) => {
      if (!planId) throw new Error('Kein Plan')
      const { error } = checked
        ? await supabase
            .from('shopping_checks')
            .upsert({ plan_id: planId, item_key: itemKey }, { onConflict: 'plan_id,item_key', ignoreDuplicates: true })
        : await supabase.from('shopping_checks').delete().eq('plan_id', planId).eq('item_key', itemKey)
      if (error) throw error
    },
    onMutate: async ({ itemKey, checked }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<string[]>(key)
      queryClient.setQueryData<string[]>(key, (keys = []) =>
        checked ? [...new Set([...keys, itemKey])] : keys.filter((k) => k !== itemKey),
      )
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useManualItems(planId: string | undefined) {
  return useQuery({
    queryKey: manualKey(planId),
    enabled: !!planId,
    queryFn: async (): Promise<ManualItem[]> => {
      const { data, error } = await supabase
        .from('manual_items')
        .select('*')
        .eq('plan_id', planId ?? '')
        .order('created_at')
      if (error) throw error
      return data
    },
  })
}

export function useAddManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ label, category }: { label: string; category: Category }) => {
      if (!planId) throw new Error('Kein Plan')
      const { error } = await supabase.from('manual_items').insert({ plan_id: planId, label, category })
      if (error) throw error
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: manualKey(planId) }),
  })
}

export function useToggleManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = manualKey(planId)
  return useMutation({
    mutationFn: async ({ id, checked }: { id: string; checked: boolean }) => {
      const { error } = await supabase.from('manual_items').update({ checked }).eq('id', id)
      if (error) throw error
    },
    onMutate: async ({ id, checked }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ManualItem[]>(key)
      queryClient.setQueryData<ManualItem[]>(key, (items = []) => items.map((i) => (i.id === id ? { ...i, checked } : i)))
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useDeleteManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = manualKey(planId)
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('manual_items').delete().eq('id', id)
      if (error) throw error
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ManualItem[]>(key)
      queryClient.setQueryData<ManualItem[]>(key, (items = []) => items.filter((i) => i.id !== id))
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}
