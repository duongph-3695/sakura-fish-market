---
id: SPEC-SK-001
title: Thiết kế hệ thống — 桜水産市場 運営支援システム
type: system
subtype: system-design
design_id: SAKURA
feature:
status: draft
version: "0.1.0"
owner: PL (Phan Hà Dương)
updated: 2026-12-11
language: vi
screens: [SK_LOT_DETAIL, SK_AITAI_ENTRY, SK_SERI_ENTRY, SK_CORRECTION_DETAIL, SK_DAILY_CLOSING, SK_PARTICIPANT_DETAIL, SK_INCENTIVE]
superseded_by:
related: [../system-design/database-design/SAKURA_DB.md, ./api-list.md, ./error-codes.md, ./adr/]
---

# SAKURA — Thiết kế hệ thống 桜水産市場 運営支援システム

## Thông tin tài liệu

| Key | Value |
|-----|-------|
| Design ID | `SAKURA` |
| Feature | Dùng chung (toàn hệ thống) |
| Trạng thái | draft |
| Version | 0.1.0 |
| Người viết (R) | PL (đóng vai BrSE) |
| Người duyệt (A) | Tech Lead (chưa chỉ định) |
| Issue | Chưa có. Story / Issue được tạo ở LAB-5 |
| Màn hình liên quan | 7 màn hình cốt lõi: xem [specs/_index.md](../_index.md) |

## Lịch sử phiên bản

| Version | Ngày | Mô tả | Tác giả |
|---------|------|-------|---------|
| 0.1.0 | 2026-12-11 | Tạo mới từ prototype LAB-2 + RFP + tiền đề LAB-1 | Phan Hà Dương |

---

## 1. Phạm vi

**Làm:** kiến trúc cho 基本範囲 SCOPE-01〜06 của RFP:
- quản lý người tham gia và tư cách;
- tiếp nhận lot và ghi 目利き;
- 相対取引 và kết quả せり;
- giao hàng nhiều lần;
- 訂正 có duyệt;
- đối soát và khóa 業務日;
- 完納奨励金 và version tỷ lệ;
- báo cáo, audit, tài khoản.

Tài liệu này chốt **thành phần, luồng dữ liệu chính, điểm tích hợp, quy tắc đặt ở đâu**. Chi tiết bảng ở [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md), chi tiết endpoint ở `*_API.md`, chi tiết xử lý ở `*_TECH.md`.

| Không làm | Ai làm / ở đâu |
|---|---|
| Chuyển khoản ngân hàng, thay ERP kế toán (SCOPE-OUT-05) | Hệ thống kế toán của khách. Chỉ trao đổi file đối soát |
| AI / OCR đọc ký hiệu tay, tự đánh giá độ tươi (SCOPE-OUT-01, 02) | Không làm. Người ghi kết quả |
| Portal cho 買出人, giao dịch từ xa (SCOPE-OUT-03, 04) | Option phase 2 (đề xuất LAB-3: P4) |
| Phát hành インボイス (A11) | Hệ thống kế toán |
| SSO với hệ thống ID có sẵn (A10) | Không làm. Dùng xác thực tích hợp + MFA |

## 2. Bối cảnh & phương án

- Chợ chạy 02:00–10:00 JST.
- Cao điểm: 600 lot / 1.200 giao dịch / ngày (C.5), 180 tài khoản (giả định Q09: khoảng 40 nội bộ + 140 bên ngoài).
- 90% giá trị là 相対取引.
- Đặc điểm khó **không nằm ở tải** mà ở quy tắc:
  - tư cách người mua phải đúng **tại thời điểm xác định**;
  - ngày đã khóa thì không được sửa lịch sử;
  - tỷ lệ thưởng thay đổi theo version có ngày hiệu lực;
  - một số bước bắt buộc người quyết định (CAP-HUMAN-01).

Prototype LAB-2 đã chứng minh hướng **"quy tắc nằm trong DB"**: 30 / 30 test quy tắc pass, gọi API trực tiếp cũng không vượt qua được. Thiết kế này giữ hướng đó và bổ sung phần prototype còn thiếu.

