import { Link } from 'react-router'
import { RecipeCardBody } from '../components/recipe'
import { ErrorState, LoadingState, PageHeader } from '../components/ui'
import { useRecipes } from '../data/recipes'
import { useReferenceAmounts, useUserSettings } from '../data/settings'
import { recipeNutritionPerPortion, roundNutrition } from '../lib/nutrition'

/** Simple list of all recipes. Favourites and filters follow in milestone 4. */
export function RecipesPage() {
  const recipes = useRecipes()
  const settings = useUserSettings()
  const references = useReferenceAmounts()

  const header = <PageHeader title="Rezepte" />
  const queries = [recipes, settings, references]

  if (queries.some((q) => q.isPending)) {
    return (
      <>
        {header}
        <LoadingState />
      </>
    )
  }
  const error = queries.find((q) => q.error)?.error
  if (error || !recipes.data || !settings.data || !references.data) {
    return (
      <>
        {header}
        <ErrorState error={error} onRetry={() => queries.forEach((q) => void q.refetch())} />
      </>
    )
  }

  const portions = settings.data.default_portions
  return (
    <>
      {header}
      <ul className="flex flex-col gap-3">
        {recipes.data.map((recipe) => (
          <li key={recipe.id}>
            <Link
              to={`/rezepte/${recipe.id}`}
              className="block rounded-3xl bg-card p-3 shadow-sm ring-1 ring-line transition active:scale-[0.99]"
            >
              <RecipeCardBody
                recipe={recipe}
                protein={roundNutrition(recipeNutritionPerPortion(recipe, portions, references.data).perPortion).protein}
              />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
