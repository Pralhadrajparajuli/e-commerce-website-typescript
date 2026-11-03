const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};
// Generate the next numeric user ID
const getNextUserId = async () => {
  const lastUser = await User.findOne({
    id: { $type: "number" },
  }).sort({ id: -1 });

  return lastUser ? lastUser.id + 1 : 1;
};
// POST: Register a new user
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, address } = req.body;

    // Validate input
    if (!name || !email || !password || !address || !address.trim()) {
      return res.status(400).json({
        message: "Name, email, password and address are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters.",
      });
    }

    // Check whether email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user in MongoDB
   const nextId = await getNextUserId();
    const user = await User.create({
      id: nextId,
      name,
      email,
      password: hashedPassword,
      address: address.trim(),
    });

    // Generate JWT
    const token = generateToken(user._id.toString());

    res.status(201).json({
      message: "Registration successful!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    res.status(500).json({
      message: "Registration failed.",
    });
  }
});

// POST: Login an existing user
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Compare entered password with hashed password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Generate JWT
    const token = generateToken(user._id.toString());

    res.status(200).json({
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed.",
    });
  }
});
// Protected route: Get logged-in user
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    message: "User authenticated successfully!",
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      address: req.user.address,
    },
  });

});

// Update the logged-in user's profile
router.put("/me", protect, async (req, res) => {
    try {
      const { name, address, password } = req.body;

      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "Name is required." });
      }

      const updates = {
        name: name.trim(),
        address: typeof address === "string" ? address.trim() : req.user.address,
      };

      if (password !== undefined && password !== "") {
        if (typeof password !== "string" || password.length < 8) {
          return res.status(400).json({
            message: "Password must be at least 8 characters.",
          });
        }

        updates.password = await bcrypt.hash(password, 10);
      }

      const user = await User.findByIdAndUpdate(req.user._id, updates, {
        new: true,
        runValidators: true,
      });

      res.status(200).json({
        message: "Profile updated successfully.",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          address: user.address,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Profile update failed." });
    }
});

module.exports = router;