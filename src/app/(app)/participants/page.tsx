"use client";
import { useState } from "react";
import { A, Badge, Card, inputCls, Loading, PageHeader, Table, Td, tone, useApi } from "@/components/ui";
import { useSession } from "@/components/shell";
import { BASIS, KIND, P_STATUS, yen } from "@/lib/labels";

type P = { id: number; code: string; name: string; kind: string; basis_type: string; basis_no: string; valid_to: string; status: string; credit_limit: number | null };

export default function Participants() {
  const { businessDate } = useSession();
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const { data, error } = useApi<P[]>(`/api/participants?kind=${kind}&status=${status}`);
  const soon = (d: string) => (new Date(d).getTime() - new Date(businessDate).getTime()) / 86400000 <= 45;

  return (
    <>
      <PageHeader id="SCR-101" title="参加者一覧" sub="4 区分の参加者は根拠がそれぞれ異なります：卸売業者＝市場登録、仲卸＝許可、売買参加者＝承認、買出人＝取引場所登録。" />
      <Card>
        <div className="mb-3 flex flex-wrap gap-3">
          <select className={inputCls + " w-44"} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">全区分</option>
            {Object.entries(KIND).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
          <select className={inputCls + " w-44"} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">全状態</option>
            {Object.entries(P_STATUS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["コード", "名称", "区分", "根拠", "番号", "有効期限", "参加上限/日", "状態"]} empty={!data.length}>
            {data.map((p) => (
              <tr key={p.id}>
                <Td><A href={`/participants/${p.id}`}>{p.code}</A></Td>
                <Td>{p.name}</Td>
                <Td>{KIND[p.kind]}</Td>
                <Td><Badge tone="violet">{BASIS[p.basis_type]}</Badge></Td>
                <Td>{p.basis_no}</Td>
                <Td>{p.valid_to}{p.status === "active" && soon(p.valid_to) && <> <Badge tone="amber">期限間近</Badge></>}</Td>
                <Td className="text-right">{p.credit_limit ? yen(p.credit_limit) : "-"}</Td>
                <Td><Badge tone={tone.p(p.status)}>{P_STATUS[p.status]}</Badge></Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
