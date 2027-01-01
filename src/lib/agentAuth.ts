/**
 * agentAuth.ts — Agent API Bearer Key 驗證工具
 *
 * 設計原則：
 * - 金鑰只從環境變數 `AGENT_API_KEY` 讀取，禁止任何硬編碼預設值或開發模式繞過。
 * - 只接受 `Authorization: Bearer <token>` header（禁止 query string 傳遞，避免漏進 log）。
 * - 使用 SHA-256 + `crypto.timingSafeEqual` 做常數時間比對，避免長度/時序側信道攻擊。
 */
import crypto from "node:crypto";
import { NextResponse } from "next/server";

export type BearerAuthResult =
  | { ok: true }
  | { ok: false; response: NextResponse };

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export function timingSafeTokenEqual(provided: string, expected: string): boolean {
  const providedHash = sha256Digest(provided);
  const expectedHash = sha256Digest(expected);
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

export function verifyAgentBearerAuth(authHeader: string | null): BearerAuthResult {
  const expectedKey = process.env.AGENT_API_KEY?.trim();
  if (!expectedKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "AGENT_API_KEY is not configured" },
        { status: 500 }
      ),
    };
  }

  const token = extractBearerToken(authHeader);
  if (!token || !timingSafeTokenEqual(token, expectedKey)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized" },
        {
          status: 401,
          headers: { "WWW-Authenticate": "Bearer" },
        }
      ),
    };
  }

  return { ok: true };
}
