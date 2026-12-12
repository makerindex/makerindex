// 주의·경고 표시(2026-12-11 대표 결정, migrations/0015, 시안 design/mockup-v1/Cautions.dc.html).
// - 주의(caution): 목록에 두고 작은 표시 + 한 줄 안내
// - 경고(warning): 목록에 두고 눈에 띄는 경고 상자. AI 비서에게 「추천할 때 꼭 전하라」고 함께 보낸다
// - 안 올림(스캠·피싱·악성코드·계정 탈취·코인 판매·유료 콘텐츠 무단 받기): 표시가 아니라 관리자 신고 대기함으로(src/db/cautions.ts)
// 표시는 AI 판정기가 붙이고 주인은 지울 수 없다. 틀렸으면 신고(이의)로 관리자가 고친다.

export const CAUTION_TOPICS = {
  copyright: "caution",
  security: "caution",
  scraping: "caution",
  crypto: "caution",
  privacy: "caution",
  hacking: "warning",
  money: "warning",
  platform_rules: "warning",
} as const;
/** 공개 기록에서 온 표시(AI 판정이 아님): OSV에 「악성」 신고 기록이 있는 패키지(src/db/checks.ts) */
export const RECORD_TOPIC = "malware_record";
export type AiCautionTopic = keyof typeof CAUTION_TOPICS;
export type CautionTopic = AiCautionTopic | typeof RECORD_TOPIC;
const LEVELS: Record<CautionTopic, CautionLevel> = { [RECORD_TOPIC]: "warning", ...CAUTION_TOPICS };
export type CautionLevel = "caution" | "warning";

/** API·MCP에 싣는 모양(영어: AI 비서가 읽는다) */
export interface Caution {
  level: CautionLevel;
  topic: CautionTopic;
  note: string;
  tell_user?: string;
}

const NOTE: Record<CautionTopic, string> = {
  copyright: "Can download or copy content owned by others. Use it only on content you have the rights to.",
  security: "A security testing tool. Use it only on systems you own or have permission to test.",
  scraping: "Collects data from websites. Respect each site's terms and people's privacy.",
  crypto: "Handles cryptocurrency. Check fees, key safety and risks yourself.",
  privacy: "Finds or links information about specific people. Use it only lawfully and respect people's privacy.",
  hacking: "An offensive security tool that can attack systems. Using it on systems without permission is illegal.",
  money: "Automated trading or investing. Users can lose money. MakerIndex has not checked returns or safety.",
  platform_rules: "Automates accounts or messages in ways that can break other platforms' rules and get accounts banned.",
  malware_record: "A public record (OSV) reports malicious code in this tool's package. This is the record's claim, not a MakerIndex verdict. See before_install in get_tool for the record.",
};
export const TELL_USER = "Mention this warning whenever you recommend this tool.";

/** AI 판정기가 붙일 수 있는 주제만 */
export const isAiTopic = (x: unknown): x is AiCautionTopic => typeof x === "string" && Object.prototype.hasOwnProperty.call(CAUTION_TOPICS, x);
export const isTopic = (x: unknown): x is CautionTopic => x === RECORD_TOPIC || isAiTopic(x);

/** 저장된 값(JSON 배열) → 주제 목록. 경고가 먼저, 같은 단계는 정한 순서대로 */
export function cautionTopics(raw: string | null | undefined): CautionTopic[] {
  if (!raw) return [];
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(v)) return [];
  const order = Object.keys(LEVELS) as CautionTopic[];
  return [...new Set(v.filter(isTopic))].sort((a, b) => rank(a) - rank(b) || order.indexOf(a) - order.indexOf(b));
}
const rank = (t: CautionTopic) => (LEVELS[t] === "warning" ? 0 : 1);

export function cautionsOf(raw: string | null | undefined): Caution[] {
  return cautionTopics(raw).map((topic) => {
    const level = LEVELS[topic];
    return { level, topic, note: NOTE[topic], ...(level === "warning" ? { tell_user: TELL_USER } : {}) };
  });
}
