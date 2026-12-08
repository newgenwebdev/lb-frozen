// Product-range categories on the homepage.
// Names and examples are translated under HomeRedesign.products.items.<key> in messages/*.json.
//
// - categoryHandle: Medusa product-category handle that "Shop Now" opens (/products?category=<handle>).
//   If no category with that handle exists, the products page simply shows every product.
// - image: optional category photo under /public. Without one the row shows a dashed placeholder.
type ProductRangeItem = {
  key: string;
  categoryHandle: string;
  image?: string;
};

export const PRODUCT_RANGE = [
  { key: "steamboat", categoryHandle: "fish-balls-steamboat" },
  { key: "dimsum", categoryHandle: "dim-sum" },
  { key: "fries", categoryHandle: "fries" },
  { key: "seafood", categoryHandle: "seafood" },
  { key: "meat", categoryHandle: "meat" },
  { key: "chilled", categoryHandle: "chilled" },
] as const satisfies readonly ProductRangeItem[];

export type ProductRangeKey = (typeof PRODUCT_RANGE)[number]["key"];

export const PRODUCT_RANGE_KEYS = PRODUCT_RANGE.map((item) => item.key);

export function productRangeImage(item: (typeof PRODUCT_RANGE)[number]): string | undefined {
  return (item as ProductRangeItem).image;
}
