import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { getApplicableBulkTier, getBasePrice } from "./cart-validation"

type Container = { resolve: (key: string) => any }

export type ResolvedUnitPrice = {
  /** Variant default (retail) price, ignoring price lists and quantity tiers */
  default_amount: number
  /** Customer-aware price before metadata discount (role price or default) */
  role_amount: number
  /** Final unit price to charge */
  unit_price: number
  is_bulk_price: boolean
  bulk_min_quantity?: number
  metadata_discount_amount: number
  metadata_discount_type?: string
}

/**
 * Resolve the role price-list ids that apply to a customer group.
 *
 * We deliberately do NOT rely on pricingModule.calculatePrices() for role
 * pricing: when no customer_group_id is present in the context it still
 * matches customer-group price lists and returns the cheapest one, which made
 * guests / retail customers pay the supplier price.
 */
async function getPriceListIdsForGroup(container: Container, customerGroupId: string | null): Promise<string[]> {
  if (!customerGroupId) return []
  const pricingModule = container.resolve(Modules.PRICING)
  const lists = await pricingModule.listPriceLists(
    { status: ["active"] as any },
    { relations: ["price_list_rules"], take: 100 }
  )
  const now = Date.now()
  return (lists as any[])
    .filter((pl) => {
      if (pl.starts_at && new Date(pl.starts_at).getTime() > now) return false
      if (pl.ends_at && new Date(pl.ends_at).getTime() < now) return false
      return (pl.price_list_rules || []).some((r: any) => {
        if (r.attribute !== "customer_group_id") return false
        const v = r.value
        const values = Array.isArray(v) ? v : typeof v === "string" && v.startsWith("[") ? JSON.parse(v) : [v]
        return values.includes(customerGroupId)
      })
    })
    .map((pl) => pl.id)
}

/**
 * Metadata discount (variant first, then product). A percentage is taken of the
 * DEFAULT price and applied as a flat amount for every role; a fixed discount
 * value is expressed in RM.
 */
export function computeMetadataDiscount(
  defaultAmount: number,
  variantMetadata?: Record<string, any> | null,
  productMetadata?: Record<string, any> | null
): { amount: number; type?: string } {
  const vVal = Number(variantMetadata?.discount || 0)
  const pVal = Number(productMetadata?.discount || 0)
  const useVariant = vVal > 0
  const value = useVariant ? vVal : pVal
  if (!(value > 0)) return { amount: 0 }
  const type = ((useVariant ? variantMetadata?.discount_type : productMetadata?.discount_type) as string) || "percentage"
  const amount = type === "fixed"
    ? Math.round(value * 100)
    : Math.round((defaultAmount * Math.min(value, 100)) / 100)
  return { amount, type }
}

/**
 * Compute the correct unit price for a set of variants for a given customer
 * group and quantities. Rules:
 *  1. role price (customer group price list) or default price
 *  2. minus metadata discount (flat amount derived from the default price)
 *  3. a wholesale quantity tier is used only when it is cheaper than (2)
 */
export async function resolveUnitPrices(
  container: Container,
  input: {
    items: Array<{ variant_id: string; quantity: number }>
    currency_code: string
    customer_group_id: string | null
  }
): Promise<Map<string, ResolvedUnitPrice>> {
  const result = new Map<string, ResolvedUnitPrice>()
  const variantIds = Array.from(new Set(input.items.map((i) => i.variant_id).filter(Boolean)))
  if (!variantIds.length) return result

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const pricingModule = container.resolve(Modules.PRICING)
  const productModule = container.resolve(Modules.PRODUCT)
  const currency = (input.currency_code || "myr").toLowerCase()

  const { data: vps } = await query.graph({
    entity: "product_variant_price_set",
    fields: ["variant_id", "price_set_id"],
    filters: { variant_id: variantIds },
  })
  const variantToPriceSet = new Map<string, string>()
  for (const r of vps as any[]) if (r.variant_id && r.price_set_id) variantToPriceSet.set(r.variant_id, r.price_set_id)
  const priceSetIds = Array.from(new Set(variantToPriceSet.values()))
  if (!priceSetIds.length) return result

  const fields = ["amount", "currency_code", "min_quantity", "max_quantity", "price_set_id", "price_list_id"]
  const basePrices = (await pricingModule.listPrices(
    { price_set_id: priceSetIds, price_list_id: null as any },
    { select: fields, take: 10000 }
  )) as any[]

  const listIds = await getPriceListIdsForGroup(container, input.customer_group_id)
  const rolePrices = listIds.length
    ? ((await pricingModule.listPrices(
        { price_set_id: priceSetIds, price_list_id: listIds },
        { select: fields, take: 10000 }
      )) as any[])
    : []

  const variants = (await productModule.listProductVariants(
    { id: variantIds },
    { relations: ["product"], take: variantIds.length }
  )) as any[]
  const variantById = new Map(variants.map((v) => [v.id, v]))

  for (const item of input.items) {
    const psId = variantToPriceSet.get(item.variant_id)
    if (!psId) continue
    const own = basePrices.filter((p) => p.price_set_id === psId)
    const defaultAmount = getBasePrice(own, currency)
    if (defaultAmount == null) continue

    const roleCandidates = rolePrices
      .filter((p) => p.price_set_id === psId && p.currency_code?.toLowerCase() === currency)
      .filter((p) => !p.min_quantity || p.min_quantity <= 1)
      .map((p) => Number(p.amount))
    const roleAmount = roleCandidates.length ? Math.min(...roleCandidates) : Number(defaultAmount)

    const v = variantById.get(item.variant_id)
    const disc = computeMetadataDiscount(Number(defaultAmount), v?.metadata, v?.product?.metadata)
    const discounted = Math.max(0, roleAmount - disc.amount)

    const tier = getApplicableBulkTier(Number(item.quantity) || 0, own, currency)
    const useTier = tier && Number(tier.amount) < discounted

    result.set(item.variant_id + ":" + item.quantity, {
      default_amount: Number(defaultAmount),
      role_amount: roleAmount,
      unit_price: useTier ? Number(tier!.amount) : discounted,
      is_bulk_price: Boolean(useTier),
      bulk_min_quantity: useTier ? tier!.min_quantity : undefined,
      metadata_discount_amount: useTier ? 0 : disc.amount,
      metadata_discount_type: useTier ? undefined : disc.type,
    })
  }
  return result
}

export const priceKey = (variantId: string, quantity: number) => variantId + ":" + quantity

/**
 * Build the line-item metadata for a resolved price, clearing stale flags.
 */
export function applyPriceMetadata(
  existing: Record<string, any> | null | undefined,
  r: ResolvedUnitPrice
): Record<string, any> {
  const m: Record<string, any> = { ...(existing || {}) }
  for (const k of [
    "is_bulk_price", "bulk_min_quantity", "bulk_tier_price",
    "is_variant_discount", "variant_discount_amount", "variant_discount_type",
    "applied_metadata_discount_percent", "applied_metadata_discount_amount",
  ]) delete m[k]
  // price before metadata discount / wholesale tier (used for strike-through and refunds)
  m.original_unit_price = r.role_amount
  if (r.is_bulk_price) {
    m.is_bulk_price = true
    m.bulk_min_quantity = r.bulk_min_quantity
    m.bulk_tier_price = r.unit_price
  } else if (r.metadata_discount_amount > 0) {
    m.is_variant_discount = true
    m.variant_discount_amount = r.metadata_discount_amount
    m.variant_discount_type = r.metadata_discount_type
  }
  return m
}
