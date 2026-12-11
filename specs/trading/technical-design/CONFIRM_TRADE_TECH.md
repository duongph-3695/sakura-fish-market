---
id: SPEC-SK-301
title: Xác định giao dịch (相対取引 / せり)
type: system
subtype: detail-design
design_id: CONFIRM_TRADE
function: confirm_aitai / confirm_seri → confirm_trade_internal
endpoint: POST /api/trades/aitai · POST /api/trades/seri
component: confirm_trade_internal
feature: trading
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../screen-specification/SK_AITAI_ENTRY_SPEC.md, ../screen-specification/SK_SERI_ENTRY_SPEC.md, ../../system-design/api-design/trading/API-TRD-03_API.md, ../../system-design/api-design/trading/API-TRD-04_API.md]
---

# CONFIRM_TRADE — Xác định giao dịch (相対取引 / せり)

> Biểu mẫu: **BM-2-901-53 v01** — Detail Design (Chart + Description) · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Mục / Bước | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | — | Khởi tạo từ `001_schema.sql` (LAB-2) + thiết kế đích G1, G4, G6 | 2026-12-11 | Phan Hà Dương | |

---

## 2. Sequence diagram

![CONFIRM_TRADE sequence](./assets/CONFIRM_TRADE_sequence.png)

**File nguồn của sơ đồ:** khối Mermaid bên dưới (ảnh PNG xuất từ khối này bằng mermaid.js).

<details>
<summary>Bản Mermaid</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as 取引担当
    participant FE as SK_AITAI_ENTRY
    participant API as POST /api/trades/aitai
    participant RPC as confirm_aitai
    participant SVC as confirm_trade_internal
    participant DB as PostgreSQL
    U->>FE: Nhập lot, người mua, số lượng, đơn giá → Enter
    FE->>API: {lot_id, buyer_id, quantity, unit_price}
    API->>API: Kiểm phiên + vai trò TRADE, validate định dạng
    API->>RPC: rpc(confirm_aitai) bằng JWT người dùng
    RPC->>RPC: require_role('TRADE')
    RPC->>SVC: confirm_trade_internal(…, 'aitai')
    SVC->>DB: SELECT lots … FOR UPDATE
    SVC->>SVC: Kiểm ngày mở, đã 目利き, đủ số còn lại
    SVC->>DB: SELECT participants … FOR UPDATE (đích: G6)
    SVC->>SVC: check_buyer: loại, trạng thái, hạn, 参加上限
    SVC->>DB: Cấp số (doc_counters, đích: G1)
    SVC->>DB: UPDATE lots.available_qty + INSERT trades + INSERT audit_logs
    SVC-->>RPC: trade
    RPC-->>API: trade
    API-->>FE: 200 + trade
    FE-->>U: 確定しました：…
    alt Vi phạm quy tắc (BUYER_INELIGIBLE, QTY_EXCEEDED…)
        SVC-->>API: raise '<CODE>: …' (rollback toàn bộ)
        API-->>FE: 400 + mã lỗi
    end
