# 桜水産市場 運営支援システム — Prototype (LAB-2, Product A)

Prototype chạy thật cho đề **Product A — Chợ thủy sản Vịnh Sakura**: Next.js (App Router) + Supabase (Postgres + Auth) + Vercel.

| | |
|---|---|
| **URL demo (Vercel)** | https://sakura-fish-market.vercel.app |
| **Repo** | https://github.com/duongph-3695/sakura-fish-market (public; push lên `main` → Vercel tự deploy) |
| **Quick Report AI** | [docs/quick-report-ai.md](docs/quick-report-ai.md) |
| **Bộ thiết kế LAB-4** | [specs/README.md](specs/README.md) — wireframe, kiến trúc, ADR, DB, API, screen / technical spec |
| **Supabase project** | https://supabase.com/dashboard/project/nktbvrdtxcitophtzinp (`sakura-fish-market`, Tokyo) |
| **Danh sách màn hình bản chốt + phần mock** | [docs/screen-list.md](docs/screen-list.md) |

## Tài khoản demo

Mật khẩu chung cho mọi tài khoản: **`Sakura@2026`**

| Email | Vai trò | Dùng để thử |
|---|---|---|
| `demo@sakura-demo.example.com` | Tất cả vai trò | Xem toàn bộ app bằng 1 tài khoản |
| `intake@sakura-demo.example.com` | 受付 INTAKE | Tiếp nhận lot |
| `judge@sakura-demo.example.com` | 目利き JUDGE | Ghi kết quả đánh giá lot |
| `trade@sakura-demo.example.com` | 取引 TRADE | Nhập 相対取引, kết quả せり, hủy, tạo 訂正申請 |
| `delivery@sakura-demo.example.com` | 引渡し DELIVERY | Ghi giao hàng nhiều lần, giao thiếu / trả hàng |
| `settlement@sakura-demo.example.com` | 照合 SETTLEMENT | Duyệt 訂正申請, khóa 業務日, tính 完納奨励金, đổi trạng thái người tham gia |
| `rule@sakura-demo.example.com` | 規程管理 RULE_ADMIN | Soạn version tỷ lệ mới |
| `admin@sakura-demo.example.com` | システム管理 SYS_ADMIN | Xem / đổi quyền tài khoản |

**Lưu ý maker / checker:** người duyệt phải khác người tạo. Ví dụ: tạo 訂正申請 bằng `demo@` → duyệt bằng `settlement@`; soạn version tỷ lệ bằng `rule@` hoặc `demo@` → duyệt bằng `settlement@`.

Các tài khoản demo được khóa không cho đổi quyền / dừng trong màn hình quản trị, để luôn dùng được tới hết LAB-6.

## ⚠️ Khi app báo lỗi kết nối DB

Supabase gói Free **tự tạm dừng project sau 7 ngày không có truy cập**. Khi đó đăng nhập báo lỗi hoặc màn hình không tải được dữ liệu.

→ Mở https://supabase.com/dashboard/project/nktbvrdtxcitophtzinp → bấm **Resume project** → chờ 2–5 phút, rồi tải lại app. Dữ liệu vẫn còn nguyên.

## Chạy local

Yêu cầu: Node.js 20+ (đã thử với Node 24).

```bash
npm install
cp .env.example .env.local   # rồi điền anon key (Supabase → Project Settings → API Keys)
npm run dev                  # http://localhost:3000
```

`.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://nktbvrdtxcitophtzinp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
```

App không dùng service_role key. Mọi truy vấn chạy bằng session của người đăng nhập.

### Dựng lại database từ đầu

Chạy lần lượt trong Supabase SQL Editor:

1. `supabase/migrations/001_schema.sql`: bảng, RLS, các hàm nghiệp vụ.
2. `supabase/migrations/002_seed.sql`: dữ liệu mock và 8 tài khoản demo. File chạy lại được; mỗi lần chạy sẽ xóa và tạo lại dữ liệu demo.

## Kiến trúc

