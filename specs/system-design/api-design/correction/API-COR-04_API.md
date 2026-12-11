---
id: SPEC-SK-105
title: Duyệt / từ chối 訂正申請 (checker)
type: system
subtype: api-design
api_id: API-COR-04
endpoint: /api/corrections/{id}/decide
method: POST
media_type: application/json
feature: correction
screen_id: [SK_CORRECTION_DETAIL]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../correction/technical-design/DECIDE_CORRECTION_TECH.md, ../../../correction/screen-specification/SK_CORRECTION_DETAIL_SPEC.md]
---

# API-COR-04 — POST /api/corrections/{id}/decide

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

照合担当 duyệt hoặc từ chối 1 訂正申請 đang `pending`. Người duyệt **phải khác** người tạo yêu cầu.

Khi duyệt:
- **Ngày giao dịch chưa khóa:** cập nhật giao dịch theo giá trị mới.
- **Ngày đã khóa:** giữ nguyên giao dịch gốc, ghi 2 dòng reverse / delta vào 業務日 hiện tại (ADR-003).
- Cả hai trường hợp đều điều chỉnh số còn lại của lot.

**Xác thực:** Session cookie (Supabase Auth). Vai trò `SETTLEMENT`. MFA bắt buộc (NFR-SEC-01, thiết kế đích).

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Path Parameters | `id` | Integer | `11` | ID 訂正申請, trạng thái `pending` | |
| 2 | Body Parameters | `approve` | boolean | `true` | `true` = duyệt, `false` = từ chối | |
| 3 | Body Parameters | `note` | string | `計量票を確認済み` | Ghi chú, tối đa 200 ký tự. **Bắt buộc khi `approve = false`** | `[optional]` khi duyệt |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Duyệt / từ chối thành công | <pre>{<br>  "id": 11,<br>  "trade_id": 45,<br>  "status": "approved",<br>  "decided_at": "2026-12-10T06:10:00+09:00",<br>  "decision_note": "計量票を確認済み"<br>}</pre> | Kiểu ghi (update hay reverse + delta) xem ở API-TRD-02 hoặc audit `CORRECTION_APPROVE.detail.mode` |
| 2 | 400 | Vi phạm quy tắc | <pre>{<br>  "errors": [ { "error_code": "SAME_PERSON", "error_description": "申請者（起票者）本人は承認できません。", "error_extra": {} } ]<br>}</pre> | `SAME_PERSON`, `INVALID_STATUS` (đã xử lý), `QTY_EXCEEDED` (tăng số lượng vượt số còn lại của lot), `VALIDATION` (từ chối thiếu ghi chú) |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không có vai trò SETTLEMENT | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：SETTLEMENT）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 404 | Yêu cầu không tồn tại | <pre>{<br>  "errors": [ { "error_code": "NOT_FOUND", "error_description": "対象データが見つかりません。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 6 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Duyệt 1 cấp, không rẽ nhánh theo số tiền (giả định A01 / Q01).
- Xử lý chi tiết và thứ tự khóa: [DECIDE_CORRECTION_TECH.md](../../../correction/technical-design/DECIDE_CORRECTION_TECH.md).
- **Câu hỏi mở / TBD:** điều chỉnh sau khóa có làm đổi 完納奨励金 của kỳ đã tính không (FR-INC-03) — xử lý ở kỳ sau, chờ khách xác nhận.
