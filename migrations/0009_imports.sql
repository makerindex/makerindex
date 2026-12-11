-- 공개 목록 가져오기(PLAN.md 10장, 12/10 대표 결정: MCP 레지스트리만 먼저, 엄격하게 하루 50개까지, 매일 자동)
-- 가져온 도구의 원본 열쇠(mcp:<레지스트리 이름>). 내린(removed) 도구도 줄이 남으므로 같은 것을 다시 가져오지 않는다
ALTER TABLE tools ADD COLUMN import_key TEXT;
CREATE UNIQUE INDEX tools_import_key ON tools(import_key) WHERE import_key IS NOT NULL;

-- 어디까지 읽었는지(레지스트리 쪽 다음 페이지 표시, 다 읽은 뒤엔 바뀐 것만 받을 기준 시각)
CREATE TABLE import_state (
  source     TEXT PRIMARY KEY,                         -- mcp_registry
  cursor     TEXT,
  since      TEXT,
  scan_started TEXT,                                   -- 지금 훑기를 시작한 때(다 읽으면 이 값이 다음 since가 된다)
  updated_at TEXT NOT NULL
);

-- 거른 항목(같은 판이면 다시 보지 않는다 — 링크 확인·AI를 날마다 다시 쓰지 않게)
CREATE TABLE import_skips (
  import_key TEXT PRIMARY KEY,
  version    TEXT NOT NULL,
  reason     TEXT NOT NULL,                            -- no_link, short, excluded, listed, link_dead, summary_failed, invalid, review_reject, review_hold
  at         TEXT NOT NULL
);
