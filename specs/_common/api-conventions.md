# Quy ước API chung — 桜水産市場 運営支援システム

Tương ứng các sheet `Common Conventions` · `Status code` · `Appendix` của biểu mẫu BM-2-901-52. Mọi file `*_API.md` tham chiếu file này, không chép lại.

## 1. Quy ước chung

| No | Quy ước |
|---|---|
| 0 | Mỗi request trả về **đúng một** ca response trong bảng Responses của API. |
| 1 | Mọi param mặc định **bắt buộc**. Param không bắt buộc ghi `[optional]` ở cột Note. |
| 2 | Base path `/api`. Không đánh version trong path ở prototype; bản chính thức dùng `/api/v1` (TBD, Q-API-1). |
| 3 | Lỗi trả theo format ở mục 3. |
| 4 | Dữ liệu `application/json; charset=utf-8`. Ngày `YYYY-MM-DD` (業務日, không có giờ). Thời điểm: ISO 8601 có múi giờ `+09:00`. |
| 5 | Tiền: số nguyên JPY, không có số lẻ (làm tròn theo quy tắc của từng nghiệp vụ). Số lượng: số thập phân 1 chữ số, đơn vị theo `items.unit`. |
| 6 | **Xác thực:** session cookie do Supabase Auth cấp (`sb-*-auth-token`, HttpOnly, Secure). Không dùng bearer token ở trình duyệt. |
| 7 | **Kiểm quyền 2 lớp, lớp gốc là DB:** route handler kiểm vai trò sớm để trả 403 nhanh; hàm RPC trong DB kiểm lại (`require_role`) và là nơi quyết định cuối cùng. Gọi thẳng RPC không qua route vẫn bị chặn. |
| 8 | **Mọi thao tác ghi** đi qua hàm RPC `SECURITY DEFINER`. Role `authenticated` chỉ có quyền `SELECT`; không `INSERT/UPDATE/DELETE` trực tiếp vào bảng. |
| 9 | Thao tác ghi từ thiết bị hiện trường gửi header `Idempotency-Key` (UUID v4) để chống ghi trùng khi gửi lại sau rớt mạng (ADR-007, thiết kế đích). |

## 2. Status code

| Code | Khi nào dùng |
|---|---|
| 200 | Thành công (đọc / ghi). Ghi trả về bản ghi sau khi ghi. |
| 400 | Vi phạm quy tắc nghiệp vụ hoặc validation (mã ở `error-codes.md`). |
| 401 | Chưa đăng nhập / phiên hết hạn. |
| 403 | Đã đăng nhập nhưng không đủ vai trò, hoặc tài khoản bị dừng. |
| 404 | Không tìm thấy đối tượng theo ID trên path (thiết kế đích; prototype hiện trả 400). |
| 409 | Trùng `Idempotency-Key` đã xử lý với nội dung khác (thiết kế đích). |
| 500 | Lỗi không lường trước. Không trả stack trace. |

## 3. Format lỗi

**Thiết kế đích** (theo biểu mẫu BM-2-901-52):

```json
{
  "errors": [
    {
      "error_code": "BUYER_INELIGIBLE",
      "error_description": "海幸 の許可が無効（失効）のため取引できません。",
      "error_extra": { "buyer_id": 7 }
    }
  ]
}
```

**Prototype LAB-2 hiện tại:** `{ "error": "<CODE>: <message>" }`. Chuyển sang format đích là một task của LAB-5 (`src/lib/api.ts` → hàm `handler`). Mã lỗi giữ nguyên, chỉ đổi vỏ.

Ánh xạ lỗi DB → HTTP trong `handler`:

| Lỗi DB | HTTP |
|---|---|
| SQLSTATE `42501` hoặc message bắt đầu bằng `PERMISSION_DENIED` | 403 |
| message bắt đầu bằng `LOT_NOT_FOUND` / `NOT_FOUND` | 404 (thiết kế đích) |
| Các mã nghiệp vụ còn lại (`<CODE>: …`) | 400 |
| Lỗi không có mã | 500 |

## 4. Appendix

**Param Type:** `Header Parameters` · `Path Parameters` · `Query Parameters` · `Body Parameters`.

**Data Type:** `Integer` · `number` (thập phân) · `string` · `date` (`YYYY-MM-DD`) · `boolean` · `array` · `object`.

**Vai trò (Member list):**

| Mã vai trò | Tên (JA) | Việc chính |
|---|---|---|
| `INTAKE` | 荷受・受付担当 | Tiếp nhận lot |
| `JUDGE` | 目利き・評価担当 | Ghi kết quả đánh giá |
| `TRADE` | 取引担当 | 相対取引, せり結果, hủy, yêu cầu 訂正 |
| `DELIVERY` | 引渡し担当 | Ghi giao hàng, yêu cầu 訂正 |
| `SETTLEMENT` | 照合担当 | Duyệt 訂正, khóa 業務日, tư cách người tham gia, 完納奨励金 |
| `RULE_ADMIN` | ルール管理者 | Soạn version tỷ lệ |
| `SYS_ADMIN` | システム管理者 | Tài khoản, quyền, audit |
