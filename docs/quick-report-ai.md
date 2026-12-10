# Quick Report — Làm việc với AI cho LAB 2 (Prototype Product A)

## 1. Công cụ / skill đã dùng

| Công cụ | Dùng vào việc gì |
|---|---|
| **Claude Code** (Claude Opus, extension VS Code) | Công cụ chính. Thiết kế DB từ deliverable LAB-1 (feature / screen list, user story), viết migration SQL, 16 hàm nghiệp vụ, seed, bộ test quy tắc, 21 màn hình Next.js + 29 API route, README, danh sách màn hình |
| **Playwright MCP** | Điều khiển Supabase Dashboard: resume project, dán và chạy SQL trong SQL Editor (đường kết nối pg trực tiếp bị treo do mạng) |
| **Supabase** (Auth, Postgres, RLS) | Đăng nhập, lưu dữ liệu. Ghi dữ liệu chỉ qua hàm RPC `SECURITY DEFINER`: hàm kiểm tra vai trò + quy tắc + ghi audit |
| **gh CLI / git** | Tạo repo public và push code |
| **Vercel** | Deploy bản chạy được |
| `tsc`, `eslint`, `next build` | Kiểm tra code do AI sinh trước khi commit |
| **Memory** của Claude Code | Lưu thông tin môi trường (project Supabase, mật khẩu DB, tài khoản demo) |

## 2. Chỗ AI sinh sai — cách phát hiện — cách sửa

| # | AI sai ở đâu | Phát hiện bằng cách nào | Sửa |
|---|---|---|---|
| 1 | **Quên cấp quyền SELECT** cho role `authenticated`. RLS policy có, nhưng thiếu `GRANT` → app đăng nhập xong sẽ không đọc được bảng nào | **Bộ test quy tắc** (case "authenticated can read") báo FAIL | Thêm `grant select … to authenticated` + `grant execute` cho đúng các hàm công khai |
| 2 | Để role `anon` / `authenticated` còn quyền **TRUNCATE / TRIGGER** trên bảng | Kiểm tra quyền trong lúc sửa lỗi #1 | `revoke truncate, trigger, references … from anon, authenticated` |
| 3 | Seed lỗi `ORDER BY id is ambiguous` (2 chỗ join) | SQL Editor báo lỗi khi chạy | Ghi rõ `trades.id` |
| 4 | Sinh SQL qua `node -e` trong Bash → `$$` (thân hàm Postgres) bị shell đổi thành `$` | Lỗi cú pháp khi chạy migration | Bỏ cách sinh qua shell, ghi file trực tiếp |
| 5 | 2 kỳ vọng trong test viết sai (hệ thống đúng, test sai): mong lỗi khác với mã lỗi thật | Đọc lại thông báo lỗi thực tế và đối chiếu quy tắc | Sửa kỳ vọng test, không sửa logic |
| 6 | `git add` nhầm **repo cha** (chứa bài LAB-1, PDF RFP, cấu hình cá nhân) | Xem `git status` trước khi commit thấy file lạ | `git reset`, tạo repo riêng chỉ cho thư mục prototype |
| 7 | Lỗi kiểu TypeScript ở chỗ giá trị có thể `null` | `tsc --noEmit` | Viết helper `must()` trả về `NonNullable<T>` |

**Biện pháp phòng ngừa đã áp dụng từ đầu:**
- **Quy tắc nghiệp vụ đặt ở DB**, không chỉ ở UI: kiểm tra hiệu lực người mua tại thời điểm xác định (BR-PERM-01), số lượng không âm (BR-LOT-02), khóa ngày → chỉ sửa bằng reverse + delta (BR-CLOSE-01), maker / checker, công thức 完納奨励金 (BR-INC-01), ràng buộc version tỷ lệ (GOV-RULE-01). Gọi API trực tiếp cũng không vượt qua được.
- **Bộ test 30 case** chạy bằng tài khoản giả lập từng vai trò, tự rollback → **30/30 PASS**. Nhờ bộ test này mới bắt được lỗi #1, lỗi nghiêm trọng nhất mà đọc code không thấy.
- Seed có **dữ liệu bẫy** cố ý: 許可 hết hạn, tạm dừng, đang 再審査, vượt hạn mức, lot chưa 目利き, trả tiền trễ 1 ngày, số lẻ khi làm tròn → demo được cả trường hợp bị từ chối.
- Phần không làm thật được **khai báo rõ** trong `docs/screen-list.md` kèm "nếu làm thật cần gì", không giả vờ là đã có.

## 3. Thời gian thực tế (ước lượng, gộp theo tuần)

| Tuần | Việc chính | Giờ |
|---|---|---|
| 07〜13/12 | Học khóa LAB-2 · chọn phạm vi màn hình từ screen list LAB-1 · thiết kế bảng và quy tắc | 3,0 |
| 07〜13/12 | Migration + hàm nghiệp vụ + seed · viết và chạy bộ test quy tắc · sửa lỗi quyền | 4,0 |
| 07〜13/12 | Màn hình + API · kiểm tra build · chạy thử các luồng trên trình duyệt | 4,0 |
| 07〜13/12 | Deploy Vercel · README, danh sách màn hình, Quick Report · đọc lại, nộp | 2,5 |
| **Tổng** | | **13,5** |

Ghi chú: đã tính cả thời gian học, đọc tài liệu và suy nghĩ. Phần viết code chủ yếu do AI làm. Thời gian của người dành cho **chọn phạm vi, review quy tắc nghiệp vụ, đọc kết quả test và quyết định** (repo public, cái gì mock, cái gì phải thật).

## 4. Bài học

- AI viết được nhiều code chạy được rất nhanh, nhưng **lỗi phân quyền là lỗi im lặng**: build pass, code nhìn đúng, chỉ test chạy thật với từng role mới lộ ra.
- Đặt quy tắc ở DB và có test tự động giúp tự tin hơn nhiều so với chỉ click thử giao diện.
- Luôn xem `git status` trước khi commit khi AI thao tác git, để không đẩy nhầm tài liệu không được công khai.
