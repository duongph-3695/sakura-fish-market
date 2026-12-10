import { body, handler, must, num, requireRoles, text } from "@/lib/api";

// SCR-501 delivery status per trade (cumulative / remaining)
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  const d = q.get("date") || (must(await db.rpc("current_business_date")) as string);
  const trades = must(await db.from("trades")
    .select("id, trade_no, trade_type, quantity, status, lots(lot_no, items(name)), buyer:buyer_id(code, name)")
    .eq("business_date", d).neq("status", "cancelled").order("trade_no"));
  const ids = trades.map((t) => t.id);
  const deliveries = ids.length
    ? must(await db.from("deliveries").select("*, who:delivered_by(full_name)").in("trade_id", ids).order("delivered_at"))
    : [];
  const rows = trades.map((t) => {
    const ds = deliveries.filter((x) => x.trade_id === t.id);
    const done = ds.filter((x) => x.kind !== "return").reduce((s, x) => s + Number(x.quantity), 0);
    const exceptions = ds.filter((x) => x.kind !== "normal").length;
    const state = done === 0 ? "waiting" : done < Number(t.quantity) ? "partial" : exceptions ? "exception" : "done";
    return { ...t, delivered: done, remaining: Number(t.quantity) - done, count: ds.length, state, deliveries: ds };
  });
  return { businessDate: d, rows };
});

// SCR-502 / SCR-503 record one delivery (normal, shortage, return)
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "DELIVERY");
  const b = await body(req);
  const kind = String(b.kind ?? "normal");
  if (!["normal", "shortage", "return"].includes(kind)) throw { message: "VALIDATION: loại giao hàng không hợp lệ" };
  return must(await ctx.db.rpc("record_delivery", {
    p_trade: num(b.trade_id, "取引"),
    p_qty: num(b.quantity, "数量"),
    p_kind: kind,
    p_note: text(b.note, "理由", kind !== "normal"),
  }));
});
