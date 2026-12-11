# ADR-007 — Offline chỉ cho tiếp nhận lot và giao hàng, chống trùng bằng Idempotency-Key

- **Trạng thái:** Proposed (thiết kế đích; prototype chưa làm)

## Bối cảnh

- Mạng ở bãi tiếp nhận và bến giao hàng rớt 3–5 lần / tuần cao điểm (PP-NET-01, LOG-NET-01).
- NFR-AVL-02 yêu cầu ít nhất một số tác vụ chạy tiếp và đồng bộ khi có mạng lại.
- Giả định LAB-1 A06: chỉ **tiếp nhận lot** và **ghi giao hàng** chạy offline ≤ 30 phút. **Xác định giao dịch bắt buộc online**, vì phải kiểm tư cách và số còn lại theo thời gian thực (BR-PERM-01, BR-LOT-02).

## Quyết định

- 2 màn hình hiện trường (SCR-201 tiếp nhận lot, SCR-502 ghi giao hàng) là PWA. Khi gửi lỗi mạng, request được lưu vào **IndexedDB queue** trên iPad và hiện trạng thái `未送信 n件`.
- Mỗi request ghi mang header `Idempotency-Key` (UUID tạo lúc người bấm lưu). Server lưu key + hash nội dung + kết quả ở bảng `idempotency_keys` 48 giờ:
  - key đã có, cùng nội dung → trả lại kết quả cũ (không ghi lần 2);
  - key đã có, khác nội dung → `409 DUPLICATE_REQUEST`.
- Khi có mạng lại, gửi theo thứ tự tạo. Lỗi nghiệp vụ (VD: `QTY_EXCEEDED` vì đã giao đủ) → chuyển sang danh sách "要確認" cho người xử lý (SCR-504).
- Màn hình xác định giao dịch: mất mạng thì **chặn**, báo rõ, không xếp hàng.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Offline cho mọi màn hình (offline-first) | Xác định giao dịch offline có thể bán vượt số lot / bán cho người hết tư cách, phải hòa giải sau. LAB-1 ước +30–50 人日 và rủi ro nghiệp vụ |
| Không offline, chỉ báo lỗi | Không đạt NFR-AVL-02; người hiện trường quay lại ghi giấy rồi nhập sau (đúng vấn đề khách muốn bỏ) |

## Hệ quả

- (+) Thiết bị gửi lại bao nhiêu lần cũng không ghi trùng.
- (−) Thêm bảng `idempotency_keys`, service worker, màn hình xử lý xung đột: khoảng +10 人日 so với online-only (nằm trong estimate LAB-1 R04).
- (−) Cần PoC sprint 1 trên iPad Safari thật (giới hạn lưu trữ của Safari).

## Đối chiếu prototype

- Prototype chỉ chạy online (khai báo mock trong `docs/screen-list.md`). Đây là gap G5.
