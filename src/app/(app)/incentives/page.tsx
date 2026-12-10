"use client";
import { useState } from "react";
import { Alert, Badge, Button, Card, inputCls, Loading, PageHeader, Table, Td, api, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { KIND, dt, yen } from "@/lib/labels";

type Pay = { id: number; amount: number; due_date: string; paid_date: string | null; participants: { code: string; name: string; kind: string } };
type Res = {
  id: number; eligible_amount: number; overdue_amount: number; rate_percent: number; incentive: number; calculated_at: string;
  participants: { code: string; name: string; kind: string }; rate_versions: { version_no: string } | null;
};

export default function Incentives() {
  const can = useCan();
  const [period, setPeriod] = useState("2026-11");
  const { data, error, reload } = useApi<{ periods: string[]; payments: Pay[]; results: Res[] }>(`/api/incentives?period=${period}`);
  const act = useAction();
  if (!data) return <Loading error={error} />;
  const calc = async () => {
    if (await act.run(() => api("/api/incentives", { body: { period } }), `${period} の完納奨励金を計算しました`)) reload();
  };
  const total = data.results.reduce((s, r) => s + Number(r.incentive), 0);

  return (
    <>
      <PageHeader id="SCR-701 / SCR-702 / SCR-703" title="完納奨励金" sub="期限内に入金された金額 × 料率 × 110/100 を円未満切り捨て。猶予期間なし、期限超過分は 0（BR-INC-01）。" />
      {act.node}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select className={inputCls + " w-40"} value={period} onChange={(e) => setPeriod(e.target.value)}>
          {data.periods.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {can("SETTLEMENT") && <Button onClick={calc} disabled={act.busy}>{data.results.length ? "再計算" : "計算実行"}</Button>}
        <span className="text-xs text-slate-500">料率は「期末日時点で有効な承認済み版」を自動適用します。</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`入金実績（${period} 分）`}>
          <Table head={["参加者", "請求額", "期限", "入金日", "判定"]} empty={!data.payments.length}>
            {data.payments.map((p) => {
              const ontime = p.paid_date && p.paid_date <= p.due_date;
              return (
                <tr key={p.id}>
                  <Td>{p.participants.code} {p.participants.name}</Td>
                  <Td className="text-right">{yen(p.amount)}</Td>
                  <Td>{p.due_date}</Td>
                  <Td>{p.paid_date ?? "未入金"}</Td>
                  <Td><Badge tone={ontime ? "green" : "red"}>{ontime ? "期限内" : p.paid_date ? "期限超過" : "未入金"}</Badge></Td>
                </tr>
              );
            })}
          </Table>
          <p className="mt-2 text-xs text-slate-400">入金データの取込（会計連携 CSV）はモック：シードデータで代替。</p>
        </Card>

        <Card title={`奨励金 計算結果（合計 ${yen(total)}）`}>
          {!data.results.length ? (
            <Alert kind="info">この期間はまだ計算されていません。「計算実行」を押してください。</Alert>
          ) : (
            <>
              <Table head={["参加者", "区分", "対象額（期限内）", "対象外", "料率", "奨励金"]}>
                {data.results.map((r) => (
                  <tr key={r.id}>
                    <Td>{r.participants.code} {r.participants.name}</Td>
                    <Td>{KIND[r.participants.kind]}</Td>
                    <Td className="text-right">{yen(r.eligible_amount)}</Td>
                    <Td className="text-right text-rose-700">{Number(r.overdue_amount) ? yen(r.overdue_amount) : "-"}</Td>
                    <Td>{r.rate_versions?.version_no} {Number(r.rate_percent)}%</Td>
                    <Td className="text-right font-bold">{yen(r.incentive)}</Td>
                  </tr>
                ))}
              </Table>
              <p className="mt-2 text-xs text-slate-500">
                計算式：floor(対象額 × 料率 ÷ 100 × 110 ÷ 100)。対象額が版の最低額未満なら 0。計算日時 {dt(data.results[0].calculated_at)}
              </p>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
