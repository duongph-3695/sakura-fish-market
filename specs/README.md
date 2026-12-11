# specs/ — Bộ thiết kế 桜水産市場 運営支援システム (LAB-4, Product A)

Bộ thiết kế chi tiết phát triển từ prototype LAB-2:

| | |
|---|---|
| Code | https://github.com/duongph-3695/sakura-fish-market (repo này) |
| Bản chạy | https://sakura-fish-market.vercel.app |
| Danh sách mock của prototype | [docs/screen-list.md](../docs/screen-list.md) |

Đây là **input trực tiếp cho LAB-5** (break task):
- mỗi spec màn hình / API / Technical Design là 1 đơn vị task;
- mỗi gap G1〜G12 ở [SAKURA_DB.md §5](./system-design/database-design/SAKURA_DB.md#5-khác-biệt-prototype--thiết-kế) là 1 task sửa prototype.

**Đọc theo thứ tự:**
1. [PREMISE.md](./PREMISE.md): quyết định và giả định đã chốt sau LAB-1.
2. [_common/SAKURA_DESIGN.md](./_common/SAKURA_DESIGN.md): kiến trúc, thành phần, luồng dữ liệu, batch / tích hợp, quy tắc nghiệp vụ.
3. [_common/adr/](./_common/adr/README.md): 8 quyết định kiến trúc.
4. [system-design/database-design/SAKURA_DB.md](./system-design/database-design/SAKURA_DB.md): ER diagram, 19 bảng, khác biệt prototype ↔ thiết kế.
5. Theo feature: `{feature}/README.md` → spec màn hình (có wireframe) → Technical Design → API Design.
6. [AI-report.md](./AI-report.md): cách đã dùng AI để làm bộ này.

## 1. Chuẩn áp dụng

Bộ này theo **Sun\* spec-standard**:
- `sun-asterisk-internal/spec-standards@9cd03bc` (QC-01 0.32.0, layout "feature-first");
- lấy từ Takumi agent kit đã cài ở LAB-1;
- các biểu mẫu ISO: BM-2-901-50 (Database Design), 51 (Screen Specification), 52 (API Design), 53 (Detail / Technical Design);
- System Design theo template mở rộng của Takumi (pin `46de562`).

**Ngoại lệ về vị trí:** chuẩn khuyến nghị để tài liệu ở một Management repo riêng. Ở đây đặt chung trong repo code, thư mục `specs/`. Lý do: bài lab 1 người, cần link thẳng từ spec sang code / migration và ngược lại. Logical layout bên trong giữ đúng QC.

## 2. Cấu trúc thư mục

```text
specs/
├── README.md                     ← file này                         [MỚI theo đề LAB-4]
├── PREMISE.md                    ← tiền đề sau LAB-1                [MỚI theo đề LAB-4]
├── AI-report.md                  ← báo cáo dùng AI                  [MỚI theo đề LAB-4]
├── _index.md                     ← index spec (SPEC / TECH / _common) [KẾ THỪA: định dạng index QC]
├── _templates/                   ← template gốc, copy nguyên byte    [KẾ THỪA]
│   ├── BM-2-901-50-database-design-template.md
│   ├── BM-2-901-51-screen-specification-template.md
│   ├── BM-2-901-52-api-design-template.md
│   ├── BM-2-901-53-detail-design-template.md
│   ├── BM-2-901-54-function-specifications-template.md   (không dùng — xem §3)
│   └── system-design-template.md
├── _common/                      ← tài liệu dùng chung nhiều feature
│   ├── SAKURA_DESIGN.md          ← System Design (kiến trúc)        [KẾ THỪA template system-design]
│   ├── api-list.md               ← danh mục 32 endpoint              [KẾ THỪA: vị trí do BM-52 quy định]
│   ├── api-conventions.md        ← quy ước, status code, format lỗi  [KẾ THỪA: vị trí do BM-52 quy định]
│   ├── error-codes.md            ← 30 mã lỗi + message JA            [KẾ THỪA: vị trí do BM-51/52/53 quy định]
│   ├── common-spec.md            ← event chung mọi màn hình          [KẾ THỪA: vị trí do BM-51 quy định]
│   ├── adr/                      ← 8 ADR                             [MỚI theo đề LAB-4]
│   ├── wireframe-kit.css / .js   ← bộ khung vẽ wireframe HTML        [MỚI]
├── system-design/
│   ├── database-design/
│   │   ├── _index.md
│   │   └── SAKURA_DB.md          ← BM-2-901-50 + §5 khác biệt prototype [KẾ THỪA + mục MỚI]
│   └── api-design/
│       ├── _index.md
│       └── {feature}/API-*_API.md   ← 8 file BM-2-901-52           [KẾ THỪA]
└── {feature}/                    ← lot-intake · trading · correction · closing · participant · incentive
    ├── README.md                 ← nối SPEC / TECH / API / DB của feature [KẾ THỪA: QC yêu cầu]
    ├── screen-specification/
    │   ├── SK_*_SPEC.md          ← 7 file BM-2-901-51               [KẾ THỪA]
    │   └── assets/
    │       ├── SK_*_wireframe.html   ← nguồn wireframe (sửa được)   [MỚI]
    │       ├── SK_*_layout.png       ← wireframe xuất ảnh           [KẾ THỪA: tên file theo QC]
    │       └── SK_*_annotated.png    ← wireframe có số ID item      [KẾ THỪA: tên file theo QC]
    └── technical-design/
        ├── *_TECH.md             ← 5 file BM-2-901-53               [KẾ THỪA]
        └── assets/*_sequence.png ← sơ đồ sequence render từ Mermaid [KẾ THỪA]
```

## 3. Kế thừa từ spec-standard và phần làm mới

### 3.1 Kế thừa (dùng nguyên biểu mẫu / quy ước của công ty)

| Thành phần | Nguồn | Ghi chú cách dùng |
|---|---|---|
| Database Design (`SAKURA_DB.md`) | BM-2-901-50 v01 | Đủ 4 mục của biểu mẫu: lịch sử, danh sách bảng (có cột Status), ER Mermaid, định nghĩa bảng (cột / index / khóa ngoại) |
| Screen Specification (7 file) | BM-2-901-51 v2.1 | Đủ 6 mục; mục 4 tách 3 bảng Item / Validation / Data Mapping nối bằng ID `A-1`; mục 5 Given / When / Then chia 初期処理 / 通常処理 / エラー制御; modal mô tả trong cùng file |
| API Design (8 file) | BM-2-901-52 v01 | 1 file = 1 endpoint; bắt buộc có dòng 401 / 403; format lỗi `errors[]` |
| Technical Design (5 file) | BM-2-901-53 v01 | 1 function = 1 file; sequence diagram ảnh + Mermaid cùng nội dung; mỗi bước có bảng Error ghi rõ dừng hay đi tiếp |
| System Design (`SAKURA_DESIGN.md`) | Template mở rộng Takumi | 11 mục: phạm vi, phương án bỏ, thành phần + ranh giới, dữ liệu, batch / tích hợp, quy tắc, bảo mật, NFR, nghiệm thu, triển khai / hoàn nguyên, câu hỏi mở |
| `_common/api-list.md`, `api-conventions.md`, `error-codes.md`, `common-spec.md` | Vị trí và vai trò do BM-51 / 52 / 53 chỉ định | Template ghi các file này "chưa tồn tại"; nội dung tự viết theo đúng vai trò template giao |
| Layout thư mục, tên file, `_index.md`, `{feature}/README.md` | QC-01 0.32.0 | Feature-first; DB / API ở `system-design/{type}/{feature}/`; index không có cột status |
| Frontmatter, History of change, cột `Approve` | QD / QC | Giữ đúng key của từng template. **Ô `Approve` để trống**: chưa khách nào duyệt (chỉ khách được điền) |

**Không dùng:**
- **BM-2-901-54 Function Specifications:** chuẩn cho phép bỏ (N/A). Nội dung chức năng đã nằm ở spec màn hình + Technical Design; thêm BM-54 sẽ thành 2 nguồn cho cùng 1 quy tắc.
- **BM-2-901-63 Requirement:** lý do ở [PREMISE §5](./PREMISE.md#5-phạm-vi-của-bộ-spec-này).

### 3.2 Làm mới theo yêu cầu đề LAB-4 (không có trong spec-standard)

| Thành phần | Vì sao cần | Định dạng |
|---|---|---|
| `README.md`, `PREMISE.md`, `AI-report.md` | Đề bài yêu cầu | Tự do |
| **ADR** (`_common/adr/`, 8 file) | Đề yêu cầu "quyết định có ghi vết: bối cảnh, lựa chọn, phương án đã bỏ, hệ quả". Chuẩn không có biểu mẫu ADR | ADR kiểu Nygard + mục "Đối chiếu prototype". Trạng thái Accepted = prototype đã code; Proposed = thiết kế đích |
| **SAKURA_DB.md §5 "Khác biệt prototype ↔ thiết kế"** | Đề yêu cầu đối chiếu DB diagram với bảng thật LAB-2, chỉ ra chỗ khác | Bảng 12 gap, mỗi gap: prototype đang làm / thiết kế đích / rủi ro / liên quan |
| **Wireframe HTML** (`*_wireframe.html` + `wireframe-kit`) | Đề yêu cầu wireframe chi tiết; chuẩn chỉ yêu cầu ảnh và cấm vẽ bằng Excel, không quy định công cụ | HTML / CSS low-fi, mở bằng `?annot=1` để hiện ID item khớp mục 4.1 spec; xuất PNG bằng Playwright |
| Đánh dấu *(đích)* trong DB / TECH / API | Phân biệt "prototype đã có" và "thiết kế thêm" ngay trong biểu mẫu | Chữ *(đích)* / "thiết kế đích" + số gap |

## 4. Quy ước của dự án

| Quy ước | Giá trị | Ghi chú |
|---|---|---|
| Feature name | `lot-intake`, `trading`, `correction`, `closing`, `participant`, `incentive` | kebab-case tiếng Anh (QC) |
| Screen ID | `SK_{TÊN}` (`SK` = Sakura) | QC: `{system prefix}_{SCREEN NAME}`. Mã LAB-1 (SCR-xxx) ghi ở `feature_id` |
| Frontmatter `id` | `SPEC-SK-{nnn}`: 0xx hệ thống, 1xx API, 2xx màn hình, 3xx TECH | QC không quy định → quy ước dự án, chưa owner duyệt |
| API ID | `API-{NHÓM}-{nn}` | Cấp ở `api-list.md` trước khi viết API Design |
| Ngôn ngữ | Thân tài liệu tiếng Việt; nhãn màn hình, message tiếng Nhật | Khách Nhật: cần dịch JA trước khi xin duyệt |
| Owner | **Chưa xác nhận**. `updated_by` là người sửa cuối, không phải owner | QC: owner = assignee của Issue (tạo ở LAB-5) |

## 5. Số lượng

| Loại | Số file |
|---|---|
| Screen Specification (BM-51) | 7, kèm 7 wireframe HTML + 14 PNG |
| Technical Design (BM-53) | 5, kèm 5 sequence PNG |
| API Design (BM-52) | 8 (+ 32 endpoint trong api-list) |
| Database Design (BM-50) | 1 (19 bảng: 14 đã có + 5 mới) |
| System Design | 1 |
| ADR | 8 |
| `_common` khác | 4 |
| Index / README | 3 index + 6 README feature + 3 file gốc |
