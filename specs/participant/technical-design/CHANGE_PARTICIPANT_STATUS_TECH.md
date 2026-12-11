---
id: SPEC-SK-305
title: Đổi trạng thái tư cách người tham gia
type: system
subtype: detail-design
design_id: CHANGE_PARTICIPANT_STATUS
function: change_participant_status
endpoint: POST /api/participants/{id}/status
component: change_participant_status
feature: participant
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../screen-specification/SK_PARTICIPANT_DETAIL_SPEC.md, ../../system-design/api-design/participant/API-PTC-03_API.md, ../../_common/adr/ADR-006-participant-basis.md]
---

# CHANGE_PARTICIPANT_STATUS — Đổi trạng thái tư cách người tham gia

> Biểu mẫu: **BM-2-901-53 v01** — Detail Design (Chart + Description) · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Mục / Bước | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ `001_schema.sql` (LAB-2) + batch EV3 (G11) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Sequence diagram

![CHANGE_PARTICIPANT_STATUS sequence](./assets/CHANGE_PARTICIPANT_STATUS_sequence.png)

**File nguồn của sơ đồ:** khối Mermaid bên dưới.

<details>
<summary>Bản Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as 照合担当
    participant FE as SK_PARTICIPANT_DETAIL
    participant API as POST /api/participants/{id}/status
    participant RPC as change_participant_status
    participant DB as PostgreSQL
    participant JOB as EV3 batch hết hạn (đích)
    U->>FE: 新しい状態 + 理由 → 変更する
    FE->>API: {status, reason}
    API->>API: status ∈ {active, suspended, expired, reexam}?
    API->>RPC: rpc(change_participant_status)
    RPC->>RPC: require_role('SETTLEMENT') + lý do không rỗng
    RPC->>DB: SELECT participants … FOR UPDATE
    RPC->>RPC: Kiểm bảng chuyển trạng thái
    RPC->>DB: UPDATE participants.status
    RPC->>DB: INSERT participant_status_history + INSERT audit_logs
    RPC-->>API: participant
    API-->>FE: 200
    JOB->>DB: 01:50 JST: active & valid_to < 業務日 → expired (changed_by NULL)
    alt INVALID_TRANSITION / NO_CHANGE
        RPC-->>API: raise (rollback)
        API-->>FE: 400
    end
```

</details>

---

## 3. Description

*Đổi trạng thái tư cách của 1 người tham gia, kèm lý do; ghi lịch sử và audit.*

- Trạng thái mới có hiệu lực ngay với mọi giao dịch xác định sau đó: `check_buyer` đọc trạng thái trong transaction xác định, nên giao dịch đang chờ khóa dòng người mua cũng thấy trạng thái mới (ADR-006).
- Batch EV3 (đích) dùng cùng logic để chuyển `expired` tự động khi quá hạn.

---

## 4. Detail function

### 4.1. Kiểm request

| Trường | Giá trị |
|---|---|
| Input | `id`, body `{status, reason}` |
| Output | Tham số hợp lệ → 4.2 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có vai trò SETTLEMENT | `PERMISSION_DENIED` | 403 |
| `status` không thuộc 4 giá trị | `VALIDATION` | 400 |
| `reason` rỗng | `REASON_REQUIRED` | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | Route handler kiểm vai trò + giá trị `status` |
| 2 | RPC `require_role('SETTLEMENT')`, kiểm `reason` sau trim |

### 4.2. Kiểm chuyển trạng thái

| Trường | Giá trị |
|---|---|
| Input | Dòng `participants` đã khóa, `p_status` |
| Output | Chuyển hợp lệ → 4.3 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không tìm thấy người tham gia | `NOT_FOUND` | 404 (đích) |
| Trạng thái mới = hiện tại | `NO_CHANGE`, rollback | 400 |
| `expired → active` | `INVALID_TRANSITION`, rollback (phải qua `reexam` — FIG-010) | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `SELECT … FROM participants WHERE id = p_id FOR UPDATE` |
| 2 | So với bảng chuyển trạng thái ở SK_PARTICIPANT_DETAIL_SPEC §6 |

### 4.3. Ghi trạng thái, lịch sử, audit

| Trường | Giá trị |
|---|---|
| Input | Người tham gia, trạng thái cũ / mới, lý do |
| Output | Dòng `participants` mới → response 200 |

**Error**

`N/A — bước ghi; lỗi DB không lường trước → rollback (500).`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `UPDATE participants SET status = p_status` |
| 2 | `INSERT participant_status_history(from_status, to_status, reason, changed_by = auth.uid())` |
| 3 | `write_audit('PARTICIPANT_STATUS', 'participant', code, {from, to, reason})` |
| 4 | (Đích) Nếu `to = suspended / expired`: ghi `notification_outbox` cho 取引担当 (in-app) |

---

## 5. Other Notes

- **Function này KHÔNG làm:**
  - không đổi `valid_from` / `valid_to` / số căn cứ (gia hạn là chức năng sửa thông tin cơ bản);
  - không hủy giao dịch đã xác định trước thời điểm đổi.
- Batch EV3 (đích, G11): chạy với quyền service role, `changed_by = NULL`, `reason = '有効期限到来（自動失効）'`; idempotent (chỉ chọn `status = active AND valid_to < current_business_date()`).
- Câu hỏi treo: vai trò được đổi tư cách là SETTLEMENT (prototype) hay 運用担当者 (FR-PARTY-01) — API-PTC-03 TBD.
