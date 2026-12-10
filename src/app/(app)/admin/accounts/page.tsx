"use client";
import { useState } from "react";
import { Badge, Button, Card, Loading, Modal, PageHeader, Table, Td, api, useAction, useApi } from "@/components/ui";
import { ROLES } from "@/lib/labels";

type U = { id: string; email: string; full_name: string; roles: string[]; active: boolean };

export default function Accounts() {
  const { data, error, reload } = useApi<U[]>("/api/accounts");
  const act = useAction();
  const [edit, setEdit] = useState<U | null>(null);
  if (!data) return <Loading error={error} />;

  const toggle = (r: string) => edit && setEdit({ ...edit, roles: edit.roles.includes(r) ? edit.roles.filter((x) => x !== r) : [...edit.roles, r] });
  const save = async () => {
    if (await act.run(() => api(`/api/accounts/${edit!.id}`, { body: { roles: edit!.roles, active: edit!.active } }), "権限を更新しました（監査ログに記録）")) {
      setEdit(null);
      reload();
    }
  };

  return (
    <>
      <PageHeader id="SCR-1101 / SCR-1102" title="アカウント・権限" sub="ロールの付与・剥奪、アカウントの停止/再開。変更はすべて監査ログに残ります。アカウントの新規作成はプロトタイプ対象外（Supabase Auth で作成）。" />
      {!edit && act.node}
      <Card>
        <Table head={["氏名", "メール", "ロール", "状態", ""]}>
          {data.map((u) => (
            <tr key={u.id}>
              <Td>{u.full_name}</Td>
              <Td>{u.email}</Td>
              <Td className="whitespace-normal">
                <div className="flex flex-wrap gap-1">{u.roles.map((r) => (<Badge key={r} tone="blue">{ROLES[r]}</Badge>))}</div>
              </Td>
              <Td><Badge tone={u.active ? "green" : "red"}>{u.active ? "有効" : "停止"}</Badge></Td>
              <Td><Button tone="ghost" className="px-3 py-1" onClick={() => { act.setMsg(null); setEdit({ ...u }); }}>編集</Button></Td>
            </tr>
          ))}
        </Table>
      </Card>

      <Modal open={!!edit} title={`権限設定 — ${edit?.full_name}`} onClose={() => setEdit(null)}>
        {act.node}
        {edit && (
          <>
            <p className="mb-2 text-xs font-semibold text-slate-600">ロール</p>
            <div className="mb-4 grid grid-cols-2 gap-2">
              {Object.entries(ROLES).map(([k, v]) => (
                <label key={k} className="flex items-center gap-2 rounded border border-slate-200 px-3 py-2 text-sm">
                  <input type="checkbox" checked={edit.roles.includes(k)} onChange={() => toggle(k)} />
                  {v}（{k}）
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />
              アカウント有効
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <Button tone="ghost" onClick={() => setEdit(null)}>閉じる</Button>
              <Button onClick={save} disabled={act.busy}>保存</Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
