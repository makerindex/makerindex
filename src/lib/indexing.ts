// Google·Bing에 넣을 카드 고르기(12/12 대표 결정).
// AI 요약으로 만든 얇은 카드가 수천 장 쌓이면 검색 엔진이 「대량 생성 콘텐츠」로 보고 사이트 전체를 낮출 수 있다.
// 그래서 사실이 충분한 카드만 검색 엔진에 내놓고, 나머지는 noindex·사이트맵 제외·IndexNow 제외.
// noindex 카드도 사이트 안 검색·목록·API·MCP에는 그대로 나온다. 기준을 채우면(사실이 붙거나 주인이 확인하면) 저절로 들어간다.
import type { PublicTool } from "../db/tools";

/** 「무엇을 하나」 글이 이 길이(글자)보다 짧으면 넣지 않는다 */
export const INDEX_MIN_TEXT = 200;

type IndexInput = Pick<PublicTool, "ownership" | "what_it_does" | "link_ok_at" | "link_fail_since" | "archived_at" | "cautions" | "before_install">;

export function isIndexable(t: IndexInput): boolean {
  if (t.archived_at) return false;
  if (t.ownership === "verified") return true;
  if (!t.link_ok_at || t.link_fail_since) return false;
  if (t.cautions.some((c) => c.level === "warning")) return false;
  const facts = t.before_install?.facts ?? [];
  if (facts.some((f) => f.alert)) return false;
  if (t.what_it_does.trim().length < INDEX_MIN_TEXT) return false;
  return facts.length > 0;
}
