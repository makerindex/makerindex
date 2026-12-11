-- 링크 확인(순위 원칙 페이지의 약속): 하루 한 번 예약 작업이 오래 확인 안 한 도구부터 몇 개씩 연다.
-- link_ok_at = 마지막으로 열린 때(이미 있음), link_checked_at = 마지막으로 확인한 때, link_fail_since = 안 열리기 시작한 때
ALTER TABLE tools ADD COLUMN link_checked_at TEXT;
ALTER TABLE tools ADD COLUMN link_fail_since TEXT;
