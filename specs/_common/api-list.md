# API List — 桜水産市場 運営支援システム

Danh mục mọi endpoint. **Cấp API ID ở đây trước**, rồi mới viết file `*_API.md`. Spec màn hình (BM-2-901-51 mục 4.3) trỏ tới API bằng ID trong bảng này.

- Cột "API Design" có link: endpoint đã có hợp đồng chi tiết (8 endpoint ghi dữ liệu của các màn hình cốt lõi).
- Cột "API Design" ghi `—`: hợp đồng đọc dữ liệu đơn giản. Response lấy từ cột DB tương ứng ở [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md). Viết chi tiết khi màn hình dùng nó được đưa vào phạm vi spec.
- Cột "Vai trò": vai trò được gọi. `Đăng nhập` = mọi vai trò nội bộ đang hoạt động.

| API ID | Method | URL | Mô tả | Vai trò | Hàm DB | Màn hình | API Design |
|---|---|---|---|---|---|---|---|
| API-CMN-01 | GET | `/api/me` | Thông tin người đăng nhập, vai trò | Đăng nhập | — | Toàn bộ | — |
| API-CMN-02 | GET | `/api/master` | Dữ liệu dropdown: người tham gia, mặt hàng, 業務日 hiện tại | Đăng nhập | `current_business_date` | SK_AITAI_ENTRY, SK_SERI_ENTRY | — |
| API-CMN-03 | GET | `/api/dashboard` | Số liệu trang chủ theo 業務日 | Đăng nhập | — | SCR-004 | — |
| API-PTC-01 | GET | `/api/participants` | Danh sách người tham gia (lọc loại / trạng thái) | Đăng nhập | — | SCR-101 | — |
| API-PTC-02 | GET | `/api/participants/{id}` | Chi tiết: căn cứ, lịch sử trạng thái, giao dịch gần đây | Đăng nhập | — | SK_PARTICIPANT_DETAIL | — |
| API-PTC-03 | POST | `/api/participants/{id}/status` | Đổi trạng thái tư cách | SETTLEMENT | `change_participant_status` | SK_PARTICIPANT_DETAIL | [API-PTC-03](../system-design/api-design/participant/API-PTC-03_API.md) |
| API-LOT-01 | GET | `/api/lots` | Danh sách lot theo 業務日 (`?sellable=1`: chỉ lot giao dịch được) | Đăng nhập | — | SCR-202, SK_AITAI_ENTRY, SK_SERI_ENTRY | — |
| API-LOT-02 | POST | `/api/lots` | Tiếp nhận lot | INTAKE | `create_lot` | SCR-201 | — |
| API-LOT-03 | GET | `/api/lots/{id}` | Chi tiết lot và các giao dịch của lot | Đăng nhập | — | SK_LOT_DETAIL | — |
| API-LOT-04 | POST | `/api/lots/{id}/evaluate` | Ghi kết quả 目利き | JUDGE | `evaluate_lot` | SK_LOT_DETAIL | [API-LOT-04](../system-design/api-design/lot-intake/API-LOT-04_API.md) |
| API-TRD-01 | GET | `/api/trades` | Danh sách giao dịch (lọc ngày / loại / trạng thái / người mua) | Đăng nhập | — | SCR-302, SK_AITAI_ENTRY | — |
| API-TRD-02 | GET | `/api/trades/{id}` | Chi tiết: giao hàng, 訂正, reverse / delta, audit | Đăng nhập | — | SCR-303 | — |
| API-TRD-03 | POST | `/api/trades/aitai` | Xác định 相対取引 | TRADE | `confirm_aitai` | SK_AITAI_ENTRY | [API-TRD-03](../system-design/api-design/trading/API-TRD-03_API.md) |
| API-TRD-04 | POST | `/api/trades/seri` | Nhập kết quả cuối của せり (nhiều người thắng) | TRADE | `confirm_seri` | SK_SERI_ENTRY | [API-TRD-04](../system-design/api-design/trading/API-TRD-04_API.md) |
| API-TRD-05 | POST | `/api/trades/{id}/cancel` | Hủy giao dịch chưa khóa ngày, chưa giao hàng | TRADE | `cancel_trade` | SCR-304 | — |
| API-COR-01 | POST | `/api/trades/{id}/correction` | Tạo 訂正申請 (maker) | TRADE, DELIVERY, SETTLEMENT | `request_correction` | SCR-401 (modal trong SCR-303) | [API-COR-01](../system-design/api-design/correction/API-COR-01_API.md) |
| API-COR-02 | GET | `/api/corrections` | Danh sách 訂正申請 | Đăng nhập | — | SCR-402 | — |
| API-COR-03 | GET | `/api/corrections/{id}` | Chi tiết 訂正申請, ngày đã khóa hay chưa | Đăng nhập | — | SK_CORRECTION_DETAIL | — |
| API-COR-04 | POST | `/api/corrections/{id}/decide` | Duyệt / từ chối 訂正申請 (checker) | SETTLEMENT | `decide_correction` | SK_CORRECTION_DETAIL | [API-COR-04](../system-design/api-design/correction/API-COR-04_API.md) |
| API-DEL-01 | GET | `/api/deliveries` | Tình trạng giao hàng theo giao dịch (lũy kế / còn lại) | Đăng nhập | — | SCR-501 | — |
| API-DEL-02 | POST | `/api/deliveries` | Ghi giao hàng / giao thiếu / trả hàng | DELIVERY | `record_delivery` | SCR-502, SCR-503 | — |
| API-CLS-01 | GET | `/api/closing` | Bảng đối soát ngày + trạng thái khóa | Đăng nhập | — | SK_DAILY_CLOSING | — |
| API-CLS-02 | POST | `/api/closing/lock` | Khóa / mở khóa 業務日 | SETTLEMENT | `lock_business_day`, `unlock_business_day` | SK_DAILY_CLOSING | [API-CLS-02](../system-design/api-design/closing/API-CLS-02_API.md) |
| API-INC-01 | GET | `/api/incentives` | Dữ liệu thu tiền và kết quả 奨励金 theo kỳ | Đăng nhập | — | SK_INCENTIVE | — |
| API-INC-02 | POST | `/api/incentives` | Chạy tính 完納奨励金 cho kỳ | SETTLEMENT | `calculate_incentives` | SK_INCENTIVE | [API-INC-02](../system-design/api-design/incentive/API-INC-02_API.md) |
| API-RAT-01 | GET | `/api/rates` | Danh sách version tỷ lệ | Đăng nhập | — | SCR-801 | — |
| API-RAT-02 | POST | `/api/rates` | Soạn version tỷ lệ | RULE_ADMIN | `draft_rate_version` | SCR-802 | — |
| API-RAT-03 | POST | `/api/rates/{id}/decide` | Duyệt / từ chối version tỷ lệ | RULE_ADMIN, SETTLEMENT | `decide_rate_version` | SCR-803 | — |
| API-RPT-01 | GET | `/api/reports/daily` | RPT-01 日次取引集計 (`?format=csv`: CSV có BOM) | Đăng nhập | — | SCR-902 | — |
| API-ADM-01 | GET | `/api/accounts` | Danh sách tài khoản | SYS_ADMIN | — | SCR-1101 | — |
| API-ADM-02 | POST | `/api/accounts/{id}` | Đổi vai trò / dừng / mở lại tài khoản | SYS_ADMIN | `set_user_roles` | SCR-1102 | — |
| API-ADM-03 | GET | `/api/audit` | Tìm audit log | **Thiết kế: SYS_ADMIN, SETTLEMENT** (prototype: mọi người đăng nhập) | — | SCR-1104 | — |

Tổng: 32 endpoint (18 GET, 14 POST); 8 có API Design chi tiết.
