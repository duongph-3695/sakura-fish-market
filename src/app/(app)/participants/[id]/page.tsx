"use client";
import { use, useState } from "react";
import { A, Badge, Button, Card, Field, inputCls, Loading, Modal, PageHeader, Table, Td, api, tone, useAction, useApi } from "@/components/ui";
import { useCan } from "@/components/shell";
import { BASIS, KIND, P_STATUS, TRADE_STATUS, TRADE_TYPE, dt, yen } from "@/lib/labels";

type D = {
  participant: { id: number; code: string; name: string; kind: string; basis_type: string; basis_no: string; valid_from: string; valid_to: string; status: string; credit_limit: number | null; phone: string | null; note: string | null };
  history: { id: number; from_status: string; to_status: string; reason: string; changed_at: string; profiles: { full_name: string } | null }[];
  trades: { id: number; trade_no: string; business_date: string; trade_type: string; amount: number; status: string }[];
};

// FIG-004: how suspension / removal works differs by participant kind
const RULE: Record<string, string> = {
  wholesaler: "停止・取消は開設者の承認事項",
  intermediary: "許可の停止は条件付き（業務規程による）",
  trading_participant: "失効後は再審査を経て承認",
  buyer: "取引場所での登録更新",
};

export default function ParticipantDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, reload } = useApi<D>(`/api/participants/${id}`);
  const can = useCan();
  const act = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ status: "", reason: "" });
  if (!data) return <Loading error={error} />;
  const p = data.participant;

  const save = async () => {
    if (await act.run(() => api(`/api/participants/${id}/status`, { body: f }), "資格状態を変更しました")) {
      setOpen(false);
      reload();
    }
  };

  return (
    <>
      <PageHeader id="SCR-102 / SCR-103" title={`${p.code} ${p.name}`} sub={KIND[p.kind]}
        actions={<>
          <A href="/participants">← 一覧へ</A>
          {can("SETTLEMENT") && <Button tone="ghost" onClick={() => { setF({ status: "", reason: "" }); act.setMsg(null); setOpen(true); }}>資格状態の変更</Button>}
        </>}
      />
      {!open && act.node}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="基本情報・参加根拠">
          <dl className="grid grid-cols-3 gap-y-2 text-sm">
            <dt className="text-slate-500">状態</dt><dd className="col-span-2"><Badge tone={tone.p(p.status)}>{P_STATUS[p.status]}</Badge></dd>
            <dt className="text-slate-500">区分</dt><dd className="col-span-2">{KIND[p.kind]}</dd>
            <dt className="text-slate-500">参加根拠</dt><dd className="col-span-2"><Badge tone="violet">{BASIS[p.basis_type]}</Badge> {p.basis_no}</dd>
            <dt className="text-slate-500">有効期間</dt><dd className="col-span-2">{p.valid_from} 〜 {p.valid_to}</dd>
            <dt className="text-slate-500">参加上限/日</dt><dd className="col-span-2">{p.credit_limit ? yen(p.credit_limit) : "-"}</dd>
            <dt className="text-slate-500">停止・取消</dt><dd className="col-span-2 text-slate-600">{RULE[p.kind]}</dd>
            <dt className="text-slate-500">電話</dt><dd className="col-span-2">{p.phone}</dd>
            <dt className="text-slate-500">備考</dt><dd className="col-span-2">{p.note ?? "-"}</dd>
          </dl>
        </Card>
        <Card title="資格状態の履歴">
          <Table head={["日時", "変更", "理由", "担当"]} empty={!data.history.length}>
            {data.history.map((h) => (
              <tr key={h.id}>
                <Td>{dt(h.changed_at)}</Td>
                <Td>{P_STATUS[h.from_status]} → <b>{P_STATUS[h.to_status]}</b></Td>
                <Td className="whitespace-normal">{h.reason}</Td>
                <Td>{h.profiles?.full_name}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
      {p.kind !== "wholesaler" && (
        <Card title="最近の買受取引" className="mt-4">
          <Table head={["取引番号", "業務日", "種別", "金額", "状態"]} empty={!data.trades.length}>
            {data.trades.map((t) => (
              <tr key={t.id}>
                <Td><A href={`/trades/${t.id}`}>{t.trade_no}</A></Td>
                <Td>{t.business_date}</Td>
                <Td>{TRADE_TYPE[t.trade_type]}</Td>
                <Td className="text-right">{yen(t.amount)}</Td>
                <Td><Badge tone={tone.trade(t.status)}>{TRADE_STATUS[t.status]}</Badge></Td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Modal open={open} title="資格状態の変更（SCR-103）" onClose={() => setOpen(false)}>
        {act.node}
        <div className="grid gap-3">
          <Field label="新しい状態 *" hint="失効 → 有効 は不可（再審査を経由）">
            <select className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
              <option value="">選択…</option>
              {Object.entries(P_STATUS).filter(([k]) => k !== p.status).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </select>
          </Field>
          <Field label="理由 *">
            <textarea className={inputCls} rows={3} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          </Field>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button tone="ghost" onClick={() => setOpen(false)}>閉じる</Button>
          <Button onClick={save} disabled={act.busy}>変更する</Button>
        </div>
      </Modal>
    </>
  );
}
