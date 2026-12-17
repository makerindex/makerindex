// 조사 신청 버튼이 가는 곳(site: 무료 점검 결과에서 가면 점검한 주소를 신청 화면에 채운다). 카드 결제를 열기 전에는 요금 페이지의 메일 신청, 열면(ORDER_OPEN) 신청 화면
import type { Lang } from "../../i18n";
import { ORDER_OPEN } from "../../lib/plans";
import type { L, Url } from "./layout";

export const orderOpen = (l: L): boolean => ORDER_OPEN[l("ko", "en") as Lang];
export const orderHref = (l: L, u: Url, plan?: "basic" | "standard", site?: string): string => (orderOpen(l) ? `${u("/audit/start")}${site ? `?site=${encodeURIComponent(site)}&amp;from=check` : plan ? `?plan=${plan}` : ""}` : u("/pricing#apply"));
