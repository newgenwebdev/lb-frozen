/**
 * Storefront price display rules — must stay in sync with the server's
 * canonical resolver (server/src/utils/role-pricing.ts → resolveUnitPrices),
 * which is what the cart actually charges:
 *
 *   rolePrice      = customer-aware price (calculated_price.calculated_amount)
 *   defaultAmount  = variant default/retail price (variant.default_amount)
 *   discountAmount = metadata discount (variant first, then product):
 *                      fixed      → value (RM) * 100
 *                      percentage → defaultAmount * pct / 100
 *   salePrice      = max(0, rolePrice - discountAmount)
 *   strike-through = rolePrice (never inflated)
 *   wholesale tier = used instead of salePrice only when cheaper
 *
 * All amounts are in cents.
 */

type Meta = Record<string, unknown> | null | undefined;

export interface PricedVariantLike {
  calculated_price?: {
    calculated_amount?: number | null;
    original_amount?: number | null;
  } | null;
  prices?: Array<{ amount: number; currency_code?: string; min_quantity?: number | null }> | null;
  default_amount?: number | null;
  metadata?: Meta;
}

export interface DisplayPrice {
  /** Price the customer pays (cents) */
  price: number;
  /** Price before metadata discount — show struck-through when > price */
  originalPrice: number;
  discountAmount: number;
  /** Rounded % off relative to originalPrice (0 when no discount) */
  discountPercent: number;
}

/** Customer-aware unit price before any metadata discount. */
export function getRolePrice(variant: PricedVariantLike | null | undefined): number {
  if (!variant) return 0;
  const calc = variant.calculated_price?.calculated_amount;
  if (calc != null && calc > 0) return Number(calc);
  const base = variant.prices?.find((p) => !p.min_quantity || p.min_quantity <= 1) || variant.prices?.[0];
  return Number(base?.amount || 0);
}

/** Default (retail) price used as the base for percentage discounts. */
export function getDefaultAmount(variant: PricedVariantLike | null | undefined): number {
  if (!variant) return 0;
  if (variant.default_amount != null && variant.default_amount > 0) return Number(variant.default_amount);
  return getRolePrice(variant);
}

/** Flat metadata discount in cents (variant metadata first, then product). */
export function getMetadataDiscountAmount(
  defaultAmount: number,
  variantMetadata?: Meta,
  productMetadata?: Meta
): number {
  const vVal = Number(variantMetadata?.discount || 0);
  const pVal = Number(productMetadata?.discount || 0);
  const useVariant = vVal > 0;
  const value = useVariant ? vVal : pVal;
  if (!(value > 0)) return 0;
  const type =
    ((useVariant ? variantMetadata?.discount_type : productMetadata?.discount_type) as string) ||
    "percentage";
  return type === "fixed"
    ? Math.round(value * 100)
    : Math.round((defaultAmount * Math.min(value, 100)) / 100);
}

export function getDisplayPrice(
  variant: PricedVariantLike | null | undefined,
  productMetadata?: Meta
): DisplayPrice {
  const rolePrice = getRolePrice(variant);
  const discountAmount = Math.min(
    rolePrice,
    getMetadataDiscountAmount(getDefaultAmount(variant), variant?.metadata, productMetadata)
  );
  const price = Math.max(0, rolePrice - discountAmount);
  return {
    price,
    originalPrice: rolePrice,
    discountAmount,
    discountPercent:
      rolePrice > 0 && discountAmount > 0 ? Math.round((discountAmount / rolePrice) * 100) : 0,
  };
}
