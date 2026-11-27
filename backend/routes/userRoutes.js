// const express = require("express");
// const router = express.Router();
// const { body, param, query } = require("express-validator");
// const bcrypt = require("bcryptjs");
// const rateLimit = require("express-rate-limit");

// const User = require("../models/User");
// const { requireAuth, requireRole } = require("../middleware/auth");
// const { handleValidation } = require("../middleware/validate");

// // --- Rate limiter for check-unique ---
// const checkUniqueLimiter = rateLimit({
//   windowMs: 60 * 1000, // 1 minute
//   max: 10,
//   message: { error: "Too many requests, please try again later." },
// });

// // =================== Routes =================== //

// // --- GET /api/users ---
// router.get(
//   "/",
//   requireAuth,
//   requireRole("master"),
//   [
//     query("search").optional().isString(),
//     query("role").optional().isIn(["admin", "master"]),
//     query("status").optional().isIn(["active", "inactive"]),
//     query("page").optional().isInt({ min: 1 }).toInt(),
//     query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
//   ],
//   handleValidation,
//   async (req, res) => {
//     const { search, status, page = 1, limit = 10 } = req.query;

//     const filter = { role: { $in: ["admin", "master"] } };
//     if (search) {
//       filter.$or = [
//         { username: new RegExp(search, "i") },
//         { role: new RegExp(search, "i") },
//       ];
//     }
//     if (status) {
//       filter.isActive = status === "active";
//     }

//     const totalItems = await User.countDocuments(filter);
//     const users = await User.find(filter)
//       .sort({ name: 1 })
//       .skip((page - 1) * limit)
//       .limit(limit);

//     res.json({
//       data: users.map((u) => ({
//         userId: u.userId,
//         name: u.name,
//         username: u.username,
//         role: u.role,
//         isActive: u.isActive,
//       })),
//       pagination: {
//         currentPage: page,
//         limit,
//         totalPages: Math.ceil(totalItems / limit),
//         totalUsers: totalItems,
//       },
//     });
//   }
// );

// // --- GET /api/users/:id ---
// router.get(
//   "/:id",
//   requireAuth,
//   requireRole("master"),
//   [param("id").isString()],
//   handleValidation,
//   async (req, res) => {
//     const user = await User.findOne({ userId: req.params.id });
//     if (!user) return res.status(404).json({ error: "User not found" });

//     res.json({
//       userId: user.userId,
//       name: user.name,
//       username: user.username,
//       role: user.role,
//       isActive: user.isActive,
//     });
//   }
// );

// // --- POST /api/users ---
// router.post(
//   "/",
//   requireAuth,
//   requireRole("master"),
//   [
//     body("userId")
//       .matches(/^\d{5}-\d{7}-\d{1}$/)
//       .withMessage("CNIC must be in format 00000-0000000-0"),
//     body("name").isLength({ min: 2, max: 100 }),
//     body("username").isEmail(),
//     body("password").isStrongPassword(),
//     body("role").optional().isIn(["admin", "master"]),
//     body("isActive").optional().isBoolean(),
//   ],
//   handleValidation,
//   async (req, res) => {
//     const { userId, name, username, password, role = "admin", isActive = true } = req.body;

//     // Check uniqueness for username
//     const existingUsername = await User.findOne({ username: new RegExp(`^${username}$`, "i") });
//     if (existingUsername) return res.status(409).json({ error: "Username already exists" });

//     // Check uniqueness for userId (CNIC)
//     const existingUserId = await User.findOne({ userId });
//     if (existingUserId) return res.status(409).json({ error: "CNIC already exists" });

//     const passwordHash = await bcrypt.hash(password, 10);

//     const user = new User({ userId, name, username, passwordHash, role, isActive });
//     try {
//       await user.save();
//     } catch (error) {
//       if (error.name === "ValidationError") {
//         const messages = Object.values(error.errors).map((e) => e.message);
//         return res.status(400).json({ error: messages.join(", ") });
//       }
//       throw error;
//     }

//     res.status(201).json({
//       message: "User created successfully",
//       user: {
//         userId: user.userId,
//         name: user.name,
//         username: user.username,
//         role: user.role,
//         isActive: user.isActive,
//       },
//     });
//   }
// );

// // --- PUT /api/users/:id ---
// router.put(
//   "/:id",
//   requireAuth,
//   requireRole("master"),
//   [
//     param("id").isString(),
//     body("userId").optional().matches(/^\d{5}-\d{7}-\d{1}$/).withMessage("CNIC must be in format 00000-0000000-0"),
//     body("name").optional().isLength({ min: 2, max: 100 }),
//     body("username").optional().isEmail(),
//     body("password").optional().isStrongPassword(),
//     body("role").optional().isIn(["admin", "master"]),
//     body("isActive").optional().isBoolean(),
//   ],
//   handleValidation,
//   async (req, res) => {
//     const user = await User.findOne({ userId: req.params.id });
//     if (!user) return res.status(404).json({ error: "User not found" });

