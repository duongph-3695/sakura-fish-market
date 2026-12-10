"use client";
import { useState } from "react";
import { Badge, Card, inputCls, Loading, PageHeader, Table, Td, useApi } from "@/components/ui";
import { useSession } from "@/components/shell";
import { TRADE_TYPE, kg, yen } from "@/lib/labels";

type Row = { item: string; type: string; count: number; qty: number; amount: number };

export default function Reports() {
  const { businessDate } = useSession();
  const [date, setDate] = useState(businessDate);
  const { data, error } = useApi<{ businessDate: string; rows: Row[] }>(`/api/reports/daily?date=${date}`);
  const total = (data?.rows ?? []).reduce((s, r) => ({ count: s.count + r.count, qty: s.qty + r.qty, amount: s.amount + r.amount }), { count: 0, qty: 0, amount: 0 });

  return (
    <>
      <PageHeader id="SCR-902 (RPT-01)" title="日次取引集計" sub="品目 × 取引種別の集計。CSV は Excel でそのまま開けます（BOM 付き UTF-8）。他の 11 帳票はプロトタイプ対象外。"
        actions={<a href={`/api/reports/daily?date=${date}&format=csv`} className="rounded bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800">CSV 出力</a>}
      />
      <Card>
        <input type="date" className={inputCls + " mb-3 w-44"} value={date} onChange={(e) => setDate(e.target.value)} />
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["品目", "取引種別", "件数", "数量", "金額"]} empty={!data.rows.length}>
            {data.rows.map((r) => (
              <tr key={r.item + r.type}>
                <Td>{r.item}</Td>
                <Td><Badge tone={r.type === "seri" ? "amber" : "blue"}>{TRADE_TYPE[r.type]}</Badge></Td>
                <Td className="text-right">{r.count}</Td>
                <Td className="text-right">{kg(r.qty)}</Td>
                <Td className="text-right">{yen(r.amount)}</Td>
              </tr>
            ))}
            {data.rows.length > 0 && (
              <tr className="bg-slate-50 font-bold">
                <Td>合計</Td><Td></Td>
                <Td className="text-right">{total.count}</Td>
                <Td className="text-right">{kg(total.qty)}</Td>
                <Td className="text-right">{yen(total.amount)}</Td>
              </tr>
            )}
          </Table>
        )}
      </Card>
    </>
  );
}
