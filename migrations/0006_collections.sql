-- 모음 페이지(12/10 대표 확정): 같은 태그의 공개 도구가 3개 이상이면 저절로 생긴다.
-- 어떤 도구가 들어가는지는 매번 tools에서 바로 센다. 이 표는 이름·소개 글만 둔다(서버 AI가 쓰고, 못 쓰면 기본 문구).
CREATE TABLE collections (
  tag        TEXT PRIMARY KEY,
  title_en   TEXT NOT NULL,
  title_ko   TEXT NOT NULL,
  intro_en   TEXT NOT NULL,
  intro_ko   TEXT NOT NULL,
  grp        TEXT NOT NULL DEFAULT 'other',
  written_by TEXT NOT NULL DEFAULT 'fallback' CHECK (written_by IN ('ai', 'fallback')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
