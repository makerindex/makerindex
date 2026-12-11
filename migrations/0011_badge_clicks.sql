-- 주인 확인 배지를 눌러 도구 페이지로 들어온 사람 수(하루마다). 12/10 대표 확정, 시안 design/mockup-v1/Badge.dc.html
ALTER TABLE daily_stats ADD COLUMN badge_clicks INTEGER NOT NULL DEFAULT 0;
