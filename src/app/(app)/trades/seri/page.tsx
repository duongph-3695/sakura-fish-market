"use client";
import { useState } from "react";
import { Alert, Button, Card, Field, inputCls, Loading, PageHeader, api, useAction, useApi } from "@/components/ui";
import { KIND, kg, yen } from "@/lib/labels";

type P = { id: number; code: string; name: string; kind: string; status: string };
type Lot = { id: number; lot_no: string; available_qty: number; grade: string; items: { name: string } };
type W = { buyer_id: string; quantity: string; unit_price: string };

export default function Seri() {
  const master = useApi<{ participants: P[] }>("/api/master");
  const lots = useApi<{ lots: Lot[] }>("/api/lots?sellable=1");
  const act = useAction();
  const [lotId, setLotId] = useState("");
  const [confirmer, setConfirmer] = useState("");
  const [winners, setWinners] = useState<W[]>([{ buyer_id: "", quantity: "", unit_price: "" }]);
  if (!master.data || !lots.data) return <Loading error={master.error || lots.error} />;

  // せり participants: 仲卸 and 売買参加者 only (買出人 do not take part)
  const bidders = master.data.participants.filter((p) => p.kind === "intermediary" || p.kind === "trading_participant");
  const lot = lots.data.lots.find((l) => String(l.id) === lotId);
  const totalQty = winners.reduce((s, w) => s + (Number(w.quantity) || 0), 0);
  const set = (i: number, k: keyof W, v: string) => setWinners(winners.map((w, j) => (j === i ? { ...w, [k]: v } : w)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act.run(
      () => api("/api/trades/seri", { body: { lot_id: lotId, confirmer, winners } }),
      `せり結果を確定しました（${winners.length} 件の取引を作成）`,
    );
    if (ok) {
      setWinners([{ buyer_id: "", quantity: "", unit_price: "" }]);
      setLotId("");
      lots.reload();
    }
  };

  return (
    <>
      <PageHeader id="SCR-311" title="せり結果入力" sub="せりの最終結果のみを入力します。せり人の手やり・符丁は人が読み取り、システムは記録だけ行います（OCR・AI 読み取りなし）。" />
      <Card className="max-w-3xl">
        {act.node}
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="ロット *">
              <select required className={inputCls} value={lotId} onChange={(e) => setLotId(e.target.value)}>
                <option value="">選択…</option>
                {lots.data.lots.map((l) => (
                  <option key={l.id} value={l.id}>{l.lot_no}　{l.items.name}（{l.grade}）残 {kg(l.available_qty)}</option>
                ))}
              </select>
            </Field>
            <Field label="確認者（せり人） *">
              <input required className={inputCls} value={confirmer} onChange={(e) => setConfirmer(e.target.value)} placeholder="佐藤（せり人）" />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-600">落札者（複数可）</p>
            {winners.map((w, i) => (
              <div key={i} className="mb-2 grid grid-cols-12 gap-2">
                <select required className={inputCls + " col-span-6"} value={w.buyer_id} onChange={(e) => set(i, "buyer_id", e.target.value)}>
                  <option value="">落札者…</option>
                  {bidders.map((b) => (
                    <option key={b.id} value={b.id}>{b.code} {b.name}（{KIND[b.kind]}）{b.status !== "active" ? " ※資格なし" : ""}</option>
                  ))}
                </select>
                <input required type="number" min="0.1" step="0.1" placeholder="数量 kg" className={inputCls + " col-span-2"} value={w.quantity} onChange={(e) => set(i, "quantity", e.target.value)} />
                <input required type="number" min="1" placeholder="単価 円" className={inputCls + " col-span-3"} value={w.unit_price} onChange={(e) => set(i, "unit_price", e.target.value)} />
                <button type="button" disabled={winners.length === 1} onClick={() => setWinners(winners.filter((_, j) => j !== i))} className="col-span-1 text-slate-400 hover:text-rose-600 disabled:opacity-30">✕</button>
              </div>
            ))}
            <button type="button" onClick={() => setWinners([...winners, { buyer_id: "", quantity: "", unit_price: "" }])} className="text-sm font-semibold text-sky-700">
              ＋ 落札者を追加（分割）
            </button>
          </div>

          <div className="rounded bg-slate-100 px-3 py-2 text-sm">
            合計 {kg(totalQty)}
            {lot && <> ／ ロット残 {kg(lot.available_qty)} {totalQty > Number(lot.available_qty) && <b className="text-rose-700">（残数量を超えています）</b>}</>}
            　金額 {yen(winners.reduce((s, w) => s + (Number(w.quantity) * Number(w.unit_price) || 0), 0))}
          </div>
          <Button disabled={act.busy}>せり結果を確定</Button>
        </form>
      </Card>
      <Alert kind="info">落札者ごとに 1 件の取引（種別：せり）が作成されます。いずれか 1 件でも資格・残数量の検査に失敗すると全件が取り消されます（トランザクション）。</Alert>
    </>
  );
}
