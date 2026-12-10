import { body, handler, must, num, requireRoles, text } from "@/lib/api";

// SCR-311 enter the FINAL せり result (one or more winners). No live auction, no OCR.
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "TRADE");
  const b = await body<{ lot_id: unknown; confirmer: unknown; winners: { buyer_id: unknown; quantity: unknown; unit_price: unknown }[] }>(req);
  if (!Array.isArray(b.winners) || b.winners.length === 0) throw { message: "VALIDATION: cần ít nhất 1 người thắng" };
  const winners = b.winners.map((w, i) => ({
    buyer_id: num(w.buyer_id, `落札者 ${i + 1}`),
    quantity: num(w.quantity, `数量 ${i + 1}`),
    unit_price: num(w.unit_price, `単価 ${i + 1}`),
  }));
  return must(await ctx.db.rpc("confirm_seri", {
    p_lot: num(b.lot_id, "ロット"),
    p_winners: winners,
    p_confirmer: text(b.confirmer, "確認者"),
  }));
});
