---
id: SPEC-SK-104
title: Tạo 訂正申請 (maker)
type: system
subtype: api-design
api_id: API-COR-01
endpoint: /api/trades/{id}/correction
method: POST
media_type: application/json
feature: correction
screen_id: [SK_CORRECTION_DETAIL]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../correction/technical-design/DECIDE_CORRECTION_TECH.md, ./API-COR-04_API.md]
---

# API-COR-01 — POST /api/trades/{id}/correction

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Tạo yêu cầu sửa số lượng / đơn giá của 1 giao dịch đã xác định.
- Lưu snapshot before / after.
- **Chưa đổi giao dịch.** Thay đổi chỉ áp dụng khi người khác (SETTLEMENT) duyệt ở API-COR-04.
- Dùng cho cả ngày chưa khóa và đã khóa.
- Muốn hủy toàn bộ giao dịch của ngày đã khóa: `quantity = 0`.

**Xác thực:** Session cookie (Supabase Auth). Vai trò `TRADE`, `DELIVERY` hoặc `SETTLEMENT`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Path Parameters | `id` | Integer | `45` | ID giao dịch, trạng thái khác `cancelled` | |
| 2 | Body Parameters | `quantity` | number | `55` | Số lượng sau sửa, ≥ 0, 1 chữ số thập phân. 0 = hủy (chỉ cho ngày đã khóa) | Prototype chỉ nhận > 0 (task LAB-5) |
| 3 | Body Parameters | `unit_price` | Integer | `1120` | Đơn giá sau sửa, số nguyên > 0 | |
| 4 | Body Parameters | `reason` | string | `計量やり直し` | Lý do, 1–200 ký tự | |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Tạo thành công | <pre>{<br>  "id": 11,<br>  "trade_id": 45,<br>  "reason": "計量やり直し",<br>  "before_qty": 60,<br>  "before_price": 1110,<br>  "after_qty": 55,<br>  "after_price": 1120,<br>  "status": "pending",<br>  "requested_at": "2026-12-10T05:02:00+09:00"<br>}</pre> | |
| 2 | 400 | Validation / quy tắc | <pre>{<br>  "errors": [ { "error_code": "PENDING_EXISTS", "error_description": "この取引には承認待ちの訂正申請があります。", "error_extra": { "trade_id": 45 } } ]<br>}</pre> | `VALIDATION`, `REASON_REQUIRED`, `INVALID_STATUS` (đã hủy), `PENDING_EXISTS` |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không đủ vai trò | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：TRADE / DELIVERY / SETTLEMENT）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 404 | Giao dịch không tồn tại | <pre>{<br>  "errors": [ { "error_code": "NOT_FOUND", "error_description": "対象データが見つかりません。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 6 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Đính kèm file bằng chứng (FORM-CORR-01) chưa có ở prototype; thiết kế đích thêm `attachments[]` (Storage), task LAB-5.
- **Câu hỏi mở / TBD:** có hạn chót tạo yêu cầu sau khi khóa không — giả định Q01: không có hạn.
