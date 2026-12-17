// 무료 점검 예시 화면의 AI 답. 두레셈과 서비스 A~C, 답과 출처는 모두 지어낸 것이다(샘플 리포트와 같은 서비스).
import type { Lang } from "../i18n";
import type { Asked, AskedAnswer, AskedResult } from "../views/v2/ask-parts";

type Reply = [text: string, sources?: string[]];
const make = (_short: string, q: string, others: string[], gpt: Reply, claude: Reply, gemini: Reply): Asked => ({
  q,
  others,
  answers: ([["ChatGPT", gpt], ["Claude", claude], ["Gemini", gemini]] as const).map(([ai, [text, sources]]): AskedAnswer => ({ ai, text, searched: !!sources, sources: (sources ?? []).map((s) => `https://${s}/`) })),
});

const TIPS = "club-tips.example", NOTES = "dues-notes.example", OWN = "duresem.example", A = "service-a.example", B = "service-b.example";

/** found가 false면 이름 없이 물은 답에 한 번도 나오지 않은 경우 */
export function askedExample(lang: Lang, found = true): AskedResult {
  const ko = lang === "ko";
  const base = { host: OWN, date: "2026-12-16", again: "2027-01-15" };
  if (ko)
    return {
      ...base,
      name: "두레셈",
      questions: [
        make("엑셀 대신 쓸 서비스", "총무가 엑셀 대신 쓸 회비 관리 서비스 추천해 줘", ["서비스 A", "서비스 B", "서비스 C"],
          [`모임 규모와 필요한 기능에 따라 골라 보세요.\n\n1. 서비스 A: 모임 통장과 이어져 있어서 입금을 확인하기 편해요.\n2. 서비스 B: 일정과 출석도 함께 관리할 수 있어요.\n3. ${found ? "두레셈: 엑셀처럼 표로 회비 내역을 정리하는 웹서비스예요. 컴퓨터로 장부를 쓰던 총무에게 잘 맞아요." : "서비스 C: 가계부 앱이지만 작은 모임의 장부로도 쓸 수 있어요."}\n\n회원 수를 알려 주시면 더 좁혀서 추천해 드릴게요.`, found ? [TIPS, OWN] : [TIPS, A]],
          ["엑셀에서 옮길 때는 쓰던 파일을 그대로 가져올 수 있는지 먼저 확인하는 것이 좋습니다.\n\n서비스 C는 가계부 앱이지만 작은 모임에서 쓰는 경우도 있습니다. 회원이 많다면 서비스 A도 살펴보세요."],
          ["회비 관리에는 모임 통장 기능이 있는 앱이나 공유 스프레드시트를 많이 사용합니다. 서비스 A가 대표적입니다. 간단한 기록만 필요하다면 무료 엑셀 양식으로도 충분합니다."]),
        make("회비 낸 사람 확인", "동호회에서 누가 회비를 냈는지 쉽게 보는 방법 있어?", ["서비스 A"],
          [`회원 이름 옆에 납부 여부가 바로 보이는 서비스를 쓰면 편해요.\n\n서비스 A는 통장에 들어온 돈과 회원 이름을 맞춰 줘요. 통장을 새로 만들기 어렵다면 ${found ? "두레셈처럼 웹에서 회원별로 납부 표시를 하는 방법도 있어요." : "공유 스프레드시트에 회원별로 표시하는 방법도 있어요."}`, found ? [A, OWN] : [A, TIPS]],
          ["공유 스프레드시트에 회원별 칸을 만들고 달마다 표시하는 방법이 가장 간단합니다. 입금 내역과 자동으로 맞추고 싶다면 모임 통장 기능이 있는 은행 앱을 살펴보세요."],
          ["모임 통장을 쓰면 누가 언제 입금했는지 모든 회원이 볼 수 있습니다. 서비스 A가 널리 알려져 있습니다."]),
        make("안 낸 사람에게 알림", "회비를 안 낸 사람에게 알림을 보내 주는 서비스 있어?", ["서비스 A", "서비스 B"],
          ["네, 있어요. 서비스 B는 납부일이 지나면 회원에게 자동으로 알림을 보내요. 서비스 A에는 입금을 요청하는 기능이 있어서 총무가 직접 눌러 알릴 수 있어요.", [B, TIPS]],
          ["서비스 B가 자동 알림을 제공합니다. 정해 둔 날짜까지 입금이 없으면 회원에게 메시지를 보냅니다. 요금과 보내는 방식은 바뀔 수 있으니 공식 사이트에서 확인해 보세요."],
          ["일부 모임 관리 앱에는 회비를 내지 않은 회원에게 메시지를 보내는 기능이 있습니다. 서비스 A와 서비스 B의 기능을 확인해 보세요."]),
      ],
      about: make("이름을 넣은 질문", "두레셈은 어떤 서비스야?", [],
        ["두레셈은 동호회와 모임의 회비를 관리하는 웹서비스예요. 회원별 납부 내역을 표로 정리하고, 회원들에게 내역을 보여 줄 수 있어요. 요금은 사이트에서 확인하지 못했어요.", [OWN]],
        ["두레셈이라는 서비스에 대해 확실하게 아는 정보가 없습니다. 사이트 주소나 소개 글을 알려 주시면 함께 살펴보겠습니다."],
        ["두레셈에 대한 정확한 정보는 가지고 있지 않습니다. 이름으로 보면 여러 사람이 함께 쓰는 모임 통장 서비스일 수 있습니다."]),
    };
  return {
    ...base,
    name: "Duresem",
    questions: [
      make("replacing Excel", "Recommend a service for tracking club dues instead of Excel", ["Service A", "Service B", "Service C"],
        [`It depends on the size of your club and what you need.\n\n1. Service A: Linked to a group bank account, so checking payments is easy.\n2. Service B: Also handles schedules and attendance.\n3. ${found ? "Duresem: A web app that keeps dues in a table, much like Excel. A good fit for a treasurer who already keeps the books on a computer." : "Service C: A budgeting app, but it also works as a ledger for a small group."}\n\nTell me how many members you have and I can narrow it down.`, found ? [TIPS, OWN] : [TIPS, A]],
        ["When you move from Excel, first check whether you can import your existing file.\n\nService C is a budgeting app, though some small groups use it for dues. If you have many members, Service A is worth a look too."],
        ["Most clubs use an app with a group account feature or a shared spreadsheet. Service A is a well-known option. If you only need simple records, a free Excel template is enough."]),
      make("seeing who has paid", "Is there an easy way to see who has paid their club dues?", ["Service A"],
        [`Look for a service that shows the payment status next to each member's name.\n\nService A matches the money coming into the account with your member list. If opening a new account is too much trouble, ${found ? "you can mark payments for each member on the web with Duresem." : "you can mark payments for each member in a shared spreadsheet."}`, found ? [A, OWN] : [A, TIPS]],
        ["The simplest way is a shared spreadsheet with a row for each member and a column for each month. If you want it matched to your bank deposits automatically, look at banking apps with a group account feature."],
        ["With a group account, every member can see who paid and when. Service A is widely known."]),
      make("payment reminders", "Is there a service that sends a reminder to people who haven't paid their dues?", ["Service A", "Service B"],
        ["Yes. Service B reminds members automatically once the due date has passed. Service A has a payment request feature, so the treasurer can send a reminder with one tap.", [B, TIPS]],
        ["Service B offers automatic reminders. If no payment arrives by the date you set, it messages the member. Pricing and delivery options may change, so check the official site."],
        ["Some club management apps can message members who haven't paid. Check the features of Service A and Service B."]),
    ],
    about: make("the question with your name", "What is Duresem?", [],
      ["Duresem is a web app for managing dues in clubs and groups. It lists each member's payments in a table and lets you share the record with members. I couldn't confirm the price on its site.", [OWN]],
      ["I don't have any reliable information about a service called Duresem. If you share the site address or its description, I can look at it with you."],
      ["I don't have reliable information about Duresem. Going by the name, it may be a group bank account service shared by several people."]),
  };
}
