import { body, handler, must, requireRoles, text } from "@/lib/api";

// SCR-403 approve / reject (approver must differ from requester — enforced in DB)
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "SETTLEMENT");
  const b = await body<{ approve: boolean; note?: string }>(req);
  return must(await ctx.db.rpc("decide_correction", {
    p_id: Number(id),
    p_approve: b.approve === true,
    p_note: text(b.note, "コメント", b.approve !== true),
  }));
});
