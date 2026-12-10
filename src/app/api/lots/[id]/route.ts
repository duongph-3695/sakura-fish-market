import { handler, must } from "@/lib/api";

// SCR-203 lot detail with its trades
export const GET = handler<{ id: string }>(async ({ db }, _req, { id }) => {
  const [lot, trades] = await Promise.all([
    db.from("lots")
      .select("*, items(name, unit), wholesaler:wholesaler_id(code, name), evaluator:evaluated_by(full_name), creator:created_by(full_name)")
      .eq("id", id).single(),
    db.from("trades").select("id, trade_no, trade_type, quantity, unit_price, amount, status, buyer:buyer_id(code, name)")
      .eq("lot_id", id).order("id"),
  ]);
  return { lot: must(lot), trades: must(trades) };
});
