import { body, handler, must, num, requireRoles, text } from "@/lib/api";

// SCR-202 lot list by business day
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  const d = q.get("date") || (must(await db.rpc("current_business_date")) as string);
  let query = db.from("lots")
    .select("*, items(name, unit), wholesaler:wholesaler_id(code, name)")
    .eq("business_date", d).order("lot_no");
  if (q.get("status")) query = query.eq("status", q.get("status")!);
  if (q.get("sellable")) query = query.eq("status", "evaluated").gt("available_qty", 0);
  return { businessDate: d, lots: must(await query) };
});

// SCR-201 lot intake (on the current open business day)
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "INTAKE");
  const b = await body(req);
  return must(await ctx.db.rpc("create_lot", {
    p_wholesaler: num(b.wholesaler_id, "卸売業者"),
    p_item: num(b.item_id, "品目"),
    p_qty: num(b.quantity, "数量"),
    p_vessel: text(b.vessel, "船名", false),
    p_origin: text(b.origin, "産地", false),
  }));
});
