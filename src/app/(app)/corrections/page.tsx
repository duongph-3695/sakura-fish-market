"use client";
import { useState } from "react";
import { A, Badge, Card, inputCls, Loading, PageHeader, Table, Td, tone, useApi } from "@/components/ui";
import { CORR_STATUS, dt, kg, yen } from "@/lib/labels";

type C = {
  id: number; status: string; reason: string; before_qty: number; before_price: number; after_qty: number; after_price: number; requested_at: string;
  trades: { id: number; trade_no: string; business_date: string }; req: { full_name: string } | null; dec: { full_name: string } | null;
};

export default function Corrections() {
  const [status, setStatus] = useState("pending");
  const { data, error } = useApi<C[]>(`/api/corrections?status=${status}`);
  return (
    <>
      <PageHeader id="SCR-402" title="訂正申請一覧" sub="確定後の修正はすべて申請 → 承認（申請者とは別の照合担当）で行います。" />
      <Card>
        <select className={inputCls + " mb-3 w-44"} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">全件</option>
          {Object.entries(CORR_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["申請日時", "取引", "業務日", "訂正前", "訂正後", "理由", "申請者", "状態"]} empty={!data.length}>
            {data.map((c) => (
              <tr key={c.id}>
                <Td><A href={`/corrections/${c.id}`}>{dt(c.requested_at)}</A></Td>
                <Td>{c.trades.trade_no}</Td>
                <Td>{c.trades.business_date}</Td>
                <Td>{kg(c.before_qty)} × {yen(c.before_price)}</Td>
                <Td className="font-semibold">{kg(c.after_qty)} × {yen(c.after_price)}</Td>
                <Td className="max-w-xs truncate">{c.reason}</Td>
                <Td>{c.req?.full_name}</Td>
                <Td><Badge tone={tone.corr(c.status)}>{CORR_STATUS[c.status]}</Badge></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
