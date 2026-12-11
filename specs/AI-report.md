# AI-report — Dùng AI để làm bộ thiết kế LAB-4

## 1. Công cụ và skill đã dùng

| Công cụ / skill | Dùng vào việc gì |
|---|---|
| **Claude Code** (Claude Opus, extension VS Code) | Tác tử chính: đọc RFP + LAB-1 + code LAB-2, viết toàn bộ spec, tự kiểm tra chéo |
| **Takumi kit — bộ spec-standards** (`_shared/spec-standards-*.md` + 6 template BM gốc + template System Design) | Nguồn chuẩn: layout thư mục (QC-01), cách đặt tên / ID, frontmatter, cách ghi History / Approve, danh sách "xung đột đã biết" giữa template và quy chuẩn |
| Takumi skills `up-create-spec`, `up-create-screen-spec`, `up-create-api-design`, `up-create-detail-design`, `up-create-database-design`, `up-create-system-design` | **Đọc làm hướng dẫn, không chạy pipeline** (lý do ở §4) |
| **Playwright MCP** | Đọc đề LAB-4 trên S*Learn; xuất wireframe HTML → PNG; render Mermaid → PNG sequence |
| Mermaid | ER diagram (BM-50), sequence diagram (BM-53), sơ đồ kiến trúc / luồng dữ liệu |
| Bash / Node | Server tĩnh để xuất ảnh, sinh 6 README feature, đếm / grep kiểm tra |

## 2. Cách viết prompt / chia việc

Không dùng 1 prompt lớn. Làm theo 4 lớp, lớp sau tham chiếu lớp trước:

1. **Nạp đúng ngữ cảnh trước khi viết** (P1-04). Đọc template gốc + writing / reading guide của chuẩn; đọc `001_schema.sql` (609 dòng, 16 hàm) và route handler thật; đọc giả định A01〜A15 và câu hỏi Q01〜Q19 của LAB-1. **Không** nạp lại toàn bộ RFP 2.687 dòng: chỉ grep các ID cần dùng.
2. **Tầng dùng chung trước:** `error-codes` → `api-conventions` → `api-list` → `common-spec` → `SAKURA_DESIGN` → ADR → DB. Lý do: spec màn hình / API phải trỏ tới mã lỗi và API ID đã cấp, không được tự chế (quy tắc của BM-51 / 52).
3. **Tầng feature:** API Design → spec màn hình → Technical Design. Mỗi tài liệu đều có "Khác prototype" / gap, để LAB-5 thấy việc phải làm.
4. **Ảnh và index sau cùng:** wireframe, sequence, `_index.md`, README feature, đếm lại số liệu.

Mẫu yêu cầu dùng nhiều nhất khi giao cho AI:
> "Viết `<tài liệu>` theo đúng template `<BM-xx>` (giữ nguyên frontmatter key và tiêu đề mục). Nội dung lấy từ `<file code thật>` + `<ID RFP>` + `<giả định LAB-1>`. Chỗ nào prototype chưa làm thì ghi *(đích)* và số gap. Không tự thêm mã lỗi hay API ID ngoài `_common/`."

## 3. Review output của AI

### 3.1 Người tham gia ở các giai đoạn

| Giai đoạn | Người làm gì | AI làm gì |
|---|---|---|
| Chốt phạm vi | Chọn 7 màn hình cốt lõi (đủ luồng lot → 奨励金 + tư cách); chỉ baseline, không thiết kế option LAB-3 | Đề xuất danh sách màn hình từ LAB-2 |
| Chốt tiền đề | Duyệt PREMISE: hướng đi duy nhất, giả định mới P1〜P7 | Gom giả định cũ, đề xuất giả định mới |
| Chốt kiến trúc | Duyệt 8 ADR (đặc biệt ADR-002 "quy tắc trong DB", ADR-003 reverse / delta) | Viết bối cảnh, phương án bỏ, hệ quả |
| Kiểm tra cuối | Đọc lại spec màn hình bằng mắt (wireframe có số ID), duyệt danh sách 12 gap | Tự kiểm chéo theo §3.2 |

