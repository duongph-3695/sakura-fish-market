---
id: SPEC-SK-002
title: Database Design — 桜水産市場 運営支援システム
type: system
subtype: database-design
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
system_name: 桜水産市場 運営支援システム (sakura-fish-market)
schema_name: public
character_set: UTF8
related: [../../_common/SAKURA_DESIGN.md, ../../_common/adr/README.md]
---

# 桜水産市場 運営支援システム — Database Design

| | |
|---|---|
| System Name | 桜水産市場 運営支援システム (`sakura-fish-market`) |
| Schema | `public` (Supabase PostgreSQL 15, project `nktbvrdtxcitophtzinp`, Tokyo) |
| CHARACTER SET | UTF8 |
| Updated by | Phan Hà Dương |
| Note | §4.1–4.14 = **đối chiếu 1-1 với bảng đã tạo thật** ở `supabase/migrations/001_schema.sql` (LAB-2). §4.15–4.19 = bảng mới của thiết kế đích. Khác biệt prototype ↔ thiết kế ở §5 |

---

## 1. Lịch sử sửa đổi

| No | Version | Action | Sheet / Bảng | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ schema prototype LAB-2 + thiết kế đích | 2026-12-11 | Phan Hà Dương | |

---

## 2. Danh sách bảng

| No | Schema | Category | Tên bảng (logic) | Tên bảng (vật lý) | Mô tả | Note | Status |
|---|---|---|---|---|---|---|---|
| 1 | public | master | Tài khoản nội bộ | [`profiles`](#41-profiles) | Hồ sơ + vai trò của người dùng Supabase Auth | | Approved |
| 2 | public | master | Mặt hàng | [`items`](#42-items) | Loại cá, đơn vị, thuế suất | | Approved |
| 3 | public | master | 業務日 | [`business_days`](#43-business_days) | Ngày làm việc của chợ, trạng thái khóa | ADR-004 | Approved |
| 4 | public | master | Người tham gia | [`participants`](#44-participants) | 4 loại, căn cứ pháp lý, hiệu lực, 参加上限 | ADR-006 | Approved |
| 5 | public | transaction | Lịch sử tư cách | [`participant_status_history`](#45-participant_status_history) | Mỗi lần đổi trạng thái tư cách | | Approved |
| 6 | public | transaction | Lot | [`lots`](#46-lots) | Lot nhập chợ + kết quả 目利き | | Approved |
| 7 | public | transaction | Giao dịch | [`trades`](#47-trades) | 相対取引 và kết quả せり | | Modify (G1, G4) |
| 8 | public | transaction | 訂正申請 | [`correction_requests`](#48-correction_requests) | Yêu cầu sửa giao dịch, before / after, duyệt | | Approved |
| 9 | public | transaction | Điều chỉnh sau khóa | [`trade_adjustments`](#49-trade_adjustments) | Dòng reverse / delta | ADR-003 | Modify (G4) |
| 10 | public | transaction | Giao hàng | [`deliveries`](#410-deliveries) | Giao nhiều lần / giao thiếu / trả hàng | | Approved |
| 11 | public | master | Version tỷ lệ | [`rate_versions`](#411-rate_versions) | Tỷ lệ 完納奨励金 có ngày hiệu lực | ADR-005 | Approved |
| 12 | public | transaction | Thu tiền | [`payments`](#412-payments) | Số tiền phải trả / ngày trả theo kỳ | Prototype: seed. Đích: import CSV | Decision (provisional) |
| 13 | public | transaction | Kết quả 奨励金 | [`incentive_results`](#413-incentive_results) | Kết quả tính theo người tham gia × kỳ | | Approved |
| 14 | public | transaction | Audit log | [`audit_logs`](#414-audit_logs) | Mọi thao tác ghi | | Modify (G2) |
| 15 | public | master | Bộ đếm chứng từ | [`doc_counters`](#415-doc_counters) | Cấp số lot / giao dịch theo ngày | Mới (G1, ADR-008) | Decision (provisional) |
| 16 | public | transaction | Khóa chống trùng | [`idempotency_keys`](#416-idempotency_keys) | Chống ghi trùng khi gửi lại | Mới (G5, ADR-007) | Decision (provisional) |
| 17 | public | transaction | Hàng đợi thông báo | [`notification_outbox`](#417-notification_outbox) | Email chờ gửi, retry 3 lần | Mới (G3, BR-NOTIFY-01) | Decision (provisional) |
| 18 | public | master | Lịch nghỉ chợ | [`market_holidays`](#418-market_holidays) | Ngày không mở 業務日 | Mới (G9, ADR-004) | Undecided |
| 19 | public | master | Kỳ thưởng | [`incentive_periods`](#419-incentive_periods) | Trạng thái kỳ: đã chốt chi trả thì không tính lại | Mới (G10, ADR-005) | Undecided |

---

## 3. ER Diagram

```mermaid
erDiagram
  profiles ||--o{ lots : "id → created_by / evaluated_by"
  profiles ||--o{ trades : "id → confirmed_by"
  profiles ||--o{ correction_requests : "id → requested_by / decided_by"
  profiles ||--o{ business_days : "id → locked_by"
  business_days ||--o{ lots : "business_date"
  business_days ||--o{ trades : "business_date"
  business_days ||--o{ trade_adjustments : "business_date → applied_business_date"
  participants ||--o{ lots : "id → wholesaler_id"
  participants ||--o{ trades : "id → buyer_id"
  participants ||--o{ participant_status_history : "id → participant_id"
  participants ||--o{ payments : "id → participant_id"
  participants ||--o{ incentive_results : "id → participant_id"
  items ||--o{ lots : "id → item_id"
  lots ||--o{ trades : "id → lot_id"
  trades ||--o{ correction_requests : "id → trade_id"
  trades ||--o{ trade_adjustments : "id → trade_id"
  trades ||--o{ deliveries : "id → trade_id"
  correction_requests ||--o{ trade_adjustments : "id → correction_id"
  rate_versions ||--o{ incentive_results : "id → rate_version_id"

  profiles {
    uuid id PK "auth.users.id"
    text email
    text full_name
    text_array roles
    boolean active
  }
  items {
    serial id PK
    text code "UNIQUE"
    text name
    text unit
    numeric tax_rate
  }
  business_days {
    date business_date PK
    text status "open | locked"
    uuid locked_by FK
    timestamptz locked_at
    text unlock_reason
  }
  participants {
    serial id PK
    text code "UNIQUE"
    text name
    text kind "wholesaler | intermediary | trading_participant | buyer"
    text basis_type "market_registration | permit | approval | site_registration"
    text basis_no
    date valid_from
    date valid_to
    text status "active | suspended | expired | reexam"
    numeric credit_limit "参加上限 / 業務日"
  }
  participant_status_history {
    bigserial id PK
    int participant_id FK
    text from_status
    text to_status
    text reason
    uuid changed_by FK
  }
  lots {
    serial id PK
    text lot_no "UNIQUE"
    date business_date FK
    int wholesaler_id FK
    int item_id FK
    numeric quantity
    numeric available_qty ">= 0"
    text status "received | evaluated | sold_out"
    text grade
    uuid evaluated_by FK
  }
  trades {
    serial id PK
    text trade_no "UNIQUE"
    date business_date FK
    int lot_id FK
    text trade_type "aitai | seri"
    int buyer_id FK
    numeric quantity
    numeric unit_price
    numeric amount
    text status "confirmed | cancelled | corrected"
    text seri_confirmer
    uuid confirmed_by FK
  }
  correction_requests {
    serial id PK
    int trade_id FK
    text reason
    numeric before_qty
    numeric before_price
    numeric after_qty
    numeric after_price
    text status "pending | approved | rejected"
    uuid requested_by FK
    uuid decided_by FK
  }
  trade_adjustments {
    serial id PK
    int trade_id FK
    int correction_id FK
    text kind "reverse | delta"
    numeric quantity
    numeric amount
    date applied_business_date FK
  }
  deliveries {
    serial id PK
    int trade_id FK
    text kind "normal | shortage | return"
    numeric quantity
    text note
    uuid delivered_by FK
  }
  rate_versions {
    serial id PK
    text version_no "UNIQUE"
    numeric rate_percent
    numeric min_eligible_amount
    date effective_from
    text status "draft | approved | rejected"
    uuid drafted_by FK
    uuid approved_by FK
  }
  payments {
    serial id PK
    int participant_id FK
    text period "YYYY-MM"
    numeric amount
    date due_date
    date paid_date
  }
  incentive_results {
    serial id PK
    int participant_id FK
    text period
    numeric eligible_amount
    numeric overdue_amount
    int rate_version_id FK
    numeric rate_percent
    numeric incentive
  }
  audit_logs {
    bigserial id PK
    timestamptz at
    uuid actor_id
    text actor_email
    text action
    text entity
    text entity_id
    jsonb detail
  }
```

> Sơ đồ trên là **14 bảng đã có trong prototype**. 5 bảng mới (§4.15–4.19) không có khóa ngoại tới bảng nghiệp vụ, trừ `incentive_periods` (tham chiếu bởi `incentive_results.period` ở thiết kế đích). Không vẽ để sơ đồ dễ đọc.
> Kiểu `text_array` trong sơ đồ = `text[]` (Mermaid không cho dấu `[]` trong tên kiểu).

---

## 4. Định nghĩa bảng

Quy ước chung:
- Mọi bảng bật RLS, policy `read_authenticated` (SELECT cho `authenticated`).
- Không có policy ghi; ghi chỉ qua hàm RPC (ADR-002).
- `uuid` tham chiếu `profiles.id`.
- Timestamp là `timestamptz` (lưu UTC, hiển thị JST).

### 4.1. `profiles`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Tài khoản nội bộ | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `profiles` | Sửa bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Overview | 1 dòng / 1 user của Supabase Auth: tên, vai trò, còn hoạt động không | Note | Mật khẩu / MFA nằm ở `auth.users`, không ở đây |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | User ID | `id` | UUID | N/A | Yes | | = `auth.users.id` |
| 2 | | Email | `email` | TEXT | N/A | Yes | | |
| 3 | | Họ tên | `full_name` | TEXT | N/A | Yes | | |
| 4 | | Vai trò | `roles` | TEXT[] | N/A | Yes | `'{}'` | Giá trị: INTAKE, JUDGE, TRADE, DELIVERY, SETTLEMENT, RULE_ADMIN, SYS_ADMIN |
| 5 | | Còn hoạt động | `active` | BOOLEAN | N/A | Yes | `true` | `false` → API trả 403 `ACCOUNT_DISABLED` |
| 6 | | Tạo lúc | `created_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `profiles_pkey` | id | Yes | Yes | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `profiles_id_fkey` | `id` | `auth.users` | `id` | ON DELETE CASCADE |

### 4.2. `items`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Mặt hàng | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `items` | Sửa bởi / ngày | — |
| Overview | Danh mục loại cá: mã, tên, đơn vị, thuế suất | Note | Thuế suất theo mặt hàng (A11: mặc định 8%) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | UNI | Mã | `code` | TEXT | N/A | Yes | | VD `AJI` |
| 3 | | Tên | `name` | TEXT | N/A | Yes | | VD マアジ |
| 4 | | Đơn vị | `unit` | TEXT | N/A | Yes | `'kg'` | Q18: đơn vị theo mặt hàng |
| 5 | | Thuế suất % | `tax_rate` | NUMERIC | 4,2 | Yes | `8.00` | Chưa được dùng ở prototype (G4) |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `items_pkey` | id | Yes | Yes | |
| 2 | `items_code_key` | code | No | Yes | |

**Khoá ngoại:** N/A — bảng master gốc.

### 4.3. `business_days`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | 業務日 | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `business_days` | Sửa bởi / ngày | — |
| Overview | Mỗi ngày chợ 1 dòng; `open` = đang làm việc, `locked` = đã đối soát và khóa | Note | 業務日 hiện tại = `max(business_date) where status = 'open'` (ADR-004) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | 業務日 | `business_date` | DATE | N/A | Yes | | |
| 2 | | Trạng thái | `status` | TEXT | N/A | Yes | `'open'` | CHECK `open`, `locked` |
| 3 | | Người khóa | `locked_by` | UUID | N/A | No | | |
| 4 | | Khóa lúc | `locked_at` | TIMESTAMPTZ | N/A | No | | |
| 5 | | Lý do mở khóa | `unlock_reason` | TEXT | N/A | No | | Chỉ lưu lần mở khóa gần nhất; lịch sử đầy đủ ở `audit_logs` |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `business_days_pkey` | business_date | Yes | Yes | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `business_days_locked_by_fkey` | `locked_by` | `profiles` | `id` | |

### 4.4. `participants`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Người tham gia | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `participants` | Sửa bởi / ngày | — |
| Overview | 卸売業者 / 仲卸 / 売買参加者 / 買出人 với căn cứ pháp lý riêng | Note | Constraint `kind_basis` ép 1-1 loại ↔ căn cứ (ADR-006) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | UNI | Mã người tham gia | `code` | TEXT | N/A | Yes | | VD `N01` |
| 3 | | Tên | `name` | TEXT | N/A | Yes | | |
| 4 | | Loại | `kind` | TEXT | N/A | Yes | | CHECK `wholesaler`, `intermediary`, `trading_participant`, `buyer` |
| 5 | | Căn cứ | `basis_type` | TEXT | N/A | Yes | | CHECK `market_registration`, `permit` (許可), `approval` (承認), `site_registration` |
| 6 | | Số căn cứ | `basis_no` | TEXT | N/A | Yes | | Số 許可 / 承認 / 登録 |
| 7 | | Hiệu lực từ | `valid_from` | DATE | N/A | Yes | | |
| 8 | | Hiệu lực đến | `valid_to` | DATE | N/A | Yes | | So với 業務日 khi xác định (BR-PERM-01) |
| 9 | | Trạng thái | `status` | TEXT | N/A | Yes | `'active'` | CHECK `active`, `suspended`, `expired`, `reexam` |
| 10 | | 参加上限 / 業務日 | `credit_limit` | NUMERIC | 14,0 | No | | Chỉ dùng cho `trading_participant`; NULL = không giới hạn |
| 11 | | Điện thoại | `phone` | TEXT | N/A | No | | Dữ liệu cá nhân (G7) |
| 12 | | Ghi chú | `note` | TEXT | N/A | No | | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `participants_pkey` | id | Yes | Yes | |
| 2 | `participants_code_key` | code | No | Yes | |

**Khoá ngoại:** N/A — bảng master gốc. Constraint: `kind_basis` (CHECK loại ↔ căn cứ).

### 4.5. `participant_status_history`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Lịch sử tư cách | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `participant_status_history` | Sửa bởi / ngày | — |
| Overview | 1 dòng / 1 lần đổi trạng thái tư cách | Note | Chỉ thêm, không sửa / xóa |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | BIGSERIAL | N/A | Yes | | |
| 2 | | Người tham gia | `participant_id` | INT | N/A | Yes | | |
| 3 | | Trạng thái cũ | `from_status` | TEXT | N/A | Yes | | |
| 4 | | Trạng thái mới | `to_status` | TEXT | N/A | Yes | | |
| 5 | | Lý do | `reason` | TEXT | N/A | Yes | | |
| 6 | | Người đổi | `changed_by` | UUID | N/A | No | | NULL = batch hết hạn (EV3, thiết kế đích) |
| 7 | | Đổi lúc | `changed_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `participant_status_history_pkey` | id | Yes | Yes | |
| 2 | `idx_psh_participant` *(đích)* | participant_id, changed_at | No | No | Prototype chưa có |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `participant_status_history_participant_id_fkey` | `participant_id` | `participants` | `id` | |
| 2 | `participant_status_history_changed_by_fkey` | `changed_by` | `profiles` | `id` | |

### 4.6. `lots`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Lot | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `lots` | Sửa bởi / ngày | — |
| Overview | Lot hàng nhập chợ theo 業務日, số còn lại để bán, kết quả 目利き | Note | Trạng thái: `received` → `evaluated` → `sold_out` (quay về `evaluated` khi hủy / giảm số) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | UNI | Số lot | `lot_no` | TEXT | N/A | Yes | | `L{YYYYMMDD}-{nnn}` (G1) |
| 3 | | 業務日 | `business_date` | DATE | N/A | Yes | | |
| 4 | | 卸売業者 | `wholesaler_id` | INT | N/A | Yes | | Phải là `kind = wholesaler`, `active` (kiểm ở `create_lot`) |
| 5 | | Mặt hàng | `item_id` | INT | N/A | Yes | | |
| 6 | | Tên tàu | `vessel` | TEXT | N/A | No | | |
| 7 | | Nơi đánh bắt | `origin` | TEXT | N/A | No | | |
| 8 | | Số lượng nhập | `quantity` | NUMERIC | 10,1 | Yes | | CHECK > 0 |
| 9 | | Số còn bán được | `available_qty` | NUMERIC | 10,1 | Yes | | CHECK ≥ 0 (BR-LOT-02) |
| 10 | | Trạng thái | `status` | TEXT | N/A | Yes | `'received'` | CHECK `received`, `evaluated`, `sold_out` |
| 11 | | 等級 | `grade` | TEXT | N/A | No | | Người đánh giá nhập, hệ thống không suy luận |
| 12 | | 所見 | `evaluation_note` | TEXT | N/A | No | | |
| 13 | | Người đánh giá | `evaluated_by` | UUID | N/A | No | | |
| 14 | | Đánh giá lúc | `evaluated_at` | TIMESTAMPTZ | N/A | No | | |
| 15 | | Người tạo | `created_by` | UUID | N/A | No | | |
| 16 | | Tạo lúc | `created_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `lots_pkey` | id | Yes | Yes | |
| 2 | `lots_lot_no_key` | lot_no | No | Yes | |
| 3 | `idx_lots_business_date` *(đích)* | business_date, status | No | No | Prototype chưa có; cần cho 600 lot / ngày |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `lots_business_date_fkey` | `business_date` | `business_days` | `business_date` | |
| 2 | `lots_wholesaler_id_fkey` | `wholesaler_id` | `participants` | `id` | |
| 3 | `lots_item_id_fkey` | `item_id` | `items` | `id` | |
| 4 | `lots_evaluated_by_fkey` | `evaluated_by` | `profiles` | `id` | |
| 5 | `lots_created_by_fkey` | `created_by` | `profiles` | `id` | |

### 4.7. `trades`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Giao dịch | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `trades` | Sửa bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Overview | 1 dòng / 1 giao dịch đã xác định. 相対取引 (`aitai`) là luồng chính; せり chỉ nhập kết quả cuối, 1 dòng / 1 người thắng | Note | Ngày đã khóa thì số lượng / giá / tiền **bất biến** (ADR-003) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | UNI | Số giao dịch | `trade_no` | TEXT | N/A | Yes | | `A{YYYYMMDD}-{nnn}` / `S{YYYYMMDD}-{nnn}` (G1) |
| 3 | | 業務日 | `business_date` | DATE | N/A | Yes | | = 業務日 của lot |
| 4 | | Lot | `lot_id` | INT | N/A | Yes | | |
| 5 | | Hình thức | `trade_type` | TEXT | N/A | Yes | | CHECK `aitai`, `seri` |
| 6 | | Người mua | `buyer_id` | INT | N/A | Yes | | Kiểm tư cách lúc xác định (BR-PERM-01) |
| 7 | | Số lượng | `quantity` | NUMERIC | 10,1 | Yes | | CHECK > 0 |
| 8 | | Đơn giá (yên / đơn vị) | `unit_price` | NUMERIC | 10,0 | Yes | | CHECK > 0 |
| 9 | | Thành tiền (trước thuế) | `amount` | NUMERIC | 14,0 | Yes | | `round(quantity × unit_price)` |
| 10 | | Trạng thái | `status` | TEXT | N/A | Yes | `'confirmed'` | CHECK `confirmed`, `cancelled`, `corrected` |
| 11 | | Người xác nhận せり | `seri_confirmer` | TEXT | N/A | No | | Bắt buộc khi `seri` (FR-SERI-02) |
| 12 | | Người xác định | `confirmed_by` | UUID | N/A | No | | |
| 13 | | Xác định lúc | `confirmed_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |
| 14 | | Lý do hủy | `cancel_reason` | TEXT | N/A | No | | |
| 15 | | Thuế suất *(đích)* | `tax_rate` | NUMERIC | 4,2 | Yes | | **G4**: snapshot từ `items.tax_rate` lúc xác định |
| 16 | | Tiền thuế *(đích)* | `tax_amount` | NUMERIC | 14,0 | Yes | | **G4**: `floor(amount × tax_rate / 100)`; cách làm tròn TBD |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `trades_pkey` | id | Yes | Yes | |
| 2 | `trades_trade_no_key` | trade_no | No | Yes | |
| 3 | `idx_trades_day_buyer` *(đích)* | business_date, buyer_id, status | No | No | Cho kiểm 参加上限 và báo cáo |
| 4 | `idx_trades_lot` *(đích)* | lot_id | No | No | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `trades_business_date_fkey` | `business_date` | `business_days` | `business_date` | |
| 2 | `trades_lot_id_fkey` | `lot_id` | `lots` | `id` | |
| 3 | `trades_buyer_id_fkey` | `buyer_id` | `participants` | `id` | |
| 4 | `trades_confirmed_by_fkey` | `confirmed_by` | `profiles` | `id` | |

### 4.8. `correction_requests`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | 訂正申請 | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `correction_requests` | Sửa bởi / ngày | — |
| Overview | Yêu cầu sửa số lượng / giá của giao dịch đã xác định, kèm before / after và kết quả duyệt | Note | Tối đa 1 yêu cầu `pending` / giao dịch (kiểm ở hàm, chưa có unique index — xem index 2) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | | Giao dịch | `trade_id` | INT | N/A | Yes | | |
| 3 | | Lý do | `reason` | TEXT | N/A | Yes | | |
| 4 | | Số lượng trước | `before_qty` | NUMERIC | 10,1 | Yes | | Snapshot lúc tạo yêu cầu |
| 5 | | Đơn giá trước | `before_price` | NUMERIC | 10,0 | Yes | | |
| 6 | | Số lượng sau | `after_qty` | NUMERIC | 10,1 | Yes | | 0 = hủy toàn bộ sau khi khóa |
| 7 | | Đơn giá sau | `after_price` | NUMERIC | 10,0 | Yes | | |
| 8 | | Trạng thái | `status` | TEXT | N/A | Yes | `'pending'` | CHECK `pending`, `approved`, `rejected` |
| 9 | | Người yêu cầu | `requested_by` | UUID | N/A | No | | maker |
| 10 | | Yêu cầu lúc | `requested_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |
| 11 | | Người quyết định | `decided_by` | UUID | N/A | No | | checker, ≠ `requested_by` |
| 12 | | Quyết định lúc | `decided_at` | TIMESTAMPTZ | N/A | No | | |
| 13 | | Ghi chú quyết định | `decision_note` | TEXT | N/A | No | | Bắt buộc khi từ chối (kiểm ở API) |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `correction_requests_pkey` | id | Yes | Yes | |
| 2 | `uq_correction_pending` *(đích)* | trade_id WHERE status = 'pending' | No | Yes | Partial unique index: chặn race 2 yêu cầu cùng lúc |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `correction_requests_trade_id_fkey` | `trade_id` | `trades` | `id` | |
| 2 | `correction_requests_requested_by_fkey` | `requested_by` | `profiles` | `id` | |
| 3 | `correction_requests_decided_by_fkey` | `decided_by` | `profiles` | `id` | |

### 4.9. `trade_adjustments`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Điều chỉnh sau khóa | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `trade_adjustments` | Sửa bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Overview | Dòng `reverse` (âm dòng gốc) + `delta` (giá trị mới) khi 訂正 giao dịch của ngày đã khóa | Note | Ghi vào 業務日 đang mở (`applied_business_date`), không vào ngày gốc (ADR-003) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | | Giao dịch gốc | `trade_id` | INT | N/A | Yes | | |
| 3 | | 訂正申請 | `correction_id` | INT | N/A | No | | |
| 4 | | Loại | `kind` | TEXT | N/A | Yes | | CHECK `reverse`, `delta` |
| 5 | | Số lượng | `quantity` | NUMERIC | 10,1 | Yes | | `reverse` âm |
| 6 | | Thành tiền | `amount` | NUMERIC | 14,0 | Yes | | `reverse` âm |
| 7 | | 業務日 ghi nhận | `applied_business_date` | DATE | N/A | Yes | | |
| 8 | | Tạo lúc | `created_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |
| 9 | | Tiền thuế *(đích)* | `tax_amount` | NUMERIC | 14,0 | Yes | | **G4** |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `trade_adjustments_pkey` | id | Yes | Yes | |
| 2 | `idx_adj_applied_date` *(đích)* | applied_business_date | No | No | Cho đối soát ngày |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `trade_adjustments_trade_id_fkey` | `trade_id` | `trades` | `id` | |
| 2 | `trade_adjustments_correction_id_fkey` | `correction_id` | `correction_requests` | `id` | |
| 3 | `trade_adjustments_applied_business_date_fkey` | `applied_business_date` | `business_days` | `business_date` | |

### 4.10. `deliveries`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Giao hàng | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `deliveries` | Sửa bởi / ngày | — |
| Overview | Nhiều lần giao cho 1 giao dịch; giao thiếu / trả hàng bắt buộc lý do | Note | Lũy kế `normal + shortage` ≤ số lượng giao dịch |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | | Giao dịch | `trade_id` | INT | N/A | Yes | | |
| 3 | | Loại | `kind` | TEXT | N/A | Yes | `'normal'` | CHECK `normal`, `shortage` (giao thiếu, chốt phần thiếu), `return` (trả hàng) |
| 4 | | Số lượng | `quantity` | NUMERIC | 10,1 | Yes | | CHECK > 0 |
| 5 | | Lý do / ghi chú | `note` | TEXT | N/A | No | | Bắt buộc khi `kind ≠ normal` (kiểm ở hàm) |
| 6 | | Người giao | `delivered_by` | UUID | N/A | No | | |
| 7 | | Giao lúc | `delivered_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `deliveries_pkey` | id | Yes | Yes | |
| 2 | `idx_deliveries_trade` *(đích)* | trade_id | No | No | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `deliveries_trade_id_fkey` | `trade_id` | `trades` | `id` | |
| 2 | `deliveries_delivered_by_fkey` | `delivered_by` | `profiles` | `id` | |

### 4.11. `rate_versions`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Version tỷ lệ | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `rate_versions` | Sửa bởi / ngày | — |
| Overview | Tỷ lệ 完納奨励金 + ngưỡng tối thiểu, có ngày hiệu lực, soạn / duyệt tách người | Note | ADR-005 |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | UNI | Số version | `version_no` | TEXT | N/A | Yes | | `v{n}` |
| 3 | | Tỷ lệ % | `rate_percent` | NUMERIC | 5,3 | Yes | | CHECK > 0 |
| 4 | | Ngưỡng tối thiểu | `min_eligible_amount` | NUMERIC | 14,0 | Yes | `0` | Dưới ngưỡng → 0 |
| 5 | | Hiệu lực từ | `effective_from` | DATE | N/A | Yes | | > 業務日 lúc soạn |
| 6 | | Trạng thái | `status` | TEXT | N/A | Yes | `'draft'` | CHECK `draft`, `approved`, `rejected` |
| 7 | | Ghi chú | `note` | TEXT | N/A | No | | |
| 8 | | Người soạn | `drafted_by` | UUID | N/A | No | | |
| 9 | | Soạn lúc | `drafted_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |
| 10 | | Người duyệt | `approved_by` | UUID | N/A | No | | ≠ `drafted_by` |
| 11 | | Duyệt lúc | `approved_at` | TIMESTAMPTZ | N/A | No | | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `rate_versions_pkey` | id | Yes | Yes | |
| 2 | `rate_versions_version_no_key` | version_no | No | Yes | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `rate_versions_drafted_by_fkey` | `drafted_by` | `profiles` | `id` | |
| 2 | `rate_versions_approved_by_fkey` | `approved_by` | `profiles` | `id` | |

### 4.12. `payments`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Thu tiền | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `payments` | Sửa bởi / ngày | — |
| Overview | Số phải trả của người tham gia theo kỳ, hạn trả, ngày trả thực tế | Note | **Prototype: dữ liệu seed.** Đích: import CSV thu tiền từ kế toán (EV2, A04) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | | Người tham gia | `participant_id` | INT | N/A | Yes | | |
| 3 | | Kỳ | `period` | TEXT | N/A | Yes | | `YYYY-MM` |
| 4 | | Số tiền | `amount` | NUMERIC | 14,0 | Yes | | Trước thuế (giả định A03 / Q2) |
| 5 | | Hạn trả | `due_date` | DATE | N/A | Yes | | |
| 6 | | Ngày trả | `paid_date` | DATE | N/A | No | | NULL = chưa trả; > `due_date` = trễ, không ân hạn |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `payments_pkey` | id | Yes | Yes | |
| 2 | `uq_payments_import` *(đích)* | participant_id, period, due_date | No | Yes | Khóa chống trùng khi import lại CSV |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `payments_participant_id_fkey` | `participant_id` | `participants` | `id` | |

### 4.13. `incentive_results`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Kết quả 奨励金 | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `incentive_results` | Sửa bởi / ngày | — |
| Overview | Kết quả tính 完納奨励金 theo người tham gia × kỳ, snapshot version tỷ lệ đã dùng | Note | Prototype tính lại = xóa + ghi lại cả kỳ (G10) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | SERIAL | N/A | Yes | | |
| 2 | | Người tham gia | `participant_id` | INT | N/A | Yes | | |
| 3 | | Kỳ | `period` | TEXT | N/A | Yes | | `YYYY-MM` |
| 4 | | Số tiền đúng hạn | `eligible_amount` | NUMERIC | 14,0 | Yes | | |
| 5 | | Số tiền trễ / chưa trả | `overdue_amount` | NUMERIC | 14,0 | Yes | | |
| 6 | | Version tỷ lệ | `rate_version_id` | INT | N/A | No | | |
| 7 | | Tỷ lệ % (snapshot) | `rate_percent` | NUMERIC | 5,3 | No | | |
| 8 | | Tiền thưởng | `incentive` | NUMERIC | 14,0 | Yes | | `floor(eligible × rate / 100 × 110 / 100)` hoặc 0 |
| 9 | | Tính lúc | `calculated_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `incentive_results_pkey` | id | Yes | Yes | |
| 2 | `incentive_results_participant_id_period_key` | participant_id, period | No | Yes | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `incentive_results_participant_id_fkey` | `participant_id` | `participants` | `id` | |
| 2 | `incentive_results_rate_version_id_fkey` | `rate_version_id` | `rate_versions` | `id` | |

### 4.14. `audit_logs`

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Audit log | Tạo bởi / ngày | Phan Hà Dương / 2026-12-10 |
| Tên bảng (vật lý) | `audit_logs` | Sửa bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Overview | Mọi thao tác ghi: ai, lúc nào, hành động, đối tượng, chi tiết | Note | Chỉ thêm. Giữ 7 năm (DR-RET-01) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | BIGSERIAL | N/A | Yes | | |
| 2 | | Thời điểm | `at` | TIMESTAMPTZ | N/A | Yes | `now()` | Giờ thực, không phải 業務日 |
| 3 | | Người thực hiện | `actor_id` | UUID | N/A | No | | **Không FK** có chủ ý: audit phải còn kể cả khi tài khoản bị xóa |
| 4 | | Email người thực hiện | `actor_email` | TEXT | N/A | No | | Snapshot |
| 5 | | Hành động | `action` | TEXT | N/A | Yes | | VD `TRADE_CONFIRM`, `CORRECTION_APPROVE`, `DAY_LOCK`, `ROLE_CHANGE` |
| 6 | | Loại đối tượng | `entity` | TEXT | N/A | Yes | | `lot`, `trade`, `participant`, `business_day`, `rate_version`, `account`, `period` |
| 7 | | Mã đối tượng | `entity_id` | TEXT | N/A | No | | Mã nghiệp vụ (số lot / giao dịch…) |
| 8 | | Chi tiết | `detail` | JSONB | N/A | No | | |
| 9 | | Trước *(đích)* | `before` | JSONB | N/A | No | | **G2**: giá trị trước khi đổi (06-04) |
| 10 | | Sau *(đích)* | `after` | JSONB | N/A | No | | **G2** |
| 11 | | Lý do *(đích)* | `reason` | TEXT | N/A | No | | **G2**: tách khỏi `detail` để tìm kiếm |
| 12 | | 業務日 *(đích)* | `business_date` | DATE | N/A | No | | **G2**: tìm audit theo ngày chợ |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `audit_logs_pkey` | id | Yes | Yes | |
| 2 | `idx_audit_entity` *(đích)* | entity, entity_id, at | No | No | Màn hình tìm audit (SCR-1104) |

**Khoá ngoại:** N/A — `actor_id` cố ý không có FK (xem Note cột 3).

### 4.15. `doc_counters` *(thiết kế đích — G1, ADR-008)*

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Bộ đếm chứng từ | Tạo bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Tên bảng (vật lý) | `doc_counters` | Sửa bởi / ngày | — |
| Overview | Số cuối cùng đã cấp theo loại chứng từ × 業務日 | Note | Cấp bằng `INSERT … ON CONFLICT DO UPDATE … RETURNING` trong transaction ghi |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | Loại chứng từ | `doc_type` | TEXT | N/A | Yes | | CHECK `LOT`, `AITAI`, `SERI` |
| 2 | PRI | 業務日 | `business_date` | DATE | N/A | Yes | | |
| 3 | | Số cuối | `last_no` | INT | N/A | Yes | `0` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `doc_counters_pkey` | doc_type, business_date | Yes | Yes | |

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `doc_counters_business_date_fkey` | `business_date` | `business_days` | `business_date` | |

### 4.16. `idempotency_keys` *(thiết kế đích — G5, ADR-007)*

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Khóa chống trùng | Tạo bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Tên bảng (vật lý) | `idempotency_keys` | Sửa bởi / ngày | — |
| Overview | Kết quả của request ghi đã xử lý, theo `Idempotency-Key` | Note | Xóa sau 48 giờ (pg_cron) |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | Key | `key` | UUID | N/A | Yes | | Header `Idempotency-Key` |
| 2 | | Người gửi | `actor_id` | UUID | N/A | Yes | | Key chỉ hợp lệ với đúng người gửi |
| 3 | | Endpoint | `endpoint` | TEXT | N/A | Yes | | VD `POST /api/deliveries` |
| 4 | | Hash nội dung | `request_hash` | TEXT | N/A | Yes | | SHA-256 của body |
| 5 | | HTTP status trả về | `response_status` | INT | N/A | Yes | | |
| 6 | | Body trả về | `response_body` | JSONB | N/A | Yes | | |
| 7 | | Tạo lúc | `created_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `idempotency_keys_pkey` | key | Yes | Yes | |
| 2 | `idx_idem_created` | created_at | No | No | Cho job dọn dẹp |

**Khoá ngoại:** N/A — `actor_id` không FK (giống `audit_logs`).

### 4.17. `notification_outbox` *(thiết kế đích — G3, BR-NOTIFY-01)*

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Hàng đợi thông báo | Tạo bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Tên bảng (vật lý) | `notification_outbox` | Sửa bởi / ngày | — |
| Overview | Email / thông báo in-app chờ gửi. Hàm nghiệp vụ chỉ INSERT vào đây; job EV5 gửi | Note | Không gọi SMTP trong transaction nghiệp vụ |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | ID | `id` | BIGSERIAL | N/A | Yes | | |
| 2 | | Sự kiện | `event` | TEXT | N/A | Yes | | VD `PERMIT_EXPIRING_30D`, `EXPORT_FAILED`, `DELIVERY_STALLED` |
| 3 | | Mức độ | `severity` | TEXT | N/A | Yes | `'normal'` | CHECK `normal`, `critical` |
| 4 | | Kênh | `channel` | TEXT | N/A | Yes | | CHECK `in_app`, `email` (SMS / FAX ngoài phạm vi) |
| 5 | | Người nhận | `recipient` | TEXT | N/A | Yes | | Email hoặc mã vai trò |
| 6 | | Nội dung | `payload` | JSONB | N/A | Yes | | |
| 7 | | Trạng thái | `status` | TEXT | N/A | Yes | `'pending'` | CHECK `pending`, `sent`, `failed` |
| 8 | | Số lần thử | `attempts` | INT | N/A | Yes | `0` | Tối đa 3 |
| 9 | | Thử lại lúc | `next_attempt_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |
| 10 | | Lỗi cuối | `last_error` | TEXT | N/A | No | | |
| 11 | | Tạo lúc | `created_at` | TIMESTAMPTZ | N/A | Yes | `now()` | |

**Index**

| No. | Tên index | Cột | Primary key | Unique | Note |
|---|---|---|---|---|---|
| 1 | `notification_outbox_pkey` | id | Yes | Yes | |
| 2 | `idx_outbox_pending` | status, next_attempt_at | No | No | |

**Khoá ngoại:** N/A.

### 4.18. `market_holidays` *(thiết kế đích — G9, ADR-004)*

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Lịch nghỉ chợ | Tạo bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Tên bảng (vật lý) | `market_holidays` | Sửa bởi / ngày | — |
| Overview | Ngày chợ nghỉ (ngoài Chủ nhật); `lock_business_day` bỏ qua khi mở ngày kế tiếp | Note | SYS_ADMIN nhập hằng năm (Q19). Status Undecided: chờ khách xác nhận Chủ nhật có luôn nghỉ không |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | Ngày nghỉ | `holiday_date` | DATE | N/A | Yes | | |
| 2 | | Tên | `name` | TEXT | N/A | Yes | | VD 年末休市 |

**Index:** `market_holidays_pkey` (holiday_date). **Khoá ngoại:** N/A.

### 4.19. `incentive_periods` *(thiết kế đích — G10, ADR-005)*

| | | | |
|---|---|---|---|
| Tên bảng (logic) | Kỳ thưởng | Tạo bởi / ngày | Phan Hà Dương / 2026-12-11 |
| Tên bảng (vật lý) | `incentive_periods` | Sửa bởi / ngày | — |
| Overview | Trạng thái kỳ: `calculated` (tính lại được) → `fixed` (đã chốt chi trả, không tính lại) | Note | Status Undecided: chờ khách xác nhận quy trình chi trả |

**Định nghĩa cột**

| No. | Key | Tên logic | Tên vật lý | Data Type | Size | Not Null | Default | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | PRI | Kỳ | `period` | TEXT | N/A | Yes | | `YYYY-MM` |
| 2 | | Trạng thái | `status` | TEXT | N/A | Yes | `'calculated'` | CHECK `calculated`, `fixed` |
| 3 | | Người chốt | `fixed_by` | UUID | N/A | No | | ≠ người tính (maker / checker) |
| 4 | | Chốt lúc | `fixed_at` | TIMESTAMPTZ | N/A | No | | |

**Index:** `incentive_periods_pkey` (period).

**Khoá ngoại**

| No. | Tên khoá ngoại | Cột | Bảng đích | Cột đích | Note |
|---|---|---|---|---|---|
| 1 | `incentive_periods_fixed_by_fkey` | `fixed_by` | `profiles` | `id` | |

---

## 5. Khác biệt prototype ↔ thiết kế

Mục bổ sung, không có trong biểu mẫu BM-2-901-50 (yêu cầu của đề LAB-4: "phát hiện chỗ prototype làm khác thiết kế").

Phát hiện bằng cách đọc lại `001_schema.sql` + route handler, đối chiếu với RFP / giả định LAB-1. Mỗi dòng là 1 task ở LAB-5.

| Gap | Prototype đang làm | Thiết kế đích | Rủi ro nếu giữ nguyên | Liên quan |
|---|---|---|---|---|
| **G1** | Số lot / giao dịch = `count(*) + 1` theo ngày; A và S dùng chung dãy số | Bảng `doc_counters`, mỗi loại 1 dãy | Trùng số khi 2 người xác định cùng lúc → lỗi unique giữa cao điểm | ADR-008 |
| **G2** | `audit_logs` chỉ có `detail` JSON tự do | Thêm `before`, `after`, `reason`, `business_date` | Không chứng minh được before / after theo 06-04 cho mọi thao tác | FR-AUDIT-01 |
| **G3** | Không có thông báo | `notification_outbox` + job gửi, retry 3 lần | Không đạt BR-NOTIFY-01 | SAKURA_DESIGN EV4–EV5 |
| **G4** | Không tính thuế; `items.tax_rate` không dùng | `tax_rate`, `tax_amount` trên `trades` và `trade_adjustments` | CSV kế toán thiếu trường thuế bắt buộc (08-03) | IF-ACC-01, A11 |
| **G5** | Chỉ online; không chống gửi trùng | `idempotency_keys` + PWA queue cho lot / giao hàng | Rớt mạng → nhập lại → ghi trùng | ADR-007, NFR-AVL-02 |
| **G6** | Kiểm 参加上限 bằng `sum()` không khóa dòng người mua | `SELECT … FOR UPDATE` dòng `participants` trước khi cộng | 2 giao dịch đồng thời cùng vượt hạn mức | ADR-006 |
| **G7** | `authenticated` đọc được **mọi** bảng (gồm `payments`, `audit_logs`, `profiles`); API `/api/audit` không kiểm vai trò | Policy SELECT theo vai trò cho 3 bảng trên; API audit chỉ SYS_ADMIN / SETTLEMENT | Lộ dữ liệu thu tiền và nhật ký cho mọi nhân viên | SAKURA_DESIGN §7 |
| **G8** | Đối tượng không tồn tại → 400; format lỗi `{error}` | 404 `NOT_FOUND`; format `{errors:[…]}` theo BM-52 | Client khó phân biệt lỗi | api-conventions §3 |
| **G9** | Mở ngày kế tiếp chỉ bỏ Chủ nhật | Đọc `market_holidays` | Mở 業務日 vào ngày nghỉ chợ | ADR-004 |
| **G10** | Tính lại 奨励金 = xóa + ghi lại cả kỳ, kể cả kỳ đã chi | `incentive_periods.status = fixed` chặn tính lại | Số đã chi bị thay đổi âm thầm | ADR-005, FR-INC-03 |
| **G11** | `participants.status` không tự chuyển `expired` khi quá `valid_to` | Batch EV3 lúc 01:50 | Màn hình hiển thị "有効" cho người đã hết hạn (giao dịch vẫn bị chặn nhờ `check_buyer`) | FR-PARTY-03 |
| **G12** | Thiếu index cho truy vấn theo ngày / người mua | Index *(đích)* ở §4.6, 4.7, 4.9, 4.10, 4.14 | Chậm khi đủ 13 tháng dữ liệu chuyển đổi | NFR-PERF-01 |

**Không phải gap (đã đúng như thiết kế):** constraint `kind_basis`, `available_qty >= 0`, reverse / delta, maker / checker, 業務日 tách đồng hồ, version tỷ lệ, `GRANT` chỉ SELECT, audit cùng transaction. Đã kiểm bằng 30 test quy tắc.
