-- 6단계: 올리기·고치기·자동 검수(PLAN.md 6·9·15·16장)

-- 자동 검수 결과. hold = AI 판정이 엇갈리거나 보류 → 대표 확인 전까지 공개하지 않음(관리 화면은 8단계)
ALTER TABLE tools ADD COLUMN review_state TEXT NOT NULL DEFAULT 'ok' CHECK (review_state IN ('ok', 'hold'));
ALTER TABLE tools ADD COLUMN review_codes TEXT;            -- JSON 배열(판정 사유 코드)

-- 판마다 상태: live = 공개된 판(지금 판이거나 지난 판), pending = 주인 승인을 기다리는 고침, rejected = 거절·대체된 고침
ALTER TABLE tool_revisions ADD COLUMN state TEXT NOT NULL DEFAULT 'live' CHECK (state IN ('live', 'pending', 'rejected'));
ALTER TABLE tool_revisions ADD COLUMN review_state TEXT NOT NULL DEFAULT 'ok' CHECK (review_state IN ('ok', 'hold'));
CREATE INDEX tool_revisions_pending ON tool_revisions(tool_id, state);

-- 저장소 방식 한도: 저장소 주인(GitHub 계정)별 하루 올리기·고치기 수
CREATE TABLE repo_quota (
  key   TEXT NOT NULL,                                   -- 'gh:<repository_owner_id>'
  day   TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, day)
);
