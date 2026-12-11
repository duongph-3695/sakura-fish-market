---
id: SPEC-SK-201
title: 相対取引入力・確定
type: ui
screen_id: SK_AITAI_ENTRY
feature: trading
feature_id: SCR-301
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/trading/API-TRD-03_API.md, ../technical-design/CONFIRM_TRADE_TECH.md]
---

# SK_AITAI_ENTRY — 相対取引入力・確定

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/trades/aitai`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_AITAI_ENTRY wireframe (HTML nguồn)](./assets/SK_AITAI_ENTRY_wireframe.html)

![SK_AITAI_ENTRY layout](./assets/SK_AITAI_ENTRY_layout.png)

![SK_AITAI_ENTRY annotated](./assets/SK_AITAI_ENTRY_annotated.png)

> Wireframe vẽ bằng HTML / CSS (file nguồn sửa được, xuất PNG bằng Playwright) — không dùng Excel. Bản chạy thật: https://sakura-fish-market.vercel.app/trades/aitai

---

## 3. Description

*Màn hình chính của chợ: 取引担当 nhập 相対取引 đã thỏa thuận (khoảng 90% giá trị giao dịch) ngay khi 2 bên chốt giá.*

- Nhập hoàn toàn bằng bàn phím: chọn lot → gõ mã người mua → số lượng → đơn giá → `Enter` (NFR-USE-01).
- Màn hình hiện **cảnh báo sớm** nếu người mua hết hạn / tạm dừng. Quyết định cuối cùng do server kiểm tại lúc xác định (BR-PERM-01).
- Đi tới: chi tiết giao dịch (SCR-303) bằng cách bấm số giao dịch ở danh sách bên phải.

**Người dùng:** vai trò `TRADE`. Vai trò khác xem được danh sách nhưng nút 確定 bị disable (common-spec C-3).

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-301` + 相対取引入力・確定 | Label | - | |
| 2.0 | Mô tả 1 dòng | Label | - | 「キーボードだけで入力 → Enter で確定…」 |
| **B** | **Form nhập** | | | |
| 1.0 | ロット | Text box (select) | Có | Chỉ lot `evaluated`, `available_qty > 0`, 業務日 hiện tại. Hiển thị: `{lot_no} {品目}（{等級}）残 {kg} {卸売業者}`. Autofocus khi mở |
| 2.0 | 買受人コード | Text box (datalist) | Có | Gõ mã (VD `N01`), gợi ý từ danh sách. Chữ hoa, không phân biệt hoa thường |
| 3.0 | Thẻ thông tin người mua | Label | - | Hiện khi mã khớp: tên · badge 区分 · badge 状態 · 根拠 + 期限 · 参加上限/日 (nếu có) |
| 4.0 | Cảnh báo tư cách | Label | - | Chữ đỏ ⚠, chỉ hiện khi 状態 ≠ 有効 hoặc 期限 < 業務日 |
| 5.0 | 数量 (kg) | Text box (number) | Có | Đơn vị theo mặt hàng |
| 6.0 | 単価 (円/kg) | Text box (number) | Có | |
| 7.0 | 金額 | Label | - | = 数量 × 単価, cập nhật khi gõ, `¥` format |
| 8.0 | Nút 確定（Enter） | Button | - | Disable khi đang gửi hoặc vai trò không phải TRADE |
| 9.0 | Vùng thông báo | Label | - | Thành công / lỗi (common-spec §1) |
| **C** | **本日の相対取引** | | | |
| 1.0 | Tiêu đề + số giao dịch hôm nay | Label | - | `本日の相対取引（n 件）` |
| 2.0 | Bảng giao dịch | Label | - | Cột: 取引番号 (link) · 品目 · 買受人 · 金額. Mới nhất ở trên. Cuộn khi > 12 dòng |
| **D** | **Ghi chú** | | | |
| 1.0 | Hướng dẫn sửa | Label | - | 「確定済みの取引の修正は取引詳細 → 訂正申請から」 |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| B-1 | Integer (lot ID) | | | rỗng | Bắt buộc. Lỗi server: `LOT_NOT_EVALUATED`, `DAY_LOCKED`, `LOT_NOT_FOUND` |
| B-2 | String | 2 | 10 | rỗng | Bắt buộc; phải khớp 1 mã trong danh sách người mua (trừ 卸売業者). Không khớp → message `BUYER_NOT_FOUND`, không gửi. Lỗi server: `BUYER_INELIGIBLE`, `BUYER_NOT_ALLOWED`, `CREDIT_LIMIT` |
| B-5 | Decimal (1 chữ số) | 0.1 | `available_qty` của lot | rỗng | Bắt buộc. Vượt số còn lại → `QTY_EXCEEDED` |
| B-6 | Integer | 1 | 9,999,999 | rỗng | Bắt buộc. Max là giới hạn chống gõ nhầm của thiết kế (TBD khách) |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| A-1 | API | `API-CMN-02` | `GET /api/master` | `businessDate` | Header 業務日 |
| B-1 | API | `API-LOT-01` | `GET /api/lots?sellable=1` | `lots[]` | |
| B-2, B-3 | API | `API-CMN-02` | `GET /api/master` | `participants[]` (lọc `kind ≠ wholesaler`) | |
| B-8 | API | `API-TRD-03` | `POST /api/trades/aitai` | `lot_id`, `buyer_id`, `quantity`, `unit_price` | |
| C-2 | API | `API-TRD-01` | `GET /api/trades?type=aitai` | `trades[]` | 業務日 hiện tại |

