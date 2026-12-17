-- 0023 신청 흐름 바꾸기(2026-12-17, 개편안 할 일 72 · design/mockup-order). 주소·이메일만 받고 결제한 뒤,
-- MakerIndex AI가 사이트를 읽고 서비스 정리와 질문을 쓴다. 쿠폰(연구 사용 동의), 표준으로 올리기(차액 결제), 전후 비교에 쓰는 칸.
ALTER TABLE orders ADD COLUMN about TEXT NOT NULL DEFAULT '';   -- 하는 일 한 줄(사이트를 읽고 쓴 것, 고객이 고칠 수 있음)
ALTER TABLE orders ADD COLUMN read_at TEXT;                     -- 사이트를 읽고 질문을 쓴 때. 없으면 아직(결제 뒤 「질문을 만들고 있어요」)
ALTER TABLE orders ADD COLUMN launched TEXT;                    -- 서비스를 처음 연 달(YYYY-MM, 2017년 이전은 old). 고르지 않으면 없음
ALTER TABLE orders ADD COLUMN prev_id TEXT;                     -- 1년 안에 같은 메일·같은 사이트로 끝낸 주문(전후 비교)
ALTER TABLE orders ADD COLUMN coupon_from TEXT;                 -- 이 주문에 쓴 할인 쿠폰을 준 주문(연구 사용에 동의한 주문)
ALTER TABLE orders ADD COLUMN stats_at TEXT;                    -- 연구 사용에 동의한 때(리포트를 받은 뒤 동의). 거두면 없음
ALTER TABLE orders ADD COLUMN up_checkout TEXT;                 -- 표준으로 올리기: 결제 창 번호
ALTER TABLE orders ADD COLUMN up_due INTEGER;                   -- 표준으로 올리기: 낼 차액
ALTER TABLE orders ADD COLUMN up_ref TEXT;                      -- 표준으로 올리기: 결제 회사의 결제 번호(환불할 때 함께 돌려준다)
ALTER TABLE orders ADD COLUMN up_amount INTEGER;                -- 표준으로 올리기: 실제로 낸 금액
ALTER TABLE orders ADD COLUMN up_at TEXT;                       -- 표준으로 올린 때
