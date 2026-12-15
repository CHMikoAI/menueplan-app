import type { Rating } from './types'

type Ratings = ReadonlyMap<string, { rating: Rating }>

/** 💩 «Ungeniessbar»: the recipe is never suggested again (it stays in the recipe tab). */
export function isNeverSuggested(ratings: Ratings, recipeId: string): boolean {
  return ratings.get(recipeId)?.rating === 'nie_wieder'
}

export type WeeklyOffer = {
  /** Curated suggestions of the week that the ratings allow, in their order. */
  suggested: string[]
  /** 👑 recipes offered on top of the curated suggestions. */
  favourites: string[]
}

/**
 * What the planning step offers for a week:
 * - 💩 `nie_wieder` is never suggested.
 * - 👑 `favorit` is offered every week on top of the curated suggestions, but never two weeks in
 *   a row: not in the week after it was planned (also when it is among the curated ones).
 * - 👌 `gut` and unrated recipes come when they are among the curated suggestions.
 */
export function weeklyOffer({
  curatedIds,
  allIds,
  ratings,
  previousWeekIds,
}: {
  curatedIds: readonly string[]
  /** All recipes in catalogue order, which is the order of the extra favourites. */
  allIds: readonly string[]
  ratings: Ratings
  /** Recipes in the plan of the previous week. */
  previousWeekIds: ReadonlySet<string>
}): WeeklyOffer {
  const resting = (id: string) => ratings.get(id)?.rating === 'favorit' && previousWeekIds.has(id)
  const allowed = (id: string) => !isNeverSuggested(ratings, id) && !resting(id)

  const suggested = [...new Set(curatedIds)].filter(allowed)
  const curated = new Set(curatedIds)
  const favourites = allIds.filter((id) => ratings.get(id)?.rating === 'favorit' && !curated.has(id) && allowed(id))
  return { suggested, favourites }
}