### Phương án đã cân nhắc và loại bỏ

| Phương án | Vì sao loại | Điều kiện nào thì nên xem lại |
|---|---|---|
| Quy tắc ở tầng service (Node), DB chỉ lưu | Mỗi đường ghi mới (batch, import, API mới) phải nhớ gọi đúng service. Cửa ghi thẳng vào DB vẫn mở. Xem ADR-002 | Khi quy tắc cần gọi hệ thống ngoài giữa giao dịch |
| Microservice tách theo nghiệp vụ (giao dịch / giao hàng / thưởng) | 40 người dùng nội bộ, 1.200 giao dịch / ngày: không cần scale riêng. Transaction xuyên service làm khó BR-LOT-02 và reverse / delta | Khi thêm option giao dịch từ xa có tải ngoài giờ chợ |
| Sửa thẳng giao dịch sau khi khóa ngày | Vi phạm BR-CLOSE-01, mất số liệu đã báo cáo. Xem ADR-003 | Không |
| Offline cho mọi màn hình | Xác định giao dịch cần kiểm tư cách và số còn lại theo thời gian thực (A06). Xem ADR-007 | Khi khách đổi câu trả lời Q06 |

## 3. Kiến trúc & thành phần

```mermaid
flowchart LR
  subgraph Site["Hiện trường / văn phòng chợ"]
    TAB["iPad (Safari)<br/>受付・目利き・引渡し"]
    PC["PC (Chrome/Edge)<br/>取引・照合・管理"]
  end
  subgraph Vercel["Vercel (Edge + Node runtime)"]
    MW["middleware.ts<br/>cổng đăng nhập"]
    UI["Next.js App Router<br/>màn hình (React)"]
    API["Route Handlers /api/*<br/>kiểm vai trò sớm · ánh xạ lỗi"]
  end
  subgraph Supabase["Supabase (Tokyo, ap-northeast-1)"]
    AUTH["Supabase Auth<br/>session cookie · MFA"]
    RPC["Hàm RPC SECURITY DEFINER<br/>quy tắc nghiệp vụ + audit"]
    DB[("PostgreSQL<br/>RLS: authenticated chỉ SELECT")]
    CRON["pg_cron<br/>batch hằng ngày"]
    STO["Storage<br/>ảnh chứng từ / CSV"]
  end
  ACC["Hệ thống kế toán<br/>(của khách)"]
  MAIL["Email (SMTP / Resend)"]

  TAB & PC -->|HTTPS| MW --> UI
  UI -->|fetch JSON| API
  API -->|JWT của user| RPC
  API -->|SELECT| DB
  RPC --> DB
  AUTH --- API
  CRON --> RPC
  RPC -->|"CSV đối soát (IF-ACC-01)"| STO
  STO -.->|tải về / đặt vào thư mục| ACC
  ACC -.->|"CSV thu tiền (A04)"| STO
  RPC -->|outbox| MAIL
```

| Thành phần | Trách nhiệm | **Không làm gì (ranh giới)** | Repo / Owner |
|---|---|---|---|
| `middleware.ts` | Chặn mọi trang / API khi chưa đăng nhập; 401 cho API, chuyển `/login` cho trang | Không kiểm vai trò, không đọc dữ liệu nghiệp vụ | `sakura-fish-market` — FE |
| Màn hình (React) | Nhập liệu, hiển thị, gợi ý sớm (VD: cảnh báo tư cách hết hạn) | **Không phải nơi quyết định quy tắc.** Gợi ý ở UI có thể sai, DB kiểm lại | `sakura-fish-market` — FE |
| Route Handlers `/api/*` | Parse / validate định dạng, kiểm vai trò sớm (403 nhanh), gọi RPC, ánh xạ lỗi → HTTP | Không chứa quy tắc nghiệp vụ; không ghi bảng trực tiếp | `sakura-fish-market` — BE |
| Hàm RPC (Postgres) | **Nơi duy nhất ghi dữ liệu.** Kiểm vai trò (`require_role`), kiểm quy tắc, khóa dòng (`FOR UPDATE`), ghi audit trong cùng transaction | Không gọi hệ thống ngoài trong transaction (dùng outbox) | `supabase/migrations` — BE |
| RLS + GRANT | `authenticated` chỉ `SELECT`; `anon` không có quyền gì; helper nội bộ không gọi được từ ngoài | Không lọc dữ liệu theo vai trò ở prototype (gap G7) | `supabase/migrations` — BE |
| pg_cron (thiết kế đích) | Batch: hết hạn tư cách, cảnh báo sắp hết hạn, xuất CSV đối soát sau khóa ngày | Không tự khóa 業務日 (người khóa) | `supabase/migrations` — BE |
| Storage | Lưu ảnh chứng từ (3 năm online, DR-RET-01), CSV trao đổi với kế toán | Không phân tích ảnh (SCOPE-OUT-01) | Supabase — Infra |

