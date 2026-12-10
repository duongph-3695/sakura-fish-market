import { body, handler, must, requireRoles, text } from "@/lib/api";

// SCR-602 lock (or unlock with reason) a business day
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "SETTLEMENT");
  const b = await body<{ date: string; unlock?: boolean; reason?: string }>(req);
  const date = text(b.date, "業務日")!;
  if (b.unlock) {
    return must(await ctx.db.rpc("unlock_business_day", { p_date: date, p_reason: text(b.reason, "解除理由") }));
  }
  return must(await ctx.db.rpc("lock_business_day", { p_date: date }));
});
