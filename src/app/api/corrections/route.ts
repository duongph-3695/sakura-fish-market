import { handler, must } from "@/lib/api";

// SCR-402 correction request list
export const GET = handler(async ({ db }, req) => {
  const status = new URL(req.url).searchParams.get("status");
  let query = db.from("correction_requests")
    .select("*, trades(id, trade_no, business_date, trade_type), req:requested_by(full_name), dec:decided_by(full_name)")
    .order("requested_at", { ascending: false });
  if (status) query = query.eq("status", status);
  return must(await query);
});
