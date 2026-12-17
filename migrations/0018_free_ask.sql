-- 0018 무료 점검의 AI 답(2026-12-16 대표 결정, 개편안 5-7 · 할 일 55 ⑤). 점검한 사람이 「AI에게 물어보기」를 눌렀을 때만 저장한다.
-- 결과는 주소를 아는 사람만 볼 수 있고 30일 뒤 지운다(src/db/free-ask.ts cleanupAsks, 개인정보 처리방침과 같게).
CREATE TABLE free_asks (
  id TEXT PRIMARY KEY,                  -- 결과 주소 뒷부분의 SHA-256. 원문은 저장하지 않는다
  site TEXT NOT NULL,                   -- 30일에 한 번을 세는 사이트. 답을 하나도 못 받았으면 비워서 다시 물을 수 있게 한다
  url TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('ko', 'en')),
  name TEXT NOT NULL,
  questions TEXT NOT NULL,              -- 물은 질문(JSON 글자 목록). 마지막은 서비스 이름을 넣은 질문
  result TEXT NOT NULL,                 -- 함께 보여 줄 페이지·보안 점검 결과(JSON)
  others TEXT,                          -- 답에 나온 다른 서비스 이름(JSON, 질문마다 목록)
  created_at TEXT NOT NULL,
  closing_at TEXT,                      -- 답이 모두 온 뒤 마무리를 시작한 때
  done_at TEXT
);
CREATE INDEX free_asks_site ON free_asks(site, created_at);
CREATE TABLE free_answers (
  ask_id TEXT NOT NULL REFERENCES free_asks(id) ON DELETE CASCADE,
  ai TEXT NOT NULL,                     -- 모델 이름(src/lib/plans.ts FREE_CHECK.models)
  q INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'wait' CHECK (state IN ('wait', 'ok', 'fail')),
  tries INTEGER NOT NULL DEFAULT 0,
  started_at TEXT,
  text TEXT,
  sources TEXT,                         -- AI가 알려 준 출처 주소(JSON)
  searched INTEGER NOT NULL DEFAULT 0,
  micro INTEGER NOT NULL DEFAULT 0,     -- 쓴 돈(100만 분의 1달러)
  PRIMARY KEY (ask_id, ai, q)
);
-- 한 달에 쓴 돈. 결과를 지워도 남아야 해서 따로 둔다. 누가 물었는지는 없다
CREATE TABLE free_spend (
  month TEXT PRIMARY KEY,               -- YYYY-MM (UTC)
  micro INTEGER NOT NULL DEFAULT 0
);
