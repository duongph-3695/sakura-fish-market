---
id: SPEC-SK-204
title: 訂正申請 作成・詳細・承認
type: ui
screen_id: SK_CORRECTION_DETAIL
feature: correction
feature_id: SCR-401 / SCR-403
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/correction/API-COR-01_API.md, ../../system-design/api-design/correction/API-COR-04_API.md, ../technical-design/DECIDE_CORRECTION_TECH.md]
---

# SK_CORRECTION_DETAIL — 訂正申請 作成・詳細・承認

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/corrections/[id]` + modal ở `/trades/[id]`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_CORRECTION_DETAIL wireframe (HTML nguồn)](./assets/SK_CORRECTION_DETAIL_wireframe.html)

![SK_CORRECTION_DETAIL layout](./assets/SK_CORRECTION_DETAIL_layout.png)

![SK_CORRECTION_DETAIL annotated](./assets/SK_CORRECTION_DETAIL_annotated.png)

> Modal tạo yêu cầu (SCR-401) mở từ màn hình chi tiết giao dịch SCR-303 và được mô tả **trong file này** (section M), theo quy ước của biểu mẫu.

---

## 3. Description

*Luồng sửa giao dịch đã xác định theo kiểu maker / checker.*

- **Maker** (TRADE / DELIVERY / SETTLEMENT) tạo yêu cầu bằng modal trên chi tiết giao dịch.
- **Checker** (SETTLEMENT, **khác người tạo**) xem before / after và duyệt hoặc từ chối.
- Màn hình nói rõ trước khi duyệt hệ thống sẽ xử lý thế nào:
  - 業務日 chưa khóa → cập nhật giao dịch;
  - 業務日 đã khóa → giữ nguyên dòng gốc, ghi reverse + delta vào ngày hiện tại (BR-CLOSE-01, ADR-003).

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **M** | **Modal 訂正申請（SCR-401, trên SCR-303）** | | | |
| 1.0 | Giá trị hiện tại | Label | - | 数量 · 単価 · 金額 hiện tại của giao dịch |
| 2.0 | 訂正後 数量 | Text box (number) | Có | Điền sẵn giá trị hiện tại |
| 3.0 | 訂正後 単価 | Text box (number) | Có | Điền sẵn giá trị hiện tại |
| 4.0 | 訂正後 金額 / 差額 | Label | - | Tính khi gõ |
| 5.0 | 訂正理由 | Text box (textarea) | Có | |
| 6.0 | Nút 申請する | Button | - | |
| 7.0 | Nút 閉じる | Button | - | |
| **A** | **Tiêu đề (SCR-403)** | | | |
| 1.0 | `SCR-403` + 訂正申請 詳細・承認 | Label | - | |
| 2.0 | Badge trạng thái | Label | - | 承認待ち (vàng) / 承認 (xanh) / 却下 (đỏ) |
| 3.0 | ← 一覧へ | Button | - | Về SCR-402 |
| **B** | **訂正内容（前 → 後）** | | | |
| 1.0 | Bảng so sánh | Label | - | Dòng: 訂正前 / 訂正後 / 差額; cột: 数量 · 単価 · 金額. 差額 âm đỏ, dương xanh |
| 2.0 | 取引 | Label (link) | - | {trade_no} → SCR-303 |
| 3.0 | 業務日 của giao dịch + trạng thái khóa | Label | - | 「2026-12-08（ロック済）」 |
| 4.0 | 買受人 · 理由 · 申請者 · 申請日時 | Label | - | |
| 5.0 | 判定者 · 判定日時 · コメント | Label | - | Chỉ khi đã xử lý |
| **C** | **承認時の処理** | | | |
| 1.0 | Giải thích cách xử lý | Label | - | Ngày chưa khóa: 「取引を訂正後の値に更新し、訂正前の値は本申請に残ります」. Ngày đã khóa: 「元取引は変更せず、本日の業務日に反対仕訳・差分を計上します」 |
| 2.0 | Bảng xem trước reverse / delta | Label | - | Chỉ khi ngày đã khóa. Cột: 区分 · 数量 · 金額 · 計上業務日 |
| **D** | **判定** | | | |
| 1.0 | コメント | Text box (textarea) | Có khi 却下 | |
| 2.0 | Nút 承認 | Button | - | |
| 3.0 | Nút 却下 | Button | - | |
| 4.0 | Cảnh báo cùng người | Label | - | 「※申請者本人は承認できません」 khi người đăng nhập = người tạo; D-2, D-3 disable |
| 5.0 | Ghi chú quyền | Label | - | 「承認は照合（SETTLEMENT）ロールが行います」 khi không có SETTLEMENT |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| M-2 | Decimal (1 chữ số) | 0 | | Giá trị hiện tại | 0 chỉ cho phép khi ngày đã khóa (hủy sau khóa). Phải khác giá trị hiện tại ở ít nhất 1 trong M-2 / M-3, nếu không: 「変更がありません」 |
| M-3 | Integer | 1 | 9,999,999 | Giá trị hiện tại | |
| M-5 | String | 1 | 200 | rỗng | Lỗi server `REASON_REQUIRED` |
| D-1 | String | 0 (duyệt) / 1 (từ chối) | 200 | rỗng | Từ chối mà trống → `VALIDATION` |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| M-1 | API | `API-TRD-02` | `GET /api/trades/{id}` | `trade` | |
| M-6 | API | `API-COR-01` | `POST /api/trades/{id}/correction` | `quantity`, `unit_price`, `reason` | |
| A, B, C | API | `API-COR-03` | `GET /api/corrections/{id}` | `correction` (kèm `trade`), `dayLocked`, `adjustments[]`, `isRequester` | |
| D-2, D-3 | API | `API-COR-04` | `POST /api/corrections/{id}/decide` | `approve`, `note` | |
| D-4 | API | `API-COR-03` | `GET /api/corrections/{id}` | `isRequester` | Server so `requested_by` với người đăng nhập |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | Trên SCR-303, giao dịch không `cancelled` | Bấm 訂正申請 | Mở modal M, điền sẵn M-2, M-3 | |
| - | - | Mở `/corrections/{id}` | Gọi `API-COR-03`; hiện C-1 theo `dayLocked` | |
| **Standard Process（通常処理）** | | | | |
| M-6 | Hợp lệ | Bấm | 1. Gọi `API-COR-01`<br>2. Đóng modal, message 「訂正申請を作成しました（承認待ち）」<br>3. SCR-303 hiện yêu cầu ở mục 訂正履歴 | Giao dịch **chưa** đổi |
| D-2 | `pending`, người đăng nhập ≠ người tạo | Bấm | 1. Hộp xác nhận 「承認すると{処理内容}。よろしいですか？」<br>2. OK → gọi `API-COR-04` (`approve: true`)<br>3. Tải lại; A-2 → 承認 | |
| D-3 | `pending`, D-1 có nội dung | Bấm | Gọi `API-COR-04` (`approve: false`); A-2 → 却下 | |
| **Error Handling（エラー制御）** | | | | |
| M-6 | Giao dịch đã có yêu cầu chờ duyệt | Bấm | Message `PENDING_EXISTS`, giữ modal | |
| D-2 | Gọi trực tiếp khi là người tạo | Bấm | Message `SAME_PERSON` | D-4 đã chặn ở UI; server chặn lại |
| D-2 | Tăng số lượng vượt số còn lại của lot | Bấm | Message `QTY_EXCEEDED` | |
| D-2, D-3 | Người khác vừa xử lý | Bấm | Message `INVALID_STATUS`; tải lại | |

---

## 6. Other Notes

- Duyệt 1 cấp, không rẽ nhánh theo số tiền (A01 / Q01).
- Đính kèm file bằng chứng (FORM-CORR-01) chưa có: task LAB-5 (API-COR-01 Other Notes).
- Khác prototype:
  - prototype chưa có hộp xác nhận ở D-2;
  - prototype chưa chặn M-2 = 0 cho ngày chưa khóa (API nhận > 0 nên hiện tại không hủy được bằng 訂正).
