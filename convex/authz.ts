import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

export const ADMIN_ROLE = "Administrador";

/** Devuelve el id del usuario si es administrador, o null. */
export async function findAdminUserId(ctx: QueryCtx): Promise<Id<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;

  const userRoles = await ctx.db
    .query("userRoles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  for (const userRole of userRoles) {
    const role = await ctx.db.get(userRole.roleId);
    if (role?.name === ADMIN_ROLE) return userId;
  }

  return null;
}

export async function isAdmin(ctx: QueryCtx): Promise<boolean> {
  return (await findAdminUserId(ctx)) !== null;
}

export async function requireAdmin(ctx: QueryCtx, action: string): Promise<Id<"users">> {
  const userId = await findAdminUserId(ctx);
  if (!userId) throw new ConvexError(`Solo los administradores pueden ${action}.`);
  return userId;
}
