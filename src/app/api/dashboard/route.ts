import { handler, must } from "@/lib/api";

// SCR-004 home: today's business day, pending work per role, aitai/seri split.
export const GET = handler(async ({ db }) => {
  const d = must(await db.rpc("current_business_date")) as string;
  const [lots, trades, pendingCorr, deliveries, soon, draftRates] = await Promise.all([
    db.from("lots").select("status, quantity, available_qty").eq("business_date", d),
    db.from("trades").select("id, trade_type, amount, quantity, status").eq("business_date", d).neq("status", "cancelled"),
    db.from("correction_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("deliveries").select("trade_id, quantity, kind"),
    db.from("participants").select("code, name, kind, valid_to, status")
      .eq("status", "active").lte("valid_to", new Date(new Date(d).getTime() + 45 * 86400000).toISOString().slice(0, 10))
      .order("valid_to"),
    db.from("rate_versions").select("id", { count: "exact", head: true }).eq("status", "draft"),
  ]);
  const t = must(trades) ?? [];
  const delivered = new Map<number, number>();
  for (const x of must(deliveries) ?? []) {
    if (x.kind !== "return") delivered.set(x.trade_id, (delivered.get(x.trade_id) ?? 0) + Number(x.quantity));
  }
  const sum = (arr: { amount: number }[]) => arr.reduce((s, x) => s + Number(x.amount), 0);
  const aitai = t.filter((x) => x.trade_type === "aitai");
  const seri = t.filter((x) => x.trade_type === "seri");
  const l = must(lots) ?? [];
  return {
    businessDate: d,
    lots: {
      total: l.length,
      unevaluated: l.filter((x) => x.status === "received").length,
      sellable: l.filter((x) => x.status === "evaluated" && Number(x.available_qty) > 0).length,
    },
    trades: {
      count: t.length,
      amount: sum(t),
      aitaiAmount: sum(aitai),
      seriAmount: sum(seri),
      aitaiCount: aitai.length,
      seriCount: seri.length,
    },
    pendingDeliveries: t.filter((x) => (delivered.get(x.id) ?? 0) < Number(x.quantity)).length,
    pendingCorrections: pendingCorr.count ?? 0,
    draftRates: draftRates.count ?? 0,
    expiringSoon: must(soon) ?? [],
  };
});
