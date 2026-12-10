import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const GOOGLE_OAUTH_COOKIE_NAME = "google_oauth_session";
export const GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS = 10 * 60;

interface OAuthSessionPayload {
  state: string;
  verifier: string;
  createdAt: number;
}

export interface GoogleOAuthSession {
  state: string;
  verifier: string;
  cookieValue: string;
}

export const createGoogleOAuthSession = (
  secret: string,
  now = Date.now(),
): GoogleOAuthSession => {
  const payload: OAuthSessionPayload = {
    state: randomBytes(32).toString("base64url"),
    verifier: randomBytes(32).toString("base64url"),
    createdAt: now,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  const signature = sign(encodedPayload, secret);

  return {
    state: payload.state,
    verifier: payload.verifier,
    cookieValue: `${encodedPayload}.${signature}`,
  };
};

export const readGoogleOAuthSession = (
  cookieHeader: string | undefined,
  secret: string,
  now = Date.now(),
): OAuthSessionPayload | null => {
  const cookieValue = getCookieValue(cookieHeader, GOOGLE_OAUTH_COOKIE_NAME);
  if (!cookieValue || cookieValue.length > 4096) {
    return null;
  }

  const separator = cookieValue.lastIndexOf(".");
  if (separator <= 0) {
    return null;
  }

  const encodedPayload = cookieValue.slice(0, separator);
  const providedSignature = Buffer.from(cookieValue.slice(separator + 1));
  const expectedSignature = Buffer.from(sign(encodedPayload, secret));
  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const payload: unknown = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );
    if (!isOAuthSessionPayload(payload)) {
      return null;
    }

    const age = now - payload.createdAt;
    if (age < 0 || age > GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS * 1000) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

export const matchesOAuthState = (expected: string, actual: string): boolean => {
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);
  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
};

const sign = (value: string, secret: string): string =>
  createHmac("sha256", secret).update(value).digest("base64url");

const getCookieValue = (
  cookieHeader: string | undefined,
  name: string,
): string | null => {
  if (!cookieHeader) {
    return null;
  }

  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) {
      continue;
    }
    return cookie.slice(separator + 1).trim();
  }

  return null;
};

const isOAuthSessionPayload = (
  value: unknown,
): value is OAuthSessionPayload => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.state === "string" &&
    /^[A-Za-z0-9_-]{43}$/.test(record.state) &&
    typeof record.verifier === "string" &&
    /^[A-Za-z0-9_-]{43}$/.test(record.verifier) &&
    typeof record.createdAt === "number" &&
    Number.isSafeInteger(record.createdAt)
  );
};