```

</details>

---

## 3. Description

*Xác định 1 giao dịch (相対取引) hoặc nhiều giao dịch của 1 lot (せり, mỗi người thắng 1 giao dịch).*

- Kiểm mọi quy tắc **trong cùng transaction** với lệnh ghi, sau khi khóa dòng lot (và dòng người mua — đích).
- Hai giao dịch đồng thời trên cùng lot hay cùng người mua không thể cùng vượt giới hạn.
- Kết thúc thành công:
  - lot giảm số còn lại (`sold_out` khi về 0);
  - có dòng `trades` mới;
  - có dòng audit `TRADE_CONFIRM`.
- Lỗi: không có gì thay đổi.

`confirm_seri` gọi `confirm_trade_internal` lặp cho từng người thắng **trong cùng 1 transaction** của hàm → lỗi ở người thứ n hủy cả n-1 giao dịch trước.

---

## 4. Detail function

### 4.1. Nhận request và kiểm quyền (route handler)

| Trường | Giá trị |
|---|---|
| Input | HTTP request: cookie phiên; body JSON `{lot_id, buyer_id, quantity, unit_price}` (aitai) hoặc `{lot_id, confirmer, winners[]}` (seri) |
| Output | Tham số đã ép kiểu → bước 4.2 (gọi RPC) |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có phiên | Dừng, trả `UNAUTHENTICATED` | 401 |
| `profiles.active = false` | Dừng, trả `ACCOUNT_DISABLED` | 403 |
| Không có vai trò TRADE | Dừng, trả `PERMISSION_DENIED` | 403 |
| Body không phải JSON | Dừng, trả `INVALID_JSON` | 400 |
| Thiếu / sai số (≤ 0, không phải số) | Dừng, trả `VALIDATION` kèm tên trường | 400 |
| seri: `winners` rỗng | Dừng, trả `VALIDATION` | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | Lấy user từ phiên Supabase; đọc `profiles.roles`, `active` |
| 2 | Kiểm vai trò TRADE (kiểm sớm, DB sẽ kiểm lại ở 4.2) |
| 3 | Ép kiểu `lot_id`, `buyer_id` → integer; `quantity`, `unit_price` → number > 0 |
| 4 | (Đích) Đọc header `Idempotency-Key`; có trong `idempotency_keys` với cùng hash → trả lại response đã lưu, bỏ qua các bước sau |

### 4.2. Kiểm vai trò ở DB và khóa lot

| Trường | Giá trị |
|---|---|
| Input | `p_lot`, `p_buyer`, `p_qty`, `p_price`, `p_type`, `p_confirmer` |
| Output | Dòng `lots` đã khóa → bước 4.3 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Người gọi không có vai trò TRADE / không active | `raise PERMISSION_DENIED` (SQLSTATE 42501), rollback | 403 |
| seri: `p_confirmer` rỗng | `raise CONFIRMER_REQUIRED`, rollback | 400 |
| seri: mảng người thắng rỗng | `raise WINNER_REQUIRED`, rollback | 400 |
| Lot không tồn tại | `raise LOT_NOT_FOUND`, rollback | 404 (đích) / 400 (prototype) |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `require_role('TRADE')` |
| 2 | `SELECT * FROM lots WHERE id = p_lot FOR UPDATE` — khóa dòng lot đến hết transaction; giao dịch khác cùng lot phải chờ |

### 4.3. Kiểm lot

| Trường | Giá trị |
|---|---|
| Input | Dòng lot đã khóa; `p_qty` |
| Output | Lot hợp lệ → bước 4.4 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| `business_days.status` của ngày lot ≠ `open` | `raise DAY_LOCKED`, rollback | 400 |
| `lots.status = received` (chưa 目利き) | `raise LOT_NOT_EVALUATED`, rollback | 400 |
| `p_qty > available_qty` | `raise QTY_EXCEEDED` (kèm số còn lại), rollback | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `assert_day_open(lot.business_date)` |
| 2 | Kiểm trạng thái lot |
| 3 | Kiểm số lượng |
| 4 | Tính `amount = round(p_qty × p_price)` |

### 4.4. Kiểm người mua (BR-PERM-01) — `check_buyer`

| Trường | Giá trị |
|---|---|
| Input | `p_buyer`, `p_type`, `lot.business_date`, `amount` |
| Output | Người mua hợp lệ → bước 4.5 |

**Error**

| Điều kiện lỗi | Xử lý | Status code |
|---|---|---|
| Không có người mua | `raise BUYER_NOT_FOUND`, rollback | 400 |
| `kind = wholesaler` | `raise BUYER_NOT_ALLOWED` (卸売業者 là bên bán) | 400 |
| `p_type = seri` và `kind = buyer` | `raise BUYER_NOT_ALLOWED` (買出人 không tham gia せり) | 400 |
| `status ≠ active` | `raise BUYER_INELIGIBLE` (kèm trạng thái) | 400 |
| 業務日 ngoài `[valid_from, valid_to]` | `raise BUYER_INELIGIBLE` (kèm tên căn cứ 許可 / 承認 / 登録 và ngày hết hạn) | 400 |
| `kind = trading_participant`, có `credit_limit`, tổng tiền trong ngày + `amount` > `credit_limit` | `raise CREDIT_LIMIT` (kèm đã dùng / thêm / hạn mức) | 400 |

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | (Đích, G6) `SELECT … FROM participants WHERE id = p_buyer FOR UPDATE` — tuần tự hóa các giao dịch cùng người mua để kiểm 参加上限 đúng |
| 2 | Kiểm loại theo hình thức giao dịch |
| 3 | Kiểm trạng thái và hạn hiệu lực **so với 業務日 của lot**, không so với đồng hồ |
| 4 | 参加上限: `sum(trades.amount) where buyer_id = p_buyer and business_date = 業務日 and status ≠ cancelled` |

### 4.5. Ghi dữ liệu và audit

| Trường | Giá trị |
|---|---|
| Input | Lot, người mua, `amount` |
| Output | Dòng `trades` mới → trả về route handler → response 200 |

**Error**

`N/A — mọi điều kiện nghiệp vụ đã kiểm ở 4.2–4.4. Lỗi DB không lường trước (VD mất kết nối) → rollback, route handler trả 500 INTERNAL_ERROR.`

**Detail**

| No | Nội dung xử lý |
|---|---|
| 1 | `UPDATE lots SET available_qty = available_qty - p_qty`, `status = sold_out` nếu về 0 |
| 2 | Cấp số chứng từ. Prototype: `next_no()` = `count(*) + 1` (gap G1). Đích: `doc_counters` theo `AITAI` / `SERI` (ADR-008) |
| 3 | (Đích, G4) `tax_rate` = `items.tax_rate` của lot; `tax_amount = floor(amount × tax_rate / 100)` |
| 4 | `INSERT trades` (`status = confirmed`, `confirmed_by = auth.uid()`, `seri_confirmer` nếu seri) |
| 5 | `write_audit('TRADE_CONFIRM', 'trade', trade_no, {type, lot, buyer, qty, price})` |
| 6 | (Đích) Lưu `idempotency_keys` với response |
| 7 | Commit (kết thúc hàm RPC) |

---

## 5. Other Notes

- **Function này KHÔNG làm:**
  - không tạo giao hàng (giao hàng là bước riêng, nhiều lần);
  - không tính thuế cho người mua ở prototype;
  - không gửi thông báo.
- Thứ tự khóa cố định **lot → người mua** để tránh deadlock khi 2 giao dịch cùng lúc chéo nhau.
- Hiệu năng: 2 câu `FOR UPDATE` + 1 `sum` theo index `idx_trades_day_buyer` (đích). Mục tiêu p95 ≤ 1 s (N2).
- Câu hỏi treo: 参加上限 là tiền theo ngày hay tín dụng (SAKURA_DESIGN Q3).
