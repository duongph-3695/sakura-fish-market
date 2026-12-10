"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, Field, inputCls, Loading, PageHeader, api, useAction, useApi } from "@/components/ui";

type Master = { items: { id: number; name: string }[]; participants: { id: number; code: string; name: string; kind: string; status: string }[]; businessDate: string };

export default function LotNew() {
  const router = useRouter();
  const { data, error } = useApi<Master>("/api/master");
  const act = useAction();
  const [f, setF] = useState({ wholesaler_id: "", item_id: "", quantity: "", vessel: "", origin: "" });
  if (!data) return <Loading error={error} />;
  const wholesalers = data.participants.filter((p) => p.kind === "wholesaler" && p.status === "active");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let lot: { id: number; lot_no: string } | null = null;
    const ok = await act.run(async () => {
      lot = await api("/api/lots", { body: f });
    }, "登録しました");
    if (ok && lot) router.push(`/lots/${(lot as { id: number }).id}?created=1`);
  };

  return (
    <>
      <PageHeader id="SCR-201" title="ロット受付" sub={`業務日 ${data.businessDate} に入荷ロットを登録します（タブレット・手袋操作を想定し大きめの入力欄）`} />
      <Alert kind="info">
        プロトタイプでは通信断時の端末キュー・伝票撮影・ラベル印刷は未実装です（README「モック範囲」参照）。
      </Alert>
      <Card className="max-w-xl">
        {act.node}
        <form onSubmit={submit} className="grid gap-4">
          <Field label="卸売業者 *">
            <select required className={inputCls + " py-3 text-base"} value={f.wholesaler_id} onChange={(e) => setF({ ...f, wholesaler_id: e.target.value })}>
              <option value="">選択してください</option>
              {wholesalers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} {w.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="品目 *">
            <div className="grid grid-cols-4 gap-2">
              {data.items.map((i) => (
                <button
                  type="button"
                  key={i.id}
                  onClick={() => setF({ ...f, item_id: String(i.id) })}
                  className={`rounded border py-3 text-sm font-semibold ${f.item_id === String(i.id) ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300 bg-white"}`}
                >
                  {i.name}
                </button>
              ))}
            </div>
          </Field>
          <Field label="数量 (kg) *">
            <input required type="number" min="0.1" step="0.1" inputMode="decimal" className={inputCls + " py-3 text-base"} value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="船名">
              <input className={inputCls} value={f.vessel} onChange={(e) => setF({ ...f, vessel: e.target.value })} placeholder="第八桜丸" />
            </Field>
            <Field label="産地">
              <input className={inputCls} value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value })} placeholder="桜浜沖" />
            </Field>
          </div>
          <Button disabled={act.busy || !f.item_id} className="py-3 text-base">
            受付登録（ロット番号を自動採番）
          </Button>
        </form>
      </Card>
    </>
  );
}
