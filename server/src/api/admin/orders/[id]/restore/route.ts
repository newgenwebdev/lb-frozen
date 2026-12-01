import type { MedusaResponse } from "@medusajs/framework/http";
import { Modules, MedusaError } from "@medusajs/framework/utils";
import { withAdminAuth } from "../../../../../utils/admin-auth";
import { formatOrderResponse } from "../../../../../utils/format-order";
import { ORDER_EXTENSION_MODULE } from "../../../../../modules/order-extension";
import { POINTS_MODULE } from "../../../../../modules/points";
import { reserveOrderItems } from "../../../../../utils/order-inventory";

/**
 * POST /admin/orders/:id/restore
 * Restore a canceled order by updating its status back to "pending"
 */
export const POST = withAdminAuth(async (req, res) => {
  const orderModule = req.scope.resolve(Modules.ORDER);
  const customerModule = req.scope.resolve(Modules.CUSTOMER);
  const orderExtensionService = req.scope.resolve(ORDER_EXTENSION_MODULE) as any;
  const pointsService = req.scope.resolve(POINTS_MODULE) as any;
  const logger = req.scope.resolve("logger") as any;

  const { id } = req.params;

  // Get the order first to verify it exists
  const orders = await orderModule.listOrders(
    { id },
    { relations: ["items", "shipping_address"] }
  );

  if (!orders || orders.length === 0) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Order with id ${id} not found`
    );
  }

  const order = orders[0];

  const extension = await orderExtensionService.getByOrderId(id);

  // Check if order is canceled and can be restored. The Medusa status and the
  // extension fulfillment status can drift, so accept either signal.
  const isCancelled =
    order.status === "canceled" || extension?.fulfillment_status === "cancelled";
  if (!isCancelled) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Only canceled orders can be restored"
    );
  }

  // A refunded order can't simply be reopened — the money is gone.
  if (extension?.payment_status === "refunded") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This order was refunded when it was cancelled and cannot be restored. Please create a new order instead."
    );
  }

  // Restore the order by updating its status back to pending
  const updatedOrders = await orderModule.updateOrders([
    {
      id: order.id,
      status: "pending",
    },
  ]);

  const updatedOrder = updatedOrders[0];

  // Reset the extension so the order can be processed again
  const paymentStatus = extension?.payment_status || "awaiting";
  if (extension) {
    await orderExtensionService.updateOrderExtensions({
      id: extension.id,
      fulfillment_status: "unfulfilled",
    });
  } else {
    await orderExtensionService.createOrderExtensions({
      order_id: id,
      payment_status: paymentStatus,
      fulfillment_status: "unfulfilled",
    });
  }

  // Re-reserve stock released on cancel
  try {
    await reserveOrderItems(req.scope, id);
  } catch (invError: any) {
    logger.error(`[RESTORE] Failed to re-reserve stock for order ${id}: ${invError.message}`);
  }

  // Reverse the points adjustment made on cancel
  let pointsResult = null;
  if (order.customer_id) {
    try {
      pointsResult = await pointsService.handleRestoreOrderPoints({
        customer_id: order.customer_id,
        order_id: order.id,
      });
    } catch (pointsError: any) {
      logger.error(`[RESTORE] Failed to re-apply points for order ${id}: ${pointsError.message}`);
    }
  }

  // Get customer info
  let customer = null;
  if (updatedOrder.customer_id) {
    const customers = await customerModule.listCustomers({
      id: [updatedOrder.customer_id],
    });
    customer = customers[0] || null;
  }

  const formattedOrder = formatOrderResponse({
    order: { ...updatedOrder, items: order.items },
    customer,
    overrides: {
      status: "pending",
      payment_status: paymentStatus,
      fulfillment_status: "unfulfilled",
    },
  });

  res.json({
    order: formattedOrder,
    points: pointsResult,
  });
});
