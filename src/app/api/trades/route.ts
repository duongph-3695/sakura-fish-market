import { handler, must } from "@/lib/api";

// SCR-302 trade list (aitai + seri) by business day / type / status / buyer
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  const d = q.get("date") || (must(await db.rpc("current_business_date")) as string);
  let query = db.from("trades")
    .select("*, lots(lot_no, items(name)), buyer:buyer_id(code, name, kind)")
    .eq("business_date", d).order("trade_no");
  if (q.get("type")) query = query.eq("trade_type", q.get("type")!);
  if (q.get("status")) query = query.eq("status", q.get("status")!);
  if (q.get("buyer")) query = query.eq("buyer_id", q.get("buyer")!);
  return { businessDate: d, trades: must(await query) };
});
