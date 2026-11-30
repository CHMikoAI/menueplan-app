import type { Database } from '../types/database'

type Enums = Database['public']['Enums']

export type Unit = Enums['unit']
export type Category = Enums['ingredient_category']
export type SideType = Enums['side_type']
export type ProteinSource = Enums['protein_source']
export type Freshness = Enums['freshness']
export type Rating = Enums['rating_value']
export type StepAction = Enums['step_action']

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

/** Calendar date as `YYYY-MM-DD` (local time). */
export type IsoDate = string
