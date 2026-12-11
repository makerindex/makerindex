-- 도구 검색용 전문 검색 표(FTS5). 공개된 도구만 넣는다.
-- 순서: 찾는 말과 맞는 정도(bm25) → 주인 확인 → 최근 갱신 (PLAN.md 9장). 돈은 순서에 들어가지 않는다.
CREATE VIRTUAL TABLE tools_fts USING fts5(
  slug UNINDEXED,
  name,
  tagline,
  what_it_does,
  who_for,
  tags,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER tools_fts_insert AFTER INSERT ON tools WHEN new.status = 'published' BEGIN
  INSERT INTO tools_fts (rowid, slug, name, tagline, what_it_does, who_for, tags)
  VALUES (new.rowid, new.slug, new.name, new.tagline, new.what_it_does, new.who_for, new.tags);
END;

CREATE TRIGGER tools_fts_delete AFTER DELETE ON tools BEGIN
  DELETE FROM tools_fts WHERE rowid = old.rowid;
END;

CREATE TRIGGER tools_fts_update AFTER UPDATE ON tools BEGIN
  DELETE FROM tools_fts WHERE rowid = old.rowid;
  INSERT INTO tools_fts (rowid, slug, name, tagline, what_it_does, who_for, tags)
  SELECT new.rowid, new.slug, new.name, new.tagline, new.what_it_does, new.who_for, new.tags
  WHERE new.status = 'published';
END;
