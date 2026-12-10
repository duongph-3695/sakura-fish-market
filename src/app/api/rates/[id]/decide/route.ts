import { body, handler, must, requireRoles } from "@/lib/api";

// SCR-803 approve / reject (approver ≠ drafter, max 4 approved changes a year)
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "RULE_ADMIN", "SETTLEMENT");
  const b = await body<{ approve: boolean }>(req);
  return must(await ctx.db.rpc("decide_rate_version", { p_id: Number(id), p_approve: b.approve === true }));
});
