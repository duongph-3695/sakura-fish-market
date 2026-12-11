# PREMISE — Tiền đề cho bộ thiết kế LAB-4

Các quyết định đã chốt thêm **sau LAB-1** (qua LAB-2 prototype và lúc viết LAB-4). Đây là nền để đọc bộ spec này; LAB-5 dựa vào đây để break task.

## 1. Hướng đi đã chốt (LAB-1 để nhiều hướng → giờ chọn 1)

| Chủ đề | LAB-1 để mở | Chốt cho LAB-4 |
|---|---|---|
| Phạm vi | Baseline SCOPE-01〜06 + 6 option (OPT-01〜06), báo giá riêng | **Chỉ baseline.** Không thiết kế option (portal 買出人, giao dịch từ xa, phân tích, AI gợi ý — LAB-3 P1〜P6) |
| Estimate | 2 bản: không AI (1.141 人日) / có AI (1.002 人日) | Theo bản **có AI**: đội dùng Claude Code, spec viết sẵn cho AI đọc (Markdown, ID rõ, quy tắc có mã) |
| Hạ tầng (A10) | "Public cloud vùng Nhật", chưa chọn | **Next.js + Supabase (Tokyo) + Vercel** (ADR-001). Production: Supabase Pro + PITR |
| Đặt quy tắc ở đâu | Chưa bàn | **Trong DB**, hàm RPC `SECURITY DEFINER`, role API chỉ SELECT (ADR-002). Prototype đã chứng minh: 30 / 30 test |
| Sửa sau khóa (A01) | reverse / delta, duyệt 1 cấp | Giữ nguyên, đã code (ADR-003) |
| 業務日 (Q19) | Đổi lúc 02:00, lịch nghỉ do SYS_ADMIN | 業務日 là **dữ liệu**, người khóa thì mở ngày kế tiếp; không có job tự chuyển (ADR-004) |
| Offline (A06) | Chỉ tiếp nhận lot + giao hàng | Giữ nguyên, thiết kế bằng PWA + Idempotency-Key (ADR-007). **Chưa code** |

## 2. Giả định LAB-1 được dùng làm tiền đề (chưa có câu trả lời của khách)

Tất cả A01〜A15 của LAB-1 (`07-estimate-wbs.md`) được coi là đúng. Những giả định ảnh hưởng trực tiếp tới thiết kế:

| Giả định | Áp vào đâu |
|---|---|
| A01 訂正 duyệt 1 cấp, không rẽ nhánh theo số tiền | DECIDE_CORRECTION_TECH |
| A02 Giao nhiều lần, quyết toán theo lũy kế lúc khóa | SK_DAILY_CLOSING |
| A03 奨励金 theo người tham gia × tháng | CALCULATE_INCENTIVE_TECH |
| A04 Thu tiền: import CSV hằng ngày | SAKURA_DESIGN EV2, bảng `payments` |
| A05 Kế toán: file CSV, không API | SAKURA_DESIGN EV1 (API = option P5 của LAB-3) |
| A08 参加上限 = tiền / 業務日, vượt thì chặn | CONFIRM_TRADE_TECH 4.4 |
| A09 Người tham gia bên ngoài chỉ xem | **Ngoài phạm vi spec này** |
| A11 Thuế theo mặt hàng, mặc định 8%, không phát hành インボイス | Gap G4 |
| A14 Giao diện chỉ tiếng Nhật | Mọi spec màn hình (nhãn JA) |
| A15 iPad + PC | common-spec §4 |

## 3. Giả định mới đặt thêm ở LAB-4

