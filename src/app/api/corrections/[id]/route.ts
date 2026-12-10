import { handler, must } from "@/lib/api";

// SCR-403 correction detail: before/after, whether the trade's day is locked (→ reverse/delta)
export const GET = handler<{ id: string }>(async ({ db, userId }, _req, { id }) => {
  const c = must(await db.from("correction_requests")
    .select("*, trades(id, trade_no, business_date, trade_type, amount, status, buyer:buyer_id(code, name), lots(lot_no, items(name))), req:requested_by(id, full_name), dec:decided_by(full_name)")
    .eq("id", id).single());
  const [day, adjustments] = await Promise.all([
    db.from("business_days").select("status").eq("business_date", c.trades.business_date).single(),
    db.from("trade_adjustments").select("*").eq("correction_id", id).order("id"),
  ]);
  return {
    correction: c,
    dayLocked: must(day)?.status === "locked",
    adjustments: must(adjustments),
    isRequester: c.requested_by === userId,
  };
});
