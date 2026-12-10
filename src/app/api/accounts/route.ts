import { handler, must, requireRoles } from "@/lib/api";

// SCR-1101 account list (SYS_ADMIN only)
export const GET = handler(async (ctx) => {
  requireRoles(ctx, "SYS_ADMIN");
  return must(await ctx.db.from("profiles").select("*").order("email"));
});
