import { body, handler, must, requireRoles } from "@/lib/api";
import { ROLES } from "@/lib/labels";

// SCR-1102 change roles / stop or reopen an account (audited)
export const POST = handler<{ id: string }>(async (ctx, req, { id }) => {
  requireRoles(ctx, "SYS_ADMIN");
  const b = await body<{ roles: string[]; active: boolean }>(req);
  const roles = (b.roles ?? []).filter((r) => r in ROLES);
  // the shared demo accounts must keep working for reviewers until LAB-6
  const { data: target } = await ctx.db.from("profiles").select("email").eq("id", id).single();
  if (target?.email?.endsWith("@sakura-demo.example.com")) {
    throw { message: "PROTECTED_ACCOUNT: tài khoản demo dùng chung được bảo vệ, không đổi quyền/dừng được (tránh làm hỏng demo cho người review)" };
  }
  if (id === ctx.userId && (!roles.includes("SYS_ADMIN") || b.active === false)) {
    throw { message: "SELF_LOCKOUT: không thể tự gỡ quyền SYS_ADMIN hoặc dừng tài khoản của chính mình" };
  }
  return must(await ctx.db.rpc("set_user_roles", { p_user: id, p_roles: roles, p_active: b.active !== false }));
});
