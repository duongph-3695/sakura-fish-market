---
id: SPEC-SK-101
title: Xác định 相対取引
type: system
subtype: api-design
api_id: API-TRD-03
endpoint: /api/trades/aitai
method: POST
media_type: application/json
feature: trading
screen_id: [SK_AITAI_ENTRY]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../trading/technical-design/CONFIRM_TRADE_TECH.md, ../../../trading/screen-specification/SK_AITAI_ENTRY_SPEC.md]
---

# API-TRD-03 — POST /api/trades/aitai

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Xác định 1 giao dịch 相対取引 (luồng chính, khoảng 90% giá trị):
- trừ số còn lại của lot;
- tạo giao dịch `A{YYYYMMDD}-{nnn}`;
- ghi audit.

Tư cách người mua (BR-PERM-01), 参加上限 và số còn lại (BR-LOT-02) được kiểm **tại thời điểm gọi**, trong transaction. Gọi từ màn hình SK_AITAI_ENTRY khi 取引担当 bấm 確定.

**Xác thực:** Session cookie (Supabase Auth). Vai trò `TRADE`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Header Parameters | `Idempotency-Key` | string | `3f2c…-uuid` | UUID v4, chống ghi trùng khi gửi lại | `[optional]` — thiết kế đích (ADR-007) |
| 2 | Body Parameters | `lot_id` | Integer | `31` | ID lot. Lot phải thuộc 業務日 đang mở và đã 目利き (`evaluated`) | |
| 3 | Body Parameters | `buyer_id` | Integer | `3` | ID người mua. Không phải 卸売業者; trạng thái `active`; 業務日 trong hạn hiệu lực | |
| 4 | Body Parameters | `quantity` | number | `12.5` | Số lượng, > 0, tối đa 1 chữ số thập phân, ≤ `lots.available_qty` | |
| 5 | Body Parameters | `unit_price` | Integer | `1200` | Đơn giá yên / đơn vị, số nguyên > 0 | |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Xác định thành công | <pre>{<br>  "id": 95,<br>  "trade_no": "A20261210-012",<br>  "business_date": "2026-12-10",<br>  "lot_id": 31,<br>  "trade_type": "aitai",<br>  "buyer_id": 3,<br>  "quantity": 12.5,<br>  "unit_price": 1200,<br>  "amount": 15000,<br>  "status": "confirmed",<br>  "confirmed_at": "2026-12-10T04:15:00+09:00"<br>}</pre> | `amount = round(quantity × unit_price)`, trước thuế |
| 2 | 400 | Validation | <pre>{<br>  "errors": [<br>    {<br>      "error_code": "VALIDATION",<br>      "error_description": "数量を正しく入力してください。",<br>      "error_extra": { "field": "quantity" }<br>    }<br>  ]<br>}</pre> | Thiếu / sai kiểu tham số |
| 3 | 400 | Vi phạm quy tắc nghiệp vụ | <pre>{<br>  "errors": [<br>    {<br>      "error_code": "BUYER_INELIGIBLE",<br>      "error_description": "海幸 は許可が無効（失効）のため取引できません。",<br>      "error_extra": { "buyer_id": 7 }<br>    }<br>  ]<br>}</pre> | `error_code` ∈ `BUYER_INELIGIBLE`, `BUYER_NOT_ALLOWED`, `BUYER_NOT_FOUND`, `CREDIT_LIMIT`, `LOT_NOT_EVALUATED`, `QTY_EXCEEDED`, `DAY_LOCKED` |
| 4 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 403 | Không có vai trò TRADE / tài khoản dừng | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：TRADE）。", "error_extra": {} } ]<br>}</pre> | Cũng có thể là `ACCOUNT_DISABLED` |
| 6 | 404 | Lot không tồn tại | <pre>{<br>  "errors": [ { "error_code": "LOT_NOT_FOUND", "error_description": "ロットが見つかりません。", "error_extra": { "lot_id": 999 } } ]<br>}</pre> | Thiết kế đích (prototype trả 400) |
| 7 | 409 | Trùng Idempotency-Key, khác nội dung | <pre>{<br>  "errors": [ { "error_code": "DUPLICATE_REQUEST", "error_description": "この操作は既に処理されています。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 8 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Thuế (`tax_amount`) được thêm vào response ở thiết kế đích (gap G4).
- Thứ tự kiểm và khóa dòng: xem [CONFIRM_TRADE_TECH.md](../../../trading/technical-design/CONFIRM_TRADE_TECH.md).
- Prototype trả lỗi dạng `{ "error": "CODE: message" }` (gap G8).
- **Câu hỏi mở / TBD:** 参加上限 là tiền theo 業務日 (A08) hay tín dụng — chờ khách (SAKURA_DESIGN Q3).