```
Trình duyệt ──► middleware.ts (chặn mọi trang / API nếu chưa đăng nhập)
           ──► src/app/(app)/**  màn hình (React client components)
           ──► src/app/api/**    Next.js API routes ──► Supabase (session người dùng)
                                                     ├─ SELECT: bảng có RLS "authenticated read"
                                                     └─ GHI: chỉ qua hàm Postgres SECURITY DEFINER
                                                             (kiểm tra vai trò + quy tắc nghiệp vụ + ghi audit)
```

- **Đăng nhập:** Supabase Auth (email + mật khẩu), cookie session qua `@supabase/ssr`. Người lạ mở URL sẽ bị chuyển về `/login`. API trả 401 nếu chưa đăng nhập.
- **Không ghi trực tiếp vào bảng:** RLS chỉ cho phép đọc. Mọi thao tác ghi đều gọi RPC (`confirm_aitai`, `decide_correction`, `lock_business_day`…). Mỗi hàm kiểm tra vai trò và quy tắc nghiệp vụ trong một transaction, rồi ghi `audit_logs`.
- **Quy tắc nghiệp vụ chính nằm trong DB:**

| Quy tắc | Xử lý |
|---|---|
| BR-PERM-01 | Kiểm tra 許可 / 承認 / 登録 còn hiệu lực **tại thời điểm xác định** giao dịch |
| 参加上限 | Hạn mức mua mỗi ngày của 売買参加者 |
| BR-LOT-02 | Số lượng khả dụng của lot không được âm (khóa dòng `FOR UPDATE`) |
| BR-CLOSE-01 | 業務日 đã khóa không sửa trực tiếp. 訂正 sau khi khóa sinh dòng reverse + delta, bản gốc giữ nguyên |
| Maker / checker | Người duyệt ≠ người yêu cầu (訂正申請, version tỷ lệ) |
| BR-INC-01 | `floor(số tiền trả đúng hạn × tỷ lệ × 110/100)`. Quá hạn = 0, không có ân hạn. Tỷ lệ lấy theo version có hiệu lực tại cuối kỳ |
| GOV-RULE-01 | Version tỷ lệ chỉ hiệu lực từ ngày tương lai; tối đa 4 lần thay đổi được duyệt mỗi năm |

- **業務日 không phụ thuộc đồng hồ:** ngày nghiệp vụ hiện tại = ngày mở mới nhất. Khóa ngày → tự mở ngày chợ kế tiếp (bỏ Chủ nhật). Nhờ vậy demo luôn chạy được dù người review mở app vào thời điểm nào.

## Kịch bản thử nhanh (≈ 5 phút)

1. `trade@` → **相対取引入力**: chọn lot, nhập mã `N01`, số lượng, đơn giá → Enter → giao dịch xác định, số lượng còn lại của lot giảm.
2. Cùng màn hình: nhập mã `N05` (許可 hết hạn) hoặc `N06` (一時停止) → bị từ chối kèm lý do. Nhập số lượng vượt số còn lại → bị từ chối.
3. `trade@` → **取引一覧** → chọn một giao dịch ngày `2026-12-09` (đã khóa) → **訂正申請**.
4. `settlement@` → **訂正申請** → duyệt → giao dịch gốc giữ nguyên, sinh 2 dòng **反対 / 差分** trên 業務日 hiện tại.
5. `settlement@` → **日次照合・業務日ロック**: còn 訂正申請 chờ duyệt thì không khóa được. Duyệt xong mới khóa được, và ngày kế tiếp tự mở.
6. `settlement@` → **完納奨励金** → kỳ `2026-11` → **計算実行**. Ví dụ N04 trả đúng ngày hạn vẫn được tính, T02 trả trễ 1 ngày → 0.

## Cấu trúc thư mục

```
supabase/migrations/   001_schema.sql, 002_seed.sql
src/middleware.ts      cổng đăng nhập
src/app/login/         SCR-001
src/app/(app)/         các màn hình (layout có menu theo vai trò)
src/app/api/           API routes (backend)
src/lib/               Supabase client, helper API, nhãn tiếng Nhật
src/components/        UI dùng chung, shell
docs/screen-list.md    danh sách màn hình bản chốt, ngoài phạm vi, phần mock
```
