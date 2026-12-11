# Feature: trading

相対取引 (luồng chính) và kết quả せり (SCR-301〜311).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_AITAI_ENTRY | 相対取引入力・確定 | [SK_AITAI_ENTRY_SPEC.md](./screen-specification/SK_AITAI_ENTRY_SPEC.md) |
| SPEC | SK_SERI_ENTRY | せり結果入力 | [SK_SERI_ENTRY_SPEC.md](./screen-specification/SK_SERI_ENTRY_SPEC.md) |
| TECH | CONFIRM_TRADE | Xác định giao dịch | [CONFIRM_TRADE_TECH.md](./technical-design/CONFIRM_TRADE_TECH.md) |
| API | API-TRD-03 | POST /api/trades/aitai | [API-TRD-03_API.md](../system-design/api-design/trading/API-TRD-03_API.md) |
| API | API-TRD-04 | POST /api/trades/seri | [API-TRD-04_API.md](../system-design/api-design/trading/API-TRD-04_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: lots, trades, participants | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
