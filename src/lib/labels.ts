export const KIND: Record<string, string> = {
  wholesaler: "卸売業者",
  intermediary: "仲卸",
  trading_participant: "売買参加者",
  buyer: "買出人",
};
// 4 different legal bases: 許可 and 承認 are NOT the same thing (RFP trap T2)
export const BASIS: Record<string, string> = {
  market_registration: "市場登録",
  permit: "許可",
  approval: "承認",
  site_registration: "取引場所登録",
};
export const P_STATUS: Record<string, string> = {
  active: "有効",
  suspended: "一時停止",
  expired: "失効",
  reexam: "再審査中",
};
export const LOT_STATUS: Record<string, string> = {
  received: "受付済（未評価）",
  evaluated: "評価済・取引可",
  sold_out: "完売",
};
export const TRADE_TYPE: Record<string, string> = { aitai: "相対取引", seri: "せり" };
export const TRADE_STATUS: Record<string, string> = {
  confirmed: "確定",
  cancelled: "取消",
  corrected: "訂正済（反対/差分）",
};
export const CORR_STATUS: Record<string, string> = { pending: "承認待ち", approved: "承認", rejected: "却下" };
export const DELIV_KIND: Record<string, string> = { normal: "通常", shortage: "不足", return: "返品" };
export const RATE_STATUS: Record<string, string> = { draft: "起票（承認待ち）", approved: "承認済", rejected: "却下" };
export const ROLES: Record<string, string> = {
  INTAKE: "受付",
  JUDGE: "目利き",
  TRADE: "取引",
  DELIVERY: "引渡し",
  SETTLEMENT: "照合",
  RULE_ADMIN: "規程管理",
  SYS_ADMIN: "システム管理",
};

export const yen = (n: number | string | null | undefined) =>
  n === null || n === undefined ? "-" : "¥" + Math.round(Number(n)).toLocaleString("ja-JP");
export const kg = (n: number | string | null | undefined) =>
  n === null || n === undefined ? "-" : Number(n).toLocaleString("ja-JP") + " kg";
export const dt = (s: string | null | undefined) =>
  s
    ? new Date(s).toLocaleString("ja-JP", {
        timeZone: "Asia/Tokyo",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";
