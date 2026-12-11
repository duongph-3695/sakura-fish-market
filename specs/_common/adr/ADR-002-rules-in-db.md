# ADR-002 — Quy tắc nghiệp vụ và mọi thao tác ghi đặt trong hàm RPC `SECURITY DEFINER`

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)

## Bối cảnh

Các quy tắc lõi phải đúng **tuyệt đối**, kể cả khi có đường ghi mới (batch, import CSV, API mới, người gọi thẳng REST của Supabase):
- BR-PERM-01: tư cách tại thời điểm xác định;
- BR-LOT-02: số còn lại không âm;
- BR-CLOSE-01: không sửa ngày đã khóa;
- maker / checker;
- audit cho mọi thay đổi.

Với Supabase, client có anon key gọi được REST trực tiếp tới bảng. Nếu quy tắc chỉ nằm ở route handler, cửa đó vẫn mở.

## Quyết định

1. Role `authenticated` chỉ có `SELECT` (RLS policy `read_authenticated` + `GRANT SELECT`). Không có `INSERT / UPDATE / DELETE`. `anon` không có quyền gì.
2. Mọi thao tác ghi là **1 hàm Postgres `SECURITY DEFINER`**:
   - đầu hàm gọi `require_role(...)`;
   - khóa dòng liên quan (`SELECT … FOR UPDATE`);
   - kiểm quy tắc, ghi dữ liệu;
   - ghi `audit_logs`;
   - tất cả trong **1 transaction**.
3. Lỗi nghiệp vụ là `raise exception '<CODE>: <message>'`; mã nằm trong `error-codes.md`. Route handler chỉ ánh xạ sang HTTP.
4. Hàm nội bộ (`check_buyer`, `confirm_trade_internal`, `write_audit`…) bị `REVOKE` khỏi `authenticated`, chỉ gọi được từ hàm khác.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| Quy tắc ở service layer Node.js, DB chỉ lưu | Cửa REST của Supabase vẫn ghi được bảng. Mỗi đường ghi mới phải nhớ gọi service. Transaction trải qua nhiều lần gọi mạng |
| RLS policy cho từng thao tác ghi | Policy khó biểu diễn quy tắc nhiều bảng (tư cách + hạn mức + số còn lại); lỗi trả về chung chung, không có mã nghiệp vụ |

## Hệ quả

- (+) Không có đường nào ghi dữ liệu mà bỏ qua quy tắc. Test quy tắc chạy thẳng trên DB (30 ca, giả lập từng vai trò), không cần dựng app.
- (+) Quy tắc và audit cùng transaction: không có thao tác thành công mà thiếu audit.
- (−) Logic nằm trong PL/pgSQL: đội FE / BE cần đọc được SQL. Cần quy ước review migration và bộ test bắt buộc trong CI.
- (−) Hàm `SECURITY DEFINER` chạy với quyền owner. **Bắt buộc** `set search_path = public` và kiểm vai trò ở dòng đầu (đã làm).

## Đối chiếu prototype

- Đã làm đủ cho 16 hàm. Test `supabase/tests/business_rules_test.sql` 30 / 30 PASS.
- Lỗi thật đã bắt được nhờ cách này: thiếu `GRANT SELECT` cho `authenticated` (app không đọc được gì), `TRUNCATE` còn mở cho API role. Cả hai đã sửa.
- Gap: chưa chạy test này trong CI (task LAB-5).
