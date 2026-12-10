import { handler, must } from "@/lib/api";

// SCR-102 participant detail: basis, history, recent trades
export const GET = handler<{ id: string }>(async ({ db }, _req, { id }) => {
  const [p, history, trades] = await Promise.all([
    db.from("participants").select("*").eq("id", id).single(),
    db.from("participant_status_history").select("*, profiles:changed_by(full_name)").eq("participant_id", id).order("changed_at", { ascending: false }),
    db.from("trades").select("id, trade_no, business_date, trade_type, quantity, unit_price, amount, status")
      .eq("buyer_id", id).order("confirmed_at", { ascending: false }).limit(20),
  ]);
  return { participant: must(p), history: must(history), trades: must(trades) };
});
