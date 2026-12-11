---
id: SPEC-XXX-000
title:
type: system
subtype: system-design
design_id: XX_DESIGN
feature:
status: draft
version: "0.1.0"
owner:
updated: YYYY-MM-DD
language: vi
screens: []
superseded_by:
related: []
---

<!--
  Template System Design — TẦNG HỆ THỐNG.
  Dựng lại 2026-09-21 từ 9 mục của `BM-02-system-design-template.md` (xoá 2026-09-08)
  không có nơi ở sau khi chuyển sang bộ biểu mẫu ISO. Bảy mục còn lại của BM-02 đã có
  nhà thật nên KHÔNG đưa vào đây — xem bảng ranh giới dưới.

  CHƯA CÓ MÃ BIỂU MẪU ISO. Giống `requirement-document-template.md`, tài liệu này không
  tự cấp mã `BM-*` (quyết định 2026-09-08: đi theo hệ mã ISO, không cấp mã song song).
  Xem `ISS-69` trước khi dùng cho tài liệu trình khách hàng.

  DÙNG KHI NÀO
  Một yêu cầu cần tài liệu này khi có BẤT KỲ điều nào sau: chạm từ hai thành phần trở lên ·
  có batch/job/event · có tích hợp hệ thống ngoài · đổi mô hình dữ liệu · có yêu cầu phi
  chức năng phải nghiệm thu · cần kế hoạch triển khai có thứ tự. Màn hình lẻ không chạm
  kiến trúc thì KHÔNG cần — viết thẳng spec màn hình.

  RANH GIỚI — không chép nội dung qua lại
  | Nội dung                                          | Nơi ở duy nhất |
  |---------------------------------------------------|----------------|
  | Item màn hình, validation hiển thị, thông báo lỗi  | BM-2-901-51 |
  | Định nghĩa bảng, cột, index, khoá ngoại, ERD       | BM-2-901-50 |
  | Hợp đồng một endpoint (param, response, status)    | BM-2-901-52 |
  | Luồng xử lý từng bước bên trong một function       | BM-2-901-53 |
  | Bảng mã lỗi                                        | `_common/error-codes.md` |
  | **Vì sao thiết kế thế này, và hệ thống gắn với nhau ra sao** | **file này** |
  Ở đây chỉ LIỆT KÊ và LINK sang bốn loại trên, kèm phần chúng không tự trả lời được:
  thứ tự triển khai, ai sở hữu, ảnh hưởng lẫn nhau.

  CÁCH DÙNG
  1. Copy file này thành `{feature}/{DESIGN_ID}_DESIGN.md`, điền frontmatter trước.
  2. Điền từ trên xuống. Xoá các khối comment và chữ trong {{...}} khi xong.
  3. Mục không áp dụng: GHI "N/A + lý do", KHÔNG xoá tiêu đề mục.
     (Người đọc cần phân biệt "đã cân nhắc và không áp dụng" với "chưa ai viết".)

  MỨC TỐI THIỂU
  Thông tin tài liệu · Lịch sử phiên bản · mục 1 · 2 · 3 · 5 · 6 · 8 · Câu hỏi mở.
  Mục 4 (dữ liệu) và mục 5 (tích hợp ngoài) phải TRẢ LỜI ĐƯỢC CÓ ẢNH HƯỞNG HAY KHÔNG —
  ghi thẳng "không đổi schema, chỉ đọc `bảng_x`" là hợp lệ; ĐỂ TRỐNG mới là lỗi.

  HỆ MÃ THAM CHIẾU — mọi mã được nhắc tới đều phải tồn tại, mọi mã đã khai đều phải được
  dùng ít nhất một lần (mục 9 là nơi đối chiếu độ phủ):
    A{n}   quy tắc nghiệp vụ & giả định      N{n}   yêu cầu phi chức năng
    EV{n}  batch / event / tích hợp ngoài    D{n}   deliverable
    AC{n}  tiêu chí nghiệm thu
  Mã lỗi `E{n}` và endpoint `API{n}` KHÔNG khai ở đây — tra ở `_common/error-codes.md`
  và `_common/api-list.md`.
-->

# {{DESIGN_ID}} — {{Tên thiết kế}}

---

## Thông tin tài liệu

