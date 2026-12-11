-- 0017 카드 없는 원격 MCP 서버 미리 지켜보기(2026-12-11 대표 결정 5번, CONCEPT.md 맨 위).
-- 공식 MCP 레지스트리에 원격 주소(streamable-http, https)가 적힌 서버 중 로그인 없이 답하는 곳만, 1,000개까지, 주 1회.
-- 요청은 인사·준비 알림·도구 목록 3번뿐이고 도구는 절대 실행하지 않는다. 도구 설명의 지문(SHA-256)만 남기고 글은 저장하지 않는다.
-- 로그인을 요구하면 「로그인 필요」로 적고 다시 묻지 않는다. 운영자가 빼 달라면 줄과 기록을 지운다(src/data/mcp-watch-optout.ts).
-- 화면에는 보이지 않는다. 같은 주소로 카드가 생기면 「받기 전에 볼 것」의 「지켜보기 시작」 날짜로 이어진다(src/db/checks.ts recordMcpTools).
-- 점검 규칙은 /ranking#mcp-watch 에 공개.
CREATE TABLE mcp_watch (
  url        TEXT PRIMARY KEY,                -- 원격 MCP 주소(레지스트리에 적힌 그대로)
  name       TEXT NOT NULL,                   -- 레지스트리 이름(io.github.x/y)
  state      TEXT CHECK (state IN ('direct', 'login', 'no_answer')),
  hash       TEXT,                            -- 도구 이름·설명·입력 모양의 지문
  first_at   TEXT,                            -- 처음 도구 목록을 받은 때
  changed_at TEXT,                            -- 지문이 마지막으로 달라진 때
  seen_at    TEXT,                            -- 마지막으로 도구 목록을 받은 때
  checked_at TEXT,                            -- 마지막으로 시도한 때(실패 포함, 다음 차례를 정하는 데만 씀)
  fail_count INTEGER NOT NULL DEFAULT 0,      -- 연속 실패·판단 불가 횟수
  changes    INTEGER NOT NULL DEFAULT 0,      -- 지문이 바뀐 횟수
  stopped    TEXT CHECK (stopped IN ('login', 'no_answer', 'carded')), -- 더 보지 않는 까닭(NULL이면 지켜보는 중)
  added_at   TEXT NOT NULL
);
CREATE INDEX mcp_watch_due ON mcp_watch(stopped, checked_at);

-- 바뀐 때만 한 줄(처음 받음·지문 바뀜·로그인 필요·응답 없음·다시 답함). 「8주 지켜보니 ○개가 바뀌었다」 같은 숫자의 바탕
CREATE TABLE mcp_watch_log (
  url   TEXT NOT NULL,
  at    TEXT NOT NULL,
  event TEXT NOT NULL CHECK (event IN ('first', 'changed', 'login', 'no_answer', 'back')),
  hash  TEXT
);
CREATE INDEX mcp_watch_log_url ON mcp_watch_log(url, at);
