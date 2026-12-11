---
id: SPEC-SK-102
title: Nhập kết quả cuối của せり
type: system
subtype: api-design
api_id: API-TRD-04
endpoint: /api/trades/seri
method: POST
media_type: application/json
feature: trading
screen_id: [SK_SERI_ENTRY]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../trading/technical-design/CONFIRM_TRADE_TECH.md, ../../../trading/screen-specification/SK_SERI_ENTRY_SPEC.md]
---

# API-TRD-04 — POST /api/trades/seri

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Ghi **kết quả cuối** của 1 phiên せり cho 1 lot, có thể nhiều người thắng (chia số lượng). Mỗi người thắng thành 1 giao dịch `S{YYYYMMDD}-{nnn}`.

- **Một transaction:** chỉ cần 1 người thắng vi phạm quy tắc thì hủy toàn bộ, không ghi phần nào.
- Hệ thống không chạy phiên đấu giá và không đọc ký hiệu tay (SCOPE-OUT-02). せり人 đọc kết quả, 取引担当 nhập.

**Xác thực:** Session cookie (Supabase Auth). Vai trò `TRADE`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Header Parameters | `Idempotency-Key` | string | `uuid` | Chống ghi trùng | `[optional]` — thiết kế đích |
| 2 | Body Parameters | `lot_id` | Integer | `32` | Lot đã 目利き, thuộc 業務日 đang mở | |
| 3 | Body Parameters | `confirmer` | string | `佐藤` | Người xác nhận せり (せり人), 1–50 ký tự, không toàn khoảng trắng | FR-SERI-02 |
| 4 | Body Parameters | `winners` | array | `[{…}]` | 1–20 người thắng. Tổng `quantity` ≤ `available_qty` của lot | |
| 5 | Body Parameters | `winners[].buyer_id` | Integer | `3` | Chỉ 仲卸 / 売買参加者 (買出人 không tham gia せり) | |
| 6 | Body Parameters | `winners[].quantity` | number | `40` | > 0, 1 chữ số thập phân | |
| 7 | Body Parameters | `winners[].unit_price` | Integer | `640` | Giá trúng, số nguyên > 0 | |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Ghi thành công | <pre>[<br>  { "id": 96, "trade_no": "S20261210-013", "trade_type": "seri", "buyer_id": 3, "quantity": 40, "unit_price": 640, "amount": 25600, "seri_confirmer": "佐藤", "status": "confirmed" },<br>  { "id": 97, "trade_no": "S20261210-014", "trade_type": "seri", "buyer_id": 9, "quantity": 20, "unit_price": 650, "amount": 13000, "seri_confirmer": "佐藤", "status": "confirmed" }<br>]</pre> | Mảng giao dịch, đúng thứ tự `winners` |
| 2 | 400 | Validation | <pre>{<br>  "errors": [ { "error_code": "VALIDATION", "error_description": "落札者 2 の数量を正しく入力してください。", "error_extra": { "index": 1, "field": "quantity" } } ]<br>}</pre> | |
| 3 | 400 | Vi phạm quy tắc | <pre>{<br>  "errors": [ { "error_code": "BUYER_NOT_ALLOWED", "error_description": "買出人はせりに参加できません。", "error_extra": { "index": 0, "buyer_id": 13 } } ]<br>}</pre> | `error_code` ∈ `BUYER_NOT_ALLOWED`, `BUYER_INELIGIBLE`, `CREDIT_LIMIT`, `QTY_EXCEEDED`, `LOT_NOT_EVALUATED`, `DAY_LOCKED`, `CONFIRMER_REQUIRED`, `WINNER_REQUIRED`. `error_extra.index` = người thắng gây lỗi (thiết kế đích) |
| 4 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 403 | Không có vai trò TRADE | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：TRADE）。", "error_extra": {} } ]<br>}</pre> | |
| 6 | 404 | Lot không tồn tại | <pre>{<br>  "errors": [ { "error_code": "LOT_NOT_FOUND", "error_description": "ロットが見つかりません。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 7 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- 20 người thắng là giới hạn chống lạm dụng của thiết kế; RFP không nêu. Cần khách xác nhận.
- Prototype chưa trả `error_extra.index`: người dùng không biết dòng nào lỗi khi có nhiều người thắng. Task LAB-5.
- **Câu hỏi mở / TBD:** có nhập gộp sau phiên (CSV) không — giả định Q13: nhập ngay theo lot, không có CSV.
