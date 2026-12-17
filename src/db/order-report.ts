// 조사 리포트 보관(표 0021): 대표가 올린 파일을 읽어 담고, 주문 주소나 공유 주소로 온 사람에게 꺼내 준다.
// 파일은 scripts/measure/audit/report.mjs가 만든 upload.ndjson: 첫 줄은 본문, 그다음은 질문마다 답 한 줄.
import { randomToken } from "../lib/crypto";
import type { ReportAnswers, ReportData } from "../lib/report";
import { type Order, orderById } from "./orders";

export const UPLOAD_MAX = 8 * 1024 * 1024;
const LINE_MAX = 1_900_000; // D1은 한 칸에 2MB까지 담는다

export type Upload = { data: ReportData; rows: { q: string; body: string }[]; missing: number };
const parse = (s: string): unknown => { try { return JSON.parse(s); } catch { return null; } };
/** 올린 파일을 읽는다. 다른 주문의 파일이거나 빠진 줄이 있으면 까닭을 돌려준다(대표만 보는 글) */
export function readUpload(text: string, o: Pick<Order, "id" | "lang" | "plan" | "site">): Upload | string {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((x) => x.trim());
  const d = parse(lines[0] ?? "") as ReportData | null;
  if (!d || d.v !== 1 || !Array.isArray(d.questions) || !Array.isArray(d.tasks) || !d.service?.name) return "리포트 파일이 아니에요. 조사 폴더의 report/upload.ndjson을 올려 주세요.";
  if (d.id !== o.id) return `다른 주문의 리포트예요(${String(d.id).slice(0, 40)}). 이 주문의 파일을 올려 주세요.`;
  if (d.lang !== o.lang || d.plan !== o.plan) return "리포트의 언어나 상품이 주문과 달라요. 조사 파일을 확인해 주세요.";
  if (d.service.host !== new URL(o.site).hostname.replace(/^www\./, "")) return "리포트의 사이트가 주문과 달라요. 조사 파일을 확인해 주세요.";
  const rows = lines.slice(1).map((body) => ({ a: parse(body) as ReportAnswers | null, body }));
  const want = d.questions.map((q) => q.id).join();
  if (rows.map((r) => r.a?.q).join() !== want || rows.some((r) => !Array.isArray(r.a?.answers)) || rows.reduce((n, r) => n + r.a!.answers.length, 0) !== d.answers) return "답이 빠진 파일이에요. 리포트 프로그램을 다시 돌려 주세요.";
  if (lines.some((x) => new TextEncoder().encode(x).length > LINE_MAX)) return "답이 너무 길어서 담을 수 없어요.";
  return { data: d, rows: rows.map((r) => ({ q: r.a!.q, body: r.body })), missing: Math.max(0, d.planned - d.answers) };
}

/** 담는다. 이미 있으면 바꾸고 공유 주소는 그대로 둔다 */
export async function saveReport(db: D1Database, id: string, up: Upload, now = new Date()): Promise<void> {
  const iso = now.toISOString();
  await db.batch([
    db.prepare("INSERT INTO order_reports (order_id, body, created_at, updated_at) VALUES (?1, ?2, ?3, ?3) ON CONFLICT (order_id) DO UPDATE SET body = ?2, updated_at = ?3").bind(id, JSON.stringify(up.data), iso),
    db.prepare("DELETE FROM order_report_answers WHERE order_id = ?").bind(id),
    ...up.rows.map((r) => db.prepare("INSERT INTO order_report_answers (order_id, q, body) VALUES (?, ?, ?)").bind(id, r.q, r.body)),
  ]);
}
export async function loadReport(db: D1Database, id: string): Promise<{ data: ReportData; share: string | null } | null> {
  const r = await db.prepare("SELECT body, share FROM order_reports WHERE order_id = ?").bind(id).first<{ body: string; share: string | null }>();
  return r ? { data: JSON.parse(r.body), share: r.share } : null;
}
export async function loadAnswers(db: D1Database, id: string, q: string): Promise<ReportAnswers | null> {
  const r = await db.prepare("SELECT body FROM order_report_answers WHERE order_id = ? AND q = ?").bind(id, q).first<{ body: string }>();
  return r ? JSON.parse(r.body) : null;
}
export async function allAnswers(db: D1Database, id: string): Promise<ReportAnswers[]> {
  return (await db.prepare("SELECT body FROM order_report_answers WHERE order_id = ? ORDER BY q").bind(id).all<{ body: string }>()).results.map((r) => JSON.parse(r.body));
}

/** 공유를 켜거나 끈다. 끄면 전에 보낸 주소는 다시 켜도 열리지 않는다 */
export async function setShare(db: D1Database, id: string, on: boolean): Promise<void> {
  if (on) await db.prepare("UPDATE order_reports SET share = ? WHERE order_id = ? AND share IS NULL").bind(randomToken(32), id).run();
  else await db.prepare("UPDATE order_reports SET share = NULL WHERE order_id = ?").bind(id).run();
}
/** 공유 주소로 온 사람. 환불하거나 지운 주문의 리포트는 열리지 않는다 */
export async function orderByShare(db: D1Database, key: string): Promise<Order | null> {
  if (!/^[A-Za-z0-9]{32}$/.test(key)) return null;
  const r = await db.prepare("SELECT order_id FROM order_reports WHERE share = ?").bind(key).first<{ order_id: string }>();
  const o = r ? await orderById(db, r.order_id) : null;
  return o?.state === "done" ? o : null;
}

/** 고객이 지워 달라고 했을 때: 리포트와 답, 적어 준 조사 내용을 지운다. 결제 기록은 남는다 */
export async function eraseReport(db: D1Database, id: string): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM order_report_answers WHERE order_id = ?").bind(id),
    db.prepare("DELETE FROM order_reports WHERE order_id = ?").bind(id),
    db.prepare("UPDATE orders SET aliases = '[]', about = '', who = '', needs = '[]', rivals = '[]', questions = '[]', report_url = NULL, owner_token = NULL, owner_proof = NULL, owner_agreed_at = NULL, search_token = NULL, launched = NULL WHERE id = ?").bind(id),
  ]);
}
