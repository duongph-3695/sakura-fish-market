# ADR-006 — Loại người tham gia ràng buộc 1-1 với căn cứ pháp lý; kiểm tư cách lúc xác định

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)

## Bối cảnh

- Theo luật chợ bán buôn sửa đổi và 業務規程 của chợ, 4 loại người tham gia có căn cứ pháp lý khác nhau.
- Trong đó **仲卸 cần 許可**: có điều kiện xét duyệt, được tạm dừng / thu hồi có điều kiện.
- **売買参加者 chỉ cần 承認**: thủ tục nhẹ hơn, có 参加上限.
- RFP coi việc gộp 許可 và 承認 là lý do loại hồ sơ (12-06).
- Tư cách có thể hết hạn **giữa ngày**. Nếu chỉ kiểm lúc mở màn hình hay lúc đăng nhập, giao dịch vẫn lọt.

## Quyết định

1. Bảng `participants` có `kind` và `basis_type` riêng, ràng buộc bằng constraint `kind_basis`:

   | kind | basis_type | Tên JA |
   |---|---|---|
   | `wholesaler` | `market_registration` | 卸売業者 / 市場登録 |
   | `intermediary` | `permit` | 仲卸 / **許可** |
   | `trading_participant` | `approval` | 売買参加者 / **承認** (có `credit_limit`) |
   | `buyer` | `site_registration` | 買出人 / 取引場所登録 |

2. Trạng thái `active | suspended | expired | reexam`. Mọi lần đổi trạng thái ghi `participant_status_history` + audit. `expired → active` bị chặn, phải qua `reexam` (FIG-010).
3. **Kiểm tư cách trong transaction xác định giao dịch** (`check_buyer`): loại được phép theo hình thức giao dịch, trạng thái, `valid_from ≤ 業務日 ≤ valid_to`, 参加上限. Màn hình chỉ cảnh báo trước.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Một cột `license_type` chung, phân biệt bằng mô tả | Gộp 許可 / 承認, đúng lỗi RFP loại hồ sơ |
| Chặn quyền ở tầng tài khoản (người tham gia hết hạn → khóa tài khoản) | Người mua thường không đăng nhập; giao dịch do 取引担当 nhập thay. Phải kiểm ở dữ liệu người mua lúc xác định |

## Hệ quả

- (+) Không thể tạo dữ liệu sai căn cứ; kiểm toán tư cách theo thời điểm rõ ràng.
- (−) 参加上限 đang hiểu là tiền / 業務日 (giả định A08). Nếu khách chốt là tín dụng (công nợ chưa trả) thì phải đọc thêm `payments` (TBD Q3).
- (−) Kiểm 参加上限 bằng `sum(amount)` chưa khóa dòng người mua: 2 giao dịch đồng thời có thể cùng vượt hạn mức (gap G6). Thiết kế đích: `SELECT … FOR UPDATE` dòng `participants` trước khi cộng.

## Đối chiếu prototype

- Đã làm. Test PASS: N05 hết 許可, N06 tạm dừng, 卸売業者 mua, 買出人 tham gia せり, T02 vượt 500.000 yên.
- Gap G6 (race 参加上限) chưa sửa.
