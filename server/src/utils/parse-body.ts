import { MedusaError } from "@medusajs/framework/utils"

/**
 * Validate a request body with a zod schema inside a route handler.
 * (These routes previously read req.validatedBody without a registered
 * validation middleware, so it was always undefined.)
 */
export function parseBody<T>(schema: { safeParse: (v: unknown) => any }, body: unknown): T {
  const r = schema.safeParse(body ?? {})
  if (!r.success) {
    const msg = (r.error?.issues || [])
      .map((i: any) => `${(i.path || []).join(".") || "body"}: ${i.message}`)
      .join("; ")
    throw new MedusaError(MedusaError.Types.INVALID_DATA, msg || "Invalid request body")
  }
  return r.data as T
}