### 3.2 Cách AI tự kiểm (đối chiếu với nguồn thật, không đối chiếu với trí nhớ)

| Kiểm | Cách làm |
|---|---|
| Mọi mã yêu cầu trích dẫn có thật | grep từng ID trong `rfp.txt` |
| Data Mapping khớp response thật | Đọc `return { … }` của từng route handler GET |
| Tên bảng / cột / khóa ngoại khớp DB | So với `001_schema.sql` |
| Dữ liệu mẫu trong wireframe khớp seed | So với `002_seed.sql` (mã + tên người tham gia, 等級, hạn mức) |
| Wireframe khớp spec | Mỗi item gắn `data-id` = ID mục 4.1; mở `?annot=1` để nhìn |
| Con số tổng hợp | Đếm lại bằng lệnh (số mã lỗi, số endpoint GET / POST, số file) |

### 3.3 Vấn đề phát hiện trong output của AI và cách xử lý

| # | AI sai ở đâu | Phát hiện bằng | Sửa |
|---|---|---|---|
| 1 | Trích **mã yêu cầu không tồn tại**: `SEC-IAM-01`, `FR-CLOSE-02` | grep RFP → 0 kết quả | Đổi thành `FR-IAM-01`, `FR-SETTLE-02` (đã xác minh) |
| 2 | Trích **giả định không tồn tại** "A16" | Đối chiếu bảng A01〜A15 của LAB-1 | Đổi thành Q16 (câu hỏi có thật) |
| 3 | **Data Mapping sai tên trường** ở 3 màn hình: closing dùng `day`, `pending` (thật: `businessDate`, `summary.pendingCorrections`); correction gọi `/api/me` để so người tạo (thật: API trả sẵn `isRequester`); incentive có `rate` (không tồn tại) | Đọc route handler thật | Sửa 3 spec; thêm dòng `API-RAT-01` cho mục hiển thị version tỷ lệ |
| 4 | **Dữ liệu mẫu wireframe tự bịa**: "N01 魚吉" (thật: N01 丸八水産, N03 mới là 魚吉), tên N06 / T02 sai; ví dụ "T01 vượt 参加上限" (thật: chỉ T02 có hạn mức) | So seed | Sửa tên và đổi ví dụ sang T02 |
| 5 | Bảng kết quả 奨励金 trong wireframe **cộng không khớp** (tổng "対象外" có N06 nhưng thiếu dòng N06) | Cộng lại | Thêm dòng N06 |
| 6 | api-list ghi "21 GET, 11 POST" — thật **18 GET, 14 POST** | Đếm bảng | Sửa |
| 7 | Spec せり ghi "danh sách người mua lọc sẵn người 有効" — prototype **vẫn hiện** người không hợp lệ kèm nhãn ※資格なし | Đọc code trang `/trades/seri` | Ghi rõ là khác biệt thiết kế ↔ prototype |
| 8 | Sơ đồ sequence **không render**: dấu `;` trong message Mermaid bị hiểu là kết thúc lệnh | Render thử bằng mermaid.js, bắt lỗi | Đổi `;` → `+` |
| 9 | Template gốc ghi đường dẫn copy kiểu cũ (`{feature}/{SCREEN_ID}_SPEC.md`, `03-specs/_index.md`, link `../_common/` sai độ sâu) | Writing guide của chuẩn liệt kê "xung đột đã biết" | Theo quy chuẩn QC-01 hiện hành; sửa độ sâu link (`../../_common/`, `../../../_common/`) |
| 10 | AI định chạy nguyên flow `up-create-spec` | Đọc SKILL.md: flow cần Management repo + Story / REQ đã xác minh + nhánh `feature/spec-*` + auditor độc lập | Không chạy flow; dùng template + guide thủ công (§4) |

