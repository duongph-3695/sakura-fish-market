---
id: SPEC-SK-103
title: Ghi kết quả 目利き cho lot
type: system
subtype: api-design
api_id: API-LOT-04
endpoint: /api/lots/{id}/evaluate
method: POST
media_type: application/json
feature: lot-intake
screen_id: [SK_LOT_DETAIL]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../lot-intake/screen-specification/SK_LOT_DETAIL_SPEC.md]
---

# API-LOT-04 — POST /api/lots/{id}/evaluate

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Lưu kết quả đánh giá bằng mắt (目利き / 下見) do người đánh giá nhập:
- 等級 (bắt buộc), 所見 (tùy chọn);
- lot `received` chuyển `evaluated`, từ đó mới giao dịch được;
- đánh giá lại lot đã `evaluated` / `sold_out` được phép: ghi đè 等級, audit giữ lịch sử.

Hệ thống **không** suy luận chất lượng (SCOPE-OUT-01, CAP-HUMAN-01).

**Xác thực:** Session cookie (Supabase Auth). Vai trò `JUDGE`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Path Parameters | `id` | Integer | `36` | ID lot, thuộc 業務日 đang mở | |
| 2 | Body Parameters | `grade` | string | `上` | 等級, 1 trong danh mục `特上 / 上 / 中 / 並` (thiết kế đích: master 等級) | Prototype: text tự do |
| 3 | Body Parameters | `note` | string | `鮮度良好・身締まり` | 所見, tối đa 200 ký tự | `[optional]` |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Ghi thành công | <pre>{<br>  "id": 36,<br>  "lot_no": "L20261210-006",<br>  "status": "evaluated",<br>  "grade": "上",<br>  "evaluation_note": "鮮度良好・身締まり",<br>  "evaluated_at": "2026-12-10T03:05:00+09:00"<br>}</pre> | Trả lại toàn bộ dòng lot |
| 2 | 400 | Validation / ngày đã khóa | <pre>{<br>  "errors": [ { "error_code": "DAY_LOCKED", "error_description": "業務日 2026-12-09 はロック済みです。訂正申請を行ってください。", "error_extra": {} } ]<br>}</pre> | `VALIDATION` (thiếu 等級), `DAY_LOCKED` |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không có vai trò JUDGE | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：JUDGE）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 404 | Lot không tồn tại | <pre>{<br>  "errors": [ { "error_code": "LOT_NOT_FOUND", "error_description": "ロットが見つかりません。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 6 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Đánh giá lại sau khi đã có giao dịch: không ảnh hưởng giao dịch đã xác định (giá đã chốt).
- **Câu hỏi mở / TBD:** danh mục 等級 chính thức của chợ (prototype dùng `特上 / 上 / 中 / 並` theo seed) — chờ khách.
