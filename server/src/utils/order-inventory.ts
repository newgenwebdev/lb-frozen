import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

type Container = { resolve: (key: string) => any }

async function getOrderItems(container: Container, orderId: string) {
  const orderModule = container.resolve(Modules.ORDER)
  const [order] = await orderModule.listOrders({ id: orderId }, { relations: ["items"] })
  return ((order as any)?.items || []).map((i: any) => ({
    id: i.id as string,
    variant_id: (i.variant_id ?? null) as string | null,
    quantity: Number(i.quantity ?? i.detail?.quantity ?? i.raw_quantity?.value ?? 0),
  }))
}

async function listReservations(container: Container, lineItemIds: string[]) {
  if (!lineItemIds.length) return []
  const inventory = container.resolve(Modules.INVENTORY)
  return (await inventory.listReservationItems({ line_item_id: lineItemIds }, { take: 1000 })) as any[]
}

/**
 * Release the stock reserved for an order (used on cancel). Without this the
 * reserved quantity stays locked forever and the products look out of stock.
 */
export async function releaseOrderReservations(container: Container, orderId: string): Promise<number> {
  const items = await getOrderItems(container, orderId)
  const reservations = await listReservations(container, items.map((i) => i.id))
  if (!reservations.length) return 0
  const inventory = container.resolve(Modules.INVENTORY)
  // softDelete (not delete) — only it also decrements reserved_quantity
  await inventory.softDeleteReservationItems(reservations.map((r) => r.id))
  return reservations.length
}

/**
 * Re-reserve stock for an order's items (used when a cancelled order is
 * restored). Items that already have a reservation are skipped.
 */
export async function reserveOrderItems(container: Container, orderId: string): Promise<number> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const inventory = container.resolve(Modules.INVENTORY)
  const items = (await getOrderItems(container, orderId)).filter((i) => i.variant_id)
  if (!items.length) return 0
  const existing = new Set((await listReservations(container, items.map((i) => i.id))).map((r) => r.line_item_id))

  const { data: variants } = await query.graph({
    entity: "product_variant",
    fields: ["id", "manage_inventory", "inventory_items.inventory_item_id", "inventory_items.required_quantity"],
    filters: { id: items.map((i) => i.variant_id as string) },
  })
  const variantById = new Map((variants as any[]).map((v) => [v.id, v]))

  const toCreate: any[] = []
  for (const item of items) {
    if (existing.has(item.id)) continue
    const v = variantById.get(item.variant_id as string)
    if (!v || v.manage_inventory === false) continue
    for (const link of v.inventory_items || []) {
      const levels = (await inventory.listInventoryLevels(
        { inventory_item_id: link.inventory_item_id },
        { take: 50 }
      )) as any[]
      if (!levels.length) continue
      // Prefer the location with the most available stock
      const level = levels.sort(
        (a, b) =>
          Number(b.stocked_quantity) - Number(b.reserved_quantity) -
          (Number(a.stocked_quantity) - Number(a.reserved_quantity))
      )[0]
      toCreate.push({
        line_item_id: item.id,
        inventory_item_id: link.inventory_item_id,
        location_id: level.location_id,
        quantity: Number(item.quantity) * Number(link.required_quantity || 1),
        allow_backorder: true,
      })
    }
  }
  if (toCreate.length) await inventory.createReservationItems(toCreate)
  return toCreate.length
}

/**
 * Consume an order's reservations when it leaves the warehouse (shipped or
 * delivered): decrement stocked quantity and remove the reservation. Safe to
 * call more than once — once the reservations are consumed it is a no-op.
 */
export async function consumeOrderInventory(container: Container, orderId: string): Promise<number> {
  const items = await getOrderItems(container, orderId)
  const reservations = await listReservations(container, items.map((i) => i.id))
  if (!reservations.length) return 0
  const inventory = container.resolve(Modules.INVENTORY)
  for (const r of reservations) {
    await inventory.adjustInventory(r.inventory_item_id, r.location_id, -Number(r.quantity))
  }
  // softDelete (not delete) — only it also decrements reserved_quantity
  await inventory.softDeleteReservationItems(reservations.map((r) => r.id))
  return reservations.length
}
