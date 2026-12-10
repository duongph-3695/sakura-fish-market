import { handler, must } from "@/lib/api";

// SCR-303 trade detail: deliveries, corrections, reverse/delta adjustments, audit trail
export const GET = handler<{ id: string }>(async ({ db }, _req, { id }) => {
  const trade = must(await db.from("trades")
    .select("*, lots(id, lot_no, items(name)), buyer:buyer_id(id, code, name, kind), confirmer:confirmed_by(full_name)")
    .eq("id", id).single());
  const [deliveries, corrections, adjustments, audit, day] = await Promise.all([
    db.from("deliveries").select("*, who:delivered_by(full_name)").eq("trade_id", id).order("delivered_at"),
    db.from("correction_requests").select("*, req:requested_by(full_name), dec:decided_by(full_name)").eq("trade_id", id).order("requested_at"),
    db.from("trade_adjustments").select("*").eq("trade_id", id).order("id"),
    db.from("audit_logs").select("*").eq("entity", "trade").eq("entity_id", trade.trade_no).order("at"),
    db.from("business_days").select("status").eq("business_date", trade.business_date).single(),
  ]);
  return {
    trade,
    dayLocked: must(day)?.status === "locked",
    deliveries: must(deliveries),
    corrections: must(corrections),
    adjustments: must(adjustments),
    audit: must(audit),
  };
});
