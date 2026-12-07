import { Router, type RequestHandler } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User";
import protect from "../middleware/authMiddleware";

type Body = Record<string, unknown>;

interface RegisterBody {
  name: string;
  email: string;
  password: string;
  address: string;
}

interface LoginBody {
  email: string;
  password: string;
}

interface UpdateProfileBody {
  name: string;
  address: string;
  password?: string;
}

const isRegisterBody = (body: Body): body is Body & RegisterBody =>
  typeof body.name === "string" &&
  typeof body.email === "string" &&
  typeof body.password === "string" &&
  typeof body.address === "string";

const isLoginBody = (body: Body): body is Body & LoginBody =>
  typeof body.email === "string" &&
  typeof body.password === "string";

const isUpdateProfileBody = (
  body: Body,
): body is Body & UpdateProfileBody =>
  typeof body.name === "string" &&
  typeof body.address === "string" &&
  (body.password === undefined || typeof body.password === "string");

const router = Router();

const generateToken = (userId: string): string =>
  jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: "7d" });

const getNextUserId = async (): Promise<number> => {
  const users = await User.find().select("id").lean();

  return users.reduce((highestId, user) => Math.max(highestId, user.id), 0) + 1;
};

const register: RequestHandler<ParamsDictionary, unknown, Body> = async (req, res) => {
  try {
    if (!isRegisterBody(req.body)) {
      res.status(400).json({
        message: "Name, email, password and address are required.",
      });
      return;
    }

    const { name, email, password, address } = req.body;

    if (!name.trim() || !email.trim() || !password || !address.trim()) {
      res.status(400).json({
        message: "Name, email, password and address are required.",
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ message: "Password must be at least 8 characters." });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409).json({ message: "Email is already registered." });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      id: await getNextUserId(),
      name,
      email,
      password: hashedPassword,
      address: address.trim(),
      cart: [],
      wishlist: [],
    });

    res.status(201).json({
      message: "Registration successful!",
      token: generateToken(user._id.toString()),
      user: {
        id: user.toObject().id,
        name: user.name,
        email: user.email,
        address: user.address,
      },
    });
  } catch (error: unknown) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ message: "Email is already registered." });
      return;
    }

    res.status(500).json({ message: "Registration failed." });
  }
};

const login: RequestHandler<ParamsDictionary, unknown, Body> = async (req, res) => {
  try {
    if (!isLoginBody(req.body)) {
      res.status(400).json({ message: "Email and password are required." });
      return;
    }

    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required." });
      return;
    }

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    res.status(200).json({
      message: "Login successful!",
      token: generateToken(user._id.toString()),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
      },
    });
  } catch {
    res.status(500).json({ message: "Login failed." });
  }
};

function isDuplicateKeyError(error: unknown): error is { code: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

router.post("/register", register);
router.post("/login", login);

router.get("/me", protect, (req, res) => {
  const user = req.user;
  if (!user) {
    res.status(401).json({ message: "Not authorized." });
    return;
  }

  res.status(200).json({
    message: "User authenticated successfully!",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
    },
  });
});

const updateProfile: RequestHandler<ParamsDictionary, unknown, Body> = async (req, res) => {
  try {
    const currentUser = req.user;

    if (!currentUser) {
      res.status(401).json({ message: "Not authorized." });
      return;
    }

    const body = req.body;

    if (typeof body.name !== "string" || !body.name.trim()) {
      res.status(400).json({ message: "Name is required." });
      return;
    }

    if (typeof body.address !== "string" || !body.address.trim()) {
      res.status(400).json({ message: "Address is required." });
      return;
    }

    if (!isUpdateProfileBody(body)) {
      res.status(400).json({ message: "Password must be at least 8 characters." });
      return;
    }

    const { name, address, password } = body;
    const updates: UpdateProfileBody = {
      name: name.trim(),
      address: address.trim(),
    };

    if (password) {
      if (password.length < 8) {
        res.status(400).json({ message: "Password must be at least 8 characters." });
        return;
      }

      updates.password = await bcrypt.hash(password, 10);
    }

    const user = await User.findByIdAndUpdate(currentUser._id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      res.status(500).json({ message: "Profile update failed." });
      return;
    }

    res.status(200).json({
      message: "Profile updated successfully.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
      },
    });
  } catch {
    res.status(500).json({ message: "Profile update failed." });
  }
};

router.put("/me", protect, updateProfile);

export default router;
