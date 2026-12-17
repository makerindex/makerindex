// 신고·내림 요청(PLAN.md 9·16장). 로그인 없이 받는다. 24시간 안에 대표가 관리 화면에서 처리.
// 주인 미확인(가져온) 도구에 내림 요청이 오면 접수하자마자 숨긴다.
import { sha256Hex } from "../lib/crypto";
import { newId } from "../lib/ids";
import { nowIso, addHours } from "../lib/time";
import { logActivity } from "./owners";
import { takeQuota } from "./publish";

export const REPORT_KINDS = ["spam", "malware", "wrong_info", "takedown", "other"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
const REPORTS_PER_DAY = 5; // 같은 곳(IP)에서 하루에 보낼 수 있는 신고 수
/** 내림 요청으로 바로 숨기는 것은 사이트 전체에서 하루 이만큼까지. 넘으면 기록만 하고 대표가 24시간 안에 본다(익명 요청을 몰아 보내 남의 카드를 숨기지 못하게) */
const AUTO_HIDE_PER_DAY = 20;
const NOTE_MAX = 1000;

/** 화면에 보이는 접수 번호(R-XXXX) */
export const reportCode = (id: string) => `R-${id.slice(-4).toUpperCase()}`;

export function cleanEmail(v: unknown): string | null | false {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  return s.length <= 254 && /^[^\s@<>"]{1,64}@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(s) ? s : false;
}

/** 글자만 남긴다(보이지 않는 글자·제어 문자 제거) */
export function cleanNote(v: unknown): string {
  const s = typeof v === "string" ? v : "";
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, NOTE_MAX);
}

export type ReportResult =
  | { ok: true; id: string; code: string; autoHidden: boolean; due_at: string }
  | { ok: false; code: "not_found" | "invalid_kind" | "email_required" | "invalid_email" | "too_many_reports"; field?: string };

export async function createReport(
  db: D1Database,
  input: { slug: string; kind: unknown; note: unknown; email: unknown },
  /** 보낸 곳을 알아보는 값(그날의 IP 해시). 신고 기록에는 남기지 않는다 */
  senderKey: string,
): Promise<ReportResult> {
  if (!(REPORT_KINDS as readonly unknown[]).includes(input.kind)) return { ok: false, code: "invalid_kind", field: "kind" };
  const kind = input.kind as ReportKind;
  const email = cleanEmail(input.email);
  if (email === false) return { ok: false, code: "invalid_email", field: "email" };
  if (kind === "takedown" && !email) return { ok: false, code: "email_required", field: "email" };
  const tool = await db
    .prepare("SELECT id, owner_id, ownership, status FROM tools WHERE slug = ? AND status IN ('published', 'hidden')")
    .bind(input.slug)
    .first<{ id: string; owner_id: string | null; ownership: string; status: string }>();
  if (!tool) return { ok: false, code: "not_found" };
  if (!(await takeQuota(db, "repo_quota", "key", `report:${senderKey}`, REPORTS_PER_DAY))) return { ok: false, code: "too_many_reports" };

  const id = newId("rep");
  const now = nowIso();
  const due = addHours(now, 24);
  const autoHide =
    kind === "takedown" && tool.ownership === "unverified" && tool.status === "published" && (await takeQuota(db, "repo_quota", "key", "autohide:all", AUTO_HIDE_PER_DAY));
  await db
    .prepare("INSERT INTO reports (id, tool_id, kind, reporter_email, note, status, created_at, due_at, auto_hidden) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?)")
    .bind(id, tool.id, kind, email, cleanNote(input.note) || null, now, due, autoHide ? 1 : 0)
    .run();
  if (autoHide) {
    await db.prepare("UPDATE tools SET status = 'hidden', hidden_by = 'report', updated_at = ? WHERE id = ? AND status = 'published'").bind(now, tool.id).run();
  }
  // 주인에게는 신고가 왔다는 것과 종류만 알린다(보낸 사람·이메일은 알리지 않음)
  if (tool.owner_id) {
    await logActivity(db, { actorType: "system", actorId: null, ownerId: tool.owner_id, action: "tool.reported", targetType: "tool", targetId: tool.id, detail: { kind, hidden: autoHide } });
  }
  return { ok: true, id, code: reportCode(id), autoHidden: autoHide, due_at: due };
}

/** 보낸 곳 열쇠: 날마다 바뀌는 IP 해시(다음 날이면 같은 사람인지 알 수 없다) */
export async function senderKeyFor(ip: string | undefined, day: string): Promise<string> {
  return (await sha256Hex(`${day}|${ipBucket(ip)}`)).slice(0, 32);
}

/** IPv6는 한 사람(한 회선)이 앞 64비트 아래 주소를 얼마든지 바꿔 쓸 수 있어 앞 64비트로 묶는다. IPv4는 그대로 */
export function ipBucket(ip: string | undefined): string {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.toLowerCase().split("::");
  const front = head ? head.split(":") : [];
  const back = tail !== undefined && tail !== "" ? tail.split(":") : [];
  const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  return groups
    .slice(0, 4)
    .map((g) => (g || "0").replace(/^0+(?=.)/, ""))
    .join(":") + "::/64";
}
