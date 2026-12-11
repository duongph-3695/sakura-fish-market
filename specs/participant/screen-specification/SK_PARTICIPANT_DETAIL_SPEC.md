---
id: SPEC-SK-206
title: 参加者詳細・資格状態変更
type: ui
screen_id: SK_PARTICIPANT_DETAIL
feature: participant
feature_id: SCR-102 / SCR-103
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/participant/API-PTC-03_API.md, ../technical-design/CHANGE_PARTICIPANT_STATUS_TECH.md]
---

# SK_PARTICIPANT_DETAIL — 参加者詳細・資格状態変更

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/participants/[id]`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_PARTICIPANT_DETAIL wireframe (HTML nguồn)](./assets/SK_PARTICIPANT_DETAIL_wireframe.html)

![SK_PARTICIPANT_DETAIL layout](./assets/SK_PARTICIPANT_DETAIL_layout.png)

![SK_PARTICIPANT_DETAIL annotated](./assets/SK_PARTICIPANT_DETAIL_annotated.png)

---

## 3. Description

*Xem căn cứ pháp lý, hiệu lực, lịch sử tư cách và giao dịch gần đây của 1 người tham gia; đổi trạng thái tư cách kèm lý do (modal SCR-103).*

Màn hình phải làm rõ **4 loại người tham gia có 4 căn cứ khác nhau**:

| 区分 | 参加根拠 |
|---|---|
| 卸売業者 | 市場登録 |
| 仲卸 | **許可** (có điều kiện xét duyệt, tạm dừng / thu hồi có điều kiện) |
| 売買参加者 | **承認** (thủ tục nhẹ hơn, có 参加上限) |
| 買出人 | 取引場所登録 |

Không gộp 許可 và 承認 (12-06, ADR-006).

**Người dùng:** xem: mọi vai trò; đổi trạng thái: `SETTLEMENT`.

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-102 / SCR-103` + {code} {name} | Label | - | |
| 2.0 | Badge 区分 | Label | - | |
| 3.0 | ← 一覧へ | Button | - | |
| 4.0 | Nút 資格状態の変更 | Button | - | Chỉ khi có SETTLEMENT |
| **B** | **基本情報・参加根拠** | | | |
| 1.0 | 状態 | Label | - | Badge: 有効 (xanh) / 一時停止 (vàng) / 失効 (đỏ) / 再審査中 (vàng) |
| 2.0 | 区分 | Label | - | |
| 3.0 | 参加根拠 | Label | - | Tên căn cứ + số (VD 「許可 許-1025」) |
| 4.0 | 有効期間 | Label | - | `valid_from 〜 valid_to`. Đỏ khi `valid_to < 業務日`; vàng khi còn ≤ 30 ngày (Q16) |
| 5.0 | 参加上限/日 | Label | - | Chỉ 売買参加者; khác: `-` |
| 6.0 | 停止・取消 | Label | - | Mô tả quy tắc theo loại: 仲卸 「許可の停止は条件付き（業務規程による）」; 売買参加者 「承認の取消（手続きは軽易）」 |
| 7.0 | 電話 / 備考 | Label | - | |
| **C** | **資格状態の履歴** | | | |
| 1.0 | Bảng lịch sử | Label | - | 日時 · 変更 (前 → 後) · 理由 · 担当 (batch hiện 「システム」) |
| **D** | **最近の買受取引** | | | |
| 1.0 | Bảng giao dịch | Label | - | 取引番号 · 業務日 · 種別 · 金額 · 状態; 20 dòng gần nhất |
| **E** | **Modal 資格状態の変更（SCR-103）** | | | |
| 1.0 | Trạng thái hiện tại | Label | - | |
| 2.0 | 新しい状態 | Text box (select) | Có | Chỉ liệt kê trạng thái chuyển được (xem §6). Không có trạng thái hiện tại |
| 3.0 | 理由 | Text box (textarea) | Có | |
| 4.0 | Ghi chú hiệu lực | Label | - | 「変更は直ちに取引確定の判定に反映されます」 |
| 5.0 | Nút 変更する | Button | - | |
| 6.0 | Nút 閉じる | Button | - | |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| E-2 | Enum | | | rỗng | Bắt buộc. Lỗi server `INVALID_TRANSITION`, `NO_CHANGE` |
| E-3 | String | 1 | 200 | rỗng | Lỗi server `REASON_REQUIRED` |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| A, B, C-1, D-1 | API | `API-PTC-02` | `GET /api/participants/{id}` | `participant`, `history[]`, `trades[]` | |
| E-5 | API | `API-PTC-03` | `POST /api/participants/{id}/status` | `status`, `reason` | |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở `/participants/{id}` | Gọi `API-PTC-02` | |
| **Standard Process（通常処理）** | | | | |
| A-4 | - | Bấm | Mở modal E; E-2 chỉ có trạng thái chuyển được | |
| E-5 | Hợp lệ | Bấm | 1. Gọi `API-PTC-03`<br>2. Đóng modal; message 「資格状態を{新状態}に変更しました」<br>3. Tải lại B-1, C-1 | |
| D-1 | - | Bấm 取引番号 | Chuyển SCR-303 | |
| **Error Handling（エラー制御）** | | | | |
| E-5 | Gọi trực tiếp `expired → active` | Bấm | Message `INVALID_TRANSITION` 「失効から有効へは再審査を経由してください」 | UI đã không cho chọn |

---

## 6. Other Notes

**Bảng chuyển trạng thái** (FIG-010; dùng cho E-2):

| Từ \ Sang | 有効 `active` | 一時停止 `suspended` | 失効 `expired` | 再審査中 `reexam` |
|---|---|---|---|---|
| 有効 | — | ○ | ○ | ○ |
| 一時停止 | ○ | — | ○ | ○ |
| 失効 | **×** | ○ | — | ○ |
| 再審査中 | ○ | ○ | ○ | — |

- Prototype chỉ chặn `expired → active` (đúng bảng trên).
- Gia hạn 有効期間, sửa thông tin cơ bản: SCR-102 chế độ sửa, ngoài phạm vi spec này.
- Chuyển `expired` tự động khi quá `valid_to`: batch EV3 (gap G11).