Lỗi nguy hiểm nhất là #1, #3, #4: **nhìn rất hợp lý, đúng định dạng, nhưng sai sự thật**. Nếu không đối chiếu với file nguồn thì dev ở LAB-5 sẽ code theo tên trường không tồn tại.

## 4. Điểm đặc biệt trong cách dùng AI ở bài này

- **Spec "neo" vào code thật thay vì viết từ đầu.** Prototype LAB-2 đã chạy và có 30 test, nên AI đọc code để viết spec, rồi đánh dấu chỗ thiết kế đích khác code. Nhờ vậy ra được danh sách 12 gap cụ thể; mỗi gap thành 1 task cho LAB-5.
- **Dùng bộ chuẩn của công ty làm "tài sản AI dùng chung"** (P1-06): template + writing guide của Takumi là context chuẩn để AI đọc trước. Bộ `wireframe-kit` (CSS / JS) làm ở bài này cũng là tài sản dùng lại được: viết wireframe bằng HTML có ID, AI sửa được, xuất ảnh tự động.
- **Wireframe có ID khớp spec**: cùng 1 ID (`B-2`) xuất hiện ở wireframe, bảng Item, Validation, Data Mapping, Event. Người review nhìn ảnh annotated là thấy item nào thiếu mô tả.
- **Quyết định ghi bằng ADR có mục "Đối chiếu prototype"**: tách rõ cái đã chứng minh (Accepted) và cái mới đề xuất (Proposed).
- **Review ở góc quản lý** (P2-10): mỗi tài liệu AI viết xong đều qua 1 vòng "đối chiếu với nguồn" trước khi nhận. 10 lỗi ở §3.3 là kết quả của vòng đó; tài liệu nào không qua được thì trả lại sửa, không nhận.

## 5. Tự đánh giá

**Tự tin là hiệu quả:**
- Truy vết được 2 chiều: quy tắc RFP → ADR / SAKURA_DESIGN → hàm DB → test; spec màn hình → API ID → hàm DB → bảng.
- Kiểm chéo bằng lệnh (grep / đếm / đọc code) bắt được loại lỗi mà đọc lướt không thấy.
- Làm tầng `_common` trước nên các spec sau không tự chế mã lỗi / API.

**Chưa tốt, thực tế cần cải thiện:**

| Chưa tốt | Vì sao lần này chưa làm | Thực tế nên làm |
|---|---|---|
| Chưa có **auditor độc lập** như chuẩn yêu cầu (`spec-standards-independent-audit`); người viết và người kiểm là cùng 1 phiên AI | Giới hạn thời gian / token | Chạy 1 agent riêng chỉ đọc template + tài liệu, không thấy quá trình viết, để review |
| Chưa có Requirement BM-63, chưa có Story / Issue | Mã REQ phải là số Story; Story tạo ở LAB-5 | Tạo Story trước, sinh REQ, thêm bảng trace REQ → spec |
| Chỉ 8 / 32 endpoint có API Design; 7 / 24 màn hình có spec | Thời gian; chọn phần có quy tắc khó | Viết tiếp theo thứ tự rủi ro (giao hàng, hủy, version tỷ lệ) |
| Wireframe low-fi HTML, chưa qua Figma / chưa có người dùng thật xem | Không có designer; đề cho phép | Đưa vào Figma bằng design system khi có designer |
| Thân tài liệu tiếng Việt, khách là người Nhật | Ưu tiên tốc độ review nội bộ | Dịch JA (BrSE review) trước khi xin khách duyệt ô `Approve` |
| Spec bám sát prototype → có nguy cơ **bị prototype "neo"**, bỏ sót phương án tốt hơn | Prototype là input đề bài | Mỗi ADR đã có mục "phương án đã bỏ"; nên thêm 1 vòng review do người chưa thấy prototype làm |
| Quy ước `SPEC-SK-nnn` tự đặt | QC không quy định | Owner dự án xác nhận trước khi tạo thêm |
