import { useMemo } from "react";
import { useCategoriesQuery } from "@/lib/queries";
import type { ProductCategory } from "@/lib/api/types";

// Homepage product range = the top-level product categories managed in the admin,
// in the admin's order (rank). The store API only returns active, public categories.
export function useProductRange() {
  const query = useCategoriesQuery();

  const categories = useMemo(
    () =>
      (query.data ?? [])
        .filter((category) => !category.parent_category_id)
        .sort((a, b) => (rankOf(a) - rankOf(b)) || a.name.localeCompare(b.name)),
    [query.data]
  );

  return { categories, isLoading: query.isLoading, isError: query.isError };
}

function rankOf(category: ProductCategory) {
  const rank = (category as ProductCategory & { rank?: number }).rank;
  return typeof rank === "number" ? rank : Number.MAX_SAFE_INTEGER;
}

// Category photo uploaded in the admin (stored as metadata.image_url)
export function categoryImage(category: ProductCategory): string | undefined {
  const url = category.metadata?.image_url;
  return typeof url === "string" && url ? url : undefined;
}
