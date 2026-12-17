-- 0021 조사 리포트 보관(2026-12-16, 개편안 6-1 · 할 일 57·59). 조사 프로그램이 만든 파일을 대표 화면에서 올리면 여기에 나눠 담는다.
-- 리포트와 답은 주문이 끝나고 1년 뒤에 지운다(src/db/keep.ts). 고객이 요청하면 바로 지운다.
CREATE TABLE order_reports (
  order_id TEXT PRIMARY KEY,
  body TEXT NOT NULL,                   -- 리포트 본문(src/lib/report.ts의 ReportData, JSON)
  share TEXT UNIQUE,                    -- 공유 주소의 뒷부분. 꺼 두면 없음. 다시 켜면 새로 만든다
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE order_report_answers (
  order_id TEXT NOT NULL,
  q TEXT NOT NULL,                      -- 질문 번호(q01…)
  body TEXT NOT NULL,                   -- 그 질문에 받은 답 전부(ReportAnswers, JSON)
  PRIMARY KEY (order_id, q)
);
-- 검색 엔진에 이미 등록했는지 고객이 답한 것(JSON: google, bing마다 yes·no·unknown). 이미 한 일을 리포트에서 다시 권하지 않으려고 묻는다
ALTER TABLE orders ADD COLUMN told TEXT NOT NULL DEFAULT '{}';
