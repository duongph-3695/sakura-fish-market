import { handler, must } from "@/lib/api";

// SCR-902 / RPT-01 daily trade summary by item and trade type, with CSV export
export const GET = handler(async ({ db }, req) => {
  const q = new URL(req.url).searchParams;
  const d = q.get("date") || (must(await db.rpc("current_business_date")) as string);
  const trades = must(await db.from("trades")
    .select("trade_type, quantity, amount, status, lots(items(code, name))")
    .eq("business_date", d).neq("status", "cancelled"));

  type Row = { item: string; type: string; count: number; qty: number; amount: number };
  const map = new Map<string, Row>();
  for (const t of trades as unknown as { trade_type: string; quantity: number; amount: number; lots: { items: { name: string } } }[]) {
    const key = `${t.lots.items.name}|${t.trade_type}`;
    const r = map.get(key) ?? { item: t.lots.items.name, type: t.trade_type, count: 0, qty: 0, amount: 0 };
    r.count += 1;
    r.qty += Number(t.quantity);
    r.amount += Number(t.amount);
    map.set(key, r);
  }
  const rows = [...map.values()].sort((a, b) => a.item.localeCompare(b.item, "ja") || a.type.localeCompare(b.type));

  if (q.get("format") === "csv") {
    const label: Record<string, string> = { aitai: "相対取引", seri: "せり" };
    const lines = ["業務日,品目,取引種別,件数,数量(kg),金額(円)", ...rows.map((r) => [d, r.item, label[r.type], r.count, r.qty, r.amount].join(","))];
    // BOM so Excel opens the Japanese text correctly
    return new Response("﻿" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="RPT-01_${d}.csv"`,
      },
    });
  }
  return { businessDate: d, rows };
});
