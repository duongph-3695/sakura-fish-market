# Feature: incentive

完納奨励金 và version tỷ lệ (SCR-701〜703).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_INCENTIVE | 完納奨励金 | [SK_INCENTIVE_SPEC.md](./screen-specification/SK_INCENTIVE_SPEC.md) |
| TECH | CALCULATE_INCENTIVE | Tính 完納奨励金 | [CALCULATE_INCENTIVE_TECH.md](./technical-design/CALCULATE_INCENTIVE_TECH.md) |
| API | API-INC-02 | POST /api/incentives | [API-INC-02_API.md](../system-design/api-design/incentive/API-INC-02_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: payments, rate_versions, incentive_results | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
