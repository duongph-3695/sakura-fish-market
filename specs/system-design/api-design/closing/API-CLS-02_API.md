---
id: SPEC-SK-106
title: Khóa / mở khóa 業務日
type: system
subtype: api-design
api_id: API-CLS-02
endpoint: /api/closing/lock
method: POST
media_type: application/json
feature: closing
screen_id: [SK_DAILY_CLOSING]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../closing/technical-design/LOCK_BUSINESS_DAY_TECH.md, ../../../closing/screen-specification/SK_DAILY_CLOSING_SPEC.md]
---

# API-CLS-02 — POST /api/closing/lock

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

**Khóa** (`unlock` không có / `false`):
- khóa 業務日 sau khi đối soát;
- mở ngày chợ kế tiếp;
- kích hoạt xuất CSV đối soát cho kế toán (EV1, thiết kế đích).

**Mở khóa** (`unlock = true`): thao tác ngoại lệ, bắt buộc lý do.

**Xác thực:** Session cookie (Supabase Auth). Vai trò `SETTLEMENT`. MFA bắt buộc (thiết kế đích).

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Body Parameters | `date` | date | `2026-12-10` | 業務日 cần khóa / mở khóa | |
| 2 | Body Parameters | `unlock` | boolean | `false` | `true` = mở khóa | `[optional]`, mặc định `false` |
| 3 | Body Parameters | `reason` | string | `会計出力の再作成のため` | Lý do mở khóa, 1–200 ký tự | Bắt buộc khi `unlock = true` |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Khóa / mở khóa thành công | <pre>{<br>  "business_date": "2026-12-10",<br>  "status": "locked",<br>  "locked_at": "2026-12-10T10:20:00+09:00"<br>}</pre> | Ngày kế tiếp đã được mở; client tải lại 業務日 hiện tại |
| 2 | 400 | Vi phạm quy tắc | <pre>{<br>  "errors": [ { "error_code": "PENDING_CORRECTION", "error_description": "承認待ちの訂正申請があるためロックできません。", "error_extra": { "pending": 1 } } ]<br>}</pre> | `PENDING_CORRECTION`, `INVALID_STATUS` (ngày không ở trạng thái mở / khóa), `REASON_REQUIRED`, `VALIDATION` |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không có vai trò SETTLEMENT | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：SETTLEMENT）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Thiết kế đích tách thành 2 endpoint (`/lock`, `/unlock`) để audit và phân quyền rõ hơn; prototype gộp 1 endpoint.
- Lỗi xuất CSV (EV1) **không** làm khóa thất bại: khóa vẫn có hiệu lực, báo lỗi Critical, có nút xuất lại.
- **Câu hỏi mở / TBD:** mở khóa có cần người thứ 2 duyệt không (SAKURA_DESIGN Q4).
