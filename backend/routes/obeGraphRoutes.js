const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const obeGraphCtrl = require("../controllers/obeGraphController");

router.use(requireAuth);

// GET /api/obe-graph/course/:courseId
router.get("/course/:courseId", obeGraphCtrl.getCourseCloScores);

module.exports = router;
