export type GoogleOAuthCallback =
  | { token: string }
  | { error: string }
  | null;

const errorMessages: Record<string, string> = {
  account_exists:
    "An account already uses this email. Sign in with your password instead.",
  google_login_cancelled: "Google sign-in was cancelled.",
  google_login_failed: "Google sign-in failed. Please try again.",
  invalid_oauth_session:
    "Google sign-in expired or could not be verified. Please try again.",
};

export const readGoogleOAuthCallback = (
  hash: string,
): GoogleOAuthCallback => {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const error = params.get("oauthError");
  if (error) {
    return { error };
  }

  const token = params.get("token");
  return token ? { token } : null;
};

export const getGoogleOAuthErrorMessage = (code: string): string =>
  errorMessages[code] || "Google sign-in failed. Please try again.";
