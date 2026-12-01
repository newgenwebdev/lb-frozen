import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { refreshCartItemsWorkflow } from "@medusajs/medusa/core-flows"
import { PROMO_MODULE } from "../../../../../modules/promo"
import { MEMBERSHIP_MODULE } from "../../../../../modules/membership"
import { TIER_CONFIG_MODULE } from "../../../../../modules/tier-config"
import {
  getVerifiedCustomerId,
  getCustomerPricingGroupId,
} from "../../../../../utils/store-auth"
import {
  calculateCartValueExcludingPWP,
  type CartItem,
} from "../../../../../utils/cart-validation"
import {
  resolveUnitPrices,
  applyPriceMetadata,
  priceKey,
  type ResolvedUnitPrice,
} from "../../../../../utils/role-pricing"

/**
 * POST /store/carts/:id/sync-prices
 *
 * Synchronizes cart prices with current pricing rules.
 * Call this before checkout or when frontend detects price mismatch.
 *
 * This endpoint:
 * 1. Updates bulk prices based on current quantities
 * 2. Removes ineligible PWP items
 * 3. Returns the corrected cart
 *
 * Frontend should call this:
 * - Before proceeding to checkout
 * - When user clicks "Refresh prices"
 * - After a long idle period
 */
export const POST = async (req: MedusaRequest, res: MedusaResponse): Promise<void> => {
  const { id: cart_id } = req.params
  const logger = req.scope.resolve("logger")

  if (!cart_id) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Cart ID is required")
  }

  try {
    const cartModuleService = req.scope.resolve(Modules.CART)
    const productModuleService = req.scope.resolve(Modules.PRODUCT)
    const promoService = req.scope.resolve(PROMO_MODULE) as any

    // Get cart
    const cart = await cartModuleService.retrieveCart(cart_id, {
      relations: ["items", "items.adjustments"],
    })

    if (!cart) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Cart with id ${cart_id} not found`)
    }

    const items = cart.items as CartItem[]
    const currencyCode = cart.currency_code || "myr"

    // Resolve the cart customer's pricing group so role-based prices
    // (VIP / Supplier / Bulk) take priority over the variant default price.
    // Reads `customer.metadata.pricing_role` (set authoritatively by
    // assignRole), not `customer.groups`, which can drift.
    const customerGroupId = await getCustomerPricingGroupId(req.scope, cart.customer_id)

    const itemsToRemove: string[] = []
    const itemsToUpdate: Array<{ id: string; unit_price: number; is_custom_price?: boolean; metadata: any }> = []
    const changes: Array<{ item_id: string; type: string; message: string }> = []

    // Calculate cart value excluding PWP
    const cartValueExcludingPWP = calculateCartValueExcludingPWP(items)

    // ========================================
    // 1. Validate PWP Items
    // ========================================
    for (const item of items) {
      if (!item.metadata?.is_pwp_item) continue

      const pwpRuleId = item.metadata.pwp_rule_id as string
      if (!pwpRuleId) continue

      let shouldRemove = false
      let reason = ""

      try {
        const rule = await promoService.retrievePWPRule(pwpRuleId)

        if (!rule || rule.status !== "active") {
          shouldRemove = true
          reason = "PWP offer is no longer active"
        } else {
          const now = new Date()
          if (rule.starts_at && new Date(rule.starts_at) > now) {
            shouldRemove = true
            reason = "PWP offer has not started yet"
          } else if (rule.ends_at && new Date(rule.ends_at) < now) {
            shouldRemove = true
            reason = "PWP offer has expired"
          } else if (rule.trigger_type === "cart_value") {
            const minCartValue = rule.trigger_cart_value || 0
            if (cartValueExcludingPWP < minCartValue) {
              shouldRemove = true
              reason = `Cart value ($${(cartValueExcludingPWP / 100).toFixed(2)}) is below minimum ($${(minCartValue / 100).toFixed(2)})`
            }
          } else if (rule.trigger_type === "product") {
            let triggerFound = false
            for (const cartItem of items) {
              if (cartItem.metadata?.is_pwp_item) continue
              if (!cartItem.variant_id) continue

              try {
                const variant = await productModuleService.retrieveProductVariant(cartItem.variant_id, {
                  select: ["product_id"],
                })
                if (variant?.product_id === rule.trigger_product_id) {
                  triggerFound = true
                  break
                }
              } catch {
                // Continue
              }
            }
            if (!triggerFound) {
              shouldRemove = true
              reason = "Required product is no longer in cart"
            }
          }
        }
      } catch {
        shouldRemove = true
        reason = "Could not verify PWP offer"
      }

      if (shouldRemove) {
        itemsToRemove.push(item.id)
        changes.push({
          item_id: item.id,
          type: "pwp_removed",
          message: reason,
        })
      }
    }

    // ========================================
    // 2. Sync Role Pricing, Variant Discounts & Wholesale Tiers
    // ========================================
    const priceable = items.filter(
      (item) => !item.metadata?.is_pwp_item && !itemsToRemove.includes(item.id) && item.variant_id
    )
    let resolved = new Map<string, ResolvedUnitPrice>()
    try {
      resolved = await resolveUnitPrices(req.scope, {
        items: priceable.map((i) => ({ variant_id: i.variant_id as string, quantity: Number(i.quantity) || 0 })),
        currency_code: currencyCode,
        customer_group_id: customerGroupId,
      })
    } catch (err) {
      logger.warn(`[SYNC-PRICES] Failed to resolve prices: ${err}`)
    }

    for (const item of priceable) {
      const r = resolved.get(priceKey(item.variant_id as string, Number(item.quantity) || 0))
      if (!r) continue
      const currentPrice = Number(item.unit_price)
      const correctPrice = r.unit_price
      const newMetadata = applyPriceMetadata(item.metadata as any, r)
      const flagsChanged =
        Boolean(item.metadata?.is_bulk_price) !== r.is_bulk_price ||
        Boolean(item.metadata?.is_variant_discount) !== Boolean(newMetadata.is_variant_discount) ||
        Number(item.metadata?.original_unit_price) !== r.role_amount
      const needsPriceUpdate = correctPrice !== currentPrice
      if (!needsPriceUpdate && !flagsChanged) continue

      itemsToUpdate.push({ id: item.id, unit_price: correctPrice, is_custom_price: true, metadata: newMetadata })
      const fmt = (c: number) => `RM${(c / 100).toFixed(2)}`
      if (needsPriceUpdate) {
        const label = r.is_bulk_price
          ? `Bulk price applied (min qty: ${r.bulk_min_quantity})`
          : newMetadata.is_variant_discount ? "Variant discount applied" : "Price updated"
        changes.push({
          item_id: item.id,
          type: correctPrice < currentPrice ? "price_decreased" : "price_increased",
          message: `${label}: ${fmt(currentPrice)} → ${fmt(correctPrice)}`,
        })
      } else {
        changes.push({ item_id: item.id, type: "metadata_updated", message: "Pricing metadata updated" })
      }
    }

    // ========================================
    // 3. Apply Changes
    // ========================================
    if (itemsToRemove.length > 0) {
      await cartModuleService.deleteLineItems(itemsToRemove)
    }
    if (itemsToUpdate.length > 0) {
      await cartModuleService.updateLineItems(itemsToUpdate)
    }

    // Recompute cart totals after line-item edits. updateLineItems mutates
    // unit_price but does NOT refresh cart.raw_total — and that's the field
    // createPaymentCollectionForCartWorkflow reads when handing the amount to
    // Stripe. Without this, the storefront shows the role price while Stripe
    // charges the stale retail total.
    if (itemsToRemove.length > 0 || itemsToUpdate.length > 0) {
      await refreshCartItemsWorkflow(req.scope).run({
        input: { cart_id },
      })
    }

    // Get updated cart
    let updatedCart = await cartModuleService.retrieveCart(cart_id, {
      relations: ["items", "items.adjustments"],
    })

    // ========================================
    // 4. Calculate Tier Discount (for authenticated members)
    // ========================================
    let tierDiscountAmount = 0
    let tierDiscountPercentage = 0
    let tierSlug: string | null = null
    let tierName: string | null = null

    const customerId = getVerifiedCustomerId(req)

    if (customerId && cart.customer_id === customerId) {
      try {
        const membershipService = req.scope.resolve(MEMBERSHIP_MODULE) as any
        const tierConfigService = req.scope.resolve(TIER_CONFIG_MODULE) as any

        // Get membership with tier info
        const membershipData = await membershipService.getMembershipWithActivity(customerId)

        if (membershipData?.membership?.status === "active" && membershipData.membership.tier_slug) {
          const tier = await tierConfigService.getTierBySlug(membershipData.membership.tier_slug)

          if (tier && tier.discount_percentage > 0) {
            tierDiscountPercentage = tier.discount_percentage
            tierSlug = tier.slug
            tierName = tier.name

            // Calculate NET subtotal for tier discount calculation
            // PWP items have discounted prices, so we need to subtract pwp_discount_amount
            const currentSubtotal = (updatedCart.items || []).reduce((sum, item) => {
              const lineTotal = Number(item.unit_price) * Number(item.quantity)
              // Subtract PWP discount to get net price
              if (item.metadata?.is_pwp_item && item.metadata?.pwp_discount_amount) {
                const pwpDiscount = Number(item.metadata.pwp_discount_amount) * Number(item.quantity)
                return sum + (lineTotal - pwpDiscount)
              }
              return sum + lineTotal
            }, 0)

            // Calculate tier discount on NET subtotal
            tierDiscountAmount = Math.round(currentSubtotal * tierDiscountPercentage / 100)

            logger.info(
              `[SYNC-PRICES] Tier discount applied: ${tierDiscountPercentage}% = ${tierDiscountAmount} cents for tier ${tierSlug}`
            )
          }
        }
      } catch (err) {
        logger.warn(`[SYNC-PRICES] Failed to calculate tier discount: ${err}`)
      }
    }

    // Store tier discount in cart metadata (or clear if no longer applicable)
    const existingTierDiscount = updatedCart.metadata?.tier_discount_amount
    if (tierDiscountAmount > 0 || existingTierDiscount) {
      await cartModuleService.updateCarts(cart_id, {
        metadata: {
          ...updatedCart.metadata,
          tier_discount_percentage: tierDiscountPercentage || null,
          tier_discount_amount: tierDiscountAmount || null,
          tier_slug: tierSlug,
          tier_name: tierName,
        },
      })

      // Refresh cart to get updated metadata
      updatedCart = await cartModuleService.retrieveCart(cart_id, {
        relations: ["items", "items.adjustments"],
      })
    }

    // Calculate totals
    const updatedItems = updatedCart.items || []
    const subtotal = updatedItems.reduce((sum, item) => {
      return sum + Number(item.unit_price) * Number(item.quantity)
    }, 0)

    const pwpDiscount = updatedItems.reduce((sum, item) => {
      if (item.metadata?.is_pwp_item && item.metadata?.pwp_discount_amount) {
        return sum + Number(item.metadata.pwp_discount_amount) * (Number(item.quantity) || 1)
      }
      return sum
    }, 0)

    // Variant discount is already reflected in unit_price, so we track it for display purposes
    const variantDiscount = updatedItems.reduce((sum, item) => {
      if (item.metadata?.is_variant_discount && item.metadata?.variant_discount_amount) {
        return sum + Number(item.metadata.variant_discount_amount) * (Number(item.quantity) || 1)
      }
      return sum
    }, 0)

    const adjustmentDiscount = updatedItems.reduce((sum, item) => {
      return sum + ((item as any).adjustments || []).reduce(
        (adjSum: number, adj: any) => adjSum + (Number(adj.amount) || 0),
        0
      )
    }, 0)

    const pointsDiscount = Number(updatedCart.metadata?.points_discount_amount) || 0
    // Note: variantDiscount is already in unit_price, so don't subtract again
    // Tier discount was calculated above and stored in cart metadata
    const totalDiscount = pwpDiscount + adjustmentDiscount + pointsDiscount + tierDiscountAmount
    const total = Math.max(0, subtotal - totalDiscount)

    logger.info(
      `[SYNC-PRICES] Cart ${cart_id} synced: ${itemsToRemove.length} removed, ${itemsToUpdate.length} updated`
    )

    res.json({
      success: true,
      cart: updatedCart,
      changes,
      totals: {
        subtotal,
        pwp_discount: pwpDiscount,
        variant_discount: variantDiscount, // For display - already in unit_price
        adjustment_discount: adjustmentDiscount,
        points_discount: pointsDiscount,
        tier_discount: tierDiscountAmount,
        total_discount: totalDiscount,
        total,
      },
      tier_info: tierSlug ? {
        slug: tierSlug,
        name: tierName,
        discount_percentage: tierDiscountPercentage,
        discount_amount: tierDiscountAmount,
      } : null,
      summary: {
        items_removed: itemsToRemove.length,
        items_updated: itemsToUpdate.length,
        has_changes: changes.length > 0,
      },
    })
  } catch (error) {
    logger.error(`[SYNC-PRICES] Failed: ${error}`)

    if (error instanceof MedusaError) {
      throw error
    }

    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Failed to sync prices: ${error}`
    )
  }
}
