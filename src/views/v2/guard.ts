import type { Lang } from "../../i18n";

/** 멈추거나 되돌리기 어려운 것을 바꾸는 문장(응답 헤더, 주소 이동, robots.txt) 뒤에 붙인다. 여러 개를 한 번에 복사할 때는 맨 끝에 한 번만 적는다(withoutGuard) */
const GUARD = { ko: " 바꾸기 전에 무엇이 달라지고, 무엇이 멈출 수 있고, 어떻게 되돌리는지 먼저 보여 주고 내 확인을 받아 줘.", en: " Before you change anything, show me what will change, what could stop working and how to undo it, and wait for my OK." };
export const guard = (lang: Lang) => GUARD[lang === "ko" ? "ko" : "en"];
export const withoutGuard = (lang: Lang, ask: string) => ask.replace(guard(lang), "");