### Luồng dữ liệu chính

```mermaid
flowchart LR
  L["ロット受付<br/>received"] -->|"目利き (người)"| E["evaluated"]
  E -->|"相対取引 / せり確定<br/>available_qty giảm"| T["trades: confirmed"]
  T -->|"引渡し (nhiều lần)"| D["deliveries"]
  T -->|"訂正申請 → 承認"| C{"業務日 đã khóa?"}
  C -->|chưa| U["update trade<br/>(before / after ở correction)"]
  C -->|rồi| R["reverse + delta<br/>ghi vào 業務日 hiện tại"]
  T & D & R --> K["日次照合 → ロック<br/>mở 業務日 kế tiếp"]
  K -->|CSV| ACC["会計 (IF-ACC-01)"]
  ACC -->|CSV thu tiền| P["payments"] --> I["完納奨励金<br/>version tỷ lệ theo cuối kỳ"]
```

## 4. Ảnh hưởng tới dữ liệu

| Câu hỏi | Trả lời |
|---|---|
| Có đổi schema không | Có: thiết kế đích sửa 12 điểm so với prototype (gap G1–G12 ở SAKURA_DB.md §5) |
| **Ai sở hữu migration** | BE Lead (chỉ định ở LAB-5) |
| **Thứ tự triển khai** | Migration chạy **trước** deploy code; các migration chỉ thêm cột / bảng (không xóa) nên deploy code cũ vẫn chạy. Gap G1 (bảng đếm số chứng từ) cần chạy backfill số hiện tại trước khi bật |

| Bảng | Kiểu tác động | Tài liệu schema |
|---|---|---|
| 14 bảng của prototype | Giữ nguyên, bổ sung cột | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |
| `doc_counters`, `idempotency_keys`, `notification_outbox`, `market_holidays`, `incentive_periods` | Mới (thiết kế đích) | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) §4.15–4.19 |

## 5. Batch / Event / Tích hợp ngoài

| # | Tên | Loại | Lịch / Trigger | Timeout | Retry | **Lỗi thì nghiệp vụ dừng hay đi tiếp** | **Cách bù dữ liệu** |
|---|---|---|---|---|---|---|---|
| EV1 | Xuất CSV đối soát cho kế toán (IF-ACC-01) | batch | Ngay sau `lock_business_day` thành công | 60 giây | 3 lần, cách 5 phút | Đi tiếp: khóa ngày vẫn có hiệu lực; báo lỗi Critical (BR-NOTIFY-01) | Nút "再出力" trên màn hình đối soát, tạo lại từ dữ liệu đã khóa (kết quả giống hệt) |
| EV2 | Nhập CSV thu tiền từ kế toán (A04) | batch | Hằng ngày 11:00 JST, hoặc người bấm tải lên | 120 giây | Không tự retry; lỗi dòng nào báo dòng đó | Đi tiếp: dòng hợp lệ được nhập, dòng lỗi vào danh sách chờ sửa | Sửa tay trên màn hình, hoặc tải lại file (khóa trùng: participant + period + due_date) |
| EV3 | Hết hạn tư cách (FR-PARTY-03) | batch | Hằng ngày 01:50 JST (trước 業務日 02:00) | 30 giây | 3 lần | Đi tiếp: dù batch lỗi, `check_buyer` vẫn kiểm `valid_to` khi xác định (an toàn kép) | Chạy lại tay; idempotent |
| EV4 | Cảnh báo sắp hết hạn 30 / 7 ngày (Q16, giả định LAB-1) | event | Sau EV3 | 30 giây | 3 lần (BR-NOTIFY-01) | Đi tiếp | Outbox giữ bản ghi chưa gửi, gửi lại lần chạy sau |
| EV5 | Gửi email từ outbox | event | Mỗi 1 phút | 10 giây / email | 3 lần, lùi dần 1 / 5 / 15 phút | Đi tiếp; quá 3 lần → trạng thái `failed`, hiện trên màn hình log thông báo | Gửi lại tay |

