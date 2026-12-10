import {
  createGoogleOAuthSession,
  GOOGLE_OAUTH_COOKIE_NAME,
  GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS,
  matchesOAuthState,
  readGoogleOAuthSession,
} from "./oauthSession";

describe("Google OAuth session", () => {
  const secret = "oauth-test-secret";
  const now = 1_800_000_000_000;

  it("round-trips the signed state and PKCE verifier from its cookie", () => {
    const session = createGoogleOAuthSession(secret, now);
    const cookieHeader = `${GOOGLE_OAUTH_COOKIE_NAME}=${session.cookieValue}`;

    expect(readGoogleOAuthSession(cookieHeader, secret, now)).toEqual({
      state: session.state,
      verifier: session.verifier,
      createdAt: now,
    });
    expect(matchesOAuthState(session.state, session.state)).toBe(true);
    expect(matchesOAuthState(session.state, "different-state")).toBe(false);
  });

  it("rejects tampered, incorrectly signed, and expired cookies", () => {
    const session = createGoogleOAuthSession(secret, now);
    const cookieHeader = `${GOOGLE_OAUTH_COOKIE_NAME}=${session.cookieValue}`;
    const tamperedCookie = `${GOOGLE_OAUTH_COOKIE_NAME}=${session.cookieValue}x`;

    expect(readGoogleOAuthSession(tamperedCookie, secret, now)).toBeNull();
    expect(readGoogleOAuthSession(cookieHeader, "wrong-secret", now)).toBeNull();
    expect(
      readGoogleOAuthSession(
        cookieHeader,
        secret,
        now + GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS * 1000 + 1,
      ),
    ).toBeNull();
  });
});
