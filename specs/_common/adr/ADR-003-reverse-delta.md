# ADR-003 — Sửa sau khi khóa ngày bằng reverse + delta, dòng gốc bất biến

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)

## Bối cảnh

Sau khi 業務日 bị khóa:
- số liệu đã gửi kế toán (IF-ACC-01);
- báo cáo ngày đó đã phát hành.

RFP yêu cầu không âm thầm sửa lịch sử (BR-CLOSE-01, FR-CORR-03, 06-04) và phải giữ before / after, người thực hiện, lý do. Giả định LAB-1 A01: hủy và sửa sau khi khóa dùng chung luồng, duyệt 1 cấp bởi SETTLEMENT.

## Quyết định

| 業務日 của giao dịch | Khi 訂正 được duyệt |
|---|---|
| **Chưa khóa** | Update trực tiếp `trades`. Before / after nằm trong `correction_requests` |
| **Đã khóa** | `trades` **không đổi** số lượng / giá / tiền, chỉ đổi `status = corrected`. Ghi 2 dòng `trade_adjustments` vào **業務日 hiện tại**: `reverse` (âm toàn bộ dòng gốc) và `delta` (giá trị mới) |

- Đối soát và CSV của ngày hiện tại cộng thêm reverse + delta.
- Báo cáo ngày cũ không thay đổi.
- Hủy giao dịch sau khi khóa cũng dùng 訂正 (giá trị mới = 0). Hủy trực tiếp chỉ cho ngày chưa khóa và chưa giao hàng.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Luôn update dòng gốc, lưu lịch sử ở bảng audit | Báo cáo / CSV đã gửi kế toán sẽ không khớp nếu chạy lại. Vi phạm "không sửa lịch sử đã chốt" |
| Chỉ ghi delta (chênh lệch) | Kế toán khó đối chiếu: muốn biết dòng gốc bị hủy hay sửa thì phải tự tính. Reverse + delta là cách phổ biến (赤黒訂正), dễ giải thích với khách Nhật |
| Mở khóa ngày cũ rồi sửa | Phá số đã gửi kế toán; mở khóa chỉ là thao tác ngoại lệ có lý do |

## Hệ quả

- (+) Ngày đã khóa có thể tính lại và luôn ra cùng kết quả. Dễ kiểm toán.
- (−) Báo cáo "giá trị thực" của 1 giao dịch phải cộng dòng gốc + adjustments. View `v_trade_effective` là task LAB-5.
- (−) 完納奨励金 của kỳ đã tính không tự thay đổi (FR-INC-03). Điều chỉnh xử lý ở kỳ sau. Cần khách xác nhận (TBD).

## Đối chiếu prototype

- Đã làm trong `decide_correction`. Seed có ví dụ ngày 12/08 đã khóa. Test "correction on locked day" PASS.
- Gap: thiết kế đích cần thêm cột `tax_amount` cho reverse / delta (gap G4), vì CSV kế toán bắt buộc có thuế.
