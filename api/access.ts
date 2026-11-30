import { TRPCError } from "@trpc/server";
import { canAccessProcedure } from "../contracts/access-control";
import { getSession } from "./local-auth";
import { publicQuery } from "./middleware";

/**
 * Specialty guard shared by every authenticated business procedure.
 * Public entry points (ping/auth) intentionally remain on publicQuery.
 */
export const protectedQuery = publicQuery.use(async ({ ctx, path, next }) => {
  const session = await getSession(ctx.req);
  if (session && !canAccessProcedure(session, path)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Cette fonction n'appartient pas à votre spécialité professionnelle.",
    });
  }
  return next();
});
