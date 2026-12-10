import {
  getGoogleOAuthErrorMessage,
  readGoogleOAuthCallback,
} from "./googleOAuth";

describe("Google OAuth callback", () => {
  it("reads a successful token from the URL fragment", () => {
    expect(readGoogleOAuthCallback("#token=jwt-token")).toEqual({
      token: "jwt-token",
    });
  });

  it("returns an error instead of a token if both are present", () => {
    expect(
      readGoogleOAuthCallback("#token=jwt-token&oauthError=account_exists"),
    ).toEqual({ error: "account_exists" });
    expect(getGoogleOAuthErrorMessage("account_exists")).toContain(
      "already uses this email",
    );
  });

  it("ignores unrelated fragments and does not display unknown server messages", () => {
    expect(readGoogleOAuthCallback("#section=products")).toBeNull();
    expect(getGoogleOAuthErrorMessage("unexpected")).toBe(
      "Google sign-in failed. Please try again.",
    );
  });
});
