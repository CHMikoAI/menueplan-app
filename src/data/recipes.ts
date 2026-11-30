import { useQuery } from '@tanstack/react-query'
import type { Tables } from '../types/database'
import { supabase } from './supabase'

export type Ingredient = Tables<'ingredients'>
export type RecipeLine = Tables<'recipe_ingredients'> & { ingredient: Ingredient }
export type StepIngredientUse = Pick<Tables<'recipe_step_ingredients'>, 'recipe_ingredient_id' | 'share'>
export type RecipeStep = Tables<'recipe_steps'> & { ingredients: StepIngredientUse[] }
export type Recipe = Tables<'recipes'> & { lines: RecipeLine[]; steps: RecipeStep[] }

const RECIPE_SELECT =
  '*, recipe_ingredients(*, ingredient:ingredients(*)), recipe_steps(*, recipe_step_ingredients(recipe_ingredient_id, share))'

async function fetchRecipes(): Promise<Recipe[]> {
  const { data, error } = await supabase.from('recipes').select(RECIPE_SELECT).order('title')
  if (error) throw error

  return data.map(({ recipe_ingredients, recipe_steps, ...recipe }) => ({
    ...recipe,
    lines: recipe_ingredients
      .flatMap((line) => (line.ingredient ? [{ ...line, ingredient: line.ingredient }] : []))
      .sort((a, b) => a.position - b.position),
    steps: recipe_steps
      .map(({ recipe_step_ingredients, ...step }) => ({ ...step, ingredients: recipe_step_ingredients }))
      .sort((a, b) => a.position - b.position),
  }))
}

/** All recipes with ingredients and steps. The catalogue is small, so it is loaded at once. */
export function useRecipes() {
  return useQuery({
    queryKey: ['recipes'],
    queryFn: fetchRecipes,
    staleTime: 10 * 60_000,
  })
}

const toMap = (recipes: Recipe[]) => new Map(recipes.map((r) => [r.id, r]))

export function useRecipeMap() {
  return useQuery({
    queryKey: ['recipes'],
    queryFn: fetchRecipes,
    staleTime: 10 * 60_000,
    select: toMap,
  })
}
