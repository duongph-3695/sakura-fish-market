import { body, handler, must, num, requireRoles, text } from "@/lib/api";

// SCR-401 create a correction request (maker). Approval happens in SCR-403 (checker).
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "TRADE", "DELIVERY", "SETTLEMENT");
  const b = await body(req);
  return must(await ctx.db.rpc("request_correction", {
    p_trade: Number(id),
    p_qty: num(b.quantity, "訂正後 数量"),
    p_price: num(b.unit_price, "訂正後 単価"),
    p_reason: text(b.reason, "訂正理由"),
  }));
});
