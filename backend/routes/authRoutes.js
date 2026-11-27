const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const { body, validationResult } = require("express-validator");

// Login Route
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: "Invalid username" });
        }

        if (!user.isActive) {
            return res.status(403).json({ message: "Account is inactive. Contact administrator." });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid password" });
        }

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        // set token cookie (optional, for backward compatibility)
        res.cookie("token", token, { httpOnly: true, sameSite: "lax" });

        // return user info including token for header-based auth
        res.json({
            message: "Logged in",
            user: {
                id: user._id,       // Mongo default ID
                userId: user.userId, // Your custom ID
                name: user.name,
                username: user.username,
                role: user.role,
                isActive: user.isActive
            },
            token: token
        });

    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// POST /api/auth/forgot-password
router.post(
  "/forgot-password",
  body("email").isEmail().withMessage("Please provide a valid email"),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;

    try {
      const user = await User.findOne({ username: email });

      // Always respond with success message to prevent user enumeration
      const message = { message: "If an account with that email exists, a reset link has been sent" };

      if (!user) {
        console.log(`Password reset requested for non-existing email: ${email}`);
        return res.status(200).json(message);
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

      // Set token and expiry on user
      user.resetPasswordToken = resetTokenHash;
      user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
      await user.save();

      // Construct reset URL
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

      // Email content
      const subject = "Password Reset Request";
      const text = `You requested a password reset. Please use the following link to reset your password. This link expires in 15 minutes.\n\n${resetUrl}`;
      const html = `<p>You requested a password reset. Please use the following link to reset your password. This link expires in 15 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`;

      // Send email
      await sendEmail({ email, subject, text, html });

      res.status(200).json(message);
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// POST /api/auth/reset-password/:token
router.post(
  "/reset-password/:token",
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const resetTokenHash = crypto.createHash("sha256").update(req.params.token).digest("hex");

    try {
      const user = await User.findOne({
        resetPasswordToken: resetTokenHash,
        resetPasswordExpire: { $gt: Date.now() },
      });

      if (!user) {
        return res.status(400).json({ message: "Invalid or expired token" });
      }

      // Hash new password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(req.body.password, salt);

      // Update password and clear reset token fields
      user.passwordHash = hashedPassword;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;

      await user.save();

      res.status(200).json({ message: "Password updated successfully" });
    } catch (error) {
      console.error("Reset password error:", error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

module.exports = router;
