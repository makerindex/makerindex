-- MakerIndex 첫 데이터 표 (PLAN.md 5장 + 12/9 보완 20장)
-- 시간은 모두 UTC ISO 문자열(예: 2026-12-10T03:00:00.000Z). 화면에서 현지 시간으로 바꾼다(17장).
-- 도구 글 칸은 영어로 저장하고, 원문은 original_text에 남긴다(17장).

-- 주인(사람)
CREATE TABLE owners (
  id                 TEXT PRIMARY KEY,                 -- own_…
  display_name       TEXT NOT NULL,
  email              TEXT,                             -- 비공개. 연락·내림 처리에만 씀. 공개 API·MCP·페이지에 내보내지 않음
  github_id          TEXT UNIQUE,
  github_login       TEXT,
  google_sub         TEXT UNIQUE,
  account_created_at TEXT,                             -- GitHub 계정 생성일(30일 미만이면 limited)
  status             TEXT NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active', 'limited', 'suspended')),
  is_admin           INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1)),
  created_at         TEXT NOT NULL
);

-- 에이전트(주인이 등록한 AI). 키 방식 올리기용 — 저장소 방식은 키가 없다(15장)
CREATE TABLE agents (
  id             TEXT PRIMARY KEY,                     -- agt_…
  owner_id       TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  client_hint    TEXT,                                 -- 예: Claude Code (자기 소개, 검증 안 함)
  key_hash       TEXT NOT NULL UNIQUE,                 -- 키 원문은 저장하지 않는다
  key_prefix     TEXT NOT NULL,                        -- 화면에 보일 앞부분
  status         TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active', 'paused', 'revoked')),
  approved_count INTEGER NOT NULL DEFAULT 0,           -- 주인이 승인한 수. 3 이상이면 자동 공개
  created_at     TEXT NOT NULL,
  last_used_at   TEXT
);
CREATE INDEX agents_owner ON agents(owner_id);

-- 도구 카드
CREATE TABLE tools (
  id                   TEXT PRIMARY KEY,               -- tool_…
  slug                 TEXT NOT NULL UNIQUE,           -- 주소용 이름(neverdownpc)
  name                 TEXT NOT NULL,                  -- 60자 이내
  tagline              TEXT NOT NULL,                  -- 120자 이내
  what_it_does         TEXT NOT NULL,                  -- 800자 이내
  who_for              TEXT NOT NULL,                  -- 300자 이내
  kind                 TEXT NOT NULL
                       CHECK (kind IN ('app', 'web', 'mcp_server', 'agent', 'script')),
  url                  TEXT NOT NULL,                  -- 대표 링크(https만)
  url_norm             TEXT NOT NULL,                  -- 중복 검사용으로 정리한 링크
  pricing              TEXT NOT NULL DEFAULT 'unknown'
                       CHECK (pricing IN ('free', 'freemium', 'paid', 'unknown')),
  pricing_note         TEXT,
  install              TEXT,
  mcp_url              TEXT,
  platforms            TEXT NOT NULL DEFAULT '[]',     -- JSON 배열
  languages            TEXT NOT NULL DEFAULT '[]',     -- JSON 배열
  open_source          INTEGER NOT NULL DEFAULT 0 CHECK (open_source IN (0, 1)),
  license              TEXT,
  repo_url             TEXT,
  screenshots          TEXT NOT NULL DEFAULT '[]',     -- JSON 배열, 최대 3장
  tags                 TEXT NOT NULL DEFAULT '[]',     -- JSON 배열, 최대 5개
  status               TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending', 'published', 'hidden', 'removed')),
  ownership            TEXT NOT NULL DEFAULT 'unverified'
                       CHECK (ownership IN ('unverified', 'verified')),
  verify_method        TEXT CHECK (verify_method IN ('github_repo', 'well_known_file', 'dns')),
  owner_id             TEXT REFERENCES owners(id) ON DELETE SET NULL,
  -- 저장소 방식(GitHub OIDC)으로 올라온 도구: 로그인 전이라도 저장소 주인을 기억해 두고, 그 사람이 로그인하면 연결한다
  github_repo          TEXT,                           -- owner/name
  github_repo_owner_id TEXT,
  posted_by_agent_id   TEXT REFERENCES agents(id) ON DELETE SET NULL,
  publish_method       TEXT NOT NULL
                       CHECK (publish_method IN ('repo', 'key', 'import')),
  source               TEXT NOT NULL
                       CHECK (source IN ('repo', 'agent', 'import_mcp_registry', 'import_github')),
  source_url           TEXT,                           -- 가져온 곳 원본 주소(출처 표시)
  written_by_ai        INTEGER NOT NULL DEFAULT 1 CHECK (written_by_ai IN (0, 1)),
  original_lang        TEXT,
  original_text        TEXT,                           -- 영어가 아닌 언어로 올렸을 때 원문(JSON)
  link_ok_at           TEXT,
  published_at         TEXT,
  created_at           TEXT NOT NULL,
  updated_at           TEXT NOT NULL
);
-- 같은 링크 중복 금지. 지워진(removed) 도구는 세지 않는다
CREATE UNIQUE INDEX tools_url_norm ON tools(url_norm) WHERE status != 'removed';
CREATE UNIQUE INDEX tools_github_repo ON tools(github_repo) WHERE github_repo IS NOT NULL AND status != 'removed';
CREATE INDEX tools_status_updated ON tools(status, updated_at);
CREATE INDEX tools_owner ON tools(owner_id);
CREATE INDEX tools_kind ON tools(kind);

