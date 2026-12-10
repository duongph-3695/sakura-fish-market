"use client";
import { useState } from "react";
import { Badge, Card, inputCls, Loading, PageHeader, Table, Td, useApi } from "@/components/ui";
import { dt } from "@/lib/labels";

type L = { id: number; at: string; actor_email: string | null; action: string; entity: string; entity_id: string | null; detail: Record<string, unknown> };
const ACTIONS = ["TRADE_CONFIRM", "TRADE_CANCEL", "LOT_CREATE", "LOT_EVALUATE", "CORRECTION_REQUEST", "CORRECTION_APPROVE", "CORRECTION_REJECT",
  "DELIVERY_RECORD", "DAY_LOCK", "DAY_UNLOCK", "PARTICIPANT_STATUS", "RATE_DRAFT", "RATE_APPROVE", "INCENTIVE_CALC", "ROLE_CHANGE"];

export default function Audit() {
  const [q, setQ] = useState("");
  const [kw, setKw] = useState("");
  const [action, setAction] = useState("");
  const { data, error } = useApi<L[]>(`/api/audit?q=${encodeURIComponent(kw)}&action=${action}`);

  return (
    <>
      <PageHeader id="SCR-1104" title="監査ログ検索" sub="業務上の重要操作はすべてデータベース関数の中で記録されます（画面からは改ざん不可）。最新 200 件。" />
      <Card>
        <form className="mb-3 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setKw(q); }}>
          <input className={inputCls + " w-64"} placeholder="取引番号・ロット番号・メール" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={inputCls + " w-56"} value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">全操作</option>
            {ACTIONS.map((a) => (<option key={a} value={a}>{a}</option>))}
          </select>
          <button className="rounded border border-slate-300 px-4 text-sm">検索</button>
        </form>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["日時", "操作", "対象", "実行者", "内容"]} empty={!data.length}>
            {data.map((l) => (
              <tr key={l.id}>
                <Td>{dt(l.at)}</Td>
                <Td><Badge>{l.action}</Badge></Td>
                <Td>{l.entity} {l.entity_id}</Td>
                <Td>{l.actor_email}</Td>
                <Td className="max-w-md truncate font-mono text-xs">{JSON.stringify(l.detail)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
