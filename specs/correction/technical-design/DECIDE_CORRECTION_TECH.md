---
id: SPEC-SK-302
title: Duyệt / từ chối 訂正申請
type: system
subtype: detail-design
design_id: DECIDE_CORRECTION
function: decide_correction
endpoint: POST /api/corrections/{id}/decide
component: decide_correction
feature: correction
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../screen-specification/SK_CORRECTION_DETAIL_SPEC.md, ../../system-design/api-design/correction/API-COR-04_API.md, ../../_common/adr/ADR-003-reverse-delta.md]
---

# DECIDE_CORRECTION — Duyệt / từ chối 訂正申請

> Biểu mẫu: **BM-2-901-53 v01** — Detail Design (Chart + Description) · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Mục / Bước | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ `001_schema.sql` (LAB-2) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Sequence diagram

![DECIDE_CORRECTION sequence](./assets/DECIDE_CORRECTION_sequence.png)

**File nguồn của sơ đồ:** khối Mermaid bên dưới.

<details>
<summary>Bản Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as 照合担当 (checker)
    participant FE as SK_CORRECTION_DETAIL
    participant API as POST /api/corrections/{id}/decide
    participant RPC as decide_correction
    participant DB as PostgreSQL
    U->>FE: Bấm 承認 → xác nhận
    FE->>API: {approve: true, note}
    API->>RPC: rpc(decide_correction)
    RPC->>RPC: require_role('SETTLEMENT')
    RPC->>DB: SELECT correction_requests … FOR UPDATE
    RPC->>RPC: status = pending? requested_by ≠ auth.uid()?
    RPC->>DB: SELECT trades … FOR UPDATE + SELECT lots … FOR UPDATE
    RPC->>RPC: diff_qty ≤ available_qty?
    RPC->>DB: UPDATE lots.available_qty
    alt 業務日 của giao dịch đã khóa
        RPC->>DB: INSERT trade_adjustments (reverse, delta) vào 業務日 hiện tại
        RPC->>DB: UPDATE trades SET status = corrected
    else Chưa khóa
        RPC->>DB: UPDATE trades SET quantity, unit_price, amount
    end
    RPC->>DB: UPDATE correction_requests SET approved + INSERT audit_logs
    RPC-->>API: correction
    API-->>FE: 200
    alt SAME_PERSON / INVALID_STATUS / QTY_EXCEEDED
        RPC-->>API: raise (rollback)
        API-->>FE: 400 + mã lỗi
    end
```

</details>

---

## 3. Description

*Checker (SETTLEMENT, khác người tạo) duyệt hoặc từ chối 訂正申請.*

Duyệt thì áp giá trị mới:
- **ngày chưa khóa:** sửa trực tiếp giao dịch, before nằm trong yêu cầu;
- **ngày đã khóa:** giữ nguyên dòng gốc, ghi reverse + delta vào 業務日 hiện tại (BR-CLOSE-01, FR-CORR-03).

Lot được điều chỉnh số còn lại theo chênh lệch số lượng. Tất cả trong 1 transaction.

---

## 4. Detail function

### 4.1. Kiểm quyền và trạng thái yêu cầu

| Trường | Giá trị |
|---|---|
| Input | `p_id`, `p_approve`, `p_note`; phiên người dùng |
| Output | Dòng `correction_requests` đã khóa → 4.2 (từ chối) hoặc 4.3 (duyệt) |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có vai trò SETTLEMENT | `PERMISSION_DENIED`, dừng | 403 |
| Từ chối mà `note` rỗng (kiểm ở route handler) | `VALIDATION`, dừng | 400 |
| Yêu cầu không tồn tại | `NOT_FOUND`, dừng | 404 (đích) |
| `status ≠ pending` (người khác vừa xử lý) | `INVALID_STATUS`, rollback | 400 |
| `requested_by = auth.uid()` | `SAME_PERSON`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `require_role('SETTLEMENT')` |
| 2 | `SELECT … FROM correction_requests WHERE id = p_id FOR UPDATE` — 2 checker bấm cùng lúc thì người sau thấy `INVALID_STATUS` |
| 3 | So người duyệt với người tạo |
| 4 | `SELECT … FROM trades WHERE id = trade_id FOR UPDATE` |

### 4.2. Từ chối

| Trường | Giá trị |
|---|---|
| Input | Yêu cầu, `p_note` |
| Output | Yêu cầu `rejected` → response 200 |

**Error**

`N/A — đã kiểm ở 4.1; từ chối không đổi dữ liệu nghiệp vụ.`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `UPDATE correction_requests SET status = rejected, decided_by, decided_at, decision_note` |
| 2 | `write_audit('CORRECTION_REJECT', 'trade', trade_no, {note})` |

### 4.3. Điều chỉnh lot

| Trường | Giá trị |
|---|---|
| Input | Yêu cầu (before / after), giao dịch |
| Output | Lot đã cập nhật → 4.4 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| `after_qty - before_qty > lots.available_qty` | `QTY_EXCEEDED`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `diff_qty = after_qty - before_qty` |
| 2 | `SELECT … FROM lots … FOR UPDATE` (thứ tự khóa: correction → trade → lot) |
| 3 | `available_qty -= diff_qty`; `sold_out` khi về 0; `sold_out → evaluated` khi tăng lại |

### 4.4. Áp giá trị mới vào giao dịch

| Trường | Giá trị |
|---|---|
| Input | Giao dịch, yêu cầu, `business_days.status` của ngày giao dịch, `current_business_date()` |
| Output | Giao dịch / adjustments đã ghi → 4.5 |

**Error**

`N/A — không có điều kiện lỗi nghiệp vụ; nhánh chọn theo trạng thái ngày.`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `new_amount = round(after_qty × after_price)` |
| 2 | Ngày **đã khóa**: `INSERT trade_adjustments` 2 dòng, `applied_business_date = current_business_date()`: `reverse (-before_qty, -trades.amount)`, `delta (after_qty, new_amount)`. Đích (G4): thêm `tax_amount` cho cả 2 dòng |
| 3 | Ngày đã khóa: `UPDATE trades SET status = corrected` (số lượng / giá / tiền **không đổi**) |
| 4 | Ngày **chưa khóa**: `UPDATE trades SET quantity = after_qty, unit_price = after_price, amount = new_amount` |

### 4.5. Kết thúc yêu cầu và audit

| Trường | Giá trị |
|---|---|
| Input | Yêu cầu |
| Output | Yêu cầu `approved` → response 200 |

**Error**

`N/A — bước ghi cuối, lỗi DB không lường trước thì rollback toàn bộ (500).`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `UPDATE correction_requests SET status = approved, decided_by, decided_at, decision_note` |
| 2 | `write_audit('CORRECTION_APPROVE', 'trade', trade_no, {locked_day, mode: 'reverse+delta' \| 'update'})`. Đích (G2): `before` / `after` / `reason` tách cột |

---

## 5. Other Notes

- **Function này KHÔNG làm:**
  - không tính lại 完納奨励金 của kỳ đã tính (FR-INC-03, xử lý ở kỳ sau — TBD khách);
  - không sửa giao hàng đã ghi.
- `after_qty = 0` cho ngày đã khóa = hủy sau khóa: reverse toàn bộ, delta = 0. Prototype chưa cho nhập 0 ở API-COR-01.
- Duyệt 1 cấp (A01). Muốn 2 cấp theo số tiền: +15–25 人日 (LAB-1 Q01).
