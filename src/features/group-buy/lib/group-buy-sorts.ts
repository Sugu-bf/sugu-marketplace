import type { GroupBuySort } from "../api/group-buy.api";

/**
 * The sorts of the open groups list. A plain module: the server page reads it
 * to validate `?sort=`, the client list draws its tabs from it. `labelKey` is
 * a key of the `groupBuy` namespace, translated at render.
 */
export const GROUP_BUY_SORTS = [
  { value: "trending", labelKey: "list.sorts.trending" },
  { value: "ending_soon", labelKey: "list.sorts.endingSoon" },
  { value: "best_saving", labelKey: "list.sorts.bestSaving" },
  { value: "newest", labelKey: "list.sorts.newest" },
] as const satisfies readonly { value: GroupBuySort; labelKey: string }[];

export function parseGroupBuySort(raw: string | undefined): GroupBuySort {
  return GROUP_BUY_SORTS.some((option) => option.value === raw) ? (raw as GroupBuySort) : "trending";
}