//     if (req.body.userId && req.body.userId !== user.userId) {
//       const exists = await User.findOne({ userId: req.body.userId });
//       if (exists) return res.status(409).json({ error: "CNIC already exists" });
//       user.userId = req.body.userId;
//     }

//     if (req.body.username && req.body.username !== user.username) {
//       const exists = await User.findOne({ username: new RegExp(`^${req.body.username}$`, "i") });
//       if (exists) return res.status(409).json({ error: "Username already exists" });
//       user.username = req.body.username;
//     }

//     if (req.body.password) {
//       user.passwordHash = await bcrypt.hash(req.body.password, 10);
//     }

//     if (req.body.name) user.name = req.body.name;
//     if (req.body.role) user.role = req.body.role;
//     if (req.body.isActive !== undefined) user.isActive = req.body.isActive;

//     await user.save();

//     res.json({
//       message: "User updated successfully",
//       user: {
//         userId: user.userId,
//         name: user.name,
//         username: user.username,
//         role: user.role,
//         isActive: user.isActive,
//       },
//     });
//   }
// );

// // --- DELETE /api/users/:id ---
// router.delete(
//   "/:id",
//   requireAuth,
//   requireRole("master"),
//   [param("id").isString()],
//   handleValidation,
//   async (req, res) => {
//     const deleted = await User.findOneAndDelete({ userId: req.params.id });
//     if (!deleted) return res.status(404).json({ error: "User not found" });

//     res.json({ message: "User deleted successfully" });
//   }
// );

// // --- GET /api/users/next-userid ---
// router.get(
//   "/next-userid",
//   requireAuth,
//   requireRole("master"),
//   [query("role").isIn(["admin", "master"])],
//   handleValidation,
//   async (req, res) => {
//     const { role } = req.query;
//     const prefix = role === "master" ? "MA-" : "AD-";

//     const lastUser = await User.findOne({ userId: new RegExp(`^${prefix}`) })
//       .sort({ userId: -1 })
//       .exec();

//     let nextNumber = 1;
//     if (lastUser) {
//       const lastNumber = parseInt(lastUser.userId.slice(prefix.length), 10);
//       if (!isNaN(lastNumber)) nextNumber = lastNumber + 1;
//     }

//     const nextUserId = prefix + nextNumber.toString().padStart(4, "0");
//     res.json({ nextUserId });
//   }
// );

// // --- GET /api/users/check-unique ---
// router.get(
//   "/check-unique",
//   requireAuth,
//   requireRole("master"),
//   checkUniqueLimiter,
//   [
//     query("field").isIn(["username", "userId"]),
//     query("value").isString(),
//     query("excludeId").optional().isString(),
//   ],
//   handleValidation,
//   async (req, res) => {
//     const { field, value, excludeId } = req.query;
//     const filter = {};

//     if (field === "username") filter.username = new RegExp(`^${value}$`, "i");
//     else if (field === "userId") filter.userId = value;

//     if (excludeId) filter._id = { $ne: excludeId };

//     const exists = await User.findOne(filter);
//     res.json({ unique: !exists });
//   }
// );

// module.exports = router;

const express = require("express");
const router = express.Router();
const { body, param, query } = require("express-validator");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");

const User = require("../models/User");
const { requireAuth, requireRole } = require("../middleware/auth");
const { handleValidation } = require("../middleware/validate");

// --- Rate limiter for check-unique ---
const checkUniqueLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { error: "Too many requests, please try again later." },
});

// =================== Routes =================== //

// --- GET /api/users ---
router.get(
  "/",
  requireAuth,
  requireRole("master"),
  [
    query("search").optional().isString(),
    query("role").optional().isIn(["admin", "master"]),
    query("status").optional().isIn(["active", "inactive"]),
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
  ],
  handleValidation,
  async (req, res) => {
    const { search, status, page = 1, limit = 10 } = req.query;

    const filter = { role: { $in: ["admin", "master"] } };

    // 🔥 FIXED SEARCH (ALL COLUMNS + SAFE REGEX)
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { userId: { $regex: escapedSearch, $options: "i" } },   // CNIC
        { username: { $regex: escapedSearch, $options: "i" } },
        { name: { $regex: escapedSearch, $options: "i" } },
        { role: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (status) {
      filter.isActive = status === "active";
    }

    const totalItems = await User.countDocuments(filter);

    const users = await User.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      data: users.map((u) => ({
        userId: u.userId,
        name: u.name,
        username: u.username,
        role: u.role,
        isActive: u.isActive,
      })),
      page,
      totalPages: Math.ceil(totalItems / limit),
      totalUsers: totalItems,
    });
  }
);