> `API ID` tra ở [`_common/api-list.md`](../../_common/api-list.md).

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở màn hình | 1. Gọi `API-CMN-02`, `API-LOT-01`, `API-TRD-01` song song<br>2. Focus vào B-1 | |
| - | Không có lot giao dịch được | Mở màn hình | B-1 chỉ có `選択…`; hiện dòng 「取引可能なロットがありません（未評価のロットは目利き後に表示）」 | |
| **Standard Process（通常処理）** | | | | |
| B-2 | - | Gõ mã khớp 1 người mua | Hiện B-3; nếu không hợp lệ hiện B-4 | Không chặn submit: server là nơi quyết định |
| B-5, B-6 | - | Gõ số | B-7 cập nhật ngay | |
| B-8 | Đủ trường bắt buộc | Bấm B-8 hoặc `Enter` | 1. Gọi `API-TRD-03`<br>2. Thành công: B-9 hiện 「確定しました：{lot_no} → {名称} {数量} × {単価} = {金額}」<br>3. Giữ B-1, xóa B-2, B-5, B-6<br>4. Tải lại B-1 (số còn lại) và C-2<br>5. Focus về B-1 | Giữ lot để nhập tiếp người mua kế tiếp của cùng lot |
| C-2 | - | Bấm 取引番号 | Chuyển SCR-303 `/trades/{id}` | |
| **Error Handling（エラー制御）** | | | | |
| B-8 | - | Server trả `BUYER_INELIGIBLE` / `BUYER_NOT_ALLOWED` / `CREDIT_LIMIT` | B-9 đỏ, message theo mã; giữ dữ liệu đã nhập; focus B-2 | |
| B-8 | - | Server trả `QTY_EXCEEDED` | B-9 đỏ; tải lại B-1 (số còn lại mới); focus B-5 | Người khác có thể vừa bán cùng lot |
| B-8 | - | Server trả `LOT_NOT_EVALUATED` / `DAY_LOCKED` | B-9 đỏ; tải lại B-1 | |
| B-8 | - | Mất kết nối | B-9 đỏ 「通信エラー：取引は確定されていません」; **không** xếp hàng offline | ADR-007: xác định giao dịch bắt buộc online |

> Event 401 / 403 / tải dữ liệu chung: [`_common/common-spec.md`](../../_common/common-spec.md).

---

## 6. Other Notes

- Quy tắc được kiểm ở server, theo thứ tự: lot tồn tại → ngày mở → lot đã 目利き → đủ số còn lại → người mua (loại, trạng thái, hạn, 参加上限). Chi tiết: [CONFIRM_TRADE_TECH.md](../technical-design/CONFIRM_TRADE_TECH.md).
- Gợi ý ở B-4 chỉ so `status` và `valid_to` với 業務日; **không** kiểm 参加上限 (cần tổng tiền đã mua trong ngày → để server).
- Khác prototype: prototype chưa có giới hạn max ở B-6 và chưa có dòng "không có lot" khi danh sách rỗng.
