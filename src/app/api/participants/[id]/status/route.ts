import { body, handler, must, requireRoles, text } from "@/lib/api";

// SCR-103 change qualification status (with reason, history, audit)
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "SETTLEMENT");
  const b = await body<{ status: string; reason: string }>(req);
  if (!["active", "suspended", "expired", "reexam"].includes(b.status)) throw { message: "VALIDATION: trạng thái không hợp lệ" };
  return must(await ctx.db.rpc("change_participant_status", { p_id: Number(id), p_status: b.status, p_reason: text(b.reason, "Lý do") }));
});
