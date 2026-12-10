"use client";
import Link from "next/link";
import { A, Badge, Card, Loading, PageHeader, Table, Td, useApi } from "@/components/ui";
import { KIND, yen } from "@/lib/labels";
import { useCan } from "@/components/shell";

type Dash = {
  businessDate: string;
  lots: { total: number; unevaluated: number; sellable: number };
  trades: { count: number; amount: number; aitaiAmount: number; seriAmount: number; aitaiCount: number; seriCount: number };
  pendingDeliveries: number;
  pendingCorrections: number;
  draftRates: number;
  expiringSoon: { code: string; name: string; kind: string; valid_to: string }[];
};

function Stat({ label, value, href, note }: { label: string; value: string | number; href: string; note?: string }) {
  return (
    <Link href={href} className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-sky-400">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </Link>
  );
}

export default function Home() {
  const { data, error } = useApi<Dash>("/api/dashboard");
  const can = useCan();
  if (!data) return <Loading error={error} />;
  const total = data.trades.amount || 1;
  const aitaiPct = Math.round((data.trades.aitaiAmount / total) * 100);

  return (
    <>
      <PageHeader id="SCR-004" title="ホーム" sub={`業務日 ${data.businessDate}（業務日は 02:00 開始。ロックすると翌営業日が開きます）`} />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="本日のロット" value={data.lots.total} href="/lots" note={`未評価 ${data.lots.unevaluated} ・ 取引可 ${data.lots.sellable}`} />
        <Stat label="本日の取引" value={data.trades.count} href="/trades" note={yen(data.trades.amount)} />
        <Stat label="引渡し未完了" value={data.pendingDeliveries} href="/deliveries" note="分割引渡しの残を含む" />
        <Stat label="訂正申請 承認待ち" value={data.pendingCorrections} href="/corrections" note={data.draftRates ? `料率版 承認待ち ${data.draftRates}` : undefined} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="取引種別の構成（金額）">
          <div className="mb-2 flex h-8 overflow-hidden rounded">
            <div className="flex items-center bg-sky-800 px-2 text-xs font-semibold text-white" style={{ width: `${aitaiPct}%` }}>
              相対取引 {aitaiPct}%
            </div>
            <div className="flex flex-1 items-center justify-center bg-amber-400 text-xs font-semibold text-slate-900">せり</div>
          </div>
          <p className="text-sm text-slate-600">
            相対取引 {data.trades.aitaiCount} 件 {yen(data.trades.aitaiAmount)} ／ せり {data.trades.seriCount} 件 {yen(data.trades.seriAmount)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            取引の主流は相対取引（RFP: 金額の約 90%）。せりは最終結果のみを入力します。
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {can("TRADE") && <A href="/trades/aitai">→ 相対取引入力</A>}
            {can("TRADE") && <A href="/trades/seri">→ せり結果入力</A>}
            {can("INTAKE") && <A href="/lots/new">→ ロット受付</A>}
          </div>
        </Card>

        <Card title="許可・承認の期限が近い参加者（45 日以内）">
          <Table head={["コード", "名称", "区分", "期限"]} empty={!data.expiringSoon.length}>
            {data.expiringSoon.map((p) => (
              <tr key={p.code}>
                <Td>{p.code}</Td>
                <Td>{p.name}</Td>
                <Td>{KIND[p.kind]}</Td>
                <Td>
                  <Badge tone="amber">{p.valid_to}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </>
  );
}
