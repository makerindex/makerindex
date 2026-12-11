import { describe, expect, it } from "vitest";
import { isHttpsUrl, normalizeUrl } from "../src/lib/url";
import { newId } from "../src/lib/ids";
import { addHours, utcDay } from "../src/lib/time";

describe("normalizeUrl", () => {
  it("같은 사이트의 여러 모양을 하나로 모은다", () => {
    const same = [
      "https://example.com/app",
      "https://www.example.com/app/",
      "https://EXAMPLE.com/app?utm_source=x",
      "https://example.com:443/app#top",
    ];
    expect(new Set(same.map(normalizeUrl))).toEqual(new Set(["example.com/app"]));
  });

  it("GitHub 저장소 주소는 대소문자와 .git을 무시한다", () => {
    expect(normalizeUrl("https://github.com/Lifis/NeverDownPC.git")).toBe("github.com/lifis/neverdownpc");
  });

  it("다른 사이트 경로의 대소문자는 지킨다", () => {
    expect(normalizeUrl("https://example.com/App")).toBe("example.com/App");
  });

  it("의미 있는 검색 조건은 순서만 맞춰 남긴다", () => {
    expect(normalizeUrl("https://example.com/?b=2&a=1&ref=hn")).toBe("example.com?a=1&b=2");
  });
});

describe("isHttpsUrl", () => {
  it("https만 받는다", () => {
    expect(isHttpsUrl("https://example.com")).toBe(true);
    expect(isHttpsUrl("http://example.com")).toBe(false);
    expect(isHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsUrl("https://localhost")).toBe(false);
  });
});

describe("ids·time", () => {
  it("id는 종류 표시와 20자 무작위 글자", () => {
    expect(newId("tool")).toMatch(/^tool_[0-9a-z]{20}$/);
    expect(newId("tool")).not.toBe(newId("tool"));
  });

  it("UTC 날짜와 시간 더하기", () => {
    const at = "2026-12-09T23:30:00.000Z";
    expect(utcDay(new Date(at))).toBe("2026-12-09");
    expect(addHours(at, 24)).toBe("2026-12-10T23:30:00.000Z");
  });
});
