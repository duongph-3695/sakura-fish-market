---
id: SPEC-SK-203
title: ロット詳細・評価結果登録
type: ui
screen_id: SK_LOT_DETAIL
feature: lot-intake
feature_id: SCR-203 / SCR-204
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/lot-intake/API-LOT-04_API.md]
---

# SK_LOT_DETAIL — ロット詳細・評価結果登録

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/lots/[id]`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_LOT_DETAIL wireframe (HTML nguồn)](./assets/SK_LOT_DETAIL_wireframe.html)

![SK_LOT_DETAIL layout](./assets/SK_LOT_DETAIL_layout.png)

![SK_LOT_DETAIL annotated](./assets/SK_LOT_DETAIL_annotated.png)

---

## 3. Description

*Xem thông tin 1 lot và ghi kết quả đánh giá bằng mắt (目利き / 下見). Dùng trên iPad tại bãi.*

- Lot chưa có kết quả thì **chưa giao dịch được** (CAP-HUMAN-01).
- Hệ thống chỉ lưu những gì người đánh giá chọn, không suy luận chất lượng (SCOPE-OUT-01).

**Người dùng:** xem: mọi vai trò; ghi kết quả: `JUDGE`.

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-203 / SCR-204` + {lot_no} | Label | - | |
| 2.0 | ← 一覧へ | Button | - | Về SCR-202 |
| **B** | **ロット情報** | | | |
| 1.0 | 状態 | Label | - | Badge: 未評価 (vàng) / 評価済 (xanh) / 完売 (xám) |
| 2.0 | 品目 | Label | - | |
| 3.0 | 卸売業者 | Label | - | |
| 4.0 | 船名 / 産地 | Label | - | |
| 5.0 | 入荷数量 | Label | - | |
| 6.0 | 取引可能残 | Label | - | |
| 7.0 | 受付 (người + giờ) | Label | - | |
| **C** | **目利き・下見 評価** | | | |
| 1.0 | Kết quả hiện tại | Label | - | 等級 · 所見 · 評価者 · 時刻. Chưa có → 「未評価です。評価が登録されるまで取引できません。」 |
| 2.0 | 等級 | Button (nhóm 4 nút) | Có | `特上` · `上` · `中` · `並`; nút lớn ≥ 44 px cho tay đeo găng |
| 3.0 | 所見 | Text box | Không | |
| 4.0 | Nút 評価を登録 / 評価を更新 | Button | - | Chữ đổi theo đã có kết quả hay chưa. Disable khi chưa chọn C-2 |
| 5.0 | Ghi chú | Label | - | 「品質は評価者が目視で判断し、システムは記録のみ行います（AI 判定なし）」 |
| 6.0 | Ghi chú quyền | Label | - | Hiện thay C-2〜C-4 khi không có vai trò JUDGE |
| **D** | **このロットの取引** | | | |
| 1.0 | Bảng giao dịch | Label | - | 取引番号 (link) · 種別 · 買受人 · 数量 · 単価 · 金額 · 状態 |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| C-2 | Enum | | | Kết quả hiện tại (nếu có) | Bắt buộc. Lỗi server `VALIDATION` |
| C-3 | String | 0 | 200 | Kết quả hiện tại | |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| B, C-1, D-1 | API | `API-LOT-03` | `GET /api/lots/{id}` | `lot`, `trades[]` | |
| C-4 | API | `API-LOT-04` | `POST /api/lots/{id}/evaluate` | `grade`, `note` | |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở `/lots/{id}` | Gọi `API-LOT-03`; nếu đã có kết quả, chọn sẵn C-2 và điền C-3 | |
| **Standard Process（通常処理）** | | | | |
| C-2 | - | Bấm 1 nút | Nút đó được chọn (đổi màu), các nút khác bỏ chọn | |
| C-4 | Đã chọn C-2 | Bấm | 1. Gọi `API-LOT-04`<br>2. Thành công: 「評価結果を登録しました。取引可能になりました。」<br>3. Tải lại B, C-1; B-1 đổi sang 評価済 | |
| D-1 | - | Bấm 取引番号 | Chuyển SCR-303 | |
| **Error Handling（エラー制御）** | | | | |
| C-4 | Lot thuộc ngày đã khóa | Bấm | Message `DAY_LOCKED` | |
| - | `id` không tồn tại | Mở màn hình | Hiện 「ロットが見つかりません。」 + link về SCR-202 | `LOT_NOT_FOUND` |

---

## 6. Other Notes

- Đánh giá lại sau khi đã có giao dịch được phép; không đổi giá giao dịch đã xác định. Audit giữ cả 2 lần đánh giá.
- Lịch sử điều chỉnh thuộc tính lot (SCR-205) ngoài phạm vi spec này.
- Danh mục 等級 chính thức chờ khách xác nhận (API-LOT-04 TBD).
