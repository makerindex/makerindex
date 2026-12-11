-- 신뢰: 옥석 가리기(PLAN.md 21장). 도구를 지우지 않고 「현역」·「보관」 두 칸으로 나눈다.
-- 보관된 도구는 페이지는 남고, AI 검색·도구 찾기·모음의 기본 결과에서만 빠진다.
ALTER TABLE tools ADD COLUMN archived_at TEXT;
ALTER TABLE tools ADD COLUMN archive_reason TEXT CHECK (archive_reason IN ('link', 'quiet'));
-- 주인이 「아직 쓰고 있어요」를 누른 때(「오래 조용함」 시계를 다시 시작)
ALTER TABLE tools ADD COLUMN still_using_at TEXT;
CREATE INDEX tools_archived ON tools(status, archived_at);
