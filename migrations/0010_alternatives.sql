-- 「X 대신 쓸 작은 도구」(12/10 대표 확정, 시안 design/mockup-v1/Alternatives.dc.html)
-- 만든 사람이 카드에 적은 「이 도구로 대신할 수 있는 제품 이름」(JSON 배열, 최대 3개).
-- 주인 확인된 도구의 것만 페이지에 쓰인다. 같은 이름이 3개 이상 모이면 /alternatives/{이름} 페이지가 생긴다.
ALTER TABLE tools ADD COLUMN alternative_to TEXT NOT NULL DEFAULT '[]';