| # | Giả định | Lý do | Ở đâu |
|---|---|---|---|
| P1 | Danh mục 等級 = `特上 / 上 / 中 / 並` | RFP không có danh mục; dùng tạm theo seed | API-LOT-04 |
| P2 | せり tối đa 20 người thắng / lot; đơn giá tối đa 9.999.999 yên | Chống gõ nhầm; RFP không nêu | SK_SERI_ENTRY, SK_AITAI_ENTRY |
| P3 | Chủ nhật luôn nghỉ chợ; ngày nghỉ khác ở `market_holidays` | Prototype bỏ Chủ nhật; cần khách xác nhận | ADR-004, G9 |
| P4 | Giới hạn 4 lần đổi tỷ lệ / năm tính theo **năm dương lịch** của ngày hiệu lực | RFP không nói năm tài chính hay dương lịch | ADR-005 |
| P5 | Version tỷ lệ chọn theo **ngày cuối kỳ** | Đơn giản, giải thích được | ADR-005 |
| P6 | Đổi tư cách người tham gia do **SETTLEMENT** làm | Prototype đã gán; RFP FR-PARTY-01 ghi 運用担当者 | API-PTC-03 TBD |
| P7 | Thứ tự khóa dòng cố định: lot → người mua; correction → trade → lot | Tránh deadlock | CONFIRM_TRADE_TECH, DECIDE_CORRECTION_TECH |

## 4. Thêm / bớt tính năng so với LAB-1

**Thêm** (không có ở LAB-1, phát hiện khi làm prototype và review code):

| Thêm | Vì sao | Gap |
|---|---|---|
| Bộ đếm chứng từ theo loại × ngày | Prototype đánh số `count(*) + 1` bị trùng khi đồng thời | G1 |
| Audit có cột before / after / reason | 06-04 yêu cầu, prototype chỉ có JSON tự do | G2 |
| Hàng đợi thông báo (outbox) | BR-NOTIFY-01 retry 3 lần, không gọi SMTP trong transaction | G3 |
| Trạng thái kỳ thưởng `fixed` | Prototype tính lại được cả kỳ đã chi | G10 |
| Phân quyền ĐỌC theo vai trò | Prototype cho mọi nhân viên đọc dữ liệu thu tiền và audit | G7 |

Toàn bộ 12 gap: [SAKURA_DB.md §5](./system-design/database-design/SAKURA_DB.md#5-khác-biệt-prototype--thiết-kế).

**Bớt khỏi phạm vi spec LAB-4** (vẫn thuộc baseline, viết spec ở vòng sau):
- MFA / đặt lại mật khẩu (SCR-002, 003): dùng chức năng sẵn của Supabase Auth.
- Thông báo (SCR-005, 1105, 1106): có thiết kế hệ thống (EV4, EV5), chưa có spec màn hình.
- 11 báo cáo còn lại (SCR-903〜913), xuất / nhập kế toán (SCR-1001, 1002).
- Điều chỉnh thuộc tính lot (SCR-205), xử lý xung đột offline (SCR-504), tranh chấp (SCR-603, 604).
- Màn hình CRUD master / tham số (SCR-1107〜1112), màn hình người tham gia bên ngoài (SCR-1201, 1202).

## 5. Phạm vi của bộ spec này

- **Chi tiết đầy đủ:**
  - 7 màn hình cốt lõi: chạy đủ luồng lot → 目利き → 相対取引 / せり → 訂正 → khóa ngày → 奨励金, cộng tư cách người tham gia;
  - 5 Technical Design;
  - 8 API Design (toàn bộ API ghi của các màn hình đó);
  - 1 Database Design (19 bảng);
  - 1 System Design;
  - 8 ADR.
- **Chỉ liệt kê:** 32 endpoint ở `api-list.md` (24 endpoint chưa có API Design chi tiết).
- **Chưa viết:** Requirement (BM-2-901-63). Theo chuẩn, mã REQ = số Story trên GitHub, mà Story chỉ được tạo ở LAB-5. Nguồn yêu cầu hiện là RFP + LAB-1 `06-user-stories.md`.

## 6. Còn chờ khách xác nhận

Tổng hợp ở [SAKURA_DESIGN.md §11](./_common/SAKURA_DESIGN.md#11-câu-hỏi-mở--tbd) và mục "Câu hỏi mở / TBD" cuối mỗi API Design. Câu quan trọng nhất:
- 参加上限 là tiền theo ngày hay tín dụng;
- "số tiền đủ điều kiện" của 奨励金 trước hay sau thuế, có bậc tỷ lệ không;
- mở khóa 業務日 có cần người thứ 2 duyệt;
- định dạng CSV kế toán.
