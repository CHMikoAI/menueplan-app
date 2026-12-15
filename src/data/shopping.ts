import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type ManualItem = Tables<'manual_items'>

const checksKey = (planId: string | undefined) => ['shopping_checks', planId] as const
const manualKey = (planId: string | undefined) => ['manual_items', planId] as const

/**
 * Optimistic changes refetch only after the last of several quick changes. An earlier refetch
 * could return a list without the newer changes and make rows flicker or jump.
 */
function invalidateAfterLast(queryClient: QueryClient, key: readonly unknown[]) {
  if (queryClient.isMutating({ mutationKey: key }) === 1) return queryClient.invalidateQueries({ queryKey: key })
}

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
    mutationKey: key,
    // One after another, so the saved state follows the order of the taps.
    scope: { id: key.join(':') },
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
    onSettled: () => invalidateAfterLast(queryClient, key),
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

/**
 * The user's earlier manual items, newest first, across all weeks (RLS: only own plans). The add
 * form uses them to put a name in the same store area as last time.
 */
export function useManualItemHistory() {
  return useQuery({
    queryKey: ['manual_items', 'history'],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Pick<ManualItem, 'label' | 'category'>[]> => {
      const { data, error } = await supabase
        .from('manual_items')
        .select('label, category')
        .order('created_at', { ascending: false })
        .limit(300)
      if (error) throw error
      return data
    },
  })
}

export type NewManualItem = Pick<ManualItem, 'id' | 'label' | 'quantity' | 'category'>

/**
 * Adds a manual item. It shows up at once (optimistic) with an id made on the device, so the
 * saved row replaces it without the list changing a second time.
 */
export function useAddManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = manualKey(planId)
  return useMutation({
    mutationKey: key,
    // Changes to manual items run one after another: ticking off a new item waits until it is saved.
    scope: { id: key.join(':') },
    mutationFn: async ({ id, label, quantity, category }: NewManualItem) => {
      if (!planId) throw new Error('Kein Plan')
      const { error } = await supabase.from('manual_items').insert({ id, plan_id: planId, label, quantity, category })
      if (error) throw error
    },
    onMutate: async ({ id, label, quantity, category }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ManualItem[]>(key)
      const item: ManualItem = {
        id,
        plan_id: planId ?? '',
        label,
        quantity,
        category,
        checked: false,
        created_at: new Date().toISOString(),
      }
      queryClient.setQueryData<ManualItem[]>(key, (items = []) => [...items, item])
      return { previous }
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => invalidateAfterLast(queryClient, key),
  })
}

export function useToggleManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = manualKey(planId)
  return useMutation({
    mutationKey: key,
    scope: { id: key.join(':') },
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
    onSettled: () => invalidateAfterLast(queryClient, key),
  })
}

export function useDeleteManualItem(planId: string | undefined) {
  const queryClient = useQueryClient()
  const key = manualKey(planId)
  return useMutation({
    mutationKey: key,
    scope: { id: key.join(':') },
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
    onSettled: () => invalidateAfterLast(queryClient, key),
  })
}
