import { handler, must } from "@/lib/api";

// SCR-101 participant list (filter by kind / status)
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  let query = db.from("participants").select("*").order("code");
  if (q.get("kind")) query = query.eq("kind", q.get("kind")!);
  if (q.get("status")) query = query.eq("status", q.get("status")!);
  return must(await query);
});
