import { handler, must } from "@/lib/api";

// SCR-601 daily reconciliation + SCR-602 lock status
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  const current = must(await db.rpc("current_business_date")) as string;
  const d = q.get("date") || current;
  const [days, trades, adjustments, pending] = await Promise.all([
    db.from("business_days").select("*, locker:locked_by(full_name)").order("business_date", { ascending: false }).limit(14),
    db.from("trades").select("id, trade_type, quantity, amount, status").eq("business_date", d),
    db.from("trade_adjustments").select("*, trades(trade_no, business_date)").eq("applied_business_date", d),
    db.from("correction_requests").select("id, trades!inner(business_date)").eq("status", "pending").eq("trades.business_date", d),
  ]);
  const t = must(trades);
  const live = t.filter((x) => x.status !== "cancelled");
  const ids = live.map((x) => x.id);
  const deliveries = ids.length ? must(await db.from("deliveries").select("trade_id, kind, quantity").in("trade_id", ids)) : [];
  const deliveredQty = deliveries.filter((x) => x.kind !== "return").reduce((s, x) => s + Number(x.quantity), 0);
  const tradedQty = live.reduce((s, x) => s + Number(x.quantity), 0);
  const adj = must(adjustments);
  const sumAmt = (arr: { amount: number }[]) => arr.reduce((s, x) => s + Number(x.amount), 0);
  return {
    businessDate: d,
    currentBusinessDate: current,
    days: must(days),
    summary: {
      tradeCount: live.length,
      cancelled: t.length - live.length,
      aitaiAmount: sumAmt(live.filter((x) => x.trade_type === "aitai")),
      seriAmount: sumAmt(live.filter((x) => x.trade_type === "seri")),
      tradedQty,
      deliveredQty,
      undeliveredQty: tradedQty - deliveredQty,
      exceptions: deliveries.filter((x) => x.kind !== "normal").length,
      adjustmentAmount: sumAmt(adj),
      pendingCorrections: must(pending).length,
    },
    adjustments: adj,
  };
});
