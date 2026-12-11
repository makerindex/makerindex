-- 0016 「받기 전에 볼 것」(2026-12-11 대표 결정, 시안 design/mockup-v1/BeforeInstall.dc.html, 조사 reports/2026-12-11 서비스 점검과 수정 계획.md 10장).
-- 공개 기록에서 확인한 사실만 날짜·출처와 함께 싣는다. 「안전하다」는 판정이 아니다. 점수·순서에는 쓰지 않는다.
-- tools 표와 따로 둔다: 이 표가 아직 없어도(운영 DB 바꿈 전) 사이트는 그대로 돌고, 칸에는 「확인하지 않은 것」만 보인다.
CREATE TABLE tool_checks (
  tool_id TEXT PRIMARY KEY REFERENCES tools(id) ON DELETE CASCADE,
  -- 확인한 사실(JSON, src/lib/checks.ts ChecksData): GitHub 저장소·계정을 만든 날·보관 여부·공개된 보안 권고 수,
  -- 패키지(npm·PyPI) 지금 버전·설치 스크립트·출처 증명, OSV 악성·취약점 신고 기록
  facts TEXT NOT NULL DEFAULT '{}',
  malware INTEGER NOT NULL DEFAULT 0,   -- OSV 「악성」 신고 기록이 있으면 1
  checked_at TEXT,                      -- 사실을 마지막으로 확인한 때(NULL이면 아직)
  -- 원격 MCP 서버의 도구 설명 지문(도구 이름·설명·입력 모양의 SHA-256). 글 자체는 저장하지 않는다
  mcp_url TEXT,
  mcp_hash TEXT,
  mcp_first_at TEXT,                    -- 이 주소를 처음 받아 본 때
  mcp_changed_at TEXT,                  -- 지문이 마지막으로 달라진 때
  mcp_seen_at TEXT                      -- 마지막으로 받아 본 때
);
CREATE INDEX tool_checks_due ON tool_checks(checked_at);
