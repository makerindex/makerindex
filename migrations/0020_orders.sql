-- 0020 AI 추천 조사 신청과 결제(2026-12-16, 개편안 5-5 · 할 일 35·56). 신청 → 질문 확인 → 결제 → 조사 시작 → 결과.
-- 카드 번호는 받지 않는다(결제 회사가 처리). 결제하지 않은 신청은 30일, 조사 내용은 1년, 결제 기록은 5년 보관한다(src/db/keep.ts).
CREATE TABLE orders (
  id TEXT PRIMARY KEY,                  -- 주문 번호(mi-…). 결제 회사와 조사 프로그램도 이 번호를 쓴다
  token TEXT NOT NULL UNIQUE,           -- 주문 페이지 주소의 뒷부분. 결제 알림만 왔을 때 메일로 다시 알려야 해서 원문을 둔다
  state TEXT NOT NULL DEFAULT 'draft' CHECK (state IN ('draft', 'paid', 'started', 'done', 'refunded')),
  lang TEXT NOT NULL CHECK (lang IN ('ko', 'en')),
  plan TEXT NOT NULL CHECK (plan IN ('basic', 'standard')),
  site TEXT NOT NULL,
  name TEXT NOT NULL,
  aliases TEXT NOT NULL DEFAULT '[]',   -- 다르게 부르는 이름(JSON 목록). AI 답에서 이름을 찾을 때 함께 쓴다
  who TEXT NOT NULL,                    -- 누가 쓰는 서비스인가
  needs TEXT NOT NULL,                  -- 어떤 상황에서 추천받고 싶나(JSON 목록)
  rivals TEXT NOT NULL DEFAULT '[]',    -- 비교할 서비스 이름(JSON 목록)
  questions TEXT NOT NULL DEFAULT '[]', -- 물어볼 질문(JSON 목록)
  drafts INTEGER NOT NULL DEFAULT 0,    -- AI로 질문 초안을 만든 횟수
  email TEXT NOT NULL,
  stats_ok INTEGER NOT NULL DEFAULT 1,  -- 이름을 뺀 합계를 연구에 써도 되는지
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  agreed_at TEXT,                       -- 결제 전 안내와 환불 조건에 동의한 때
  provider TEXT CHECK (provider IN ('toss', 'polar')),
  tries INTEGER NOT NULL DEFAULT 0,     -- 결제 창을 연 횟수(결제 회사에 주는 번호 뒤에 붙인다)
  checkout_ref TEXT,                    -- 지금 열린 결제 창(토스: 주문 번호-횟수, Polar: 결제 창 번호)
  due INTEGER,                          -- 그 결제 창에서 받을 금액(원 또는 센트, 세금 빼고). 다른 금액의 결제는 받지 않는다
  payment_ref TEXT,
  currency TEXT,
  amount INTEGER,                       -- 실제로 받은 금액(원 또는 센트, 세금 포함)
  receipt_url TEXT,
  paid_at TEXT,
  started_at TEXT,
  done_at TEXT,
  report_url TEXT,
  refunded_at TEXT,
  owner_token TEXT,                     -- 소유자 확인 파일에 넣을 글자
  owner_proof TEXT,                     -- 확인된 방법(file, meta, dns)
  owner_agreed_at TEXT,                 -- 숨은 주소와 키까지 확인하는 데 동의한 때
  search_token TEXT,                    -- Google·Bing 연결 링크(0019)
  trouble TEXT                          -- 대표가 봐야 할 결제 문제(두 번 결제, 금액이 다름)
);
CREATE INDEX idx_orders_state ON orders (state, updated_at);
CREATE INDEX idx_orders_payment ON orders (payment_ref);
CREATE INDEX idx_orders_email ON orders (lower(email)); -- 마이페이지 「내 조사」: 로그인한 계정의 메일로 찾는다
