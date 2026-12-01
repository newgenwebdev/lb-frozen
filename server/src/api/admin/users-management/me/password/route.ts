import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { MedusaError } from "@medusajs/framework/utils";
import { Modules } from "@medusajs/framework/utils";
import type { IUserModuleService } from "@medusajs/framework/types";
import { ChangePasswordSchema } from "../../schemas";

/**
 * PUT /admin/users-management/me/password
 * Change current user's password
 */
export const PUT = async (
  req: MedusaRequest,
  res: MedusaResponse
): Promise<void> => {
  // Custom auth check
  const authContext = (req as any).auth_context;
  if (!authContext?.actor_id) {
    res.status(401).json({ message: "Unauthorized" } as any);
    return;
  }

  const userModuleService = req.scope.resolve<IUserModuleService>(Modules.USER);

  // Validate request body
  const validationResult = ChangePasswordSchema.safeParse(req.body);
  if (!validationResult.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      validationResult.error.message
    );
  }

  const { current_password, new_password } = validationResult.data;

  // Get current user
  let user: any;
  try {
    user = await userModuleService.retrieveUser(authContext.actor_id);
  } catch {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "User not found");
  }

  // Passwords live in the auth module (emailpass provider) in Medusa v2,
  // not on the user record.
  const authModuleService = req.scope.resolve(Modules.AUTH) as any;

  const verify = await authModuleService.authenticate("emailpass", {
    body: { email: user.email, password: current_password },
  });
  if (!verify?.success) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Current password is incorrect"
    );
  }

  const updated = await authModuleService.updateProvider("emailpass", {
    entity_id: user.email,
    password: new_password,
  });
  if (updated && updated.success === false) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      updated.error || "Failed to update password"
    );
  }

  res.json({
    success: true,
    message: "Password updated successfully",
  });
};

/**
 * OPTIONS /admin/users-management/me/password
 * Handle CORS preflight request
 */
export const OPTIONS = async (
  req: MedusaRequest,
  res: MedusaResponse
): Promise<void> => {
  res.status(204).send();
};