// --- GET /api/users/:id ---
router.get(
  "/:id",
  requireAuth,
  requireRole("master"),
  [param("id").isString()],
  handleValidation,
  async (req, res) => {
    const user = await User.findOne({ userId: req.params.id });
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      userId: user.userId,
      name: user.name,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
    });
  }
);

// --- POST /api/users ---
router.post(
  "/",
  requireAuth,
  requireRole("master"),
  [
    body("userId")
      .matches(/^\d{5}-\d{7}-\d{1}$/)
      .withMessage("CNIC must be in format 00000-0000000-0"),
    body("name").isLength({ min: 2, max: 100 }),
    body("username").isEmail(),
    body("password").isStrongPassword(),
    body("role").optional().isIn(["admin", "master"]),
    body("isActive").optional().isBoolean(),
  ],
  handleValidation,
  async (req, res) => {
    const { userId, name, username, password, role = "admin", isActive = true } = req.body;

    const existingUsername = await User.findOne({
      username: new RegExp(`^${username}$`, "i"),
    });
    if (existingUsername) {
      return res.status(409).json({ error: "Username already exists" });
    }

    const existingUserId = await User.findOne({ userId });
    if (existingUserId) {
      return res.status(409).json({ error: "CNIC already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = new User({
      userId,
      name,
      username,
      passwordHash,
      role,
      isActive,
    });

    await user.save();

    res.status(201).json({
      message: "User created successfully",
      user: {
        userId: user.userId,
        name: user.name,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
      },
    });
  }
);

// --- PUT /api/users/:id ---
router.put(
  "/:id",
  requireAuth,
  requireRole("master"),
  [
    param("id").isString(),
    body("userId")
      .optional()
      .matches(/^\d{5}-\d{7}-\d{1}$/)
      .withMessage("CNIC must be in format 00000-0000000-0"),
    body("name").optional().isLength({ min: 2, max: 100 }),
    body("username").optional().isEmail(),
    body("password").optional().isStrongPassword(),
    body("role").optional().isIn(["admin", "master"]),
    body("isActive").optional().isBoolean(),
  ],
  handleValidation,
  async (req, res) => {
    const user = await User.findOne({ userId: req.params.id });
    if (!user) return res.status(404).json({ error: "User not found" });

    if (req.body.userId && req.body.userId !== user.userId) {
      const exists = await User.findOne({ userId: req.body.userId });
      if (exists) return res.status(409).json({ error: "CNIC already exists" });
      user.userId = req.body.userId;
    }

    if (req.body.username && req.body.username !== user.username) {
      const exists = await User.findOne({
        username: new RegExp(`^${req.body.username}$`, "i"),
      });
      if (exists) return res.status(409).json({ error: "Username already exists" });
      user.username = req.body.username;
    }

    if (req.body.password) {
      user.passwordHash = await bcrypt.hash(req.body.password, 10);
    }

    if (req.body.name) user.name = req.body.name;
    if (req.body.role) user.role = req.body.role;
    if (req.body.isActive !== undefined) user.isActive = req.body.isActive;

    await user.save();

    res.json({
      message: "User updated successfully",
      user: {
        userId: user.userId,
        name: user.name,
        username: user.username,
        role: user.role,
        isActive: user.isActive,
      },
    });
  }
);

// --- DELETE /api/users/:id ---
router.delete(
  "/:id",
  requireAuth,
  requireRole("master"),
  [param("id").isString()],
  handleValidation,
  async (req, res) => {
    const deleted = await User.findOneAndDelete({ userId: req.params.id });
    if (!deleted) return res.status(404).json({ error: "User not found" });

    res.json({ message: "User deleted successfully" });
  }
);

// --- GET /api/users/check-unique ---
router.get(
  "/check-unique",
  requireAuth,
  requireRole("master"),
  checkUniqueLimiter,
  [
    query("field").isIn(["username", "userId"]),
    query("value").isString(),
    query("excludeId").optional().isString(),
  ],
  handleValidation,
  async (req, res) => {
    const { field, value, excludeId } = req.query;
    const filter = {};

    if (field === "username") {
      filter.username = new RegExp(`^${value}$`, "i");
    } else {
      filter.userId = value;
    }

    if (excludeId) filter._id = { $ne: excludeId };

    const exists = await User.findOne(filter);
    res.json({ unique: !exists });
  }
);

module.exports = router;
