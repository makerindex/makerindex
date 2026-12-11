-- 0015 주의·경고 표시(2026-12-11 대표 결정, 시안 design/mockup-v1/Cautions.dc.html).
-- 카드는 최대한 받고, 조심할 점은 표시로 알린다. 표시는 AI 판정기가 붙이고 주인은 지울 수 없다(이의는 신고로).
-- cautions: 붙은 주제 목록(JSON 배열, 예: ["copyright"]). NULL이면 아직 검사 전.
-- caution_by: 'ai'면 카드가 바뀔 때 다시 검사, 'admin'이면 관리자가 정한 것이라 AI가 덮어쓰지 않는다.
ALTER TABLE tools ADD COLUMN cautions TEXT;
ALTER TABLE tools ADD COLUMN caution_checked_at TEXT;
ALTER TABLE tools ADD COLUMN caution_by TEXT CHECK (caution_by IN ('ai', 'admin'));
CREATE INDEX tools_caution_due ON tools(status, caution_checked_at);
