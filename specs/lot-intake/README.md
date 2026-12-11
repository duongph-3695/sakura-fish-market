# Feature: lot-intake

Tiếp nhận lot và ghi kết quả 目利き (SCR-201〜205).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_LOT_DETAIL | ロット詳細・評価結果登録 | [SK_LOT_DETAIL_SPEC.md](./screen-specification/SK_LOT_DETAIL_SPEC.md) |
| API | API-LOT-04 | POST /api/lots/{id}/evaluate | [API-LOT-04_API.md](../system-design/api-design/lot-intake/API-LOT-04_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: lots | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
