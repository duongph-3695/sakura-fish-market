import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type Ctx = { db: SupabaseClient; userId: string; roles: string[] };

// Wraps a route handler: resolves the user, maps database errors to HTTP errors.
export function handler<P = Record<string, string>>(
  fn: (ctx: Ctx, req: Request, params: P) => Promise<unknown>,
) {
  return async (req: Request, context: { params: Promise<P> }) => {
    const db = await createClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return NextResponse.json({ error: "UNAUTHENTICATED: cần đăng nhập" }, { status: 401 });
    const { data: profile } = await db.from("profiles").select("roles, active").eq("id", user.id).single();
    if (!profile?.active) return NextResponse.json({ error: "ACCOUNT_DISABLED: tài khoản đã bị dừng" }, { status: 403 });
    try {
      const result = await fn({ db, userId: user.id, roles: profile.roles }, req, await (context?.params ?? ({} as Promise<P>)));
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (e) {
      const err = e as { message?: string; code?: string };
      const status = err.code === "42501" || err.message?.startsWith("PERMISSION_DENIED") ? 403 : 400;
      return NextResponse.json({ error: err.message ?? "UNKNOWN_ERROR" }, { status });
    }
  };
}

// Throws the Supabase error so `handler` turns it into a JSON error response.
export function must<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) throw res.error;
  return (res.data ?? []) as NonNullable<T>;
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw { message: "INVALID_JSON: dữ liệu gửi lên không hợp lệ" };
  }
}

export function requireRoles(ctx: Ctx, ...roles: string[]) {
  if (!ctx.roles.some((r) => roles.includes(r))) {
    throw { message: `PERMISSION_DENIED: cần vai trò ${roles.join(" / ")}`, code: "42501" };
  }
}

export function num(v: unknown, field: string): number {
  const n = Number(v);
  if (v === "" || v === null || v === undefined || !Number.isFinite(n) || n <= 0) {
    throw { message: `VALIDATION: ${field} phải là số > 0` };
  }
  return n;
}

export function text(v: unknown, field: string, required = true): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw { message: `VALIDATION: ${field} là bắt buộc` };
  return s || null;
}
