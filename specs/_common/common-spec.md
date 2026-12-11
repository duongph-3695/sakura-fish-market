# Common Spec — event và quy ước dùng chung cho mọi màn hình

Event áp dụng cho **mọi màn hình** viết một lần ở đây. Spec màn hình (BM-2-901-51 mục 5) không lặp lại.

## 1. Khung màn hình (layout chung)

| Vùng | Nội dung | Ghi chú |
|---|---|---|
| Header | `業務日 YYYY-MM-DD` · tên người đăng nhập · vai trò · nút `ログアウト` | 業務日 lấy từ `current_business_date()`, **không** lấy từ đồng hồ máy |
| Sidebar | Menu theo vai trò (chỉ hiện mục người dùng có quyền) | Ẩn menu chỉ là tiện lợi, không phải bảo mật; API / DB vẫn kiểm quyền |
| Tiêu đề trang | Mã màn hình nhỏ phía trên + tiêu đề (JA) + mô tả 1 dòng | |
| Vùng thông báo | Thông báo thành công (xanh) / lỗi (đỏ) phía trên form | Message lấy từ [error-codes.md](./error-codes.md) |

## 2. Event chung

| ID | Given (Pre-condition) | When (Trigger/Action) | Then (Result) | Note |
|---|---|---|---|---|
| **Initializing Process（初期処理）** | | | | |
| C-1 | Chưa đăng nhập | Mở bất kỳ URL nào (trừ `/login`) | Chuyển tới `/login?next={URL}`; sau khi đăng nhập quay lại `{URL}` | middleware |
| C-2 | Đã đăng nhập | Mở `/login` | Chuyển về `/` | |
| C-3 | Đã đăng nhập | Mở màn hình mà vai trò không được dùng | Vẫn xem được dữ liệu đọc; nút ghi bị ẩn / disable, kèm dòng "この操作は {ロール} のみ可能です" | Ghi bị DB từ chối nếu cố gọi |
| C-4 | Mọi màn hình | Đang tải dữ liệu | Hiện `読み込み中…`; vùng nhập disable | |
| **Standard Process（通常処理）** | | | | |
| C-5 | Form nhập | Nhấn `Enter` trong form | Submit (luồng nhập bằng bàn phím, NFR-USE-01) | Trừ textarea |
| C-6 | Đang gửi | Nhấn nút ghi lần 2 | Bỏ qua (nút disable khi đang gửi) | Chống gửi trùng phía client |
| C-7 | Ghi thành công | — | 1. Hiện message thành công có tóm tắt (mã chứng từ, số lượng, tiền)<br>2. Tải lại dữ liệu liên quan | |
| **Error Handling（エラー制御）** | | | | |
| C-8 | Bất kỳ | API trả 401 | Chuyển tới `/login?next={URL hiện tại}` | `UNAUTHENTICATED` |
| C-9 | Bất kỳ | API trả 403 | Hiện message `PERMISSION_DENIED` / `ACCOUNT_DISABLED`; không đổi dữ liệu trên màn hình | |
| C-10 | Bất kỳ | API trả 400 | Hiện message của mã lỗi; **giữ nguyên dữ liệu đã nhập** để sửa | |
| C-11 | Bất kỳ | Mất kết nối / API trả 5xx | Hiện `INTERNAL_ERROR`; với màn hình hiện trường (lot, giao hàng) chuyển sang hàng đợi offline (ADR-007, thiết kế đích) | Prototype: chỉ báo lỗi |

## 3. Quy ước hiển thị

| Loại | Format | Ví dụ |
|---|---|---|
| Tiền | `¥` + phân cách hàng nghìn, không số lẻ | ¥1,234,560 |
| Số lượng | 1 chữ số thập phân + đơn vị | 12.5 kg |
| Ngày (業務日) | `YYYY-MM-DD` | 2026-12-10 |
| Thời điểm | `MM/DD HH:mm` (JST) | 12/10 04:15 |
| Trạng thái | Badge màu: xanh = 有効 / 確定 / 承認; vàng = chờ / cảnh báo; đỏ = 失効 / 停止 / 却下 / lỗi; xám = 取消 | |

## 4. Thiết bị và ngôn ngữ

- iPad (Safari) cho hiện trường, PC Windows (Chrome / Edge) cho văn phòng (A15).
- Giao diện chỉ tiếng Nhật (A14). Ô nhập và nút tối thiểu 44 px chiều cao cho thao tác đeo găng tay.
