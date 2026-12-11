-- 0013 측정 켜기(2026-12-10): 결과 0개 검색 + 쓰임 숫자
-- 결과가 0개였던 검색(2026-12-10 토론 결론 A). 누가 찾았는지는 남기지 않는다: 정리한 문구·출처·날짜별 횟수만.
-- 사람들이 찾는데 목록에 없는 것을 알려고 둔다. 180일 지나면 매일 정리에서 지운다.
CREATE TABLE empty_searches (
  day       TEXT NOT NULL,                                        -- YYYY-MM-DD (UTC)
  source    TEXT NOT NULL CHECK (source IN ('mcp', 'api', 'web')),
  filtered  INTEGER NOT NULL DEFAULT 0 CHECK (filtered IN (0, 1)), -- 종류·가격 등 거르기를 함께 걸었는지
  query     TEXT NOT NULL,                                        -- normalizeQuery로 정리한 문구
  count     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source, filtered, query)
);

-- 쓰임 숫자(2026-12-10 대표 결정 「측정 켜기」): 날짜·통로·무엇·어디서별 횟수만. 누가 왔는지는 남기지 않는다.
-- channel: web(사람 방문, 로봇 뺌) · mcp(도구 부름) · api. source: web은 보낸 곳(hn·reddit·ai·search·direct·internal…), mcp·api는 부른 프로그램 갈래. 대표·AI 점검은 'self'.
CREATE TABLE usage_daily (
  day     TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('web', 'mcp', 'api')),
  what    TEXT NOT NULL,
  source  TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, channel, what, source)
);
