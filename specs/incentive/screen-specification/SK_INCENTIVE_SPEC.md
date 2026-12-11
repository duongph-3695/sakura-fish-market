---
id: SPEC-SK-207
title: 完納奨励金
type: ui
screen_id: SK_INCENTIVE
feature: incentive
feature_id: SCR-701 / SCR-702 / SCR-703
version: "0.1.0"
updated_by: Phan Hà Dương
updated: 2026-12-11
related: [../../system-design/api-design/incentive/API-INC-02_API.md, ../technical-design/CALCULATE_INCENTIVE_TECH.md]
---

# SK_INCENTIVE — 完納奨励金

> Biểu mẫu: **BM-2-901-51 v2.1** — Screen Specification · SUN ASTERISK VIETNAM CO., LTD · ISO/IEC 27001:2013 & ISO 9001:2015

---

## 1. History of change

| No | Version | Action | Nội dung thay đổi | Ngày | Người sửa | Approve |
|---|---|---|---|---|---|---|
| 1 | 0.1.0 | Add New | Khởi tạo từ prototype LAB-2 (`/incentives`) | 2026-12-11 | Phan Hà Dương | |

---

## 2. Layout

**Design:** [SK_INCENTIVE wireframe (HTML nguồn)](./assets/SK_INCENTIVE_wireframe.html)

![SK_INCENTIVE layout](./assets/SK_INCENTIVE_layout.png)

![SK_INCENTIVE annotated](./assets/SK_INCENTIVE_annotated.png)

---

## 3. Description

*照合担当 xem dữ liệu thu tiền của 1 kỳ (SCR-701), chạy tính 完納奨励金 (SCR-702) và xem kết quả theo người tham gia (SCR-703).*

Công thức (BR-INC-01):
- `floor(số tiền trả đúng hạn × 料率 / 100 × 110 / 100)`;
- trả trễ / chưa trả → không tính, **không ân hạn**;
- dưới ngưỡng tối thiểu → 0;
- 料率 = version approved hiệu lực tại ngày cuối kỳ (ADR-005).

**Người dùng:** xem: mọi vai trò; chạy tính: `SETTLEMENT`.

---

## 4. View

### 4.1 Danh sách item

| ID | Item Name | Item Type | Required | Note |
|---|---|---|---|---|
| **A** | **Tiêu đề** | | | |
| 1.0 | `SCR-701 / 702 / 703` + 完納奨励金 | Label | - | |
| 2.0 | Công thức | Label | - | Câu mô tả công thức ở §3 |
| 3.0 | 対象期間 | Text box (select) | Có | `YYYY-MM`, 12 tháng gần nhất, mặc định tháng trước 業務日 |
| 4.0 | 適用料率版 | Label | - | 「v2（0.350%、2026-04-01〜、下限 ¥0）」 |
| 5.0 | Nút 計算実行 | Button | - | Chỉ SETTLEMENT. Chữ 「再計算」 khi kỳ đã có kết quả |
| 6.0 | Trạng thái kỳ | Label | - | 未計算 / 計算済（日時）/ 確定済 (thiết kế đích, G10) |
| **B** | **入金状況（SCR-701）** | | | |
| 1.0 | Bảng thu tiền | Label | - | 参加者 · 請求額 · 期限 · 入金日 · 判定 (期限内 xanh / 期限超過 đỏ / 未入金 xám) |
| 2.0 | Ghi chú mock | Label | - | 「入金データの取込（会計連携 CSV）はモック：シードデータで代替」 (chỉ prototype) |
| **C** | **計算結果（SCR-703）** | | | |
| 1.0 | Bảng kết quả | Label | - | 参加者 · 区分 · 対象額（期限内）· 対象外 · 料率 · 奨励金 |
| 2.0 | Dòng tổng | Label | - | Tổng 対象額, 奨励金 |
| 3.0 | Thông báo chưa tính | Label | - | 「この期間はまだ計算されていません。「計算実行」を押してください。」 |
| 4.0 | Nút CSV出力 | Button | - | Thiết kế đích |

### 4.2 Validation

| ID | Type | Min | Max | Default | Ghi chú |
|---|---|---|---|---|---|
| A-3 | String `YYYY-MM` | | Tháng của 業務日 | Tháng trước | Không cho chọn tháng tương lai. Lỗi server `NO_RATE` nếu không có version |

### 4.3 Data Mapping

| ID | Data Source | API ID | API URL | Key / Param | Ghi chú |
|---|---|---|---|---|---|
| A-3, B-1, C-1 | API | `API-INC-01` | `GET /api/incentives?period={YYYY-MM}` | `period`, `periods[]`, `payments[]`, `results[]` | |
| A-4 | API | `API-RAT-01` | `GET /api/rates` | version approved có `effective_from` ≤ cuối kỳ | Prototype chưa hiện A-4 (chỉ có `results[].rate_percent`) |
| A-5 | API | `API-INC-02` | `POST /api/incentives` | `period` | |

---

## 5. Event

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| - | - | Mở màn hình | Gọi `API-INC-01` cho kỳ mặc định | |
| **Standard Process（通常処理）** | | | | |
| A-3 | - | Đổi kỳ | Gọi lại `API-INC-01` | |
| A-5 | Kỳ chưa tính | Bấm | 1. Gọi `API-INC-02`<br>2. Message 「{period} の完納奨励金を計算しました（{n} 名、合計 ¥{sum}）」<br>3. Hiện C-1 | |
| A-5 | Kỳ đã tính | Bấm | Hộp xác nhận 「既存の計算結果を置き換えます。よろしいですか？」 → OK thì như trên | |
| **Error Handling（エラー制御）** | | | | |
| A-5 | Không có version hiệu lực | Bấm | Message `NO_RATE` | |
| A-5 | Kỳ đã 確定 | Bấm | Message `INVALID_STATUS`; A-5 disable | Thiết kế đích (G10) |

---

## 6. Other Notes

**Test vector đã chạy trên prototype** (kỳ 2026-10, version v2 = 0,35%):

| Người tham gia | Tình huống | Kỳ vọng |
|---|---|---|
| N01 | Trả đúng hạn 4.820.000 | `floor(4820000 × 0.35 / 100 × 110 / 100)` |
| N03 | Trễ 1 ngày | 0 (không ân hạn) |
| T02 | Dưới ngưỡng | 0 |
| B02 | Có số lẻ 285.333 | Làm tròn xuống |

- Dữ liệu thu tiền đích: import CSV từ kế toán hằng ngày (EV2, A04) + màn hình sửa tay (ngoài phạm vi spec này).
- Khác prototype: prototype chưa có A-6, C-2, C-4 và hộp xác nhận khi tính lại.
