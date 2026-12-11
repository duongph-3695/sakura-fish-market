---
id: SPEC-SK-303
title: Khóa 業務日
type: system
subtype: detail-design
design_id: LOCK_BUSINESS_DAY
function: lock_business_day
endpoint: POST /api/closing/lock
component: lock_business_day
feature: closing
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../screen-specification/SK_DAILY_CLOSING_SPEC.md, ../../system-design/api-design/closing/API-CLS-02_API.md, ../../_common/adr/ADR-004-business-day.md]
---

# LOCK_BUSINESS_DAY — Khóa 業務日

> Biểu mẫu: **BM-2-901-53 v01** — Detail Design (Chart + Description) · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Mục / Bước | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ `001_schema.sql` (LAB-2) + thiết kế đích EV1, G9 | 2026-12-11 | Phan Hà Dương | |

---

## 2. Sequence diagram

![LOCK_BUSINESS_DAY sequence](./assets/LOCK_BUSINESS_DAY_sequence.png)

**File nguồn của sơ đồ:** khối Mermaid bên dưới.

<details>
<summary>Bản Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as 照合担当
    participant FE as SK_DAILY_CLOSING
    participant API as POST /api/closing/lock
    participant RPC as lock_business_day
    participant DB as PostgreSQL
    participant JOB as EV1 xuất CSV (đích)
    U->>FE: Bấm 業務日をロック → xác nhận
    FE->>API: {date}
    API->>RPC: rpc(lock_business_day)
    RPC->>RPC: require_role('SETTLEMENT')
    RPC->>DB: Đếm 訂正申請 pending của ngày
    RPC->>DB: UPDATE business_days SET locked WHERE status = open
    RPC->>DB: Tính ngày chợ kế tiếp (bỏ Chủ nhật, market_holidays) → INSERT business_days
    RPC->>DB: INSERT audit_logs (DAY_LOCK) + INSERT outbox / job EV1
    RPC-->>API: business_day
    API-->>FE: 200
    FE-->>U: Đã khóa, mở 業務日 mới
    JOB->>DB: Đọc dữ liệu ngày đã khóa → CSV → Storage
    alt Còn 訂正 pending / ngày không mở
        RPC-->>API: raise PENDING_CORRECTION / INVALID_STATUS
        API-->>FE: 400
    end
```

</details>

---

## 3. Description

*照合担当 khóa 1 業務日 sau khi đối soát.*

Sau khi khóa:
- mọi thao tác ghi vào ngày đó bị `DAY_LOCKED`;
- sửa chỉ qua 訂正 (reverse / delta);
- mở ngày chợ kế tiếp để công việc sáng hôm sau ghi vào đúng ngày;
- (đích) kích hoạt xuất CSV đối soát cho kế toán (IF-ACC-01).

---

## 4. Detail function

### 4.1. Kiểm quyền và điều kiện khóa

| Trường | Giá trị |
|---|---|
| Input | `p_date`; phiên người dùng |
| Output | Ngày đủ điều kiện → 4.2 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có vai trò SETTLEMENT | `PERMISSION_DENIED`, dừng | 403 |
| Có `correction_requests` `pending` cho giao dịch của `p_date` | `PENDING_CORRECTION`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `require_role('SETTLEMENT')` |
| 2 | `EXISTS (correction_requests c JOIN trades t … WHERE t.business_date = p_date AND c.status = 'pending')` |

### 4.2. Khóa ngày

| Trường | Giá trị |
|---|---|
| Input | `p_date` |
| Output | Dòng `business_days` đã khóa → 4.3 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Ngày không tồn tại hoặc không ở trạng thái `open` (đã bị khóa ở máy khác) | `INVALID_STATUS`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `UPDATE business_days SET status = locked, locked_by = auth.uid(), locked_at = now() WHERE business_date = p_date AND status = 'open'` — điều kiện `status = 'open'` trong WHERE thay cho khóa dòng: 2 người khóa cùng lúc thì người sau không update được dòng nào |

### 4.3. Mở ngày chợ kế tiếp

| Trường | Giá trị |
|---|---|
| Input | `p_date` |
| Output | Ngày kế tiếp `open` → 4.4 |

**Error**

`N/A — INSERT … ON CONFLICT DO NOTHING: ngày kế tiếp đã có thì giữ nguyên.`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `next = p_date + 1` |
| 2 | Lặp: nếu `next` là Chủ nhật (prototype) hoặc có trong `market_holidays` (đích, G9) → `next + 1` |
| 3 | `INSERT business_days(next) ON CONFLICT DO NOTHING` |

### 4.4. Audit và kích hoạt xuất dữ liệu

| Trường | Giá trị |
|---|---|
| Input | Ngày đã khóa |
| Output | Response 200 với dòng `business_days` |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| (Đích) Job EV1 xuất CSV lỗi | **Đi tiếp**: khóa vẫn có hiệu lực. Ghi `notification_outbox` severity `critical`; retry 3 lần / 5 phút; còn lỗi thì hiện nút 再出力 | 200 (không ảnh hưởng response khóa) |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `write_audit('DAY_LOCK', 'business_day', p_date, {})` |
| 2 | (Đích) Ghi yêu cầu xuất vào hàng đợi; job đọc giao dịch + reverse / delta có `applied_business_date = p_date` → CSV (業務日, 参加者, 総額, 税, 状態, batch code — 08-03) → Storage |

---

## 5. Other Notes

- **Function này KHÔNG làm:**
  - không tự chạy theo giờ (khóa là thao tác của người — ADR-004);
  - không chuyển giao hàng còn thiếu (giao hàng chưa xong vẫn mở, quyết toán theo lũy kế lúc khóa — A02).
- Mở khóa (`unlock_business_day`): bắt buộc lý do, chỉ ngày `locked`; ghi `DAY_UNLOCK`. Không xóa ngày kế tiếp đã mở → có thể có 2 ngày `open`; 業務日 hiện tại vẫn là ngày lớn nhất.
- Câu hỏi treo: mở khóa có cần người thứ 2 duyệt (SAKURA_DESIGN Q4); định dạng CSV (Q1).
