"use client";
import { use, useState } from "react";
import { A, Alert, Badge, Button, Card, Field, inputCls, Loading, PageHeader, Table, Td, api, tone, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { CORR_STATUS, TRADE_TYPE, dt, kg, yen } from "@/lib/labels";

type D = {
  correction: {
    id: number; status: string; reason: string; before_qty: number; before_price: number; after_qty: number; after_price: number;
    requested_at: string; decided_at: string | null; decision_note: string | null;
    trades: { id: number; trade_no: string; business_date: string; trade_type: string; amount: number; buyer: { code: string; name: string }; lots: { lot_no: string; items: { name: string } } };
    req: { full_name: string } | null; dec: { full_name: string } | null;
  };
  dayLocked: boolean;
  isRequester: boolean;
  adjustments: { id: number; kind: string; quantity: number; amount: number; applied_business_date: string }[];
};

export default function CorrectionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<D>(`/api/corrections/${id}`);
  const can = useCan();
  const act = useAction();
  const [note, setNote] = useState("");
  if (!data) return <Loading error={error} />;
  const c = data.correction;
  const before = Math.round(c.before_qty * c.before_price);
  const after = Math.round(c.after_qty * c.after_price);

  const decide = async (approve: boolean) => {
    if (await act.run(() => api(`/api/corrections/${id}/decide`, { body: { approve, note } }), approve ? "承認しました" : "却下しました")) reload();
  };

  return (
    <>
      <PageHeader id="SCR-403" title="訂正申請 詳細・承認" sub={`取引 ${c.trades.trade_no}（業務日 ${c.trades.business_date}）`} actions={<A href="/corrections">← 一覧へ</A>} />
      {act.node}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="訂正内容（前 → 後）">
          <Table head={["", "数量", "単価", "金額"]}>
            <tr><Td className="text-slate-500">訂正前</Td><Td>{kg(c.before_qty)}</Td><Td>{yen(c.before_price)}</Td><Td>{yen(before)}</Td></tr>
            <tr className="font-semibold"><Td className="text-slate-500">訂正後</Td><Td>{kg(c.after_qty)}</Td><Td>{yen(c.after_price)}</Td><Td>{yen(after)}</Td></tr>
            <tr><Td className="text-slate-500">差額</Td><Td>{kg(c.after_qty - c.before_qty)}</Td><Td></Td><Td className={after - before < 0 ? "text-rose-700" : "text-emerald-700"}>{yen(after - before)}</Td></tr>
          </Table>
          <dl className="mt-3 grid grid-cols-3 gap-y-2 text-sm">
            <dt className="text-slate-500">取引</dt><dd className="col-span-2"><A href={`/trades/${c.trades.id}`}>{c.trades.trade_no}</A>（{TRADE_TYPE[c.trades.trade_type]}）{c.trades.lots.items.name}</dd>
            <dt className="text-slate-500">買受人</dt><dd className="col-span-2">{c.trades.buyer.code} {c.trades.buyer.name}</dd>
            <dt className="text-slate-500">理由</dt><dd className="col-span-2">{c.reason}</dd>
            <dt className="text-slate-500">申請者</dt><dd className="col-span-2">{c.req?.full_name} {dt(c.requested_at)}</dd>
            <dt className="text-slate-500">状態</dt><dd className="col-span-2"><Badge tone={tone.corr(c.status)}>{CORR_STATUS[c.status]}</Badge></dd>
            {c.dec && (<><dt className="text-slate-500">判定者</dt><dd className="col-span-2">{c.dec.full_name} {dt(c.decided_at)}　{c.decision_note}</dd></>)}
          </dl>
        </Card>

        <Card title="承認時の処理">
          {data.dayLocked ? (
            <Alert kind="info">業務日 {c.trades.business_date} はロック済み → 元の取引は変更せず、現在の業務日に「反対（reverse）」と「差分（delta）」を作成します（BR-CLOSE-01）。</Alert>
          ) : (
            <Alert kind="info">業務日は未ロック → 取引を訂正後の値に更新し、訂正前の値は本申請に残ります。</Alert>
          )}
          {data.adjustments.length > 0 && (
            <Table head={["区分", "数量", "金額", "計上業務日"]}>
              {data.adjustments.map((a) => (
                <tr key={a.id}>
                  <Td>{a.kind === "reverse" ? "反対" : "差分"}</Td>
                  <Td>{kg(a.quantity)}</Td>
                  <Td>{yen(a.amount)}</Td>
                  <Td>{a.applied_business_date}</Td>
                </tr>
              ))}
            </Table>
          )}
          {c.status === "pending" && can("SETTLEMENT") && (
            <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3">
              {data.isRequester && <p className="text-sm font-semibold text-rose-700">※ 申請者本人は承認できません（別の照合担当でログインしてください）</p>}
              <Field label="コメント（却下時は必須）">
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <div className="flex gap-2">
                <Button onClick={() => decide(true)} disabled={act.busy}>承認</Button>
                <Button tone="danger" onClick={() => decide(false)} disabled={act.busy}>却下</Button>
              </div>
            </div>
          )}
          {c.status === "pending" && !can("SETTLEMENT") && <p className="text-sm text-slate-400">承認は照合（SETTLEMENT）ロールが行います。</p>}
        </Card>
      </div>
    </>
  );
}
