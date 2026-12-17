-- 0019 조사 고객의 Google·Bing 검색 자료 연결(2026-12-16, 개편안 할 일 55 ⑤의 「등록된 페이지 수」). 대표가 관리 화면에서 주문마다 링크를 만들어 고객에게 보낸다.
-- 연결 정보(토큰)는 저장하지 않는다. 읽은 숫자와 등록되지 않은 페이지 주소만 두고 30일 뒤 지운다(src/db/keep.ts).
CREATE TABLE search_links (
  id TEXT PRIMARY KEY,                  -- 링크 뒷부분의 SHA-256. 원문은 저장하지 않는다
  label TEXT NOT NULL,                  -- 주문 이름(대표만 봄)
  site TEXT NOT NULL,                   -- 조사하는 사이트 주소
  lang TEXT NOT NULL CHECK (lang IN ('ko', 'en')),
  created_at TEXT NOT NULL,
  google TEXT,                          -- 읽는 중이거나 읽은 결과(JSON)
  google_pos INTEGER NOT NULL DEFAULT 0, -- 몇 번째 주소까지 봤나. 두 화면에서 동시에 읽어도 한 번만 세게
  bing TEXT
);