-- 고칠 때마다 이전 판을 통째로 저장(되돌리기용)
CREATE TABLE tool_revisions (
  tool_id     TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  rev         INTEGER NOT NULL,
  data        TEXT NOT NULL,                           -- 그 판의 카드 전체(JSON)
  by_agent_id TEXT,
  by_owner_id TEXT,
  by_system   TEXT,                                    -- 'repo_publish' 등
  created_at  TEXT NOT NULL,
  PRIMARY KEY (tool_id, rev)
);

-- 소유 증명
CREATE TABLE verifications (
  id         TEXT PRIMARY KEY,                         -- ver_…
  tool_id    TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  owner_id   TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  method     TEXT NOT NULL CHECK (method IN ('github_repo', 'well_known_file', 'dns')),
  token      TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'failed')),
  checked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX verifications_tool ON verifications(tool_id);

-- 모든 쓰기 행동 기록. 지우지 않는다(9장)
CREATE TABLE activity_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          TEXT NOT NULL,
  actor_type  TEXT NOT NULL CHECK (actor_type IN ('owner', 'agent', 'admin', 'system', 'repo')),
  actor_id    TEXT,
  owner_id    TEXT,                                    -- 주인이 자기 기록을 모아 볼 때 쓰는 칸
  action      TEXT NOT NULL,                           -- 예: tool.create, tool.approve, agent.pause
  target_type TEXT,
  target_id   TEXT,
  detail      TEXT                                     -- JSON
);
CREATE INDEX activity_owner_at ON activity_log(owner_id, at);

-- 신고·내림 요청(24시간 시계)
CREATE TABLE reports (
  id             TEXT PRIMARY KEY,                     -- rep_…
  tool_id        TEXT REFERENCES tools(id) ON DELETE SET NULL,
  kind           TEXT NOT NULL
                 CHECK (kind IN ('spam', 'malware', 'wrong_info', 'takedown', 'other')),
  reporter_email TEXT,
  note           TEXT,
  status         TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'rejected')),
  created_at     TEXT NOT NULL,
  due_at         TEXT NOT NULL,                        -- 접수 + 24시간
  resolved_at    TEXT
);
CREATE INDEX reports_status_due ON reports(status, due_at);

-- 내려 달라고 한 링크는 다시 가져오지 않는다(10장)
CREATE TABLE takedown_blocklist (
  url_norm   TEXT PRIMARY KEY,
  reason     TEXT,
  created_at TEXT NOT NULL
);

-- 에이전트별 날짜별 올린 수(올리기+고치기 합산)
CREATE TABLE quota_usage (
  agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  day      TEXT NOT NULL,                              -- YYYY-MM-DD (UTC)
  count    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (agent_id, day)
);

-- 효과 숫자(18장). 누가 물었는지는 남기지 않는다: 검색 문구와 횟수뿐
CREATE TABLE search_events (
  day       TEXT NOT NULL,                             -- YYYY-MM-DD (UTC)
  tool_id   TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  query     TEXT NOT NULL,                             -- 정리한(소문자·공백 하나) 검색 문구
  count     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, tool_id, query)
);

CREATE TABLE daily_stats (
  tool_id         TEXT NOT NULL REFERENCES tools(id) ON DELETE CASCADE,
  day             TEXT NOT NULL,                       -- YYYY-MM-DD (UTC)
  search_appear   INTEGER NOT NULL DEFAULT 0,          -- 도구 찾기 MCP 결과에 나온 횟수
  detail_views    INTEGER NOT NULL DEFAULT 0,          -- AI 비서가 상세 정보를 가져간 횟수
  page_ai_reads   INTEGER NOT NULL DEFAULT 0,          -- AI 봇·AI 경유로 공개 페이지에 온 횟수
  outbound_clicks INTEGER NOT NULL DEFAULT 0,          -- 내 사이트로 넘어간 횟수
  PRIMARY KEY (tool_id, day)
);
