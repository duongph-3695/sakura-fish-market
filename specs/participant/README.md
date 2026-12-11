# Feature: participant

Người tham gia, căn cứ 許可 / 承認, tư cách (SCR-101〜103).

File này nối các tài liệu của feature nằm ở 3 nơi (QC: `specs/{feature}/`, `specs/system-design/api-design/{feature}/`, Database Design dùng chung).

| Loại | ID | Tên | Link |
|---|---|---|---|
| SPEC | SK_PARTICIPANT_DETAIL | 参加者詳細・資格状態変更 | [SK_PARTICIPANT_DETAIL_SPEC.md](./screen-specification/SK_PARTICIPANT_DETAIL_SPEC.md) |
| TECH | CHANGE_PARTICIPANT_STATUS | Đổi trạng thái tư cách | [CHANGE_PARTICIPANT_STATUS_TECH.md](./technical-design/CHANGE_PARTICIPANT_STATUS_TECH.md) |
| API | API-PTC-03 | POST /api/participants/{id}/status | [API-PTC-03_API.md](../system-design/api-design/participant/API-PTC-03_API.md) |
| DB | SPEC-SK-002 | Bảng liên quan: participants, participant_status_history | [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) |

Dùng chung: [SAKURA_DESIGN.md](../_common/SAKURA_DESIGN.md) · [api-list.md](../_common/api-list.md) · [error-codes.md](../_common/error-codes.md) · [common-spec.md](../_common/common-spec.md) · [ADR](../_common/adr/README.md)
