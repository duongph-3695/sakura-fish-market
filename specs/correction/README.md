# Feature: correction

訂正申請 maker / checker, reverse + delta sau khóa (SCR-401〜403).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_CORRECTION_DETAIL | 訂正申請 作成・詳細・承認 | [SK_CORRECTION_DETAIL_SPEC.md](./screen-specification/SK_CORRECTION_DETAIL_SPEC.md) |
| TECH | DECIDE_CORRECTION | Duyệt / từ chối 訂正申請 | [DECIDE_CORRECTION_TECH.md](./technical-design/DECIDE_CORRECTION_TECH.md) |
| API | API-COR-01 | POST /api/trades/{id}/correction | [API-COR-01_API.md](../system-design/api-design/correction/API-COR-01_API.md) |
| API | API-COR-04 | POST /api/corrections/{id}/decide | [API-COR-04_API.md](../system-design/api-design/correction/API-COR-04_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: correction_requests, trade_adjustments, trades, lots | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