| Key | Value |
|-----|-------|
| Design ID | `{{XX_DESIGN}}` |
| Feature | {{khớp `feature` ở frontmatter}} |
| Trạng thái | {{draft \| in-review \| approved \| deprecated}} |
| Version | {{x.y.z}} |
| Người viết (R) | {{BrSE}} |
| Người duyệt (A) | {{PL / Tech Lead}} |
| Issue | [#{{n}}]({{link}}) |
| Màn hình liên quan | {{SCREEN_ID — đường dẫn spec màn hình}} |

## Lịch sử phiên bản

*Semantic Versioning. Quy tắc tăng version: xem RMP §V.5. Mới nhất xuống cuối bảng.*

| Version | Ngày | Mô tả | Tác giả |
|---------|------|-------|---------|
| 0.1.0 | YYYY-MM-DD | Tạo mới từ issue #{{n}} | {{tên}} |

---

## 1. Phạm vi

**Thiết kế này giải quyết:**

- {{gạch đầu dòng — bám vào mã `FR-*` của tài liệu yêu cầu}}

**Thiết kế này KHÔNG làm (ranh giới):**

*Mục hay bị bỏ trống nhất, và là chỗ sinh phần lớn bug tích hợp. Ghi những gì người đọc dễ tưởng là thuộc phạm vi.*

| Không làm | Ai làm / ở đâu |
|---|---|
| {{hạng mục}} | {{SPEC-ID hoặc "chưa có kế hoạch"}} |

---

## 2. Bối cảnh & phương án

**Vấn đề đang giải:** {{2–4 câu — vì sao cần thiết kế này, không phải mô tả giải pháp}}

### Phương án đã cân nhắc và loại bỏ

*Mục này là lý do tài liệu tồn tại. Sáu tháng sau, người sửa cần biết vì sao KHÔNG chọn cách hiển nhiên hơn — nếu không họ sẽ "sửa lại cho đúng" và phá mất ràng buộc đã cân nhắc.*

| Phương án | Vì sao loại | Điều kiện nào thì nên xem lại |
|---|---|---|
| {{tên phương án}} | {{lý do cụ thể, không phải "không phù hợp"}} | {{vd: khi lượng giao dịch vượt X}} |

**Phương án đã chọn:** {{một câu}} — {{đánh đổi phải chấp nhận}}.

---

## 3. Kiến trúc & thành phần

```mermaid
flowchart LR
  {{FE}}[{{Client}}] --> {{API}}[{{API Gateway}}]
  {{API}} --> {{SVC}}[{{Service}}]
  {{SVC}} --> {{DB}}[({{Database}})]
  {{SVC}} --> {{EXT}}[{{Hệ thống ngoài}}]
```

| Thành phần | Trách nhiệm | **Không làm gì (ranh giới)** | Repo / Owner |
|---|---|---|---|
| {{tên}} | {{làm gì}} | {{việc người đọc dễ tưởng nó làm}} | {{repo — đội}} |

> Cột **"Không làm gì"** bắt buộc điền. Để trống là nguồn của phần lớn bug tích hợp: hai đội cùng tưởng bên kia lo.

---

## 4. Ảnh hưởng tới dữ liệu

*Định nghĩa bảng/cột/index nằm ở `BM-2-901-50` — ở đây chỉ trả lời ba câu mà tài liệu đó không trả lời.*

| Câu hỏi | Trả lời |
|---|---|
| Có đổi schema không | {{có — bảng nào / không, chỉ đọc `bảng_x`}} |
| **Ai sở hữu migration** | {{tên người / đội}} |
| **Thứ tự triển khai** | {{migration chạy trước hay sau deploy code; có bước nào không hoàn tác được}} |

| Bảng | Kiểu tác động | Tài liệu schema |
|---|---|---|
| `{{bảng}}` | {{mới / sửa cột / chỉ đọc}} | [{{DB_ID}}_DATABASE.md]({{link}}) |

---

## 5. Batch / Event / Tích hợp ngoài

*Mỗi tích hợp ngoài phải trả lời đủ **bốn câu** ở bảng dưới. Thiếu một câu là thiếu spec — đây là nơi sinh sự cố production nhiều nhất.*

| # | Tên | Loại | Lịch / Trigger | Timeout | Retry | **Lỗi thì nghiệp vụ dừng hay đi tiếp** | **Cách bù dữ liệu** |
|---|---|---|---|---|---|---|---|
| EV1 | {{tên}} | {{batch \| event \| API ngoài}} | {{cron / sự kiện}} | {{n giây}} | {{số lần, khoảng cách}} | {{dừng / đi tiếp — hệ quả nghiệp vụ}} | {{chạy lại tay / job bù / không bù được}} |

---

## 6. Quy tắc nghiệp vụ & Giả định

*Mục quan trọng nhất của tài liệu. Chỉ ghi cái ĐÃ CHỐT — chưa chốt thì xuống mục 10.*

*Một quy tắc viết ĐẠT phải trả lời đủ: ai sở hữu logic (FE/BE/batch) · ngưỡng số cụ thể · lưu ở đâu · khi nào reset · **đường phục hồi khi người dùng bị kẹt** · quan hệ với quy tắc khác.*

| # | Quy tắc | Chi tiết | Ai chốt / ngày |
|---|---|---|---|
| A1 | **{{Tên ngắn}}** ({{FE-owned \| BE-owned \| batch}}) | {{nội dung — đủ 6 câu hỏi trên}} | {{tên}} {{YYYY-MM-DD}} |

---

## 7. Bảo mật & phân quyền

| Hạng mục | Quy định |
|---|---|
| Ai được gọi | {{vai trò — ẩn danh / đã đăng nhập / vai trò cụ thể}} |
| Cách xác thực | {{session cookie / bearer token / mTLS}} |
| Kiểm quyền ở đâu | {{tầng nào chịu trách nhiệm — không được để "cả hai cùng kiểm" mà không nói ai là gốc}} |
| Dữ liệu nhạy cảm | {{trường nào, mã hoá khi lưu / khi truyền, ai đọc được}} |
| Ghi log truy cập | {{ghi gì, giữ bao lâu — KHÔNG log dữ liệu nhạy cảm}} |

---

## 8. Yêu cầu phi chức năng

*Mỗi NFR phải có đủ **ngưỡng số · cách đo · chủ sở hữu**. "Phải nhanh", "phải an toàn" không tính vì không nghiệm thu được.*

| # | Nhóm | Yêu cầu | Ngưỡng số | Cách đo | Chủ sở hữu |
|---|---|---|---|---|---|
| N1 | {{Hiệu năng}} | {{...}} | {{p95 ≤ n ms với m req/s}} | {{công cụ, môi trường}} | {{vai trò}} |

---

## 9. Tiêu chí nghiệm thu

*QA chuyển thẳng thành testcase. Trên 5 kịch bản thì tách file `.feature` cùng thư mục và link sang.*

```gherkin
Feature: {{Tên}}

  Scenario: {{Luồng chính}}       # phủ A1
    Given {{tiền đề}}
    When {{hành động}}
    Then {{kết quả quan sát được}}
```

**Đối chiếu độ phủ** — mọi mã đã khai ở trên phải xuất hiện ở ít nhất một nơi:

| Mã | Phủ ở | Mã | Phủ ở |
|---|---|---|---|
| A1 | {{AC1}} | N1 | {{cách đo ở mục 8}} |
| EV1 | {{AC2}} | D1 | {{issue #n}} |

---

## 10. Triển khai & hoàn nguyên

| Câu hỏi | Trả lời |
|---|---|
| Thứ tự triển khai | {{đánh số các bước, nêu bước nào phụ thuộc bước nào}} |
| Có cần downtime không | {{có — bao lâu / không}} |
| **Hoàn nguyên bằng cách nào** | {{các bước; nếu KHÔNG hoàn nguyên được thì nói thẳng — đó là thông tin quan trọng để PL quyết}} |
| Cách biết là hỏng | {{chỉ số nào, ngưỡng nào thì dừng phát hành}} |

**Deliverables:**

| # | Hạng mục | Repo / Platform | Issue |
|---|---|---|---|
| D1 | {{...}} | {{...}} | [#{{n}}]({{link}}) |

---

## 11. Câu hỏi mở / TBD

*Chốt xong thì chuyển nội dung lên mục tương ứng, tăng version, rồi xoá khỏi đây.*

| # | Câu hỏi | Ảnh hưởng tới | Người trả lời | Hạn | Trạng thái |
|---|---|---|---|---|---|
| Q1 | | {{A-n / EV-n / N-n}} | | | open |

> **Điều kiện chốt: không còn dòng `open` thì tài liệu mới được chuyển `in-review` → `approved`.**

---

## Tài liệu liên quan

| Loại | Tài liệu |
|---|---|
| Tài liệu yêu cầu | {{REQ-... — đường dẫn}} |
| Spec màn hình | {{SCREEN_ID — đường dẫn}} |
| Thiết kế dữ liệu | {{đường dẫn}} |
| Hợp đồng API | {{đường dẫn}} |
| Bảng mã lỗi chung | {{`_common/error-codes.md`}} |

<!--
  CHECKLIST TRƯỚC KHI GỬI REVIEW (xoá khối này trước khi merge)
  [ ] Frontmatter khớp bảng "Thông tin tài liệu" và khớp dòng trong `_index.md`
  [ ] Mục 1 có cột "Không làm" được điền, không bỏ trống
  [ ] Mục 2 có ít nhất một phương án bị loại kèm lý do cụ thể
  [ ] Mục 3 cột "Không làm gì (ranh giới)" điền đủ cho mọi thành phần
  [ ] Mục 4 trả lời được có đổi schema hay không, ai sở hữu migration
  [ ] Mục 5 mỗi tích hợp ngoài đủ bốn câu: timeout · retry · dừng hay đi tiếp · cách bù
  [ ] Mục 6 mỗi quy tắc có ngưỡng số và đường phục hồi khi người dùng bị kẹt
  [ ] Mục 8 mỗi NFR đủ ngưỡng số + cách đo + chủ sở hữu
  [ ] Mục 9 mọi mã A / EV / N / D đều được phủ
  [ ] Mục 10 trả lời được có hoàn nguyên được không
  [ ] Không chép lại schema / hợp đồng API / item màn hình — chỉ link
  [ ] Không còn dòng `open` ở mục 11
-->
