"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ROLES } from "@/lib/labels";

type Profile = { email: string; full_name: string; roles: string[] };
const Ctx = createContext<{ roles: string[]; businessDate: string }>({ roles: [], businessDate: "" });
export const useSession = () => useContext(Ctx);
export const useCan = () => {
  const { roles } = useSession();
  return (...r: string[]) => roles.some((x) => r.includes(x));
};

// roles: menu shown only to these roles (undefined = all staff can view)
const NAV: { group: string; items: { href: string; label: string; roles?: string[] }[] }[] = [
  { group: "共通", items: [{ href: "/", label: "ホーム" }] },
  {
    group: "ロット",
    items: [
      { href: "/lots/new", label: "ロット受付", roles: ["INTAKE"] },
      { href: "/lots", label: "ロット一覧・評価" },
    ],
  },
  {
    group: "取引",
    items: [
      { href: "/trades/aitai", label: "相対取引入力", roles: ["TRADE"] },
      { href: "/trades/seri", label: "せり結果入力", roles: ["TRADE"] },
      { href: "/trades", label: "取引一覧" },
      { href: "/corrections", label: "訂正申請" },
    ],
  },
  { group: "引渡し", items: [{ href: "/deliveries", label: "引渡し状況・記録" }] },
  {
    group: "照合・締め",
    items: [
      { href: "/closing", label: "日次照合・業務日ロック" },
      { href: "/incentives", label: "完納奨励金" },
      { href: "/rates", label: "料率版管理" },
      { href: "/reports", label: "日次取引集計 (RPT-01)" },
    ],
  },
  { group: "参加者", items: [{ href: "/participants", label: "参加者管理" }] },
  {
    group: "管理",
    items: [
      { href: "/admin/accounts", label: "アカウント・権限", roles: ["SYS_ADMIN"] },
      { href: "/admin/audit", label: "監査ログ" },
    ],
  },
];

export default function Shell({ profile, businessDate, children }: { profile: Profile; businessDate: string; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const logout = async () => {
    await createClient().auth.signOut();
    window.location.href = "/login";
  };
  // highlight the most specific menu entry that matches the current path
  const best = NAV.flatMap((g) => g.items.map((i) => i.href))
    .filter((h) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/")))
    .sort((a, b) => b.length - a.length)[0];
  const active = (href: string) => href === best;

  return (
    <Ctx.Provider value={{ roles: profile.roles, businessDate }}>
      <div className="flex min-h-screen">
        <aside className={`fixed inset-y-0 left-0 z-40 w-60 overflow-y-auto bg-slate-900 text-slate-200 transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="border-b border-slate-700 px-4 py-4">
            <p className="text-sm font-bold text-white">桜水産市場</p>
            <p className="text-xs text-slate-400">運営支援システム（試作）</p>
          </div>
          <nav className="px-2 py-3 text-sm">
            {NAV.map((g) => {
              const items = g.items.filter((i) => !i.roles || i.roles.some((r) => profile.roles.includes(r)));
              if (!items.length) return null;
              return (
                <div key={g.group} className="mb-3">
                  <p className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-slate-500">{g.group}</p>
                  {items.map((i) => (
                    <Link
                      key={i.href}
                      href={i.href}
                      onClick={() => setOpen(false)}
                      className={`block rounded px-2 py-1.5 ${active(i.href) ? "bg-sky-700 text-white" : "hover:bg-slate-800"}`}
                    >
                      {i.label}
                    </Link>
                  ))}
                </div>
              );
            })}
          </nav>
        </aside>
        {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2">
            <div className="flex items-center gap-3">
              <button className="rounded border border-slate-300 px-2 py-1 text-sm lg:hidden" onClick={() => setOpen(true)}>
                ☰
              </button>
              <span className="rounded bg-sky-50 px-2 py-1 text-sm font-semibold text-sky-800 ring-1 ring-sky-200">
                業務日 {businessDate}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="hidden text-right sm:block">
                <p className="font-semibold text-slate-700">{profile.full_name}</p>
                <p className="text-xs text-slate-400">{profile.roles.map((r) => ROLES[r] ?? r).join(" / ")}</p>
              </div>
              <button onClick={logout} className="rounded border border-slate-300 px-3 py-1 text-slate-600 hover:bg-slate-50">
                ログアウト
              </button>
            </div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </Ctx.Provider>
  );
}
