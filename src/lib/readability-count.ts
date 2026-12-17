// 「12월에 점검한 사이트 86곳 중 61곳」(할 일 77). 연구 원자료에서 세어, 자료가 바뀌면 화면의 숫자도 함께 바뀐다
import data from "../data/research-ai-readability-2026-12.json";

/** 점검한 사이트 수(남의 플랫폼에 있는 페이지는 뺀 것) */
export const SITES_CHECKED = data.sample.own_websites;
/** 8가지 중 하나 이상 놓친 사이트 수 */
export const SITES_MISSED = data.sample.own_websites - data.checks_passed_of_8.all_8;
