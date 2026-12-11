-- 0014 MCP 연결 조건(2026-12-11 대표 결정 「품질 점수」 2-A): 주 1회, MCP 주소가 있는 공개 도구에 요청 3번(인사·준비 알림·도구 목록)을 보내
-- 「바로 연결 / 로그인 필요 / 응답 없음」과 확인일을 API·MCP 카드에만 싣는다. 점수·순서에는 쓰지 않는다. 상대 서버의 글은 저장하지 않는다.
-- 응답 없음은 2번 연속 실패해야 붙인다(한 번 실패는 그 전 상태를 그대로 둠). 카드의 MCP 주소가 바뀌면 다음 확인 때까지 숨긴다.
ALTER TABLE tools ADD COLUMN mcp_state TEXT CHECK (mcp_state IN ('direct', 'login', 'no_answer'));
ALTER TABLE tools ADD COLUMN mcp_state_at TEXT;        -- 지금 상태를 확인한 때
ALTER TABLE tools ADD COLUMN mcp_checked_at TEXT;      -- 마지막으로 시도한 때(실패 포함, 다음 차례를 정하는 데만 씀)
ALTER TABLE tools ADD COLUMN mcp_fail_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE tools ADD COLUMN mcp_checked_url TEXT;     -- 어느 주소를 확인했나
CREATE INDEX tools_mcp_due ON tools(status, mcp_checked_at);
