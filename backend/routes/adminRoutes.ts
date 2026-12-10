import { Router, type RequestHandler } from "express";
import User from "../models/User";
import protect from "../middleware/authMiddleware";
import requireAdmin from "../middleware/adminMiddleware";

const router = Router();

const listUsers: RequestHandler = async (_req, res, next) => {
  try {
    const records = await User.find()
      .select("id name email address")
      .sort({ id: 1 })
      .lean();
    const users = records.map(({ id, name, email, address }) => ({
      id,
      name,
      email,
      address,
    }));
    res.status(200).json(users);
  } catch (error: unknown) {
    next(error);
  }
};

router.get("/users", protect, requireAdmin, listUsers);

export default router;
