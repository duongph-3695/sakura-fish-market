import { body, handler, must, requireRoles, text } from "@/lib/api";

// SCR-304 cancel a trade that is not yet locked / delivered
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "TRADE");
  const b = await body(req);
  return must(await ctx.db.rpc("cancel_trade", { p_trade: Number(id), p_reason: text(b.reason, "取消理由") }));
});
