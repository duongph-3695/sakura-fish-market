"use client";
import { useMemo, useRef, useState } from "react";
import { A, Alert, Badge, Button, Card, Field, inputCls, Loading, PageHeader, Table, Td, api, tone, useAction, useApi } from "@/components/ui";
import { BASIS, KIND, P_STATUS, kg, yen } from "@/lib/labels";

type P = { id: number; code: string; name: string; kind: string; basis_type: string; status: string; valid_to: string; credit_limit: number | null };
type Lot = { id: number; lot_no: string; available_qty: number; grade: string; items: { name: string }; wholesaler: { name: string } };
type Trade = { id: number; trade_no: string; trade_type: string; quantity: number; unit_price: number; amount: number; lots: { lot_no: string; items: { name: string } }; buyer: { code: string; name: string } };

export default function Aitai() {
  const master = useApi<{ participants: P[]; businessDate: string }>("/api/master");
  const lots = useApi<{ lots: Lot[] }>("/api/lots?sellable=1");
  const recent = useApi<{ trades: Trade[] }>("/api/trades?type=aitai");
  const act = useAction();
  const [f, setF] = useState({ lot_id: "", buyerCode: "", quantity: "", unit_price: "" });
  const lotRef = useRef<HTMLSelectElement>(null);

  const buyers = useMemo(() => (master.data?.participants ?? []).filter((p) => p.kind !== "wholesaler"), [master.data]);
  const buyer = buyers.find((b) => b.code.toUpperCase() === f.buyerCode.trim().toUpperCase());
  const lot = lots.data?.lots.find((l) => String(l.id) === f.lot_id);
  const amount = Number(f.quantity) * Number(f.unit_price) || 0;

  if (!master.data || !lots.data) return <Loading error={master.error || lots.error} />;
  const day = master.data.businessDate;
  // UI hint only — the database re-checks everything at the moment of confirmation (BR-PERM-01)
  const hint = !buyer
    ? null
    : buyer.status !== "active"
      ? `${P_STATUS[buyer.status]} のため取引できません`
      : buyer.valid_to < day
        ? `${BASIS[buyer.basis_type]}の期限切れ（${buyer.valid_to}）`
        : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act.run(
      () => api("/api/trades/aitai", { body: { lot_id: f.lot_id, buyer_id: buyer?.id ?? 0, quantity: f.quantity, unit_price: f.unit_price } }),
      `確定しました：${lot?.lot_no} → ${buyer?.name}　${kg(f.quantity)} × ${yen(f.unit_price)} = ${yen(amount)}`,
    );
    if (ok) {
      setF({ lot_id: f.lot_id, buyerCode: "", quantity: "", unit_price: "" });
      lots.reload();
      recent.reload();
      lotRef.current?.focus();
    }
  };

  return (
    <>
      <PageHeader id="SCR-301" title="相対取引入力・確定" sub="市場のメイン画面。キーボードだけで入力 → Enter で確定。資格・参加上限・残数量は確定の瞬間にサーバーで検査します。" />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          {act.node}
          <form onSubmit={submit} className="grid gap-4">
            <Field label="ロット *（評価済・残あり）">
              <select ref={lotRef} autoFocus required className={inputCls} value={f.lot_id} onChange={(e) => setF({ ...f, lot_id: e.target.value })}>
                <option value="">選択…</option>
                {lots.data.lots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lot_no}　{l.items.name}（{l.grade}）残 {kg(l.available_qty)}　{l.wholesaler.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="買受人コード *" hint="例: N01 仲卸 / T01 売買参加者 / B01 買出人。N05・N06・T04・B04 は資格なし（拒否の確認用）">
              <input required list="buyers" className={inputCls + " font-mono uppercase"} value={f.buyerCode} onChange={(e) => setF({ ...f, buyerCode: e.target.value })} />
              <datalist id="buyers">
                {buyers.map((b) => (
                  <option key={b.id} value={b.code}>{b.name}</option>
                ))}
              </datalist>
            </Field>
            {buyer && (
              <div className="rounded border border-slate-200 bg-slate-50 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{buyer.name}</b>
                  <Badge>{KIND[buyer.kind]}</Badge>
                  <Badge tone={tone.p(buyer.status)}>{P_STATUS[buyer.status]}</Badge>
                  <span className="text-slate-500">{BASIS[buyer.basis_type]} 期限 {buyer.valid_to}</span>
                  {buyer.credit_limit && <span className="text-slate-500">参加上限 {yen(buyer.credit_limit)}/日</span>}
                </div>
                {hint && <p className="mt-1 font-semibold text-rose-700">⚠ {hint}</p>}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="数量 (kg) *">
                <input required type="number" min="0.1" step="0.1" className={inputCls} value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
              </Field>
              <Field label="単価 (円/kg) *">
                <input required type="number" min="1" step="1" className={inputCls} value={f.unit_price} onChange={(e) => setF({ ...f, unit_price: e.target.value })} />
              </Field>
            </div>
            <div className="flex items-center justify-between rounded bg-slate-100 px-3 py-2">
              <span className="text-sm text-slate-600">金額</span>
              <span className="text-xl font-bold">{yen(amount)}</span>
            </div>
            <Button disabled={act.busy}>確定（Enter）</Button>
          </form>
        </Card>

        <Card title={`本日の相対取引（${recent.data?.trades.length ?? 0} 件）`} className="lg:col-span-2">
          {!recent.data ? (
            <Loading error={recent.error} />
          ) : (
            <div className="max-h-[480px] overflow-y-auto">
              <Table head={["取引番号", "品目", "買受人", "金額"]} empty={!recent.data.trades.length}>
                {[...recent.data.trades].reverse().map((t) => (
                  <tr key={t.id}>
                    <Td><A href={`/trades/${t.id}`}>{t.trade_no}</A></Td>
                    <Td>{t.lots.items.name}</Td>
                    <Td>{t.buyer.code}</Td>
                    <Td className="text-right">{yen(t.amount)}</Td>
                  </tr>
                ))}
              </Table>
            </div>
          )}
        </Card>
      </div>
      <Alert kind="info">
        確定済みの取引の修正は「取引詳細 → 訂正申請」から行います（直接の上書きは不可）。
      </Alert>
    </>
  );
}
