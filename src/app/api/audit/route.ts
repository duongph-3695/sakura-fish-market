import { handler, must } from "@/lib/api";

// SCR-1104 audit log search by entity id / action / actor
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  let query = db.from("audit_logs").select("*").order("at", { ascending: false }).limit(200);
  const kw = q.get("q")?.trim();
  if (kw) query = query.or(`entity_id.ilike.%${kw.replace(/[,()%]/g, "")}%,actor_email.ilike.%${kw.replace(/[,()%]/g, "")}%`);
  if (q.get("action")) query = query.eq("action", q.get("action")!);
  return must(await query);
});
