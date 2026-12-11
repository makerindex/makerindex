-- 8단계: 주인 증명·넘겨받기·신고·내림·관리(PLAN.md 9·16장)

-- 숨긴 까닭: 주인(또는 주인의 에이전트)이 내림 / 신고로 잠깐 숨김 / 대표가 숨김(정지 포함).
-- 주인은 자기가 숨긴 것만 다시 올릴 수 있다.
ALTER TABLE tools ADD COLUMN hidden_by TEXT CHECK (hidden_by IN ('owner', 'report', 'admin'));
UPDATE tools SET hidden_by = 'owner' WHERE status = 'hidden';

-- 신고 처리: 접수하면서 자동으로 숨겼는지, 대표가 어떻게 처리했는지
ALTER TABLE reports ADD COLUMN auto_hidden INTEGER NOT NULL DEFAULT 0 CHECK (auto_hidden IN (0, 1));
ALTER TABLE reports ADD COLUMN action TEXT CHECK (action IN ('removed', 'restored', 'dismissed'));
CREATE INDEX reports_tool ON reports(tool_id);

-- 정지된 때와 까닭(관리 화면에 보여 준다)
ALTER TABLE owners ADD COLUMN suspended_at TEXT;
ALTER TABLE owners ADD COLUMN suspended_note TEXT;

CREATE INDEX verifications_owner ON verifications(owner_id, tool_id);
