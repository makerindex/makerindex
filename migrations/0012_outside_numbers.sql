-- 바깥 숫자(PLAN.md 22장 4번, 25장 3단계): GitHub 최근 커밋·별, npm·PyPI 주간 내려받기.
-- 공개된 숫자를 그대로 보여 주기만 한다(순서·보관에는 쓰지 않음). 어느 저장소·패키지의 숫자인지 같이 적어 두고,
-- 카드의 저장소·설치 줄이 바뀌면 화면에서 바로 숨긴다(다음 확인 때 새로 채움).
ALTER TABLE tools ADD COLUMN gh_repo TEXT;            -- owner/repo
ALTER TABLE tools ADD COLUMN gh_stars INTEGER;
ALTER TABLE tools ADD COLUMN gh_pushed_at TEXT;       -- 저장소에 마지막으로 올린 때(GitHub pushed_at)
ALTER TABLE tools ADD COLUMN pkg_registry TEXT CHECK (pkg_registry IN ('npm', 'pypi'));
ALTER TABLE tools ADD COLUMN pkg_name TEXT;
ALTER TABLE tools ADD COLUMN pkg_weekly INTEGER;      -- 지난 7일 내려받기
ALTER TABLE tools ADD COLUMN outside_checked_at TEXT;
CREATE INDEX tools_outside_due ON tools(status, outside_checked_at);