## 6. Quy tắc nghiệp vụ & Giả định

| # | Quy tắc | Chi tiết | Ai chốt / ngày |
|---|---|---|---|
| A1 | **Tư cách tại thời điểm xác định** (BE-owned) | `check_buyer` kiểm: không phải 卸売業者; せり thì không phải 買出人; `status = active`; 業務日 trong `[valid_from, valid_to]`; 売買参加者 không vượt 参加上限 theo 業務日 (A08). Chạy **trong** transaction xác định, sau `FOR UPDATE` lot. Màn hình chỉ cảnh báo trước | RFP BR-PERM-01; PL 2026-12-11 |
| A2 | **4 loại người tham gia ↔ 4 căn cứ pháp lý** (BE-owned) | Constraint `kind_basis`: 卸売業者 = 市場登録, 仲卸 = **許可**, 売買参加者 = **承認**, 買出人 = 取引場所登録. Không gộp 許可 và 承認 (12-06). Xem ADR-006 | RFP TBL-ACTOR-01 |
| A3 | **Lot chưa 目利き thì không giao dịch** (BE-owned) | `lots.status = received` → `LOT_NOT_EVALUATED`. Hệ thống chỉ lưu kết quả người đánh giá | RFP CAP-HUMAN-01, FR-LOT-02 |
| A4 | **Số còn lại không âm** (BE-owned) | `available_qty >= 0` (constraint) + kiểm trước khi trừ, trong `FOR UPDATE` | RFP BR-LOT-02 |
| A5 | **せり nhiều người thắng, 1 transaction** (BE-owned) | Lỗi ở 1 người thắng → hủy toàn bộ kết quả của lot đó | Q13 (giả định LAB-1) |
| A6 | **Sửa sau khi khóa = reverse + delta** (BE-owned) | Ngày chưa khóa: update giao dịch, before / after nằm ở `correction_requests`. Ngày đã khóa: giữ nguyên dòng gốc, ghi `reverse` (âm) + `delta` (giá trị mới) vào 業務日 hiện tại. Xem ADR-003 | RFP BR-CLOSE-01, FR-CORR-03; A01 |
| A7 | **Maker / checker** (BE-owned) | Người duyệt 訂正 và version tỷ lệ ≠ người tạo (`SAME_PERSON`) | RFP FR-CORR-02, GOV-RULE-01 |
| A8 | **Không khóa ngày khi còn 訂正 chờ duyệt** (BE-owned) | `PENDING_CORRECTION` | RFP FR-SETTLE-02 |
| A9 | **業務日 tách khỏi đồng hồ** (BE-owned) | 業務日 hiện tại = ngày `open` lớn nhất. Khóa ngày → mở ngày chợ kế tiếp (bỏ Chủ nhật; thiết kế đích đọc lịch nghỉ chợ). Thao tác sau 10:00 vẫn thuộc 業務日 của giao dịch (Q19). Xem ADR-004 | Q19 (giả định LAB-1) |
| A10 | **完納奨励金** (BE-owned) | `floor(số tiền trả đúng hạn × rate% / 100 × 110 / 100)`; trả trễ hoặc chưa trả → 0, **không ân hạn**; dưới ngưỡng tối thiểu → 0; version tỷ lệ = bản approved có `effective_from` ≤ ngày cuối kỳ mới nhất. Xem ADR-005 | RFP BR-INC-01; A03 |
| A11 | **Version tỷ lệ** (BE-owned) | Ngày hiệu lực phải sau 業務日 hiện tại; tối đa 4 version approved / năm; không sửa kết quả đã tính | RFP GOV-RULE-01, NFR-OPS-02 |
| A12 | **Chuyển trạng thái tư cách** (BE-owned) | `expired → active` bị chặn, phải qua `reexam` | RFP FIG-010 |
| A13 | **Mọi thao tác ghi có audit** (BE-owned) | Ghi trong cùng transaction với thao tác (không mất audit nếu thao tác thành công) | RFP 06-04, FR-AUDIT-01 |

