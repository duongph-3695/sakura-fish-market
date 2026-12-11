---
id: SPEC-SK-107
title: Tính 完納奨励金 cho kỳ
type: system
subtype: api-design
api_id: API-INC-02
endpoint: /api/incentives
method: POST
media_type: application/json
feature: incentive
screen_id: [SK_INCENTIVE]
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../../incentive/technical-design/CALCULATE_INCENTIVE_TECH.md, ../../../incentive/screen-specification/SK_INCENTIVE_SPEC.md]
---

# API-INC-02 — POST /api/incentives

> Biểu mẫu: **BM-2-901-52 v01** — API Design · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add new | Khởi tạo | 2026-12-11 | Phan Hà Dương | |

---

## 2. 内容 / Description

Tính 完納奨励金 của 1 kỳ (tháng) cho mọi người tham gia có dữ liệu thu tiền.

`incentive = floor(số tiền trả đúng hạn × rate% / 100 × 110 / 100)`
- Trả trễ hoặc chưa trả: không tính, không ân hạn.
- Dưới ngưỡng tối thiểu: 0.
- Version tỷ lệ: bản approved hiệu lực tại ngày cuối kỳ.

Tính lại cùng kỳ sẽ thay kết quả cũ, trừ khi kỳ đã chốt (thiết kế đích).

**Xác thực:** Session cookie (Supabase Auth). Vai trò `SETTLEMENT`.

---

## 3. Request Params

| No. | Param Type | Key | Data Type | Values | Description | Note |
|---|---|---|---|---|---|---|
| 1 | Body Parameters | `period` | string | `2026-11` | Kỳ `YYYY-MM`; không được là tháng tương lai so với 業務日 | Prototype chưa kiểm tháng tương lai |

---

## 4. Responses

| No. | Status Code | Description | Example response | Note |
|---|---|---|---|---|
| 1 | 200 | Tính thành công | <pre>[<br>  {<br>    "participant_id": 3,<br>    "period": "2026-11",<br>    "eligible_amount": 5130000,<br>    "overdue_amount": 0,<br>    "rate_version_id": 2,<br>    "rate_percent": 0.35,<br>    "incentive": 19750<br>  }<br>]</pre> | Mỗi phần tử = 1 người tham gia. `19750 = floor(5130000 × 0.35 / 100 × 110 / 100)` |
| 2 | 400 | Không tính được | <pre>{<br>  "errors": [ { "error_code": "NO_RATE", "error_description": "2025-01に有効な承認済み料率版がありません。", "error_extra": { "period": "2025-01" } } ]<br>}</pre> | `NO_RATE`, `VALIDATION` (sai định dạng kỳ), `INVALID_STATUS` (kỳ đã chốt — thiết kế đích) |
| 3 | 401 | Chưa đăng nhập | <pre>{<br>  "errors": [ { "error_code": "UNAUTHENTICATED", "error_description": "セッションが切れました。再ログインしてください。", "error_extra": {} } ]<br>}</pre> | |
| 4 | 403 | Không có vai trò SETTLEMENT | <pre>{<br>  "errors": [ { "error_code": "PERMISSION_DENIED", "error_description": "この操作を行う権限がありません（必要ロール：SETTLEMENT）。", "error_extra": {} } ]<br>}</pre> | |
| 5 | 500 | Lỗi hệ thống | <pre>{<br>  "errors": [ { "error_code": "INTERNAL_ERROR", "error_description": "システムエラーが発生しました。", "error_extra": {} } ]<br>}</pre> | |

---

## 5. Other Notes

- Kết quả cho ví dụ ở dòng 200 lấy từ lần chạy thật trên DEV ngày 2026-12-10 (kỳ 2026-11, N01).
- **Câu hỏi mở / TBD:** "số tiền đủ điều kiện" trước hay sau thuế (Q2 / A03); có bậc tỷ lệ theo tỷ lệ trả đúng hạn không (A03 nói có bậc — prototype dùng 1 tỷ lệ + ngưỡng).
