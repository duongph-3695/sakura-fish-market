import { body, handler, must, num, requireRoles, text } from "@/lib/api";

// SCR-801 rate versions
export const GET = handler(async ({ db, userId }) => {
  const rows = must(await db.from("rate_versions")
    .select("*, drafter:drafted_by(full_name), approver:approved_by(full_name)")
    .order("effective_from", { ascending: false }));
  return { rows, userId };
});

// SCR-802 draft a new version (future effective date)
export const POST = handler(async (ctx, req) => {
  requireRoles(ctx, "RULE_ADMIN");
  const b = await body(req);
  return must(await ctx.db.rpc("draft_rate_version", {
    p_rate: num(b.rate_percent, "料率"),
    p_min: Number(b.min_eligible_amount ?? 0),
    p_from: text(b.effective_from, "適用開始日"),
    p_note: text(b.note, "備考", false),
  }));
});