## 7. Bảo mật & phân quyền

| Hạng mục | Quy định |
|---|---|
| Ai được gọi | Chỉ người đã đăng nhập. 7 vai trò nội bộ (bảng ở `api-conventions.md` §4); 1 người có thể nhiều vai trò. Người tham gia bên ngoài: chỉ xem (A09), **ngoài phạm vi spec này** |
| Cách xác thực | Supabase Auth email + mật khẩu, session cookie HttpOnly. **MFA bắt buộc** cho SETTLEMENT, RULE_ADMIN, SYS_ADMIN (NFR-SEC-01). Khóa tạm sau 5 lần sai, timeout 30 phút không thao tác (NFR-SEC-03) |
| Kiểm quyền ở đâu | **Gốc là DB** (`require_role` trong từng hàm RPC). Route handler kiểm sớm chỉ để trả 403 nhanh. UI ẩn nút chỉ là tiện lợi |
| Dữ liệu nhạy cảm | Số điện thoại người tham gia, số tiền thu (`payments`). Truyền qua TLS (NFR-SEC-04); thiết kế đích giới hạn `SELECT` theo vai trò cho `payments`, `audit_logs`, `profiles` (gap G7) |
| Ghi log truy cập | `audit_logs`: ai, lúc nào, hành động, đối tượng, before / after, lý do. Giữ 7 năm (DR-RET-01). Không ghi mật khẩu / token |

## 8. Yêu cầu phi chức năng

| # | Nhóm | Yêu cầu | Ngưỡng số | Cách đo | Chủ sở hữu |
|---|---|---|---|---|---|
| N1 | Hiệu năng | Tìm kiếm / màn hình thông thường (NFR-PERF-01) | p95 ≤ 2 s ở tải thiết kế | k6 trên staging, kịch bản 1.200 giao dịch / 2,5 h, 60 người đồng thời | BE Lead |
| N2 | Hiệu năng | Xác định giao dịch lúc cao điểm (NFR-PERF-02) | p95 ≤ 1 s, không lỗi khóa chết | Cùng kịch bản N1, 10 người xác định cùng 1 lot | BE Lead |
| N3 | Khả dụng | 02:00–10:00 JST (NFR-AVL-01) | 99,5% / tháng | Uptime monitor 1 phút | Infra |
| N4 | DR | RTO / RPO (NFR-AVL-03) | RTO ≤ 4 h, RPO ≤ 15 phút | Supabase PITR (gói Pro), diễn tập khôi phục trước go-live | Infra |
| N5 | Liên tục | Rớt mạng ngắn ở hiện trường (NFR-AVL-02) | Tiếp nhận lot và giao hàng chạy tiếp ≤ 30 phút | Test ngắt mạng trên iPad | FE Lead |
| N6 | Bảo trì | Đổi tỷ lệ không sửa dữ liệu cũ (NFR-OPS-02) | 0 dòng `incentive_results` cũ bị đổi | Regression test C.3 | BE Lead |

## 9. Tiêu chí nghiệm thu

