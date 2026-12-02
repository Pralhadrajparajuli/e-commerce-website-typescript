import type { RequestHandler } from "express";
import type { HydratedDocument } from "mongoose";
import jwt from "jsonwebtoken";
import User, { type UserRecord } from "../models/User";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

declare module "express-serve-static-core" {
  interface Request {
    user?: HydratedDocument<UserRecord>;
  }
}

const protect: RequestHandler = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "Not authorized. Token missing." });
      return;
    }

    const token = authHeader.slice("Bearer ".length);
    const decoded: unknown = jwt.verify(token, process.env.JWT_SECRET!);
    const userId = isRecord(decoded) ? decoded.userId : undefined;

    if (typeof userId !== "string") {
      res.status(401).json({ message: "Invalid or expired token." });
      return;
    }

    const user = await User.findById(userId).select("-password");

    if (!user) {
      res.status(401).json({ message: "User not found." });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token." });
  }
};

export default protect;
