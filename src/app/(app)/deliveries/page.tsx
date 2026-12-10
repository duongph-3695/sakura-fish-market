"use client";
import { useState } from "react";
import { A, Badge, Button, Card, Field, inputCls, Loading, Modal, PageHeader, Table, Td, api, useAction, useApi } from "@/components/ui";
import { useCan, useSession } from "@/components/shell";
import { DELIV_KIND, dt, kg } from "@/lib/labels";

type Row = {
  id: number; trade_no: string; quantity: number; delivered: number; remaining: number; count: number; state: string;
  lots: { lot_no: string; items: { name: string } }; buyer: { code: string; name: string };
  deliveries: { id: number; kind: string; quantity: number; note: string | null; delivered_at: string }[];
};
const STATE: Record<string, [string, string]> = {
  waiting: ["未引渡し", "red"],
  partial: ["一部引渡し", "amber"],
  exception: ["完了（例外あり）", "violet"],
  done: ["完了", "green"],
};

export default function Deliveries() {
  const { businessDate } = useSession();
  const can = useCan();
  const [date, setDate] = useState(businessDate);
  const [filter, setFilter] = useState("open");
  const { data, error, reload } = useApi<{ rows: Row[] }>(`/api/deliveries?date=${date}`);
  const act = useAction();
  const [target, setTarget] = useState<Row | null>(null);
  const [f, setF] = useState({ kind: "normal", quantity: "", note: "" });

  const rows = (data?.rows ?? []).filter((r) => (filter === "open" ? r.state === "waiting" || r.state === "partial" : true));
  const open = (r: Row) => {
    setTarget(r);
    setF({ kind: "normal", quantity: String(r.remaining), note: "" });
    act.setMsg(null);
  };
  const save = async () => {
    if (await act.run(() => api("/api/deliveries", { body: { trade_id: target!.id, ...f } }), "引渡しを記録しました")) {
      setTarget(null);
      reload();
    }
  };

  return (
    <>
      <PageHeader id="SCR-501 / SCR-502 / SCR-503" title="引渡し状況・記録" sub="1 取引を複数回に分けて引き渡せます。累計が取引数量に達した時点で完了。不足・返品は理由必須。" />
      {!target && act.node}
      <Card>
        <div className="mb-3 flex flex-wrap gap-3">
          <input type="date" className={inputCls + " w-44"} value={date} onChange={(e) => setDate(e.target.value)} />
          <select className={inputCls + " w-44"} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="open">未完了のみ</option>
            <option value="all">全件</option>
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : (
          <Table head={["取引", "品目", "買受人", "取引数量", "引渡累計", "残", "回数", "状態", ""]} empty={!rows.length}>
            {rows.map((r) => (
              <tr key={r.id}>
                <Td><A href={`/trades/${r.id}`}>{r.trade_no}</A></Td>
                <Td>{r.lots.items.name}</Td>
                <Td>{r.buyer.code} {r.buyer.name}</Td>
                <Td className="text-right">{kg(r.quantity)}</Td>
                <Td className="text-right">{kg(r.delivered)}</Td>
                <Td className="text-right font-semibold">{kg(r.remaining)}</Td>
                <Td className="text-center">{r.count}</Td>
                <Td><Badge tone={STATE[r.state][1]}>{STATE[r.state][0]}</Badge></Td>
                <Td>{can("DELIVERY") && r.remaining > 0 && <Button className="px-3 py-1" onClick={() => open(r)}>記録</Button>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!target} title={`引渡し記録 — ${target?.trade_no}`} onClose={() => setTarget(null)}>
        {act.node}
        {target && (
          <>
            <p className="mb-3 text-sm text-slate-600">取引数量 {kg(target.quantity)} ／ 累計 {kg(target.delivered)} ／ 残 <b>{kg(target.remaining)}</b></p>
            {target.deliveries.length > 0 && (
              <ul className="mb-3 text-xs text-slate-500">
                {target.deliveries.map((d) => (
                  <li key={d.id}>{dt(d.delivered_at)}　{DELIV_KIND[d.kind]} {kg(d.quantity)} {d.note}</li>
                ))}
              </ul>
            )}
            <div className="grid gap-3">
              <Field label="区分">
                <div className="flex gap-2">
                  {Object.entries(DELIV_KIND).map(([k, v]) => (
                    <button key={k} type="button" onClick={() => setF({ ...f, kind: k })}
                      className={`flex-1 rounded border py-3 text-sm font-semibold ${f.kind === k ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300"}`}>
                      {v}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="数量 (kg) *">
                <input type="number" className={inputCls + " py-3 text-base"} value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
              </Field>
              <Field label={`理由${f.kind !== "normal" ? " *" : ""}`}>
                <input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder={f.kind === "shortage" ? "計量差異 10kg 不足 など" : ""} />
              </Field>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button tone="ghost" onClick={() => setTarget(null)}>閉じる</Button>
              <Button onClick={save} disabled={act.busy}>記録する</Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
