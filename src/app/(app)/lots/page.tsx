"use client";
import { useState } from "react";
import { A, Badge, Card, inputCls, Loading, PageHeader, Table, Td, tone, useApi } from "@/components/ui";
import { useSession } from "@/components/shell";
import { kg, LOT_STATUS } from "@/lib/labels";

type Lot = {
  id: number; lot_no: string; quantity: number; available_qty: number; status: string; grade: string | null;
  vessel: string | null; items: { name: string }; wholesaler: { code: string; name: string };
};

export default function Lots() {
  const { businessDate } = useSession();
  const [date, setDate] = useState(businessDate);
  const [status, setStatus] = useState("");
  const { data, error } = useApi<{ businessDate: string; lots: Lot[] }>(`/api/lots?date=${date}&status=${status}`);

  return (
    <>
      <PageHeader id="SCR-202" title="ロット一覧" sub="業務日ごとのロット。未評価のロットは目利き結果を登録するまで取引できません。" />
      <Card>
        <div className="mb-3 flex flex-wrap gap-3">
          <input type="date" className={inputCls + " w-44"} value={date} onChange={(e) => setDate(e.target.value)} />
          <select className={inputCls + " w-48"} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">全ステータス</option>
            {Object.entries(LOT_STATUS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["ロット番号", "品目", "卸売業者", "船名", "数量", "残数量", "等級", "状態"]} empty={!data.lots.length}>
            {data.lots.map((l) => (
              <tr key={l.id}>
                <Td><A href={`/lots/${l.id}`}>{l.lot_no}</A></Td>
                <Td>{l.items.name}</Td>
                <Td>{l.wholesaler.name}</Td>
                <Td>{l.vessel}</Td>
                <Td className="text-right">{kg(l.quantity)}</Td>
                <Td className="text-right font-semibold">{kg(l.available_qty)}</Td>
                <Td>{l.grade ?? "-"}</Td>
                <Td><Badge tone={tone.lot(l.status)}>{LOT_STATUS[l.status]}</Badge></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
