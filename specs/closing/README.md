# Feature: closing

Đối soát ngày và khóa 業務日 (SCR-601〜602).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_DAILY_CLOSING | 日次照合・業務日ロック | [SK_DAILY_CLOSING_SPEC.md](./screen-specification/SK_DAILY_CLOSING_SPEC.md) |
| TECH | LOCK_BUSINESS_DAY | Khóa 業務日 | [LOCK_BUSINESS_DAY_TECH.md](./technical-design/LOCK_BUSINESS_DAY_TECH.md) |
| API | API-CLS-02 | POST /api/closing/lock | [API-CLS-02_API.md](../system-design/api-design/closing/API-CLS-02_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: business_days, trade_adjustments, deliveries | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
