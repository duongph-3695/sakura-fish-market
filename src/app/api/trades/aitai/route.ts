import { body, handler, must, num, requireRoles } from "@/lib/api";

// SCR-301 confirm a 相対取引. Eligibility (許可/承認 valid at this moment), 参加上限
// and available quantity are checked atomically inside confirm_aitai().
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "TRADE");
  const b = await body(req);
  return must(await ctx.db.rpc("confirm_aitai", {
    p_lot: num(b.lot_id, "ロット"),
    p_buyer: num(b.buyer_id, "買受人"),
    p_qty: num(b.quantity, "数量"),
    p_price: num(b.unit_price, "単価"),
  }));
});
