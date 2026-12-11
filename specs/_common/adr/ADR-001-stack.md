# ADR-001 — Next.js + Supabase (Postgres) + Vercel, region Tokyo

- **Trạng thái:** Accepted (2026-12-10, prototype LAB-2)
- **Người quyết định:** PL; stack do đề bài LAB-2 chỉ định

## Bối cảnh

- RFP không chỉ định cloud / framework (04-06), nhưng yêu cầu:
  - dữ liệu ở Nhật (giả định A10);
  - 99,5% trong 02:00–10:00;
  - RTO 4 h / RPO 15 phút.
- Đội nhỏ, cần ra prototype chạy thật trong vài ngày.
- Đề LAB-2 cố định stack Next.js / Vercel / Supabase.

## Quyết định

- **Frontend + API:** Next.js 15 App Router (TypeScript), deploy Vercel. Route handler `/api/*` là lớp API mỏng.
- **DB + Auth + Storage:** Supabase project region `ap-northeast-1` (Tokyo). Postgres là nơi chứa dữ liệu và quy tắc (ADR-002).
- **Xác thực:** Supabase Auth, session cookie qua `@supabase/ssr`.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| NestJS + RDS trên AWS | Mạnh hơn cho dài hạn, nhưng dựng hạ tầng và auth mất nhiều ngày; đề LAB-2 không cho phép |
| Firebase (Firestore) | Không có transaction / constraint kiểu SQL: khó bảo đảm BR-LOT-02, reverse / delta và báo cáo đối soát |

## Hệ quả

- (+) Có Auth, RLS, Storage, cron (pg_cron) sẵn, ít hạ tầng tự quản.
- (−) **Gói Free tự dừng sau 7 ngày không dùng, không có PITR.** Production bắt buộc gói Pro, PITR để đạt RPO 15 phút (D1 ở SAKURA_DESIGN).
- (−) Vercel và Supabase là 2 nhà cung cấp, thêm 1 chặng mạng. Cần đặt Vercel function region `hnd1` (Tokyo) cạnh DB.
- (−) Phụ thuộc nhà cung cấp. Giảm rủi ro bằng cách giữ quy tắc trong SQL thuần (chuyển sang Postgres khác được), không dùng tính năng độc quyền ngoài Auth.

## Đối chiếu prototype

- Đã chạy: https://sakura-fish-market.vercel.app (Vercel Hobby), Supabase Free region Tokyo.
- **Chưa đặt** Vercel function region → mặc định `iad1` (Mỹ). Mỗi request đi Mỹ → Tokyo. Task LAB-5: đặt `regions: ["hnd1"]`.
