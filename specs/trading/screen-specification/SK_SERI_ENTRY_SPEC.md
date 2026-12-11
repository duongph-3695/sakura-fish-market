---
id: SPEC-SK-202
title: せり結果入力
type: ui
screen_id: SK_SERI_ENTRY
feature: trading
feature_id: SCR-311
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/trading/API-TRD-04_API.md, ../technical-design/CONFIRM_TRADE_TECH.md]
---

# SK_SERI_ENTRY — せり結果入力

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/trades/seri`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_SERI_ENTRY wireframe (HTML nguồn)](./assets/SK_SERI_ENTRY_wireframe.html)

![SK_SERI_ENTRY layout](./assets/SK_SERI_ENTRY_layout.png)

![SK_SERI_ENTRY annotated](./assets/SK_SERI_ENTRY_annotated.png)

---

## 3. Description

*Ghi **kết quả cuối** của phiên せり cho 1 lot. 1 lot có thể chia cho nhiều người thắng.*

- Hệ thống không chạy đấu giá trực tuyến và không đọc ký hiệu tay (手やり・符丁) — せり人 đọc kết quả, 取引担当 nhập (SCOPE-OUT-02, FR-SERI-01).
- Bắt buộc ghi **người xác nhận** (せり人) (FR-SERI-02).
- Lưu theo **1 transaction**: chỉ cần 1 người thắng lỗi thì không ghi gì.

**Người dùng:** vai trò `TRADE`.

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-311` + せり結果入力 | Label | - | |
| 2.0 | Mô tả | Label | - | Nhắc: không OCR / AI |
| **B** | **Thông tin phiên** | | | |
| 1.0 | ロット | Text box (select) | Có | Giống SK_AITAI_ENTRY B-1 |
| 2.0 | 残数量 | Label | - | Số còn lại của lot đã chọn |
| 3.0 | 確認者（せり人） | Text box | Có | |
| **C** | **落札者（複数可）** | | | |
| 1.0 | Dòng người thắng (lặp) | - | - | Mặc định 1 dòng. Mỗi dòng gồm C-2〜C-6 |
| 2.0 | 買受人 | Text box (select) | Có | **Chỉ 仲卸 / 売買参加者** đang 有効 (lọc sẵn) |
| 3.0 | 数量 | Text box (number) | Có | |
| 4.0 | 単価 | Text box (number) | Có | |
| 5.0 | 金額 | Label | - | = 数量 × 単価 |
| 6.0 | Nút ✕ xóa dòng | Button | - | Ẩn khi chỉ còn 1 dòng |
| 7.0 | Nút ＋ 落札者を追加 | Button | - | Tối đa 20 dòng |
| 8.0 | Tổng 数量 / 金額 | Label | - | Đỏ + 「（残数量を超えています）」 khi tổng > B-2 |
| **D** | **Xác nhận** | | | |
| 1.0 | Nút せり結果を確定 | Button | - | Disable khi tổng vượt B-2, hoặc đang gửi |
| 2.0 | Ghi chú transaction | Label | - | 「いずれか 1 件でも検査に失敗すると全件が取り消されます」 |
| 3.0 | Vùng thông báo | Label | - | |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| B-1 | Integer | | | rỗng | Bắt buộc |
| B-3 | String | 1 | 50 | rỗng | Bắt buộc, trim. Lỗi server `CONFIRMER_REQUIRED` |
| C-2 | Integer | | | rỗng | Bắt buộc mỗi dòng. Lỗi server `BUYER_NOT_ALLOWED`, `BUYER_INELIGIBLE`, `CREDIT_LIMIT` |
| C-3 | Decimal (1 chữ số) | 0.1 | B-2 | rỗng | Bắt buộc; tổng các dòng ≤ B-2 (kiểm ở client + server `QTY_EXCEEDED`) |
| C-4 | Integer | 1 | 9,999,999 | rỗng | Bắt buộc |
| C-1 | Số dòng | 1 | 20 | 1 | Lỗi server `WINNER_REQUIRED` nếu 0 |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| B-1, B-2 | API | `API-LOT-01` | `GET /api/lots?sellable=1` | `lots[]` | |
| C-2 | API | `API-CMN-02` | `GET /api/master` | `participants[]` lọc `kind ∈ {intermediary, trading_participant}`, `status = active` | |
| D-1 | API | `API-TRD-04` | `POST /api/trades/seri` | `lot_id`, `confirmer`, `winners[]` | |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở màn hình | Gọi `API-LOT-01`, `API-CMN-02`; hiện 1 dòng người thắng trống | |
| **Standard Process（通常処理）** | | | | |
| B-1 | - | Chọn lot | B-2 hiện số còn lại; tính lại C-8 | |
| C-7 | < 20 dòng | Bấm | Thêm 1 dòng trống, focus C-2 của dòng mới | |
| C-6 | ≥ 2 dòng | Bấm | Xóa dòng, tính lại C-8 | |
| D-1 | Hợp lệ | Bấm | 1. Gọi `API-TRD-04`<br>2. Thành công: D-3 「{n} 件のせり取引を確定しました（{S…} 〜 {S…}）」<br>3. Reset C về 1 dòng trống, giữ B-3<br>4. Tải lại B-1 | Giữ người xác nhận vì thường cùng 1 せり人 cả phiên |
| **Error Handling（エラー制御）** | | | | |
| D-1 | - | Lỗi `BUYER_NOT_ALLOWED` / `BUYER_INELIGIBLE` / `CREDIT_LIMIT` | D-3 đỏ; **tô đỏ dòng có `error_extra.index`**; không có giao dịch nào được tạo | Thiết kế đích (prototype chưa trả index) |
| D-1 | - | Lỗi `QTY_EXCEEDED` | D-3 đỏ; tải lại B-2 | |

---

## 6. Other Notes

- 買出人 không hiện trong C-2 (lọc sẵn). Nếu vẫn gửi được (gọi API trực tiếp), server trả `BUYER_NOT_ALLOWED`.
- Không có nhập CSV gộp sau phiên (giả định Q13).
- Khác prototype:
  - prototype chưa giới hạn 20 dòng và chưa tô đỏ dòng lỗi;
  - prototype vẫn liệt kê người không 有効 trong C-2, kèm nhãn 「※資格なし」 (để demo bị từ chối). Thiết kế đích ẩn họ.
