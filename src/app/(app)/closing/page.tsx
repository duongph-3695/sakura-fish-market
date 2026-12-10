"use client";
import { useState } from "react";
import { A, Alert, Badge, Button, Card, Field, inputCls, Loading, Modal, PageHeader, Table, Td, api, useAction, useApi } from "@/components/ui";
import { useCan, useSession } from "@/components/shell";
import { dt, kg, yen } from "@/lib/labels";

type D = {
  businessDate: string;
  currentBusinessDate: string;
  days: { business_date: string; status: string; locked_at: string | null; unlock_reason: string | null; locker: { full_name: string } | null }[];
  summary: {
    tradeCount: number; cancelled: number; aitaiAmount: number; seriAmount: number; tradedQty: number; deliveredQty: number;
    undeliveredQty: number; exceptions: number; adjustmentAmount: number; pendingCorrections: number;
  };
  adjustments: { id: number; kind: string; quantity: number; amount: number; trades: { trade_no: string; business_date: string } }[];
};

function Row({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <span className={`font-semibold ${warn ? "text-rose-700" : ""}`}>{value}</span>
    </div>
  );
}

export default function Closing() {
  const { businessDate } = useSession();
  const can = useCan();
  const [date, setDate] = useState(businessDate);
  const { data, error, reload } = useApi<D>(`/api/closing?date=${date}`);
  const act = useAction();
  const [unlock, setUnlock] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  if (!data) return <Loading error={error} />;
  const s = data.summary;
  const day = data.days.find((d) => d.business_date === data.businessDate);

  const lock = async () => {
    if (!confirm(`業務日 ${data.businessDate} をロックします。ロック後は直接修正できず、訂正は反対/差分で計上されます。よろしいですか？`)) return;
    if (await act.run(() => api("/api/closing/lock", { body: { date: data.businessDate } }), `業務日 ${data.businessDate} をロックしました。翌営業日が開きました。`)) {
      // reload the whole app so the header shows the new business day
      setTimeout(() => (window.location.href = "/closing"), 1200);
    }
  };
  const doUnlock = async () => {
    if (await act.run(() => api("/api/closing/lock", { body: { date: unlock, unlock: true, reason } }), `業務日 ${unlock} のロックを解除しました`)) {
      setUnlock(null);
      reload();
    }
  };

  return (
    <>
      <PageHeader id="SCR-601 / SCR-602" title="日次照合・業務日ロック" sub="取引・引渡し・例外・調整を照合し、業務日をロックします。" />
      {!unlock && act.node}
      <div className="grid gap-4 md:grid-cols-5">
        <Card title="日次照合表" className="md:col-span-3">
          <div className="mb-3 flex items-center gap-3">
            <input type="date" className={inputCls + " w-44"} value={date} onChange={(e) => setDate(e.target.value)} />
            {day && <Badge tone={day.status === "locked" ? "slate" : "green"}>{day.status === "locked" ? "ロック済" : "オープン"}</Badge>}
          </div>
          <Row label="確定取引 件数（取消除く）" value={`${s.tradeCount} 件（取消 ${s.cancelled}）`} />
          <Row label="相対取引 金額" value={yen(s.aitaiAmount)} />
          <Row label="せり 金額" value={yen(s.seriAmount)} />
          <Row label="取引数量" value={kg(s.tradedQty)} />
          <Row label="引渡し済（不足確定を含む）" value={kg(s.deliveredQty)} />
          <Row label="未引渡し数量" value={kg(s.undeliveredQty)} warn={s.undeliveredQty > 0} />
          <Row label="引渡し例外（不足・返品）" value={`${s.exceptions} 件`} warn={s.exceptions > 0} />
          <Row label="本日計上の反対/差分（ロック後訂正）" value={yen(s.adjustmentAmount)} />
          <Row label="承認待ちの訂正申請" value={`${s.pendingCorrections} 件`} warn={s.pendingCorrections > 0} />

          {data.adjustments.length > 0 && (
            <div className="mt-3">
              <Table head={["区分", "元取引", "元業務日", "数量", "金額"]}>
                {data.adjustments.map((a) => (
                  <tr key={a.id}>
                    <Td>{a.kind === "reverse" ? "反対" : "差分"}</Td>
                    <Td>{a.trades.trade_no}</Td>
                    <Td>{a.trades.business_date}</Td>
                    <Td className="text-right">{kg(a.quantity)}</Td>
                    <Td className="text-right">{yen(a.amount)}</Td>
                  </tr>
                ))}
              </Table>
            </div>
          )}

          {can("SETTLEMENT") && day?.status === "open" && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              {s.pendingCorrections > 0 && (
                <Alert kind="error">承認待ちの訂正申請があるためロックできません → <A href="/corrections">訂正申請へ</A></Alert>
              )}
              <Button onClick={lock} disabled={act.busy}>業務日 {data.businessDate} をロック</Button>
            </div>
          )}
        </Card>

        <Card title="業務日カレンダー（直近）" className="md:col-span-2">
          <Table head={["業務日", "状態", "ロック", ""]}>
            {data.days.map((d) => (
              <tr key={d.business_date}>
                <Td><button className="text-sky-700 hover:underline" onClick={() => setDate(d.business_date)}>{d.business_date}</button></Td>
                <Td><Badge tone={d.status === "locked" ? "slate" : "green"}>{d.status === "locked" ? "ロック済" : "オープン"}</Badge></Td>
                <Td className="text-xs text-slate-500">{d.locker?.full_name} {dt(d.locked_at)}</Td>
                <Td>
                  {can("SETTLEMENT") && d.status === "locked" && (
                    <button className="text-xs text-rose-700 hover:underline" onClick={() => { setUnlock(d.business_date); setReason(""); act.setMsg(null); }}>
                      解除
                    </button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <Modal open={!!unlock} title={`ロック解除 — ${unlock}`} onClose={() => setUnlock(null)}>
        {act.node}
        <p className="mb-3 text-sm text-slate-600">ロック解除は例外操作です。理由は監査ログに記録されます。（本番では上長承認を想定 — プロトタイプでは理由入力のみ）</p>
        <Field label="解除理由 *">
          <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setUnlock(null)}>閉じる</Button>
          <Button tone="danger" onClick={doUnlock} disabled={act.busy}>解除する</Button>
        </div>
      </Modal>
    </>
  );
}
