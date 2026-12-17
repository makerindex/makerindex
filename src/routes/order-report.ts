// 주문한 리포트의 주소(할 일 57). 주문 주소 아래(/audit/order/…/report)와 공유 주소(/audit/report/…)에서 같은 화면을 연다.
// 주문 찾기와 같은 사이트 확인은 order.ts의 open·send가 한다.
import type { Context, Hono } from "hono";
import type { Order } from "../db/orders";
import { allAnswers, loadAnswers, loadReport, orderByShare, setShare } from "../db/order-report";
import type { Env } from "../env";
import { type Lang, pathFor } from "../i18n";
import { designLevel } from "../lib/design";
import { ORDER_PATH } from "../views/v2/order";
import { type ReportPage, SHARE_PATH, answersText, orderAnswersPage, orderReportPage } from "../views/v2/order-report";

type C = Context<{ Bindings: Env }>;
type Run = (c: C, o: Order) => Promise<Response> | Response;
type Way = (path: string, run: Run) => void;
const base = (env: Env) => env.PUBLIC_BASE_URL.replace(/\/$/, "");
const Q = ":q{q[0-9]{2}}";

/** 리포트 하나의 세 화면. 없으면 null */
async function show(c: C, o: Order, page: ReportPage, what: "main" | "file" | string): Promise<Response | null> {
  if (o.state !== "done") return null;
  const r = await loadReport(c.env.DB, o.id);
  if (!r) return null;
  if (page.order) page.order.share = r.share;
  // 전후 비교는 주문한 사람에게만: 지난 리포트를 지웠으면 보이지 않는다
  if (page.order && o.prev_id && what === "main") page.prev = (await loadReport(c.env.DB, o.prev_id))?.data;
  if (what === "main") return c.html(orderReportPage(page, r.data));
  if (what === "file") {
    const name = `${r.data.service.host.replace(/[^a-z0-9.-]/gi, "")}-answers.txt`;
    return c.body(answersText(r.data, await allAnswers(c.env.DB, o.id)), 200, { "Content-Type": "text/plain; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` });
  }
  const a = r.data.questions.some((q) => q.id === what) ? await loadAnswers(c.env.DB, o.id, what) : null;
  return a ? c.html(orderAnswersPage(page, r.data, a)) : null;
}

/** 주문한 사람이 여는 주소 */
export function ownReport(open: Way, send: Way): void {
  const at = (o: Order) => `${ORDER_PATH}/${o.token}`;
  const page = (c: C, o: Order): ReportPage => ({ lang: o.lang, baseUrl: base(c.env), at: `${at(o)}/report`, order: { href: pathFor(o.lang, at(o)), share: null } });
  const back = (c: C, o: Order) => c.redirect(pathFor(o.lang, at(o)), 302);
  open("/report", async (c, o) => {
    const just = c.req.query("share");
    return (await show(c, o, { ...page(c, o), ...(just === "on" || just === "off" ? { just } : {}) }, "main")) ?? back(c, o);
  });
  open("/report/answers.txt", async (c, o) => (await show(c, o, page(c, o), "file")) ?? back(c, o));
  open(`/report/${Q}`, async (c, o) => (await show(c, o, page(c, o), c.req.param("q") ?? "")) ?? back(c, o));
  send("/share", async (c, o) => {
    if (o.state !== "done") return c.redirect(pathFor(o.lang, at(o)), 303);
    const on = (await c.req.parseBody()).on === "1";
    await setShare(c.env.DB, o.id, on);
    return c.redirect(`${pathFor(o.lang, at(o))}/report?share=${on ? "on" : "off"}#share`, 303);
  });
}

/** 공유 주소. 꺼졌거나 지운 리포트는 없는 페이지로 보인다 */
export function sharedReport(app: Hono<{ Bindings: Env }>, lang: Lang): void {
  const root = pathFor(lang, SHARE_PATH);
  for (const [path, what] of [["", "main"], ["/answers.txt", "file"], [`/${Q}`, "q"]] as const)
    app.get(`${root}/:key${path}`, async (c, next) => {
      if (designLevel(c.env) === 0) return next();
      const key = c.req.param("key") ?? "", o = await orderByShare(c.env.DB, key);
      c.header("Cache-Control", "no-store");
      c.header("X-Robots-Tag", "noindex");
      if (!o) return next();
      if (o.lang !== lang) return c.redirect(new URL(c.req.url).pathname.replace(root, pathFor(o.lang, SHARE_PATH)), 302);
      return (await show(c as C, o, { lang, baseUrl: base(c.env), at: `${SHARE_PATH}/${key}` }, what === "q" ? (c.req.param("q") ?? "") : what)) ?? next();
    });
}