- AC1: Bộ test quy tắc (`supabase/tests/business_rules_test.sql`) pass 100% trên staging, gồm cả ca bị từ chối.
- AC2: Xác định giao dịch cho 仲卸 có 許可 hết hạn đúng ngày → bị từ chối; hôm trước ngày hết hạn → thành công.
- AC3: Sửa giao dịch của ngày đã khóa → dòng gốc không đổi; có đúng 2 dòng reverse / delta ở 業務日 hiện tại; báo cáo ngày cũ không đổi.
- AC4: Test vector C.3 của RFP cho 完納奨励金 khớp 100%.
- AC5: Gọi thẳng REST của Supabase bằng anon key → không đọc / ghi được; bằng token người dùng → không ghi được bảng.

| Mã | Phủ ở | Mã | Phủ ở |
|---|---|---|---|
| A1 | AC1, AC2 | N1, N2 | cách đo ở mục 8 |
| A6 | AC3 | N4 | diễn tập DR |
| A10, A11 | AC4 | EV1 | test xuất CSV sau khóa |
| A13 | AC1 | — | — |

## 10. Triển khai & hoàn nguyên

| Câu hỏi | Trả lời |
|---|---|
| Thứ tự triển khai | 1. Migration DB (chỉ thêm) → 2. Chạy test quy tắc trên staging → 3. Deploy Vercel (auto từ `main`) → 4. Smoke test đăng nhập + 1 giao dịch |
| Có cần downtime không | Không. Triển khai ngoài giờ chợ (10:00–01:00 JST) |
| **Hoàn nguyên bằng cách nào** | Code: Vercel "Instant Rollback" về deployment trước. DB: migration chỉ thêm nên không cần hoàn nguyên; migration có xóa cột phải tách release riêng và có script đảo ngược. **Dữ liệu nghiệp vụ đã ghi không hoàn nguyên được**, chỉ sửa bằng 訂正 |
| Cách biết là hỏng | Tỷ lệ 5xx > 1% trong 5 phút, hoặc test quy tắc fail → dừng phát hành |

| # | Hạng mục | Repo / Platform | Issue |
|---|---|---|---|
| D1 | Nâng Supabase lên gói Pro (PITR, không tự dừng) | Supabase | LAB-5 |
| D2 | Migration gap G1–G12 | `sakura-fish-market` | LAB-5 |

## 11. Câu hỏi mở / TBD

| # | Câu hỏi | Ảnh hưởng tới | Người trả lời | Hạn | Trạng thái |
|---|---|---|---|---|---|
| Q1 | Định dạng / mã ký tự CSV đối soát (Shift_JIS hay UTF-8) | EV1 | Phòng tài chính (khách) | Trước sprint đối soát | tạm (A05: chọn được cả 2) |
| Q2 | Định nghĩa "số tiền đủ điều kiện" (trước / sau thuế) | A10 | Ban quản lý chợ | Trước sprint thưởng | tạm (A03: trước thuế) |
| Q3 | 参加上限 là tiền theo 業務日 hay tín dụng | A1 | Ban quản lý chợ | Trước sprint giao dịch | tạm (A08) |
| Q4 | Mở khóa 業務日 có cần người thứ 2 duyệt | SK_DAILY_CLOSING | Ban quản lý chợ | Trước sprint đối soát | hở |
| Q-API-1 | Có đánh version `/api/v1` không | Toàn bộ API | Tech Lead | Sprint 1 | hở |

## Tài liệu liên quan

| Loại | Tài liệu |
|---|---|
| Tài liệu yêu cầu | RFP Product A v1.0-rc7; LAB-1 `01-trich-yeu-cau-rang-buoc.md`, `06-user-stories.md` (REQ chuẩn tạo ở LAB-5) |
| Spec màn hình | [specs/_index.md](../_index.md) |
| Thiết kế dữ liệu | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |
| Hợp đồng API | [api-list.md](./api-list.md) |
| Bảng mã lỗi chung | [error-codes.md](./error-codes.md) |
| Quyết định kiến trúc | [adr/](./adr/README.md) |
