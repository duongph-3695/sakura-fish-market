---
id: SPEC-SK-108
title: Đổi trạng thái tư cách người tham gia
type: system
subtype: api-design
api_id: API-PTC-03
endpoint: /api/participants/{id}/status
method: POST
media_type: application/json
feature: participant
screen_id: [SK_PARTICIPANT_DETAIL]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../participant/technical-design/CHANGE_PARTICIPANT_STATUS_TECH.md, ../../../participant/screen-specification/SK_PARTICIPANT_DETAIL_SPEC.md]
---

# API-PTC-03 — POST /api/participants/{id}/status

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Đổi trạng thái tư cách (有効 / 一時停止 / 失効 / 再審査中) của 1 người tham gia, kèm lý do.
- Ghi lịch sử và audit.
- Có hiệu lực **ngay** cho các giao dịch xác định sau đó.
- `expired → active` bị chặn: phải qua `reexam` (FIG-010).

**Xác thực:** Session cookie (Supabase Auth). Vai trò `SETTLEMENT`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Path Parameters | `id` | Integer | `8` | ID người tham gia | |
| 2 | Body Parameters | `status` | string | `suspended` | Một trong `active`, `suspended`, `expired`, `reexam`; khác trạng thái hiện tại | |
| 3 | Body Parameters | `reason` | string | `支払遅延（業務規程第◯条）` | Lý do, 1–200 ký tự | |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Đổi thành công | <pre>{<br>  "id": 8,<br>  "code": "N06",<br>  "kind": "intermediary",<br>  "basis_type": "permit",<br>  "status": "suspended",<br>  "valid_to": "2027-06-30"<br>}</pre> | |
| 2 | 400 | Vi phạm quy tắc | <pre>{<br>  "errors": [ { "error_code": "INVALID_TRANSITION", "error_description": "この状態遷移は許可されていません（失効 → 有効）。", "error_extra": { "from": "expired", "to": "active" } } ]<br>}</pre> | `INVALID_TRANSITION`, `NO_CHANGE`, `REASON_REQUIRED`, `VALIDATION` |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không có vai trò SETTLEMENT | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：SETTLEMENT）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 404 | Người tham gia không tồn tại | <pre>{<br>  "errors": [ { "error_code": "NOT_FOUND", "error_description": "対象データが見つかりません。", "error_extra": {} } ]<br>}</pre> | Thiết kế đích |
| 6 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- 許可 của 仲卸 được tạm dừng có điều kiện theo 業務規程; 承認 của 売買参加者 thủ tục nhẹ hơn. API dùng chung, nhưng **lý do** bắt buộc để kiểm toán phân biệt.
- Gia hạn `valid_to` / đổi số căn cứ: thuộc màn hình sửa thông tin (SCR-102 sửa) — ngoài phạm vi spec này.
- **Câu hỏi mở / TBD:** ai được đổi tư cách — prototype gán SETTLEMENT; RFP FR-PARTY-01 ghi "運用担当者". Chờ khách xác nhận vai trò.
