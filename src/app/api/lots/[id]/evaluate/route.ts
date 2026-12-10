import { body, handler, must, requireRoles, text } from "@/lib/api";

// SCR-204 record the judge's visual evaluation (the system only stores it)
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "JUDGE");
  const b = await body(req);
  return must(await ctx.db.rpc("evaluate_lot", {
    p_lot: Number(id),
    p_grade: text(b.grade, "等級"),
    p_note: text(b.note, "所見", false),
  }));
});
