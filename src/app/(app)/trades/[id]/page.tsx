"use client";
import { use, useState } from "react";
import { A, Alert, Badge, Button, Card, Field, inputCls, Loading, Modal, PageHeader, Table, Td, api, tone, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { CORR_STATUS, DELIV_KIND, KIND, TRADE_STATUS, TRADE_TYPE, dt, kg, yen } from "@/lib/labels";

type Detail = {
  trade: {
    id: number; trade_no: string; business_date: string; trade_type: string; quantity: number; unit_price: number; amount: number;
    status: string; seri_confirmer: string | null; confirmed_at: string; cancel_reason: string | null;
    lots: { id: number; lot_no: string; items: { name: string } }; buyer: { id: number; code: string; name: string; kind: string };
    confirmer: { full_name: string } | null;
  };
  dayLocked: boolean;
  deliveries: { id: number; kind: string; quantity: number; note: string | null; delivered_at: string; who: { full_name: string } | null }[];
  corrections: { id: number; status: string; reason: string; before_qty: number; before_price: number; after_qty: number; after_price: number; requested_at: string; req: { full_name: string } | null; dec: { full_name: string } | null }[];
  adjustments: { id: number; kind: string; quantity: number; amount: number; applied_business_date: string }[];
  audit: { id: number; at: string; action: string; actor_email: string; detail: Record<string, unknown> }[];
};

export default function TradeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<Detail>(`/api/trades/${id}`);
  const can = useCan();
  const act = useAction();
  const [modal, setModal] = useState<"" | "cancel" | "corr">("");
  const [reason, setReason] = useState("");
  const [corr, setCorr] = useState({ quantity: "", unit_price: "" });
  if (!data) return <Loading error={error} />;
  const t = data.trade;
  const pending = data.corrections.some((c) => c.status === "pending");

  const doCancel = async () => {
    if (await act.run(() => api(`/api/trades/${id}/cancel`, { body: { reason } }), "取引を取り消しました（ロット残数量を戻しました）")) {
      setModal("");
      reload();
    }
  };
  const doCorr = async () => {
    if (await act.run(() => api(`/api/trades/${id}/correction`, { body: { ...corr, reason } }), "訂正申請を作成しました。照合部門の承認待ちです。")) {
      setModal("");
      reload();
    }
  };
  const openCorr = () => {
    setCorr({ quantity: String(t.quantity), unit_price: String(t.unit_price) });
    setReason("");
    act.setMsg(null);
    setModal("corr");
  };

  return (
    <>
      <PageHeader id="SCR-303" title={`取引 ${t.trade_no}`} sub={`業務日 ${t.business_date}${data.dayLocked ? "（ロック済）" : ""}`}
        actions={
          <>
            {can("TRADE", "DELIVERY", "SETTLEMENT") && t.status !== "cancelled" && (
              <Button tone="ghost" onClick={openCorr} disabled={pending}>訂正申請</Button>
            )}
            {can("TRADE") && t.status === "confirmed" && !data.dayLocked && (
              <Button tone="danger" onClick={() => { setReason(""); act.setMsg(null); setModal("cancel"); }}>取消</Button>
            )}
          </>
        }
      />
      {act.node}
      {data.dayLocked && (
        <Alert kind="info">この業務日はロック済みです。元の取引は変更されず、訂正は承認後に「反対仕訳（reverse）＋差分（delta）」として当日の業務日に計上されます。</Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="取引内容">
          <dl className="grid grid-cols-3 gap-y-2 text-sm">
            <dt className="text-slate-500">状態</dt><dd className="col-span-2"><Badge tone={tone.trade(t.status)}>{TRADE_STATUS[t.status]}</Badge></dd>
            <dt className="text-slate-500">種別</dt><dd className="col-span-2">{TRADE_TYPE[t.trade_type]}</dd>
            <dt className="text-slate-500">ロット</dt><dd className="col-span-2"><A href={`/lots/${t.lots.id}`}>{t.lots.lot_no}</A> {t.lots.items.name}</dd>
            <dt className="text-slate-500">買受人</dt><dd className="col-span-2"><A href={`/participants/${t.buyer.id}`}>{t.buyer.code} {t.buyer.name}</A>（{KIND[t.buyer.kind]}）</dd>
            <dt className="text-slate-500">数量 × 単価</dt><dd className="col-span-2">{kg(t.quantity)} × {yen(t.unit_price)}</dd>
            <dt className="text-slate-500">金額</dt><dd className="col-span-2 text-lg font-bold">{yen(t.amount)}</dd>
            <dt className="text-slate-500">確定</dt><dd className="col-span-2">{t.confirmer?.full_name} {dt(t.confirmed_at)}</dd>
            {t.seri_confirmer && (<><dt className="text-slate-500">せり確認者</dt><dd className="col-span-2">{t.seri_confirmer}</dd></>)}
            {t.cancel_reason && (<><dt className="text-slate-500">取消理由</dt><dd className="col-span-2">{t.cancel_reason}</dd></>)}
          </dl>
        </Card>

        <Card title="引渡し（分割可）">
          <Table head={["日時", "種別", "数量", "担当", "理由"]} empty={!data.deliveries.length}>
            {data.deliveries.map((d) => (
              <tr key={d.id}>
                <Td>{dt(d.delivered_at)}</Td>
                <Td><Badge tone={d.kind === "normal" ? "green" : "amber"}>{DELIV_KIND[d.kind]}</Badge></Td>
                <Td className="text-right">{kg(d.quantity)}</Td>
                <Td>{d.who?.full_name}</Td>
                <Td className="whitespace-normal">{d.note}</Td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-right text-sm">
            累計 {kg(data.deliveries.filter((d) => d.kind !== "return").reduce((s, d) => s + Number(d.quantity), 0))} / {kg(t.quantity)}
          </p>
        </Card>
      </div>

      <Card title="訂正申請・反対/差分" className="mt-4">
        <Table head={["申請日時", "訂正前", "訂正後", "理由", "申請者", "承認者", "状態"]} empty={!data.corrections.length}>
          {data.corrections.map((c) => (
            <tr key={c.id}>
              <Td><A href={`/corrections/${c.id}`}>{dt(c.requested_at)}</A></Td>
              <Td>{kg(c.before_qty)} × {yen(c.before_price)}</Td>
              <Td className="font-semibold">{kg(c.after_qty)} × {yen(c.after_price)}</Td>
              <Td className="whitespace-normal">{c.reason}</Td>
              <Td>{c.req?.full_name}</Td>
              <Td>{c.dec?.full_name ?? "-"}</Td>
              <Td><Badge tone={tone.corr(c.status)}>{CORR_STATUS[c.status]}</Badge></Td>
            </tr>
          ))}
        </Table>
        {data.adjustments.length > 0 && (
          <div className="mt-3">
            <p className="mb-1 text-xs font-semibold text-slate-500">ロック後の調整（元データは不変）</p>
            <Table head={["区分", "数量", "金額", "計上業務日"]}>
              {data.adjustments.map((a) => (
                <tr key={a.id}>
                  <Td><Badge tone={a.kind === "reverse" ? "red" : "green"}>{a.kind === "reverse" ? "反対（reverse）" : "差分（delta）"}</Badge></Td>
                  <Td className="text-right">{kg(a.quantity)}</Td>
                  <Td className="text-right">{yen(a.amount)}</Td>
                  <Td>{a.applied_business_date}</Td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </Card>

      <Card title="操作履歴（監査ログ）" className="mt-4">
        <Table head={["日時", "操作", "実行者", "内容"]} empty={!data.audit.length}>
          {data.audit.map((a) => (
            <tr key={a.id}>
              <Td>{dt(a.at)}</Td>
              <Td><Badge>{a.action}</Badge></Td>
              <Td>{a.actor_email}</Td>
              <Td className="font-mono text-xs">{JSON.stringify(a.detail)}</Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Modal open={modal === "cancel"} title="取引の取消（SCR-304）" onClose={() => setModal("")}>
        {act.node}
        <Field label="取消理由 *">
          <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setModal("")}>閉じる</Button>
          <Button tone="danger" onClick={doCancel} disabled={act.busy}>取消する</Button>
        </div>
      </Modal>

      <Modal open={modal === "corr"} title="訂正申請（SCR-401 / FORM-CORR-01）" onClose={() => setModal("")}>
        {act.node}
        <p className="mb-3 text-sm text-slate-500">現在：{kg(t.quantity)} × {yen(t.unit_price)} = {yen(t.amount)}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="訂正後 数量 (kg) *">
            <input type="number" className={inputCls} value={corr.quantity} onChange={(e) => setCorr({ ...corr, quantity: e.target.value })} />
          </Field>
          <Field label="訂正後 単価 (円) *">
            <input type="number" className={inputCls} value={corr.unit_price} onChange={(e) => setCorr({ ...corr, unit_price: e.target.value })} />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="訂正理由 *（証跡の所在も記載）">
            <textarea className={inputCls} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setModal("")}>閉じる</Button>
          <Button onClick={doCorr} disabled={act.busy}>申請する</Button>
        </div>
      </Modal>
    </>
  );
}
