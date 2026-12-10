import { createHash, randomBytes } from "node:crypto";
import { Router, type RequestHandler } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";
import {
  createGoogleOAuthSession,
  GOOGLE_OAUTH_COOKIE_NAME,
  GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS,
  matchesOAuthState,
  readGoogleOAuthSession,
} from "./oauthSession";

interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
  jwtSecret: string;
  frontendUrl: URL;
}

interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
}

class ExistingEmailError extends Error {}

const router = Router();

const getConfig = (): GoogleOAuthConfig | null => {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL, JWT_SECRET } =
    process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL || !JWT_SECRET) {
    return null;
  }

  try {
    const callbackUrl = new URL(GOOGLE_CALLBACK_URL);
    const frontendUrl = new URL(
      process.env.FRONTEND_URL || "http://localhost:5173",
    );
    if (
      !["http:", "https:"].includes(callbackUrl.protocol) ||
      !["http:", "https:"].includes(frontendUrl.protocol)
    ) {
      return null;
    }

    return {
      clientId: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackUrl: callbackUrl.toString(),
      jwtSecret: JWT_SECRET,
      frontendUrl,
    };
  } catch {
    return null;
  }
};

const createCookie = (value: string, secure: boolean): string => {
  const attributes = [
    `${GOOGLE_OAUTH_COOKIE_NAME}=${value}`,
    `Path=/api/oauth/google`,
    `Max-Age=${GOOGLE_OAUTH_SESSION_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (secure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
};

const clearCookie = (secure: boolean): string => {
  const attributes = [
    `${GOOGLE_OAUTH_COOKIE_NAME}=`,
    "Path=/api/oauth/google",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (secure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const getGoogleProfile = async (code: string, config: GoogleOAuthConfig, verifier: string) => {
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.callbackUrl,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!tokenResponse.ok) {
    throw new Error(`Google token exchange failed with status ${tokenResponse.status}.`);
  }

  const tokenPayload: unknown = await tokenResponse.json();
  if (!isRecord(tokenPayload) || typeof tokenPayload.access_token !== "string") {
    throw new Error("Google token response did not contain an access token.");
  }

  const profileResponse = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    { headers: { Authorization: `Bearer ${tokenPayload.access_token}` } },
  );
  if (!profileResponse.ok) {
    throw new Error(`Google profile request failed with status ${profileResponse.status}.`);
  }

  const profilePayload: unknown = await profileResponse.json();
  if (
    !isRecord(profilePayload) ||
    typeof profilePayload.sub !== "string" ||
    typeof profilePayload.email !== "string" ||
    profilePayload.email_verified !== true
  ) {
    throw new Error("Google returned an incomplete or unverified profile.");
  }

  return {
    sub: profilePayload.sub,
    email: profilePayload.email.trim().toLowerCase(),
    ...(typeof profilePayload.name === "string"
      ? { name: profilePayload.name.trim() }
      : {}),
  } satisfies GoogleProfile;
};

const getNextUserId = async (): Promise<number> => {
  const users = await User.find().select("id").lean();
  return users.reduce((highestId, user) => Math.max(highestId, user.id), 0) + 1;
};

const findOrCreateGoogleUser = async (profile: GoogleProfile) => {
  const existingGoogleUser = await User.findOne({ googleId: profile.sub });
  if (existingGoogleUser) {
    return existingGoogleUser;
  }

  if (await User.findOne({ email: profile.email })) {
    throw new ExistingEmailError("An account already uses this email address.");
  }

  const hashedPassword = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  return User.create({
    id: await getNextUserId(),
    name: profile.name || profile.email.split("@")[0],
    email: profile.email,
    password: hashedPassword,
    googleId: profile.sub,
    address: "",
    cart: [],
    wishlist: [],
  });
};

const redirectWithError = (frontendUrl: URL, error: string): void => {
  frontendUrl.hash = new URLSearchParams({ oauthError: error }).toString();
};

const startGoogleOAuth: RequestHandler = (_req, res) => {
  const config = getConfig();
  if (!config) {
    res.status(503).json({ message: "Google OAuth is not configured." });
    return;
  }

  const session = createGoogleOAuthSession(config.jwtSecret);
  const secure = process.env.NODE_ENV === "production";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Set-Cookie", createCookie(session.cookieValue, secure));

  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    response_type: "code",
    scope: "openid email profile",
    state: session.state,
    code_challenge: createHash("sha256")
      .update(session.verifier)
      .digest("base64url"),
  }).toString();
  authorizationUrl.searchParams.set("code_challenge_method", "S256");
  authorizationUrl.searchParams.set("prompt", "select_account");
  res.redirect(302, authorizationUrl.toString());
};

const completeGoogleOAuth: RequestHandler = async (req, res) => {
  const config = getConfig();
  if (!config) {
    res.status(503).json({ message: "Google OAuth is not configured." });
    return;
  }

  const secure = process.env.NODE_ENV === "production";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Set-Cookie", clearCookie(secure));

  const session = readGoogleOAuthSession(
    req.headers.cookie,
    config.jwtSecret,
  );
  const state = req.query.state;
  if (
    !session ||
    typeof state !== "string" ||
    !matchesOAuthState(session.state, state)
  ) {
    redirectWithError(config.frontendUrl, "invalid_oauth_session");
    res.redirect(302, config.frontendUrl.toString());
    return;
  }

  if (typeof req.query.error === "string") {
    redirectWithError(config.frontendUrl, "google_login_cancelled");
    res.redirect(302, config.frontendUrl.toString());
    return;
  }

  if (typeof req.query.code !== "string" || !req.query.code) {
    redirectWithError(config.frontendUrl, "google_login_failed");
    res.redirect(302, config.frontendUrl.toString());
    return;
  }

  try {
    const profile = await getGoogleProfile(
      req.query.code,
      config,
      session.verifier,
    );
    const user = await findOrCreateGoogleUser(profile);
    const token = jwt.sign(
      { userId: user._id.toString() },
      config.jwtSecret,
      { expiresIn: "7d" },
    );
    config.frontendUrl.hash = new URLSearchParams({ token }).toString();
    res.redirect(302, config.frontendUrl.toString());
  } catch (error: unknown) {
    if (error instanceof ExistingEmailError) {
      redirectWithError(config.frontendUrl, "account_exists");
    } else {
      console.error("Google OAuth callback failed:", error);
      redirectWithError(config.frontendUrl, "google_login_failed");
    }
    res.redirect(302, config.frontendUrl.toString());
  }
};

router.get("/google", startGoogleOAuth);
router.get("/google/callback", completeGoogleOAuth);

export default router;
