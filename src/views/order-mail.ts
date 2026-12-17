// 조사 주문 메일의 글. 고객에게는 주문한 언어로, 대표에게는 한국어로 보낸다. 보내는 일은 src/lib/mail.ts
import { type Order, COUPON_PCT, DONE_HOURS, couponUntil, doneBy, startBy } from "../db/orders";
import type { Mail } from "../lib/mail";
import { pick } from "./v2/layout";
import { day, orderNo, paidText, planName, time } from "./v2/order";

export function paidMail(o: Order, url: string): Mail {
  const l = pick(o.lang), until = day(o.lang, startBy(o));
  return {
    subject: l(`결제를 확인했어요 · 주문 ${orderNo(o)}`, `Payment received · order ${orderNo(o)}`),
    lines: [
      l(`${o.name}의 ${planName("ko", o.plan)} 조사를 주문해 주셔서 고맙습니다. 결제 금액은 ${paidText(o)}이에요.`, `Thank you for ordering a ${planName("en", o.plan)} report for ${o.name}. You paid ${paidText(o)}.`),
      l(`아직 조사를 시작하지 않았어요. 아래 주문 페이지에서 MakerIndex AI가 만든 질문을 확인하고 「조사 시작」을 눌러 주세요. 시작하기 전에는 전액 환불할 수 있고, ${until}까지 누르지 않으면 자동으로 전액 환불해 드려요.`, `The analysis hasn't started yet. Open your order, check the questions MakerIndex AI wrote and press “Start analysis”. Until you start, you can get a full refund, and if you don't start by ${until}, we refund you in full automatically.`),
      l("주문 페이지는 주소를 아는 사람이면 누구나 볼 수 있으니 이 메일을 다른 사람에게 보내지 마세요.", "Anyone with the link can see your order, so please don't forward this email."),
    ],
    link: { text: l("주문 페이지 열기", "Open your order"), url },
  };
}
export function doneMail(o: Order, url: string): Mail {
  const l = pick(o.lang);
  return {
    subject: l(`리포트가 준비됐어요 · ${o.name}`, `Your report is ready · ${o.name}`),
    lines: [l("조사를 마쳤어요. 주문 페이지에서 리포트를 볼 수 있어요.", "The analysis is done. Open your order to see the report."), l("궁금한 점이 있으면 이 메일에 답장해 주세요.", "If you have any questions, just reply to this email.")],
    link: { text: l("리포트 보러 가기", "See the report"), url },
  };
}
/** 연구 사용에 동의했을 때: 다음 조사 20% 할인 쿠폰. 같은 메일로 신청할 때만 쓸 수 있다 */
export function couponMail(o: Order, again: string): Mail {
  const l = pick(o.lang), until = day(o.lang, couponUntil(o));
  return {
    subject: l(`다음 조사 ${COUPON_PCT}% 할인 쿠폰 · 주문 ${orderNo(o)}`, `${COUPON_PCT}% off your next analysis · order ${orderNo(o)}`),
    lines: [
      l("연구 글에 합계를 쓰는 데 동의해 주셔서 고마워요. 사이트 이름과 주소는 빼고, 여러 리포트를 합친 숫자만 써요.", "Thank you for letting us use anonymous totals in research. We leave out your site's name and address and only use numbers combined across many reports."),
      l(`아래 링크로 신청하면 다음 조사를 ${COUPON_PCT}% 할인해 드려요. 이 메일 주소로 신청할 때만 쓸 수 있고, ${until}까지 한 번 쓸 수 있어요.`, `Order through the link below to get ${COUPON_PCT}% off your next analysis. It works only with this email address, once, until ${until}.`),
      l("동의는 주문 페이지에서 언제든 거둘 수 있어요. 거두면 쿠폰도 쓸 수 없어요.", "You can withdraw your consent on your order page at any time. If you do, the coupon stops working."),
    ],
    link: { text: l(`${COUPON_PCT}% 할인으로 신청하기`, `Order with ${COUPON_PCT}% off`), url: again },
  };
}
export function refundedMail(o: Order, url: string): Mail {
  const l = pick(o.lang);
  return {
    subject: l(`환불했어요 · 주문 ${orderNo(o)}`, `Refunded · order ${orderNo(o)}`),
    lines: [l(`결제한 ${paidText(o)} 전액을 환불했어요. 결제한 수단으로 돌아가고, 카드 회사에 따라 며칠 걸릴 수 있어요.`, `We refunded the full ${paidText(o)} to your original payment method. It may take a few days to show up.`)],
    link: { text: l("주문 페이지 열기", "Open your order"), url },
  };
}

/** 대표에게: 무엇이 일어났고 언제까지 무엇을 해야 하는지 */
export function operatorMail(o: Order, what: "paid" | "started" | "trouble" | "upgraded", admin: string): Mail {
  const who = `${o.name} · ${planName("ko", o.plan)} · ${o.lang === "ko" ? "한국어" : "영어"} · ${orderNo(o)}`;
  return {
    paid: { subject: `새 결제 ${orderNo(o)}`, lines: [who, o.coupon_from ? `연구 사용 동의 쿠폰(${o.coupon_from.toUpperCase()})으로 ${COUPON_PCT}% 할인했어요.` : "", "고객이 「조사 시작」을 누르면 다시 알려 드려요."].filter(Boolean), link: { text: "관리 화면 열기", url: admin } },
    upgraded: { subject: `표준으로 올림 ${orderNo(o)}`, lines: [who, "기본에서 표준으로 올리는 차액이 들어왔어요. 환불할 때는 두 결제를 모두 돌려줘요."], link: { text: "관리 화면 열기", url: admin } },
    started: { subject: `조사 시작 ${orderNo(o)} · ${DONE_HOURS}시간 안에`, lines: [who, o.started_at ? `${time("ko", doneBy(o))}까지 리포트를 드려야 해요.` : ""].filter(Boolean), link: { text: "관리 화면 열기", url: admin } },
    trouble: { subject: `결제 확인 필요 ${orderNo(o)}`, lines: [who, o.trouble ?? "결제 기록과 주문이 맞지 않아요."], link: { text: "관리 화면 열기", url: admin } },
  }[what];
}
/** Polar에서 우리 신청 없이 결제가 들어왔을 때. 상품은 신청 화면에서만 팔기로 해서, 있으면 바로 확인해야 한다 */
export const strayMail = (id: string): Mail => ({ subject: "주문 없는 결제 확인 필요", lines: ["신청 화면을 거치지 않은 결제가 Polar에 들어왔어요. Polar의 Sales → Orders에서 확인하고, 조사할 수 없으면 환불해 주세요.", `Polar 주문 번호: ${id}`] });
/** 하루 한 번: 환불하거나 확인해야 할 주문이 남아 있으면 알린다 */
export const reminderMail = (rows: { no: string; why: string }[], admin: string): Mail => ({ subject: `처리할 주문 ${rows.length}건`, lines: rows.map((r) => `${r.no}: ${r.why}`), link: { text: "관리 화면 열기", url: admin } });
