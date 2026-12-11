---
id: SPEC-SK-304
title: Tính 完納奨励金
type: system
subtype: detail-design
design_id: CALCULATE_INCENTIVE
function: calculate_incentives
endpoint: POST /api/incentives
component: calculate_incentives
feature: incentive
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../screen-specification/SK_INCENTIVE_SPEC.md, ../../system-design/api-design/incentive/API-INC-02_API.md, ../../_common/adr/ADR-005-rate-versioning.md]
---

# CALCULATE_INCENTIVE — Tính 完納奨励金

> Biểu mẫu: **BM-2-901-53 v01** — Detail Design (Chart + Description) · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Mục / Bước | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ `001_schema.sql` (LAB-2) + thiết kế đích G10 | 2026-12-11 | Phan Hà Dương | |

---

## 2. Sequence diagram

![CALCULATE_INCENTIVE sequence](./assets/CALCULATE_INCENTIVE_sequence.png)

**File nguồn của sơ đồ:** khối Mermaid bên dưới.

<details>
<summary>Bản Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as 照合担当
    participant FE as SK_INCENTIVE
    participant API as POST /api/incentives
    participant RPC as calculate_incentives
    participant DB as PostgreSQL
    U->>FE: Chọn kỳ → 計算実行
    FE->>API: {period: "2026-11"}
    API->>RPC: rpc(calculate_incentives)
    RPC->>RPC: require_role('SETTLEMENT') + period_end = ngày cuối tháng
    RPC->>DB: (đích) incentive_periods.status ≠ fixed?
    RPC->>DB: rate_versions approved, effective_from ≤ period_end, mới nhất
    RPC->>DB: DELETE incentive_results WHERE period
    RPC->>DB: Gom payments theo người tham gia: đúng hạn / trễ
    RPC->>DB: INSERT incentive_results (floor × rate × 110/100 hoặc 0)
    RPC->>DB: INSERT audit_logs (INCENTIVE_CALC)
    RPC-->>API: kết quả của kỳ
    API-->>FE: 200 + mảng kết quả
    alt Không có version / kỳ đã chốt
        RPC-->>API: raise NO_RATE / INVALID_STATUS
        API-->>FE: 400
    end
```

</details>

---

## 3. Description

*Tính 完納奨励金 cho 1 kỳ (tháng), theo người tham gia, từ dữ liệu thu tiền.*

Kết quả lưu snapshot version tỷ lệ đã dùng. Tính lại cùng kỳ cho cùng kết quả nếu dữ liệu thu tiền không đổi. Kỳ đã chốt chi trả thì không tính lại (đích).

---

## 4. Detail function

### 4.1. Kiểm quyền và kỳ

| Trường | Giá trị |
|---|---|
| Input | `p_period` (`YYYY-MM`) |
| Output | `period_end` → 4.2 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có vai trò SETTLEMENT | `PERMISSION_DENIED`, dừng | 403 |
| Sai định dạng kỳ / tháng tương lai | `VALIDATION`, dừng (route handler — đích) | 400 |
| (Đích, G10) `incentive_periods.status = fixed` | `INVALID_STATUS`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `require_role('SETTLEMENT')` |
| 2 | `period_end = to_date(p_period || '-01') + 1 month - 1 day` |

### 4.2. Chọn version tỷ lệ

| Trường | Giá trị |
|---|---|
| Input | `period_end` |
| Output | `rv` (version) → 4.3 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có version `approved` với `effective_from ≤ period_end` | `NO_RATE`, rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `SELECT … FROM rate_versions WHERE status = 'approved' AND effective_from <= period_end ORDER BY effective_from DESC LIMIT 1` |

### 4.3. Tính và ghi kết quả

| Trường | Giá trị |
|---|---|
| Input | `p_period`, `rv` |
| Output | Các dòng `incentive_results` của kỳ → 4.4 |

**Error**

`N/A — tính toán thuần trên dữ liệu đã có; người không có dữ liệu thu tiền thì không có dòng.`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `DELETE FROM incentive_results WHERE period = p_period` (thay toàn bộ kết quả cũ của kỳ) |
| 2 | Theo từng `participant_id` trong `payments` của kỳ: `ontime = sum(amount) WHERE paid_date IS NOT NULL AND paid_date <= due_date`; `overdue = sum(amount) WHERE paid_date IS NULL OR paid_date > due_date` — **không ân hạn** |
| 3 | `incentive = ontime >= rv.min_eligible_amount ? floor(ontime × rv.rate_percent / 100 × 110 / 100) : 0` |
| 4 | `INSERT incentive_results(participant_id, period, eligible_amount = ontime, overdue_amount = overdue, rate_version_id = rv.id, rate_percent = rv.rate_percent, incentive)` |

### 4.4. Audit và trả kết quả

| Trường | Giá trị |
|---|---|
| Input | Kỳ |
| Output | `SETOF incentive_results` → response 200 |

**Error**

`N/A`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `write_audit('INCENTIVE_CALC', 'period', p_period, {rate_version})` |
| 2 | `RETURN QUERY SELECT * FROM incentive_results WHERE period = p_period` |

---

## 5. Other Notes

- **Function này KHÔNG làm:**
  - không import dữ liệu thu tiền (EV2 là job riêng);
  - không chi trả;
  - không tính theo từng giao dịch.
- Làm tròn: `floor` sau khi nhân đủ cả 2 hệ số (BR-INC-01). Thứ tự nhân không làm đổi kết quả vì kiểu `numeric` chính xác.
- Giả định cần khách chốt:
  - "số tiền đủ điều kiện" là trước thuế (A03);
  - 1 tỷ lệ + ngưỡng tối thiểu, trong khi A03 ghi "bậc theo bảng CSV" — cần làm rõ;
  - đối tượng: mọi người tham gia có dữ liệu thu tiền (A03 nói chỉ 仲卸 / 売買参加者 → **khác prototype**, task LAB-5: lọc `kind`).
