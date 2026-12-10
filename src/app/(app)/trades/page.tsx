"use client";
import { useState } from "react";
import { A, Badge, Card, inputCls, Loading, PageHeader, Table, Td, tone, useApi } from "@/components/ui";
import { useSession } from "@/components/shell";
import { dt, kg, TRADE_STATUS, TRADE_TYPE, yen } from "@/lib/labels";

type Trade = {
  id: number; trade_no: string; trade_type: string; quantity: number; unit_price: number; amount: number; status: string; confirmed_at: string;
  lots: { lot_no: string; items: { name: string } }; buyer: { code: string; name: string };
};

export default function Trades() {
  const { businessDate } = useSession();
  const [date, setDate] = useState(businessDate);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const { data, error } = useApi<{ trades: Trade[] }>(`/api/trades?date=${date}&type=${type}&status=${status}`);
  const total = data?.trades.filter((t) => t.status !== "cancelled").reduce((s, t) => s + Number(t.amount), 0) ?? 0;

  return (
    <>
      <PageHeader id="SCR-302" title="取引一覧" sub="相対取引とせりの確定済み取引。行をクリックすると詳細・訂正申請へ。" />
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <input type="date" className={inputCls + " w-44"} value={date} onChange={(e) => setDate(e.target.value)} />
          <select className={inputCls + " w-36"} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">全種別</option>
            <option value="aitai">相対取引</option>
            <option value="seri">せり</option>
          </select>
          <select className={inputCls + " w-44"} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">全状態</option>
            {Object.entries(TRADE_STATUS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <span className="ml-auto text-sm text-slate-600">{data?.trades.length ?? 0} 件　合計 <b>{yen(total)}</b></span>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["取引番号", "種別", "ロット", "品目", "買受人", "数量", "単価", "金額", "確定", "状態"]} empty={!data.trades.length}>
            {data.trades.map((t) => (
              <tr key={t.id} className={t.status === "cancelled" ? "text-slate-400 line-through" : ""}>
                <Td><A href={`/trades/${t.id}`}>{t.trade_no}</A></Td>
                <Td><Badge tone={t.trade_type === "seri" ? "amber" : "blue"}>{TRADE_TYPE[t.trade_type]}</Badge></Td>
                <Td>{t.lots.lot_no}</Td>
                <Td>{t.lots.items.name}</Td>
                <Td>{t.buyer.code} {t.buyer.name}</Td>
                <Td className="text-right">{kg(t.quantity)}</Td>
                <Td className="text-right">{yen(t.unit_price)}</Td>
                <Td className="text-right">{yen(t.amount)}</Td>
                <Td>{dt(t.confirmed_at)}</Td>
                <Td><Badge tone={tone.trade(t.status)}>{TRADE_STATUS[t.status]}</Badge></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
