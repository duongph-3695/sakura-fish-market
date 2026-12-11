# Bảng mã lỗi chung — 桜水産市場 運営支援システム

Dùng chung cho mọi spec màn hình (BM-2-901-51 mục 5), API Design (BM-2-901-52 mục 4) và Technical Design (BM-2-901-53 mục 4).

- **Không tự chế mã mới trong file spec.** Cần mã mới thì thêm vào đây trước.
- Mã lỗi nghiệp vụ được sinh **trong DB** (hàm RPC `SECURITY DEFINER`, `raise exception '<CODE>: …'`). Tầng API chỉ ánh xạ sang HTTP status (xem [api-conventions.md](./api-conventions.md) §3).
- Cột "Message (JA)" là câu hiển thị cho người dùng. `{…}` là tham số do DB trả về.

| Mã | HTTP | Ý nghĩa | Message hiển thị (JA) | Quy tắc gốc |
|---|---|---|---|---|
| `UNAUTHENTICATED` | 401 | Chưa đăng nhập / phiên hết hạn | セッションが切れました。再ログインしてください。 | FR-IAM-01 |
| `ACCOUNT_DISABLED` | 403 | Tài khoản bị dừng | このアカウントは停止されています。管理者に連絡してください。 | FR-IAM-01 |
| `PERMISSION_DENIED` | 403 | Vai trò không đủ quyền | この操作を行う権限がありません（必要ロール：{roles}）。 | TBL-ROLE-01 |
| `VALIDATION` | 400 | Thiếu / sai định dạng tham số | {項目}を正しく入力してください。 | — |
| `INVALID_JSON` | 400 | Body không phải JSON hợp lệ | 送信データが不正です。 | — |
| `NOT_FOUND` | 404 | Không tìm thấy đối tượng theo ID | 対象データが見つかりません。 | — |
| `LOT_NOT_FOUND` | 404 | Không tìm thấy lot | ロットが見つかりません。 | — |
| `BUYER_NOT_FOUND` | 400 | Không tìm thấy người mua | 買受人が見つかりません。 | — |
| `BUYER_NOT_ALLOWED` | 400 | Loại người tham gia không được mua (卸売業者), hoặc 買出人 tham gia せり | {区分}はこの取引に参加できません。 | TBL-ACTOR-01, FR-SERI-01 |
| `BUYER_INELIGIBLE` | 400 | 許可 / 承認 / 登録 hết hiệu lực hoặc trạng thái không phải 有効 **tại thời điểm xác định** | {名称}は{根拠}が無効（{状態 / 期限}）のため取引できません。 | BR-PERM-01 |
| `CREDIT_LIMIT` | 400 | Vượt 参加上限 theo 業務日 | 参加上限を超えます（使用済 {used} ＋ 今回 {amount} ＞ 上限 {limit}）。 | ACT-03, A08 |
| `LOT_NOT_EVALUATED` | 400 | Lot chưa có kết quả 目利き | ロット {lot_no} は未評価のため取引できません。 | CAP-HUMAN-01 |
| `QTY_EXCEEDED` | 400 | Số lượng vượt số còn lại (lot / giao hàng) | 残数量（{available}）を超えています。 | BR-LOT-02 |
| `DAY_LOCKED` | 400 | 業務日 đã khóa, không sửa trực tiếp | 業務日 {date} はロック済みです。訂正申請を行ってください。 | BR-CLOSE-01 |
| `CONFIRMER_REQUIRED` | 400 | Thiếu người xác nhận せり | せり確認者を入力してください。 | FR-SERI-02 |
| `WINNER_REQUIRED` | 400 | せり không có người thắng | 落札者を1名以上入力してください。 | FR-SERI-01 |
| `REASON_REQUIRED` | 400 | Thiếu lý do (hủy / sửa / giao thiếu / đổi trạng thái / mở khóa) | 理由を入力してください。 | 06-04 |
| `INVALID_STATUS` | 400 | Trạng thái hiện tại không cho phép thao tác | 現在の状態ではこの操作はできません。 | — |
| `HAS_DELIVERY` | 400 | Đã có giao hàng, không hủy được | 引渡し記録があるため取消できません。訂正申請を行ってください。 | BR-CLOSE-01 |
| `PENDING_EXISTS` | 400 | Đã có 訂正申請 chờ duyệt cho giao dịch này | この取引には承認待ちの訂正申請があります。 | FR-CORR-01 |
| `SAME_PERSON` | 400 | Người duyệt trùng người tạo (maker / checker) | 申請者（起票者）本人は承認できません。 | FR-CORR-02, GOV-RULE-01 |
| `PENDING_CORRECTION` | 400 | Còn 訂正申請 chờ duyệt, không khóa ngày được | 承認待ちの訂正申請があるためロックできません。 | FR-SETTLE-02 |
| `INVALID_TRANSITION` | 400 | Chuyển trạng thái tư cách không hợp lệ | この状態遷移は許可されていません（{from} → {to}）。 | FIG-010 |
| `NO_CHANGE` | 400 | Trạng thái mới trùng trạng thái cũ | 状態が変更されていません。 | — |
| `INVALID_DATE` | 400 | Ngày hiệu lực không ở tương lai | 発効日は現在の業務日より後の日付を指定してください。 | GOV-RULE-01 |
| `GOV_RULE_01` | 400 | Đã đủ 4 lần đổi tỷ lệ trong năm | {年}年の料率変更は上限（4回）に達しています。 | GOV-RULE-01 |
| `NO_RATE` | 400 | Không có version tỷ lệ hiệu lực cho kỳ | {期間}に有効な承認済み料率版がありません。 | BR-INC-01 |
| `INVALID_WHOLESALER` | 400 | Bên bán không phải 卸売業者 đang hiệu lực | 有効な卸売業者を選択してください。 | FR-LOT-01 |
| `DUPLICATE_REQUEST` | 409 | Trùng `Idempotency-Key` đã xử lý (thiết kế mới, xem ADR-007) | この操作は既に処理されています。 | NFR-AVL-02 |
| `INTERNAL_ERROR` | 500 | Lỗi không lường trước | システムエラーが発生しました。時間をおいて再度お試しください。 | — |

## Ghi chú

- `NOT_FOUND` và `DUPLICATE_REQUEST` là mã của **thiết kế đích**. Prototype LAB-2 hiện trả `400` cho đối tượng không tồn tại và chưa có idempotency key. Xem [SAKURA_DB.md](../system-design/database-design/SAKURA_DB.md) mục "Khác biệt prototype ↔ thiết kế".
- Message tiếng Nhật là bản nháp, cần khách hàng duyệt cùng spec màn hình.
