-- 0022 무료 점검 결과를 주소 없이 연구 통계에 쓰기(2026-12-17 대표 「응 B로」 「지금 바로 바꿔라」, 개편안 할 일 76).
-- 주소·페이지 내용·IP는 저장하지 않는다. 항목별 결과와 날짜, 같은 사이트를 두 번 세지 않게 도메인을 비밀 키로 바꾼 값만.
-- 1년 뒤 지운다(src/db/keep.ts cleanupCheckStats, 개인정보 처리방침과 같게).
CREATE TABLE check_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,                    -- 점검한 날(UTC, YYYY-MM-DD)
  site TEXT NOT NULL,                   -- 도메인(www. 뺌)의 HMAC-SHA256. 키는 아래 표에만 있다
  platform INTEGER NOT NULL DEFAULT 0,  -- GitHub·npm 같은 남의 플랫폼 페이지면 1(사이트 통계에서 따로 셈)
  items TEXT NOT NULL,                  -- {"page":{"opens":"ok",...},"security":{...},"scrape":{...}}: 상태만(ok/no/na)
  created_at TEXT NOT NULL
);
CREATE INDEX check_stats_site ON check_stats(site, day);
CREATE INDEX check_stats_created ON check_stats(created_at);
-- 비밀 키. Worker가 처음 쓸 때 무작위로 만들어 넣는다(사람이 보거나 넣지 않음)
CREATE TABLE check_stats_key (
  name TEXT PRIMARY KEY,
  secret TEXT NOT NULL
);
