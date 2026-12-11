---
id: SPEC-SK-205
title: 日次照合・業務日ロック
type: ui
screen_id: SK_DAILY_CLOSING
feature: closing
feature_id: SCR-601 / SCR-602
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/closing/API-CLS-02_API.md, ../technical-design/LOCK_BUSINESS_DAY_TECH.md]
---

# SK_DAILY_CLOSING — 日次照合・業務日ロック

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/closing`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_DAILY_CLOSING wireframe (HTML nguồn)](./assets/SK_DAILY_CLOSING_wireframe.html)

![SK_DAILY_CLOSING layout](./assets/SK_DAILY_CLOSING_layout.png)

![SK_DAILY_CLOSING annotated](./assets/SK_DAILY_CLOSING_annotated.png)

---

## 3. Description

*照合担当 đối soát 1 業務日 rồi khóa sổ (FR-SETTLE-01, FR-SETTLE-02).*

- Đối soát: giao dịch, giao hàng, ngoại lệ, và reverse / delta ghi vào ngày này.
- Khóa thì:
  - ngày đó không sửa trực tiếp được nữa;
  - mở ngày chợ kế tiếp;
  - xuất CSV cho kế toán (thiết kế đích).
- Không khóa được khi còn 訂正 chờ duyệt.
- Mở khóa là ngoại lệ, bắt buộc lý do.

**Người dùng:** xem: mọi vai trò; khóa / mở khóa: `SETTLEMENT`.

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-601 / SCR-602` + 日次照合・業務日ロック | Label | - | |
| 2.0 | Chọn 業務日 | Text box (select) | Có | Mặc định 業務日 hiện tại; chọn được ngày đã khóa để xem |
| 3.0 | Badge オープン / ロック済 | Label | - | |
| **B** | **日次照合表** | | | |
| 1.0 | 確定取引 件数（取消除く） | Label | - | Kèm số 取消 |
| 2.0 | 相対取引 金額 | Label | - | |
| 3.0 | せり 金額 | Label | - | |
| 4.0 | 取引数量 | Label | - | |
| 5.0 | 引渡し済（不足確定を含む） | Label | - | |
| 6.0 | 未引渡し数量 | Label | - | Vàng khi > 0 (chuyển sang ngày sau, A02) |
| 7.0 | 引渡し例外（不足・返品） | Label | - | Số dòng |
| 8.0 | 本日計上の反対/差分 | Label | - | Tổng tiền reverse + delta ghi vào ngày này |
| 9.0 | Bảng reverse / delta | Label | - | 区分 · 元取引 · 元業務日 · 数量 · 金額 |
| 10.0 | 承認待ちの訂正申請 | Label | - | Đỏ khi > 0 + link 「訂正申請へ」 |
| **C** | **ロック** | | | |
| 1.0 | Nút 業務日をロック | Button | - | Chỉ khi ngày `open` và có SETTLEMENT. Disable khi B-10 > 0 |
| 2.0 | Lý do không khóa được | Label | - | 「承認待ちの訂正申請があるためロックできません → 訂正申請へ」 |
| 3.0 | Nút 会計データ再出力 | Button | - | Chỉ khi ngày `locked` (thiết kế đích, EV1) |
| **D** | **業務日カレンダー（直近）** | | | |
| 1.0 | Bảng ngày | Label | - | 業務日 · 状態 · ロック (người + giờ) · nút |
| 2.0 | Nút 解除 | Button | - | Trên dòng `locked`, chỉ SETTLEMENT |
| **E** | **Modal ロック解除** | | | |
| 1.0 | Cảnh báo | Label | - | 「ロック解除は例外操作です。理由は監査ログに記録されます。」 |
| 2.0 | 解除理由 | Text box (textarea) | Có | |
| 3.0 | Nút 解除する | Button | - | |
| 4.0 | Nút 閉じる | Button | - | |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| A-2 | Date | | | 業務日 hiện tại | |
| E-2 | String | 1 | 200 | rỗng | Lỗi server `REASON_REQUIRED` |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| A-2, B, D-1 | API | `API-CLS-01` | `GET /api/closing?date={date}` | `businessDate`, `summary` (`tradeCount`, `cancelled`, `aitaiAmount`, `seriAmount`, `tradedQty`, `deliveredQty`, `undeliveredQty`, `exceptions`, `adjustmentAmount`, `pendingCorrections`), `adjustments[]`, `days[]` | B-10 = `summary.pendingCorrections` |
| C-1 | API | `API-CLS-02` | `POST /api/closing/lock` | `date` | |
| E-3 | API | `API-CLS-02` | `POST /api/closing/lock` | `date`, `unlock: true`, `reason` | |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở màn hình | Gọi `API-CLS-01` cho 業務日 hiện tại | |
| **Standard Process（通常処理）** | | | | |
| A-2 | - | Đổi ngày | Gọi lại `API-CLS-01` | |
| C-1 | B-10 = 0 | Bấm | 1. Hộp xác nhận 「{date} をロックします。ロック後の修正は訂正申請（反対/差分）のみになります。」<br>2. OK → gọi `API-CLS-02`<br>3. Thành công: message 「{date} をロックしました。業務日 {next} を開始しました。」; header 業務日 đổi sang `{next}` | Header lấy lại `API-CMN-02` |
| D-2 | - | Bấm | Mở modal E | |
| E-3 | E-2 có nội dung | Bấm | Gọi `API-CLS-02` (`unlock: true`); đóng modal; tải lại D | |
| **Error Handling（エラー制御）** | | | | |
| C-1 | Ai đó vừa tạo 訂正 mới | Bấm | Message `PENDING_CORRECTION`; tải lại B-10 | |
| C-1 | Ngày đã bị khóa ở máy khác | Bấm | Message `INVALID_STATUS`; tải lại | |
| C-1 | Xuất CSV lỗi (EV1) | Sau khi khóa | Khóa vẫn thành công; banner vàng 「会計データの出力に失敗しました。再出力してください。」 + C-3 | Thiết kế đích |

---

## 6. Other Notes

- Khóa do **người** làm sau khi đối soát, không có job tự khóa lúc 10:00 (ADR-004).
- Mở khóa chỉ cần lý do; bản chính thức có thể cần người thứ 2 duyệt (SAKURA_DESIGN Q4).
- Phần chưa giao hết chuyển sang ngày sau với trạng thái 未完了; quyết toán theo lũy kế giao tại lúc khóa (A02).
- Khác prototype: prototype chưa có hộp xác nhận ở C-1, chưa có C-3 (xuất CSV kế toán).
