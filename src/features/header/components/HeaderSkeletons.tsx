import { Skeleton } from "@/components/ui";

/**
 * Skeleton placeholder for the full marketplace header.
 * Matches the real header's height and layout to prevent CLS.
 */
export function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-50 h-[115px] shrink-0 border-b border-gray-200 bg-white md:h-[124px] lg:h-[130px]">
      <div className="mx-auto flex max-w-[1400px] items-center gap-6 px-4 pt-4 lg:px-8">
        <Skeleton className="h-10 w-28 rounded-lg lg:w-36" />
        <Skeleton className="hidden h-12 flex-1 rounded-full md:block" />
        <Skeleton className="ml-auto h-10 w-40 rounded-lg" />
      </div>
      <Skeleton className="mx-auto mt-4 h-8 w-[calc(100%-2rem)] max-w-[1336px] rounded-full md:h-5" />
    </header>
  );
}

/**
 * Skeleton for the cart dropdown items.
 */
export function CartDropdownSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4 rounded" />
            <Skeleton className="h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
      <div className="pt-3 border-t border-gray-100 space-y-2.5">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-4 w-24 rounded" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}

/**
 * Skeleton for the wishlist dropdown items.
 */
export function WishlistDropdownSkeleton() {
  return (
    <div className="space-y-2.5 p-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4 rounded" />
            <Skeleton className="h-3 w-1/4 rounded" />
          </div>
        </div>
      ))}
      <div className="pt-2 border-t border-gray-100">
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
    </div>
  );
}
