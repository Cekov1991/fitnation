import { MoveRight, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react-native'
import type { TrendDirection } from '@fit-nation/shared'

/** The arrow beside a number that is compared with an earlier one: it points where the number went. */
export const TREND_ICONS: Record<TrendDirection, LucideIcon> = {
  up: TrendingUp,
  same: MoveRight,
  down: TrendingDown,
}
