import type { RequestHandler } from "express";

const requireAdmin: RequestHandler = (req, res, next) => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) {
    res.status(503).json({
      message: "Admin access is not configured. Set ADMIN_EMAIL.",
    });
    return;
  }

  if (!req.user) {
    res.status(401).json({ message: "Not authorized." });
    return;
  }

  if (req.user.email.toLowerCase() !== adminEmail) {
    res.status(403).json({ message: "Admin access required." });
    return;
  }

  next();
};

export default requireAdmin;
