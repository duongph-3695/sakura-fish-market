# ADR-004 — 業務日 là thực thể riêng, không suy ra từ đồng hồ

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)

## Bối cảnh

- Chợ bắt đầu ngày làm việc lúc 02:00 JST, kết thúc khoảng 10:00.
- Thao tác sau 10:00 (duyệt 訂正, xác nhận thu tiền) vẫn thuộc 業務日 của giao dịch (giả định Q19).
- Có ngày nghỉ chợ (Chủ nhật, lịch nghỉ). Nếu suy 業務日 từ `now()`:
  - thao tác lúc 01:30 bị tính nhầm ngày;
  - ngày nghỉ vẫn sinh 業務日;
  - không thể "khóa sổ" một ngày.

## Quyết định

- Bảng `business_days(business_date, status open|locked, locked_by, locked_at, unlock_reason)`.
- **業務日 hiện tại** = `max(business_date) where status = 'open'` (`current_business_date()`). Mọi chứng từ ghi `business_date` lấy từ hàm này hoặc từ lot / giao dịch gốc, không từ đồng hồ.
- **Khóa ngày** (`lock_business_day`) mở luôn ngày chợ kế tiếp. Prototype bỏ qua Chủ nhật; thiết kế đích đọc bảng lịch nghỉ chợ do SYS_ADMIN nhập hằng năm.
- **Mở khóa** là ngoại lệ: bắt buộc lý do, ghi audit. Thiết kế đích: cần người thứ 2 duyệt (TBD Q4).

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Tính 業務日 = ngày của `now() - 2 giờ` | Không xử lý được ngày nghỉ, không khóa sổ được, test phụ thuộc giờ chạy |
| Job tự chuyển ngày lúc 02:00 | Ngày chưa đối soát xong sẽ bị "đóng" mà không ai kiểm. Khóa phải do người làm sau đối soát |

## Hệ quả

- (+) Demo và test không phụ thuộc đồng hồ. Seed có ngày 2026-12-10 mở dù hôm nay là ngày khác.
- (+) Báo cáo / đối soát theo 業務日 rõ ràng.
- (−) Nếu quên khóa, 業務日 không chuyển: ca sáng hôm sau vẫn ghi vào ngày cũ. Thiết kế đích thêm cảnh báo lúc 01:50 nếu ngày trước chưa khóa (EV3 mở rộng).

## Đối chiếu prototype

- Đã làm. Test "lock blocked by pending correction" PASS.
- Gap: chưa có bảng lịch nghỉ chợ (chỉ bỏ Chủ nhật); chưa có cảnh báo quên khóa.
