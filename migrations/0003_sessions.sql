-- 5단계: 주인 로그인 상태. 기획서(11장)는 KV였지만 D1에 둔다 — KV 무료 쓰기 한도(하루 1천)보다 넉넉하고 자원이 하나 줄어든다.
-- 쿠키에는 무작위 값만, 여기에는 그 값의 해시만 저장한다(DB가 새어도 로그인을 훔칠 수 없게).
CREATE TABLE sessions (
  id_hash    TEXT PRIMARY KEY,
  owner_id   TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
  provider   TEXT NOT NULL CHECK (provider IN ('github', 'google', 'dev')),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX sessions_owner ON sessions (owner_id);
CREATE INDEX sessions_expires ON sessions (expires_at);
