# ADR-008 — Đánh số chứng từ bằng bảng đếm theo ngày, khóa dòng

- **Trạng thái:** Proposed (thiết kế đích; thay cách làm của prototype)

## Bối cảnh

- Số lot `L{YYYYMMDD}-{nnn}` và số giao dịch `A|S{YYYYMMDD}-{nnn}` là định danh nghiệp vụ duy nhất (06-04: mỗi giao dịch 1 định danh chính).
- Prototype sinh số bằng `count(*) + 1` theo ngày (`next_no`). Có 2 lỗi:
  1. **Race:** 2 người xác định cùng lúc ở 2 lot khác nhau → cùng đọc `count = 10` → cùng sinh `…-011` → 1 người bị lỗi unique (không mất dữ liệu nhưng báo lỗi khó hiểu giữa giờ cao điểm).
  2. Giao dịch A và S **dùng chung 1 dãy số** theo ngày (đếm cả bảng `trades`): `A…-001`, `S…-002`, `A…-003`. Số không liên tục theo loại, khó đối chiếu với sổ せり.

## Quyết định

- Bảng `doc_counters(doc_type, business_date, last_no)`, khóa chính `(doc_type, business_date)`.
- Cấp số trong hàm ghi bằng:

  ```sql
  insert into doc_counters values (p_type, p_date, 1)
  on conflict (doc_type, business_date) do update set last_no = doc_counters.last_no + 1
  returning last_no;
  ```

  Câu lệnh này tự khóa dòng đếm đến hết transaction.
- `doc_type`: `LOT`, `AITAI`, `SERI`, mỗi loại 1 dãy riêng.
- Transaction rollback thì số cũng rollback → không có lỗ hổng số.

## Phương án đã bỏ

| Phương án | Vì sao bỏ |
|---|---|
| `SEQUENCE` của Postgres | Không reset theo ngày; rollback vẫn tiêu số → dãy số có lỗ, kế toán Nhật hay hỏi "số này đi đâu" |
| Giữ `count(*) + 1` + retry khi trùng | Che lỗi chứ không sửa; vẫn dùng chung dãy A / S |

## Hệ quả

- (+) Không trùng số khi đồng thời; dãy số liên tục theo loại và ngày.
- (−) Mọi giao dịch cùng loại trong ngày tuần tự hóa ở dòng đếm. Với 1.200 giao dịch / ngày (khoảng 8 / phút cao điểm) thì không đáng kể.
- (−) Đổi định dạng số khi đang có dữ liệu: migration backfill `last_no` = số lớn nhất hiện có.

## Đối chiếu prototype

- Prototype dùng `next_no()` kiểu `count(*) + 1`, dùng chung dãy A / S. Đây là gap G1.
