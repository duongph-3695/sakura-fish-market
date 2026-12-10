# Danh sách màn hình / tính năng — bản chốt cho Prototype (LAB-2)

Căn cứ:
- LAB-1 `05-screen-list.md`: 64 màn hình.
- LAB-1 `04-feature-list.md` và `06-user-stories.md`.

Prototype dựng **21 màn hình**. Đây là các màn hình chạy luồng nghiệp vụ lõi từ đầu đến cuối:

> lot → 目利き → 相対取引 / せり → giao hàng nhiều lần → 訂正 có duyệt → đối soát và khóa 業務日 → 完納奨励金

**Ký hiệu cột "Thật / Mock":**
- **Thật:** đọc / ghi Supabase thật, quy tắc được kiểm tra ở DB.
- **Một phần:** màn hình chạy thật, nhưng có phần mock ghi rõ ở cột bên cạnh.

## 1. Màn hình đã dựng

| # | ID (LAB-1) | Màn hình | URL | Thật / Mock | Ghi chú phần mock |
|---|---|---|---|---|---|
| 1 | SCR-001 | ログイン | `/login` | Thật (Supabase Auth) | Không có MFA (SCR-002) và đặt lại mật khẩu (SCR-003) |
| 2 | SCR-004 | ホーム | `/` | Thật | Không hiện trạng thái kết nối mạng |
| 3 | SCR-101 | 参加者一覧 | `/participants` | Thật | — |
| 4 | SCR-102 | 参加者詳細 | `/participants/[id]` | Một phần | Chỉ xem, không sửa thông tin cơ bản |
| 5 | SCR-103 | 資格状態変更 (modal) | trong #4 | Thật | — |
| 6 | SCR-201 | ロット受付 | `/lots/new` | Một phần | Không có hàng đợi khi rớt mạng, chụp chứng từ, in nhãn |
| 7 | SCR-202 | ロット一覧 | `/lots` | Thật | — |
| 8 | SCR-203 | ロット詳細 | `/lots/[id]` | Thật | Không có lịch sử điều chỉnh thuộc tính (SCR-205) |
| 9 | SCR-204 | 評価結果登録 | trong #8 | Thật | — |
| 10 | SCR-301 | 相対取引入力・確定 | `/trades/aitai` | Thật | — |
| 11 | SCR-311 | せり結果入力 | `/trades/seri` | Thật | — |
| 12 | SCR-302 | 取引一覧 | `/trades` | Thật | — |
| 13 | SCR-303 | 取引詳細 | `/trades/[id]` | Thật | — |
| 14 | SCR-304 | 取引取消 (modal) | trong #13 | Thật | — |
| 15 | SCR-401 | 訂正申請作成 (modal) | trong #13 | Một phần | Không đính kèm file bằng chứng |
| 16 | SCR-402 | 訂正申請一覧 | `/corrections` | Thật | — |
| 17 | SCR-403 | 訂正申請詳細・承認 | `/corrections/[id]` | Thật | Không có trạng thái "yêu cầu bổ sung" |
| 18 | SCR-501 / 502 / 503 | 引渡し状況・記録・例外 | `/deliveries` | Một phần | Không chụp ảnh khi giao thiếu; không chạy khi rớt mạng |
| 19 | SCR-601 / 602 | 日次照合・業務日ロック | `/closing` | Một phần | Mở khóa chỉ cần lý do; bản thật cần người thứ 2 duyệt |
| 20 | SCR-701 / 702 / 703 | 完納奨励金 | `/incentives` | Một phần | Dữ liệu thu tiền là seed; bản thật import CSV từ kế toán |
| 21 | SCR-801 / 802 / 803 | 料率版管理 | `/rates` | Một phần | Không có rollback version |
| 22 | SCR-902 | 日次取引集計 RPT-01 + CSV | `/reports` | Thật | — |
| 23 | SCR-1101 / 1102 | アカウント・権限 | `/admin/accounts` | Một phần | Không tạo tài khoản mới trên màn hình |
| 24 | SCR-1104 | 監査ログ検索 | `/admin/audit` | Thật | — |

Bảng có 24 dòng vì modal và màn hình gộp được tách thành dòng riêng. Tính theo URL thì có **21 màn hình** điều hướng được.

### Quy tắc nghiệp vụ đã làm thật (kiểm tra trong DB, không chỉ ở UI)

