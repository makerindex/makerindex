// 메일 보내기(Cloudflare Email Sending). 보내는 도메인을 연결하기 전에는 EMAIL이 없어서 아무것도 보내지 않는다.
// 메일이 실패해도 주문은 그대로 진행한다. 고객은 주문 페이지 주소로, 대표는 관리 화면으로 같은 내용을 볼 수 있다.
import type { Env } from "../env";

export interface MailBinding {
  send(m: { to: string; from: string | { email: string; name: string }; subject: string; text: string; html?: string }): Promise<unknown>;
}
export type Mail = { subject: string; lines: string[]; link?: { text: string; url: string } };
const FROM = "hello@makerindex.dev";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function sendMail(env: Env, to: string, m: Mail): Promise<boolean> {
  if (!env.EMAIL) return false;
  const text = [...m.lines, ...(m.link ? [`${m.link.text}\n${m.link.url}`] : []), "MakerIndex\nhttps://makerindex.dev"].join("\n\n");
  const html = `<div style="font:16px/1.7 system-ui,sans-serif;color:#16202c;max-width:560px">${m.lines.map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("")}${m.link ? `<p><a href="${esc(m.link.url)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#0f6f5c;color:#fff;font-weight:700;text-decoration:none">${esc(m.link.text)}</a></p><p style="font-size:13px;color:#5b6776">${esc(m.link.url)}</p>` : ""}<p style="font-size:13px;color:#5b6776">MakerIndex · https://makerindex.dev</p></div>`;
  try {
    await env.EMAIL.send({ to, from: { email: FROM, name: "MakerIndex" }, subject: m.subject, text, html });
    return true;
  } catch (err) {
    // 받는 사람 주소는 기록에 남기지 않는다
    console.error("mail", (err as { code?: string })?.code ?? "failed");
    return false;
  }
}
/** 대표에게 알림 */
export const tellOperator = (env: Env, m: Mail) => sendMail(env, FROM, m);
