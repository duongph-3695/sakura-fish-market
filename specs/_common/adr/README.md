# Architecture Decision Records (ADR)

**Phần mở rộng của dự án.** Bộ spec-standard của Sun* không có biểu mẫu ADR. Định dạng dưới đây là định dạng ADR phổ biến (Michael Nygard), thêm 2 mục theo yêu cầu đề LAB-4: **phương án đã bỏ** và **đối chiếu với prototype**.

ADR nằm trong `_common/` vì là tài liệu dùng chung nhiều feature (QC: tài liệu dùng chung đặt ở `specs/_common/`).

## Quy ước

- File: `ADR-{NNN}-{slug}.md`. Số không dùng lại, kể cả khi ADR bị thay thế.
- Trạng thái: `Proposed` (đề xuất) · `Accepted` (đã chốt, prototype đã làm theo) · `Superseded by ADR-xxx`.
- **Accepted** = prototype LAB-2 đã code theo, có bằng chứng chạy. **Proposed** = thiết kế đích, prototype chưa làm.
- Sửa quyết định thì viết ADR mới và đổi trạng thái ADR cũ; không sửa nội dung ADR đã Accepted.

## Danh sách

| ADR | Tiêu đề | Trạng thái | Ảnh hưởng |
|---|---|---|---|
| [ADR-001](./ADR-001-stack.md) | Next.js + Supabase (Postgres) + Vercel, region Tokyo | Accepted | Toàn hệ thống |
| [ADR-002](./ADR-002-rules-in-db.md) | Quy tắc nghiệp vụ và mọi thao tác ghi đặt trong hàm RPC `SECURITY DEFINER` | Accepted | Toàn bộ API ghi |
| [ADR-003](./ADR-003-reverse-delta.md) | Sửa sau khi khóa ngày bằng reverse + delta, dòng gốc bất biến | Accepted | correction, closing |
| [ADR-004](./ADR-004-business-day.md) | 業務日 là thực thể riêng, không suy ra từ đồng hồ | Accepted | Toàn hệ thống |
| [ADR-005](./ADR-005-rate-versioning.md) | Version tỷ lệ có ngày hiệu lực, chọn version theo ngày cuối kỳ | Accepted | incentive |
| [ADR-006](./ADR-006-participant-basis.md) | Loại người tham gia ràng buộc 1-1 với căn cứ pháp lý; kiểm tư cách lúc xác định | Accepted | participant, trading |
| [ADR-007](./ADR-007-offline-idempotency.md) | Offline chỉ cho tiếp nhận lot và giao hàng, chống trùng bằng Idempotency-Key | Proposed | lot-intake, delivery |
| [ADR-008](./ADR-008-doc-numbering.md) | Đánh số chứng từ bằng bảng đếm theo ngày, khóa dòng | Proposed | lot-intake, trading |