| Quy tắc | Màn hình | Cách thử |
|---|---|---|
| 4 loại người tham gia, **4 căn cứ pháp lý khác nhau**: 市場登録 / 許可 / 承認 / 取引場所登録. DB có constraint không cho gộp | #3, #4 | Xem cột "根拠" |
| Lot chưa 目利き thì không được giao dịch | #10, #11 | Lot của ngày 12/10 số 006–008 |
| BR-PERM-01: kiểm tra hiệu lực tại thời điểm xác định | #10, #11 | Mã N05 hết 許可, N06 tạm dừng, T04 đang 再審査, B04 hết 登録 |
| 参加上限 của 売買参加者 | #10 | T02 hạn mức ¥500.000 / ngày |
| BR-LOT-02: số lượng không âm | #10, #11, #17 | Nhập vượt số còn lại |
| 買出人 không tham gia せり; 卸売業者 không được mua | #11, #10 | — |
| せり nhiều người thắng, 1 transaction (lỗi 1 dòng → hủy tất cả) | #11 | — |
| Giao hàng nhiều lần, theo dõi lũy kế / còn lại; giao thiếu / trả hàng bắt buộc lý do | #18 | — |
| BR-CLOSE-01: sau khi khóa chỉ sửa bằng reverse + delta, bản gốc không đổi | #13, #17 | Giao dịch đầu tiên ngày 12/08 đã có sẵn ví dụ |
| Maker / checker: người duyệt ≠ người tạo | #17, #21 | — |
| Còn 訂正 chờ duyệt thì không khóa được ngày | #19 | Seed có 1 yêu cầu chờ duyệt ngày 12/10 |
| BR-INC-01: ×110/100, làm tròn xuống, không ân hạn, quá hạn = 0, dưới ngưỡng = 0 | #20 | Kỳ 2026-10: N03 trễ 1 ngày → 0, T02 dưới ngưỡng → 0, B02 có số lẻ |
| GOV-RULE-01: version tỷ lệ chỉ hiệu lực từ tương lai, tối đa 4 lần / năm | #21 | Thử ngày hiệu lực ≤ 業務日 |
| Audit log cho mọi thao tác ghi | #24, #13 | — |
| 業務日 tách khỏi ngày lịch: khóa → mở ngày chợ kế tiếp, bỏ Chủ nhật | #19 | — |

## 2. Để lại ngoài phạm vi so với LAB-1 (và lý do)

| Màn hình LAB-1 | Lý do không dựng |
|---|---|
| SCR-002 MFA, SCR-003 đặt lại mật khẩu | Dùng sẵn được của Supabase Auth; không phải điểm khó của nghiệp vụ |
| SCR-005 thông báo, SCR-1105 / 1106 cấu hình và log thông báo | Cần tích hợp email bên ngoài; thông báo không phải luồng lõi của prototype |
| SCR-205 điều chỉnh thuộc tính lot | Cùng cơ chế "sửa có lý do + audit" đã thể hiện ở 訂正申請 |
| SCR-504 xử lý xung đột đồng bộ offline | Cần service worker và hàng đợi trên thiết bị; ước lượng riêng ở LAB-1 (R04) |
| SCR-603 / 604 tranh chấp | Luồng phụ; mô hình giống 訂正申請 |
| SCR-903〜913 (11 báo cáo còn lại) | Đã dựng 1 báo cáo mẫu RPT-01 có CSV. Các báo cáo khác cùng khung: lọc → bảng → CSV |
| SCR-1001 / 1002 xuất / nhập kế toán | Phương thức truyền dữ liệu còn chưa chốt trong RFP (IF-ACC-01) |
| SCR-1103 lịch sử đổi quyền | Đã nằm trong audit log (`ROLE_CHANGE`) |
| SCR-1107〜1112 các master, tham số hệ thống, archive, dữ liệu cá nhân | Màn hình CRUD đơn giản, rủi ro thấp; dùng seed thay thế |
| SCR-1201 / 1202 màn hình người tham gia bên ngoài | Đăng nhập bằng ID + PIN trên máy dùng chung cần thiết kế bảo mật riêng |

## 3. Phần mock: nếu làm thật thì cần gì

| Phần mock | Hiện tại trong prototype | Nếu làm thật cần |
|---|---|---|
| Dữ liệu nghiệp vụ | Seed giả lập trong `002_seed.sql`: 16 người tham gia, 38 lot, khoảng 78 giao dịch | Chuyển đổi dữ liệu từ fixture CSV của khách (Appendix C), làm sạch, 2 lần rehearsal |
| Tài khoản | 8 tài khoản demo tạo bằng SQL | Màn hình tạo tài khoản, MFA cho vai trò nhạy cảm, chính sách mật khẩu, khóa sau nhiều lần đăng nhập sai |
| Làm việc khi rớt mạng (SCR-201, 502) | Chỉ chạy online | PWA và hàng đợi IndexedDB, idempotency key, màn hình xử lý xung đột (SCR-504), PoC ở sprint 1 |
| Chụp chứng từ / ảnh giao thiếu, in nhãn | Không có | Supabase Storage, camera trên tablet, máy in nhiệt hiện trường (INV-DEVICE-01) |
| Dữ liệu thu tiền cho 完納奨励金 | Seed | Import CSV từ hệ thống kế toán (IF-ACC-01), kiểm tra lỗi, test vector C.3 với số liệu thật |
| Công thức 完納奨励金 | Đã đúng theo BR-INC-01, nhưng "số tiền đủ điều kiện" và "kỳ tính" là giả định | Chốt Q03 / Q04 với khách. Golden test theo RFP C.3 |
| 参加上限 | Hạn mức tiền mỗi ngày (giả định) | Chốt định nghĩa với khách (O11 trong LAB-1) |
| Mở khóa 業務日 | Chỉ cần lý do | Quy trình 2 người duyệt, giới hạn thời gian mở |
| Báo cáo | Chỉ RPT-01 | 12 báo cáo cố định và PDF cho RPT-01 / RPT-05 |
| Thông báo | Không có | In-app và email, retry 3 lần (BR-NOTIFY-01) |
| NFR: 99,5%, RTO 4h / RPO 15m, p95 ≤ 2s | Supabase Free, tự dừng sau 7 ngày | Gói trả phí, PITR backup, giám sát, đo tải 60 người dùng đồng thời |
| Giờ dịch vụ 02:00–10:00 và 業務日 bắt đầu 02:00 | 業務日 chuyển khi bấm khóa | Job tự chuyển ngày theo lịch chợ (SCR-1108) |
