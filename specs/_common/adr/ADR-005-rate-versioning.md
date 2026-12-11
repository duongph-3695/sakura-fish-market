# ADR-005 — Version tỷ lệ có ngày hiệu lực, chọn version theo ngày cuối kỳ

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)

## Bối cảnh

- GOV-RULE-01 / NFR-OPS-02: tỷ lệ 完納奨励金 thay đổi tối đa 4 lần / năm, có ngày hiệu lực, người soạn ≠ người duyệt, **không được sửa kết quả đã tính**.
- BR-INC-01: `floor(số tiền đúng hạn × rate × 110/100)`, không ân hạn.
- Giả định LAB-1 A12: chỉ version hóa bảng tỷ lệ + tham số tính thưởng.

## Quyết định

- Bảng `rate_versions(version_no, rate_percent, min_eligible_amount, effective_from, status draft|approved|rejected, drafted_by, approved_by)`.
- Soạn: `effective_from` phải **sau** 業務日 hiện tại (không áp ngược).
- Duyệt: người duyệt ≠ người soạn; đếm version approved trong năm của `effective_from`, đủ 4 thì chặn.
- Tính thưởng cho kỳ `YYYY-MM`: dùng version approved có `effective_from ≤ ngày cuối kỳ` mới nhất.
- `incentive_results` lưu **snapshot** `rate_version_id` + `rate_percent`, để sau này version đổi thì kết quả cũ vẫn giải thích được.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Sửa tỷ lệ trực tiếp trong bảng cấu hình | Mất lịch sử, tính lại kỳ cũ sẽ ra số khác |
| Chọn version theo ngày đầu kỳ / theo từng giao dịch | Đầu kỳ: version hiệu lực giữa tháng không bao giờ được dùng đúng kỳ. Theo giao dịch: phức tạp, RFP không yêu cầu. **Cần khách xác nhận** (Q2 / A03) |

## Hệ quả

- (+) Tính lại kỳ cũ luôn ra cùng kết quả (khi dữ liệu thu tiền không đổi).
- (−) Prototype tính lại 1 kỳ bằng cách **xóa và ghi lại** `incentive_results` của kỳ đó. Thiết kế đích: chặn tính lại kỳ đã "chốt chi trả" (thêm trạng thái kỳ, task LAB-5).
- (−) Giới hạn 4 lần / năm đếm theo năm của `effective_from` (năm dương lịch). Nếu khách dùng năm tài chính (4 月始まり) thì phải đổi (TBD).

## Đối chiếu prototype

- Đã làm (`draft_rate_version`, `decide_rate_version`, `calculate_incentives`). Test vector 6 người tham gia kỳ 2026-10 PASS (gồm ca trễ 1 ngày → 0, dưới ngưỡng → 0, có số lẻ → làm tròn xuống).
- Gap: chưa có trạng thái "chốt chi trả" của kỳ; chưa có test vector C.3 thật của RFP (seed tự tạo).
