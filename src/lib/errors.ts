import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

// API 오류는 늘 같은 모양: { "error": { "code": "...", "message": "..." } } (PLAN.md 6장)
export function apiError(c: Context, status: ContentfulStatusCode, code: string, message: string) {
  return c.json({ error: { code, message } }, status);
}
