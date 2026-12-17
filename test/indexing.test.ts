import { describe, expect, it } from "vitest";
import { INDEX_MIN_TEXT, isIndexable } from "../src/lib/indexing";

const fact = { fact: "github_repo", source: "GitHub", checked_at: "2026-12-12T00:00:00Z", url: "https://github.com/a/b" };
const base = {
  ownership: "unverified" as const,
  what_it_does: "x".repeat(INDEX_MIN_TEXT),
  link_ok_at: "2026-12-12T00:00:00Z",
  link_fail_since: null,
  archived_at: null,
  cautions: [],
  before_install: { facts: [fact], not_checked: [], note: "" },
};

describe("검색 엔진에 넣을 카드(12/12)", () => {
  it("글이 충분하고 사실이 하나 이상이면 넣는다", () => {
    expect(isIndexable(base as never)).toBe(true);
  });
  it("글이 짧거나 사실이 없으면 뺀다", () => {
    expect(isIndexable({ ...base, what_it_does: "short" } as never)).toBe(false);
    expect(isIndexable({ ...base, before_install: { facts: [], not_checked: [], note: "" } } as never)).toBe(false);
  });
  it("링크가 안 열리거나 확인 전·보관·경고·악성 기록이면 뺀다", () => {
    expect(isIndexable({ ...base, link_ok_at: null } as never)).toBe(false);
    expect(isIndexable({ ...base, link_fail_since: "2026-12-11T00:00:00Z" } as never)).toBe(false);
    expect(isIndexable({ ...base, archived_at: "2026-12-11T00:00:00Z" } as never)).toBe(false);
    expect(isIndexable({ ...base, cautions: [{ level: "warning", topic: "x", note: "" }] } as never)).toBe(false);
    expect(isIndexable({ ...base, before_install: { facts: [{ ...fact, alert: true }], not_checked: [], note: "" } } as never)).toBe(false);
  });
  it("주의(노랑)만 있으면 넣는다", () => {
    expect(isIndexable({ ...base, cautions: [{ level: "caution", topic: "x", note: "" }] } as never)).toBe(true);
  });
  it("주인 확인된 카드는 글·사실이 없어도 넣는다(보관만 빼고)", () => {
    const v = { ...base, ownership: "verified" as const, what_it_does: "short", link_ok_at: null, before_install: undefined };
    expect(isIndexable(v as never)).toBe(true);
    expect(isIndexable({ ...v, archived_at: "2026-12-11T00:00:00Z" } as never)).toBe(false);
  });
});
