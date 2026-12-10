"use client";
import { use, useState } from "react";
import { useSearchParams } from "next/navigation";
import { A, Alert, Badge, Button, Card, Field, inputCls, Loading, PageHeader, Table, Td, api, tone, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { dt, kg, LOT_STATUS, TRADE_STATUS, TRADE_TYPE, yen } from "@/lib/labels";

type Detail = {
  lot: {
    id: number; lot_no: string; business_date: string; quantity: number; available_qty: number; status: string;
    grade: string | null; evaluation_note: string | null; evaluated_at: string | null; vessel: string | null; origin: string | null;
    created_at: string; items: { name: string }; wholesaler: { code: string; name: string };
    evaluator: { full_name: string } | null; creator: { full_name: string } | null;
  };
  trades: { id: number; trade_no: string; trade_type: string; quantity: number; unit_price: number; amount: number; status: string; buyer: { code: string; name: string } }[];
};

const GRADES = ["特上", "上", "中", "並", "規格外"];

export default function LotDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const created = useSearchParams().get("created");
  const { data, error, reload } = useApi<Detail>(`/api/lots/${id}`);
  const can = useCan();
  const act = useAction();
  const [grade, setGrade] = useState("");
  const [note, setNote] = useState("");
  if (!data) return <Loading error={error} />;
  const l = data.lot;

  const evaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await act.run(() => api(`/api/lots/${id}/evaluate`, { body: { grade, note } }), "評価結果を登録しました。取引可能になりました。")) reload();
  };

  return (
    <>
      <PageHeader id="SCR-203 / SCR-204" title={`ロット ${l.lot_no}`} sub={`業務日 ${l.business_date}`} actions={<A href="/lots">← 一覧へ</A>} />
      {created && <Alert kind="ok">ロット {l.lot_no} を受付登録しました。次は目利き担当が評価を登録します。</Alert>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="ロット情報">
          <dl className="grid grid-cols-3 gap-y-2 text-sm">
            <dt className="text-slate-500">状態</dt><dd className="col-span-2"><Badge tone={tone.lot(l.status)}>{LOT_STATUS[l.status]}</Badge></dd>
            <dt className="text-slate-500">品目</dt><dd className="col-span-2">{l.items.name}</dd>
            <dt className="text-slate-500">卸売業者</dt><dd className="col-span-2">{l.wholesaler.code} {l.wholesaler.name}</dd>
            <dt className="text-slate-500">船名 / 産地</dt><dd className="col-span-2">{l.vessel ?? "-"} / {l.origin ?? "-"}</dd>
            <dt className="text-slate-500">入荷数量</dt><dd className="col-span-2">{kg(l.quantity)}</dd>
            <dt className="text-slate-500">取引可能残</dt><dd className="col-span-2 font-bold">{kg(l.available_qty)}</dd>
            <dt className="text-slate-500">受付</dt><dd className="col-span-2">{l.creator?.full_name} {dt(l.created_at)}</dd>
          </dl>
        </Card>

        <Card title="目利き・下見 評価（SCR-204）">
          {l.grade ? (
            <dl className="mb-4 grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-slate-500">等級</dt><dd className="col-span-2 font-bold">{l.grade}</dd>
              <dt className="text-slate-500">所見</dt><dd className="col-span-2">{l.evaluation_note ?? "-"}</dd>
              <dt className="text-slate-500">評価者</dt><dd className="col-span-2">{l.evaluator?.full_name} {dt(l.evaluated_at)}</dd>
            </dl>
          ) : (
            <p className="mb-4 text-sm text-amber-700">未評価です。評価が登録されるまで取引できません。</p>
          )}
          {can("JUDGE") ? (
            <form onSubmit={evaluate} className="grid gap-3 border-t border-slate-100 pt-3">
              {act.node}
              <p className="text-xs text-slate-500">品質は評価者が目視で判断し、システムは記録のみ行います（AI 判定なし）。</p>
              <Field label="等級 *">
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => (
                    <button type="button" key={g} onClick={() => setGrade(g)}
                      className={`rounded border px-4 py-2 text-sm font-semibold ${grade === g ? "border-sky-600 bg-sky-600 text-white" : "border-slate-300"}`}>
                      {g}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="所見">
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="鮮度良好 など" />
              </Field>
              <Button disabled={!grade || act.busy}>{l.grade ? "評価を更新" : "評価を登録"}</Button>
            </form>
          ) : (
            <p className="text-xs text-slate-400">評価の登録は目利き（JUDGE）ロールのみ可能です。</p>
          )}
        </Card>
      </div>

      <Card title="このロットの取引" className="mt-4">
        <Table head={["取引番号", "種別", "買受人", "数量", "単価", "金額", "状態"]} empty={!data.trades.length}>
          {data.trades.map((t) => (
            <tr key={t.id}>
              <Td><A href={`/trades/${t.id}`}>{t.trade_no}</A></Td>
              <Td>{TRADE_TYPE[t.trade_type]}</Td>
              <Td>{t.buyer.code} {t.buyer.name}</Td>
              <Td className="text-right">{kg(t.quantity)}</Td>
              <Td className="text-right">{yen(t.unit_price)}</Td>
              <Td className="text-right">{yen(t.amount)}</Td>
              <Td><Badge tone={tone.trade(t.status)}>{TRADE_STATUS[t.status]}</Badge></Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
