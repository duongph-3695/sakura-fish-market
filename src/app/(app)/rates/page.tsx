"use client";
import { useState } from "react";
import { Badge, Button, Card, Field, inputCls, Loading, PageHeader, Table, Td, api, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { RATE_STATUS, dt, yen } from "@/lib/labels";

type R = {
  id: number; version_no: string; rate_percent: number; min_eligible_amount: number; effective_from: string; status: string; note: string | null;
  drafted_by: string; drafted_at: string; approved_at: string | null; drafter: { full_name: string } | null; approver: { full_name: string } | null;
};

export default function Rates() {
  const can = useCan();
  const { data, error, reload } = useApi<{ rows: R[]; userId: string }>("/api/rates");
  const act = useAction();
  const [f, setF] = useState({ rate_percent: "", min_eligible_amount: "100000", effective_from: "", note: "" });
  if (!data) return <Loading error={error} />;
  const year = new Date().getFullYear();
  const approvedThisYear = (y: number) => data.rows.filter((r) => r.status === "approved" && r.effective_from.startsWith(String(y))).length;

  const draft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act.run(() => api("/api/rates", { body: f }), "新しい版を起票しました。起票者以外の承認が必要です。")) {
      setF({ ...f, rate_percent: "", note: "" });
      reload();
    }
  };
  const decide = async (id: number, approve: boolean) => {
    if (await act.run(() => api(`/api/rates/${id}/decide`, { body: { approve } }), approve ? "承認しました" : "却下しました")) reload();
  };

  return (
    <>
      <PageHeader id="SCR-801 / SCR-802 / SCR-803" title="料率版管理" sub="料率の変更は新しい版を起票 → 別の担当者が承認。適用開始日は未来日のみ、確定済みの計算には影響しません。年 4 回まで（GOV-RULE-01）。" />
      {act.node}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="料率版一覧" className="lg:col-span-2">
          <Table head={["版", "料率", "最低対象額", "適用開始", "状態", "起票", "承認", ""]} empty={!data.rows.length}>
            {data.rows.map((r) => (
              <tr key={r.id}>
                <Td className="font-bold">{r.version_no}</Td>
                <Td>{Number(r.rate_percent)}%</Td>
                <Td>{yen(r.min_eligible_amount)}</Td>
                <Td>{r.effective_from}</Td>
                <Td><Badge tone={r.status === "approved" ? "green" : r.status === "draft" ? "amber" : "red"}>{RATE_STATUS[r.status]}</Badge></Td>
                <Td className="text-xs">{r.drafter?.full_name}<br />{dt(r.drafted_at)}</Td>
                <Td className="text-xs">{r.approver?.full_name ?? "-"}<br />{r.approved_at ? dt(r.approved_at) : ""}</Td>
                <Td>
                  {r.status === "draft" && can("RULE_ADMIN", "SETTLEMENT") && (
                    r.drafted_by === data.userId ? (
                      <span className="text-xs text-slate-400">起票者は承認不可</span>
                    ) : (
                      <div className="flex gap-1">
                        <Button className="px-2 py-1 text-xs" onClick={() => decide(r.id, true)}>承認</Button>
                        <Button tone="danger" className="px-2 py-1 text-xs" onClick={() => decide(r.id, false)}>却下</Button>
                      </div>
                    )
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-xs text-slate-500">承認済みの変更回数：{year} 年 {approvedThisYear(year)} 回 ／ {year + 1} 年 {approvedThisYear(year + 1)} 回（上限 各 4 回）</p>
        </Card>

        {can("RULE_ADMIN") && (
          <Card title="新しい版を起票（SCR-802）">
            <form onSubmit={draft} className="grid gap-3">
              <Field label="料率 (%) *">
                <input required type="number" step="0.001" min="0.001" className={inputCls} value={f.rate_percent} onChange={(e) => setF({ ...f, rate_percent: e.target.value })} />
              </Field>
              <Field label="最低対象額 (円)">
                <input type="number" className={inputCls} value={f.min_eligible_amount} onChange={(e) => setF({ ...f, min_eligible_amount: e.target.value })} />
              </Field>
              <Field label="適用開始日 *（未来日）">
                <input required type="date" className={inputCls} value={f.effective_from} onChange={(e) => setF({ ...f, effective_from: e.target.value })} />
              </Field>
              <Field label="備考（業務規程の改定条項など）">
                <input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
              </Field>
              <Button disabled={act.busy}>起票</Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
