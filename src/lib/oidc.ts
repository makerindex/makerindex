// 저장소 방식 올리기: GitHub Actions가 서명해 준 일회용 신분증(OIDC 토큰)을 확인한다(PLAN.md 15장).
// 공식 MCP Registry의 mcp-publisher와 같은 원리. 키도 비밀번호도 없이 「이 요청은 정말 이 저장소에서 왔다」를 안다.
export const GITHUB_OIDC_ISSUER = "https://token.actions.githubusercontent.com";
const JWKS_URL = `${GITHUB_OIDC_ISSUER}/.well-known/jwks`;
const JWKS_TTL_MS = 60 * 60 * 1000;
const SKEW_S = 60;

export interface GithubClaims {
  repository: string; // owner/name
  repository_id: string;
  repository_owner: string;
  repository_owner_id: string;
  ref: string;
  event_name: string;
  sha?: string;
  workflow_ref?: string;
}

interface Jwk extends JsonWebKey {
  kid?: string;
}

let jwksCache: { at: number; keys: Jwk[] } | null = null;

/** 시험에서 캐시를 비울 때 */
export function resetJwksCache() {
  jwksCache = null;
}

async function loadJwks(force = false): Promise<Jwk[]> {
  if (!force && jwksCache && Date.now() - jwksCache.at < JWKS_TTL_MS) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { headers: { accept: "application/json", "user-agent": "MakerIndex" } });
  if (!res.ok) throw new Error(`jwks ${res.status}`);
  const body = (await res.json()) as { keys?: Jwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  jwksCache = { at: Date.now(), keys };
  return keys;
}

function b64urlBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

function b64urlJson(s: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(b64urlBytes(s))) as Record<string, unknown>;
}

export type OidcFailure = "malformed" | "bad_signature" | "wrong_issuer" | "wrong_audience" | "expired" | "missing_claims" | "keys_unavailable";

/** 토큰을 확인한다. 실패하면 이유를 돌려준다(이유는 API 오류로 그대로 알려도 안전한 것만) */
export async function verifyGithubOidc(token: string, audience: string, now = Date.now()): Promise<{ ok: true; claims: GithubClaims } | { ok: false; reason: OidcFailure }> {
  const parts = token.split(".");
  if (parts.length !== 3 || token.length > 8000) return { ok: false, reason: "malformed" };
  const [h64, p64, s64] = parts as [string, string, string];
  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  try {
    header = b64urlJson(h64);
    payload = b64urlJson(p64);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string") return { ok: false, reason: "malformed" };

  let keys: Jwk[];
  try {
    keys = await loadJwks();
    if (!keys.some((k) => k.kid === header.kid)) keys = await loadJwks(true); // GitHub가 키를 바꿨을 수 있다
  } catch {
    return { ok: false, reason: "keys_unavailable" };
  }
  const jwk = keys.find((k) => k.kid === header.kid && k.kty === "RSA");
  if (!jwk) return { ok: false, reason: "bad_signature" };

  let valid = false;
  try {
    const { kid: _kid, ...rest } = jwk;
    const key = await crypto.subtle.importKey("jwk", { ...rest, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(s64), new TextEncoder().encode(`${h64}.${p64}`));
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, reason: "bad_signature" };

  if (payload.iss !== GITHUB_OIDC_ISSUER) return { ok: false, reason: "wrong_issuer" };
  const aud = payload.aud;
  if (!(aud === audience || (Array.isArray(aud) && aud.includes(audience)))) return { ok: false, reason: "wrong_audience" };
  const nowS = Math.floor(now / 1000);
  const exp = Number(payload.exp);
  const nbf = Number(payload.nbf ?? payload.iat);
  if (!Number.isFinite(exp) || exp + SKEW_S < nowS || (Number.isFinite(nbf) && nbf - SKEW_S > nowS)) return { ok: false, reason: "expired" };

  const str = (k: string) => (typeof payload[k] === "string" ? (payload[k] as string) : typeof payload[k] === "number" ? String(payload[k]) : "");
  const claims: GithubClaims = {
    repository: str("repository"),
    repository_id: str("repository_id"),
    repository_owner: str("repository_owner"),
    repository_owner_id: str("repository_owner_id"),
    ref: str("ref"),
    event_name: str("event_name"),
    sha: str("sha") || undefined,
    workflow_ref: str("workflow_ref") || undefined,
  };
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(claims.repository) || !claims.repository_owner_id || !claims.repository_id || !claims.event_name) {
    return { ok: false, reason: "missing_claims" };
  }
  return { ok: true, claims };
}
