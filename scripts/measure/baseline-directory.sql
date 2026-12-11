-- Claude 커넥터 목록 게시(12/11) 전후 비교용 기준 숫자. 읽기만 함(SELECT만), 아무것도 바꾸지 않는다.
-- 쓰는 법: npx wrangler d1 execute makerindex --remote --env production --file scripts/measure/baseline-directory.sql
-- 대표·AI 점검(source='self')은 뺀다.

-- 1) 날짜별 통로별 횟수(mcp = AI가 도구를 부른 횟수)
SELECT day, channel, SUM(count) AS n FROM usage_daily
WHERE day >= '2026-12-01' AND source <> 'self'
GROUP BY day, channel ORDER BY day, channel;

-- 2) MCP 도구별·부른 프로그램별 (12/01 이후 합계)
SELECT what, source, SUM(count) AS n FROM usage_daily
WHERE day >= '2026-12-01' AND channel = 'mcp' AND source <> 'self'
GROUP BY what, source ORDER BY n DESC LIMIT 30;

-- 3) 결과 0개였던 검색: 날짜별 통로별 횟수
SELECT day, source, SUM(count) AS n, COUNT(DISTINCT query) AS kinds FROM empty_searches
WHERE day >= '2026-12-01'
GROUP BY day, source ORDER BY day, source;

-- 4) 공개 중인 카드 수(종류별)
SELECT kind, COUNT(*) AS n FROM tools WHERE status = 'published' GROUP BY kind ORDER BY n DESC;
